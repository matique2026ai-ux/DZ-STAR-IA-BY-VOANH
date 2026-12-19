"""Serveur local DZ-STAR-IA : profil, mémoire, missions Agnes, SSE et export."""
from __future__ import annotations

import asyncio
import contextlib
import json
import shutil
from urllib.parse import quote
from datetime import datetime, timezone
from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import (FileResponse, HTMLResponse, JSONResponse,
                               Response, StreamingResponse)
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from . import (agents, fleet, leecher, maitre, medias, memoire, pdf, rendu,
               scenes, styles, video_ia)

WEB = Path(__file__).resolve().parent.parent / "web"
app = FastAPI(title="Money Press")

MISSIONS: dict[int, maitre.Mission] = {}
TACHES: dict[int, asyncio.Task] = {}
_COMPTEUR = 0


class Bus:
    """Bus d'événements : un flux SSE par client, un journal partagé."""

    def __init__(self) -> None:
        self.abonnes: set[asyncio.Queue] = set()
        self.journal: list[dict] = []

    async def publier(self, ev: dict) -> None:
        self.journal.append(ev)
        self.journal = self.journal[-800:]
        for q in list(self.abonnes):
            await q.put(ev)

    async def flux(self):
        q: asyncio.Queue = asyncio.Queue()
        self.abonnes.add(q)
        try:
            for ev in self.journal[-120:]:
                yield f"data: {json.dumps(ev, ensure_ascii=False)}\n\n"
            while True:
                ev = await q.get()
                yield f"data: {json.dumps(ev, ensure_ascii=False)}\n\n"
        finally:
            self.abonnes.discard(q)


BUS = Bus()
MAITRE = maitre.Maitre(BUS)


class DemandeMission(BaseModel):
    question: str
    prenom: str = ""
    langue: str = "auto"   # auto = langue de la question ; ar/fr = choix explicite
    style: str = ""        # style d'images (voir server/styles.py)


class DemandeProfil(BaseModel):
    prenom: str


class DemandeObservation(BaseModel):
    observation: str


class DemandeAnalyse(BaseModel):
    prenom: str = ""
    brouillon: str
    langue: str = "fr"


class DemandeClassification(BaseModel):
    limite: int = 30


class ColleCles(BaseModel):
    texte: str


class ModifieQuestion(BaseModel):
    question: str


class DemandeExport(BaseModel):
    format: str = "portrait"
    reglages: dict = {}


class DemandeVideoIA(BaseModel):
    format: str = "portrait"
    secondes: int = 5


class DemandeReecriture(BaseModel):
    consignes: str
    langue: str = "auto"
    style: str = ""


@app.on_event("startup")
async def demarrage() -> None:
    medias.initialiser()
    n = fleet.FLOTTE.charger()
    if n:
        origine = fleet.FLOTTE.origine or "cles.json ou environnement"
        await BUS.publier({"type": "systeme",
                           "texte": f"DZ-STAR-IA armé — {n} clé(s) API "
                           f"détectée(s) ({origine}). Production réelle.",
                           "cles": n})
    else:
        await BUS.publier({"type": "alerte",
                           "texte": "Aucune clé API : colle tes clés dans le cadre "
                           "« Clés API Agnes », ou remplis cles.json."})


# Jamais de cache navigateur sur l'interface : après une mise à jour,
# l'ancien hud.js en cache redemandait prénom et clés et gardait
# l'ancien design. no-store force la version fraîche à chaque lancement.
_SANS_CACHE = {"Cache-Control": "no-store, no-cache, must-revalidate",
               "Pragma": "no-cache", "Expires": "0"}


@app.get("/", response_class=HTMLResponse)
async def hud() -> HTMLResponse:
    return HTMLResponse((WEB / "index.html").read_text(encoding="utf-8"),
                        headers=_SANS_CACHE)


@app.get("/hud.js")
async def hud_js() -> HTMLResponse:
    return HTMLResponse((WEB / "hud.js").read_text(encoding="utf-8"),
                        media_type="application/javascript",
                        headers=_SANS_CACHE)


@app.get("/hud.css")
async def hud_css() -> HTMLResponse:
    return HTMLResponse((WEB / "hud.css").read_text(encoding="utf-8"),
                        media_type="text/css", headers=_SANS_CACHE)


app.mount("/media", StaticFiles(directory=str(fleet.MEDIA), check_dir=False),
          name="media")
app.mount("/vendor", StaticFiles(directory=str(WEB / "vendor"),
                                 check_dir=False), name="vendor")
app.mount("/assets", StaticFiles(directory=str(WEB / "assets"),
                                 check_dir=False), name="assets")


@app.get("/api/events")
async def events() -> StreamingResponse:
    return StreamingResponse(BUS.flux(), media_type="text/event-stream",
                             headers={"Cache-Control": "no-cache",
                                      "X-Accel-Buffering": "no"})


@app.get("/api/journal")
async def journal() -> JSONResponse:
    return JSONResponse(BUS.journal[-200:])


@app.get("/api/sante")
async def sante() -> JSONResponse:
    entrees = maitre.charger_archive()
    videos = sum(len(e.get("exports") or []) for e in entrees)
    dernier = None
    for e in sorted(entrees, key=lambda x: x.get("id", 0), reverse=True):
        if e.get("exports"):
            dernier = {"mission": e["id"], "titre": e.get("titre", ""),
                       **e["exports"][-1]}
            break
    return JSONResponse({
        "serveur": True,
        "ffmpeg": bool(rendu.trouver_ffmpeg()),
        "cles": len(fleet.FLOTTE.cles),
        "articles": len(entrees),
        "videos": videos,
        "dernier_video": dernier,
        "dossier_videos": str(fleet.MEDIA),
    })


@app.get("/api/styles")
async def liste_styles() -> JSONResponse:
    return JSONResponse({"styles": styles.catalogue(),
                         "defaut": styles.STYLE_DEFAUT})


@app.get("/api/flotte")
async def flotte() -> JSONResponse:
    if not fleet.FLOTTE.cles:
        # Re-lecture du fichier stable : des clés sauvegardées ne doivent
        # jamais être redemandées (course au démarrage, fichier restauré).
        fleet.FLOTTE.charger()
    return JSONResponse({"cles": fleet.FLOTTE.stats(),
                         "armee": bool(fleet.FLOTTE.cles),
                         "origine": fleet.FLOTTE.origine,
                         "chemins": [str(p) for p in
                                     fleet.FLOTTE.chemins_cles()[:3]]})


@app.get("/api/medias")
async def liste_medias_api() -> JSONResponse:
    return JSONResponse({
        "medias": medias.liste_medias(),
        "stats": medias.stats(),
        "moteurs_sans_cle": list(leecher.MOTEURS),
    })


@app.post("/api/medias/tester")
async def tester_medias_api() -> JSONResponse:
    await medias.tester_disponibilite(tous=True)
    return JSONResponse({"medias": medias.liste_medias(), "stats": medias.stats()})


@app.get("/api/connaissances")
async def liste_connaissances_api(q: str = "", categorie: str = "") -> JSONResponse:
    return JSONResponse({
        "items": medias.connaissances(q, categorie),
        "categories": medias.categories(),
        "stats": medias.stats(),
    })


@app.post("/api/connaissances/classer")
async def classer_connaissances_api(d: DemandeClassification) -> JSONResponse:
    if not fleet.FLOTTE.cles:
        return JSONResponse({"erreur": "Arme d’abord tes clés API Agnes."}, status_code=503)
    entries = [entry for entry in medias.connaissances(limite=max(1, min(d.limite, 100)))
               if not entry.get("categorie")]
    if not entries:
        entries = medias.connaissances(limite=max(1, min(d.limite, 100)))
    classes = await maitre.classer_avec_ia(entries)
    total = medias.mettre_a_jour_classes(classes)
    await BUS.publier({"type": "classification", "total": total})
    return JSONResponse({"ok": True, "classes": total,
                         "stats": medias.stats()})


@app.post("/api/cles")
async def coller_cles(d: ColleCles) -> JSONResponse:
    try:
        n = fleet.FLOTTE.armer_texte(d.texte)
    except OSError as exc:
        return JSONResponse(
            {"erreur": "المفاتيح تقرأت بصح ما قدرتش نكتبها في حتى ملف — "
                       f"تحقق من صلاحيات المجلد. ({exc})"},
            status_code=500)
    if not n:
        return JSONResponse({"erreur": "ما لقيت حتى مفتاح في النص الملصق — الصق مفتاح "
                             "Agnes كامل كما هو، سطر واحد لكل مفتاح."}, status_code=400)
    await BUS.publier({"type": "systeme",
                       "texte": f"Flotte armée à chaud — {n} clé(s) collée(s) "
                       "dans le HUD et sauvegardée(s).",
                       "cles": n})
    return JSONResponse({"cles": n, "stats": fleet.FLOTTE.stats(),
                         "armee": True,
                         "sauvegardees_dans":
                             fleet.FLOTTE.derniere_sauvegarde})


@app.get("/api/profil")
async def profil() -> JSONResponse:
    return JSONResponse(memoire.charger())


@app.post("/api/profil")
async def enregistrer_profil(d: DemandeProfil) -> JSONResponse:
    try:
        data = memoire.enregistrer_prenom(d.prenom)
    except ValueError as exc:
        return JSONResponse({"erreur": str(exc)}, status_code=400)
    await BUS.publier({"type": "profil", "prenom": data["prenom"]})
    return JSONResponse({"prenom": data["prenom"], "profil": data})


@app.post("/api/memoire")
async def enrichir_memoire(d: DemandeObservation) -> JSONResponse:
    try:
        data = memoire.ajouter_observation(d.observation)
    except ValueError as exc:
        return JSONResponse({"erreur": str(exc)}, status_code=400)
    await BUS.publier({"type": "memoire", "total": len(data["observations"])})
    return JSONResponse({"ok": True, "total": len(data["observations"])})


@app.post("/api/brouillon/analyser")
async def analyser_brouillon(d: DemandeAnalyse) -> JSONResponse:
    if not fleet.FLOTTE.cles:
        return JSONResponse({"erreur": "Arme d’abord tes clés API Agnes."},
                            status_code=503)
    brouillon = (d.brouillon or "")[:4000].strip()
    if len(brouillon) < 12:
        return JSONResponse({"question_reformulee": "", "questions_femmes": [],
                             "analyse_prenom": "", "remarques_homme": ""})
    try:
        prenom = memoire.nettoyer_prenom(d.prenom) or "ami"
    except ValueError:
        prenom = "ami"
    prompt = agents.ANALYSE_SAISIE.format(
        prenom=prenom or "ami", brouillon=brouillon,
        memoire_algerienne=memoire.contexte(prenom))
    # Les deux voix parlent la langue choisie dans l'interface : sans cette
    # consigne, l'analyse revenait en français et était prononcée telle
    # quelle même quand l'arabe était choisi.
    if d.langue == "ar":
        prompt += ("\nLANGUE DE RÉPONSE OBLIGATOIRE : écris TOUTES les valeurs "
                   "du JSON en arabe (dialecte algérien simple et clair), "
                   "aucune phrase en français.")
    else:
        prompt += "\nLANGUE DE RÉPONSE OBLIGATOIRE : écris toutes les valeurs du JSON en français."
    try:
        brut = await fleet.FLOTTE.call(
            [{"role": "user", "content": prompt}], 700, 0.4)
    except Exception as exc:
        return JSONResponse({"erreur": f"Analyse indisponible : {str(exc)[:160]}"},
                            status_code=502)
    data = fleet.extraire_json(brut)
    if not isinstance(data, dict):
        return JSONResponse({"erreur": "La voix n’a pas renvoyé une analyse lisible."},
                            status_code=502)
    return JSONResponse(data)


# ————— archive des missions —————
@app.get("/api/historique")
async def historique() -> JSONResponse:
    entrees = maitre.charger_archive()
    return JSONResponse([{"id": e["id"], "question": e["question"],
                          "date": e.get("date"), "statut": e.get("statut"),
                          "titre": e.get("titre", ""),
                          "langue": e.get("langue") or agents.detecter_langue(e.get("question", "")),
                          "style_image": styles.normaliser(e.get("style_image", "")),
                          "exports": e.get("exports") or []}
                         for e in sorted(entrees,
                                         key=lambda x: x["id"],
                                         reverse=True)])


@app.get("/api/historique/{mid}")
async def historique_detail(mid: int) -> JSONResponse:
    for e in maitre.charger_archive():
        if e.get("id") == mid:
            return JSONResponse(e)
    return JSONResponse({"erreur": "mission inconnue dans l'archive"},
                        status_code=404)


@app.put("/api/historique/{mid}")
async def historique_modifier(mid: int, d: ModifieQuestion) -> JSONResponse:
    entrees = maitre.charger_archive()
    for e in entrees:
        if e.get("id") == mid:
            if d.question.strip():
                e["question"] = d.question.strip()
            maitre.sauver_archive(entrees)
            return JSONResponse({"ok": True, "question": e["question"]})
    return JSONResponse({"erreur": "mission inconnue"}, status_code=404)


@app.delete("/api/historique/{mid}")
async def historique_supprimer(mid: int) -> JSONResponse:
    entrees = maitre.charger_archive()
    reste = [e for e in entrees if e.get("id") != mid]
    if len(reste) == len(entrees):
        return JSONResponse({"erreur": "mission inconnue"}, status_code=404)
    maitre.sauver_archive(reste)
    MISSIONS.pop(mid, None)
    # Supprime uniquement le dossier média de CETTE mission.
    dossier = (fleet.MEDIA / f"mission_{mid}").resolve()
    if dossier.parent == fleet.MEDIA.resolve() and dossier.exists():
        shutil.rmtree(dossier, ignore_errors=True)
    return JSONResponse({"ok": True, "restantes": len(reste)})


class DemandeRelance(BaseModel):
    style: str = ""   # style actuellement choisi dans le sélecteur, s'il y en a un


@app.post("/api/historique/{mid}/relancer")
async def historique_relancer(mid: int, d: DemandeRelance | None = None) -> JSONResponse:
    entree = next((e for e in maitre.charger_archive() if e.get("id") == mid), {})
    question = entree.get("question", "")
    if not question.strip():
        return JSONResponse({"erreur": "mission inconnue ou question vide"},
                            status_code=404)
    # Le style choisi MAINTENANT dans le sélecteur prime sur l'ancien :
    # changer de style puis relancer doit produire le nouveau style.
    style = (d.style if d and d.style else "") or entree.get("style_image", "")
    return await creer_mission(DemandeMission(
        question=question, prenom=entree.get("prenom", ""),
        langue=entree.get("langue") or "auto",
        style=style))


# ————— missions —————
@app.get("/api/decor/{type_}/{palette}")
async def decor(type_: str, palette: str) -> HTMLResponse:
    """Le décor SVG cinématique animé d'une scène (mis en cache) — le fond
    vivant du film : cosmos, océan, montagne, ville, abstrait."""
    return HTMLResponse(scenes.decor_svg(type_, palette), media_type="image/svg+xml")


async def _lancer_mission(question: str, consignes: str = "",
                          ancien_article: str = "", prenom: str = "",
                          langue: str = "auto", style: str = "") -> JSONResponse:
    global _COMPTEUR
    if not question.strip():
        return JSONResponse({"erreur": "question vide"}, status_code=400)
    if not fleet.FLOTTE.cles:
        return JSONResponse({"erreur": "aucune clé API armée : colle tes "
                             "clés dans le cadre « Clés API Agnes », ou "
                             "remplis cles.json"}, status_code=503)
    # Après un redémarrage, ne jamais réutiliser l'id d'une mission
    # archivée : la nouvelle mission écraserait l'ancienne dans l'archive.
    _COMPTEUR = max([_COMPTEUR] + [e.get("id", 0)
                                   for e in maitre.charger_archive()]) + 1
    mid = _COMPTEUR
    mission = maitre.Mission(mid, question.strip(), consignes, ancien_article,
                             prenom, langue=langue, style_image=style)
    MISSIONS[mid] = mission
    await BUS.publier({"type": "mission", "mission": mid,
                       "question": mission.question, "langue": mission.langue,
                       "style_image": mission.style_image,
                       "contrat": mission.contrat,
                       "reecriture": bool(mission.memoire)})
    TACHES[mid] = asyncio.create_task(MAITRE.lancer(mission))
    return JSONResponse({"mission": mid, "contrat": mission.contrat,
                         "langue": mission.langue,
                         "style_image": mission.style_image,
                         "reecriture": bool(mission.memoire)})


@app.post("/api/mission")
async def creer_mission(d: DemandeMission) -> JSONResponse:
    if d.prenom.strip():
        try:
            memoire.enregistrer_prenom(d.prenom)
        except ValueError as exc:
            return JSONResponse({"erreur": str(exc)}, status_code=400)
    return await _lancer_mission(d.question, prenom=d.prenom, langue=d.langue, style=d.style)


@app.post("/api/mission/{mid}/reecrire")
async def reecrire_mission(mid: int, d: DemandeReecriture) -> JSONResponse:
    """Réécrit le livrable : l'utilisateur donne ses consignes, la mission
    repart de zéro AVEC l'ancienne version en mémoire."""
    consignes = (d.consignes or "").strip()
    if not consignes:
        return JSONResponse({"erreur": "consignes vides : dis ce que tu "
                             "veux changer dans la réécriture"},
                            status_code=400)
    question, ancien, prenom, langue, style = "", "", "", "auto", ""
    mission = MISSIONS.get(mid)
    if mission:
        question, ancien, prenom = mission.question, mission.article, mission.prenom
        langue, style = mission.langue, mission.style_image
    else:
        for e in maitre.charger_archive():
            if e.get("id") == mid:
                question = e.get("question", "")
                ancien = e.get("article", "")
                prenom = e.get("prenom", "")
                langue = e.get("langue") or "auto"
                style = e.get("style_image", "")
                break
    if not question:
        return JSONResponse({"erreur": "mission inconnue"}, status_code=404)
    if d.langue in ("ar", "fr"):
        langue = d.langue
    if d.style:
        style = d.style
    return await _lancer_mission(question, consignes, ancien, prenom,
                                 langue=langue, style=style)


# ————— export MP4 du film —————
def _manifest_exportable(mid: int) -> list[dict]:
    mission = MISSIONS.get(mid)
    if mission and mission.manifest:
        return mission.manifest
    for e in maitre.charger_archive():
        if e.get("id") == mid:
            return e.get("manifest") or []
    return []


@app.post("/api/mission/{mid}/export")
async def exporter_film(mid: int, d: DemandeExport) -> JSONResponse:
    if d.format not in rendu.FORMATS:
        return JSONResponse({"erreur": "format inconnu (portrait, paysage "
                             "ou carre)"}, status_code=400)
    manifest = _manifest_exportable(mid)
    if not manifest:
        return JSONResponse({"erreur": "aucune mission livrée à exporter"},
                            status_code=404)
    if not rendu.trouver_ffmpeg():
        return JSONResponse({"erreur": "ffmpeg introuvable : relance "
                             "STARSHIP.bat, il l'installe automatiquement"},
                            status_code=503)

    titre = _titre_mission(mid)

    async def travail() -> None:
        try:
            film = await rendu.exporter(manifest, mid, d.format, BUS.publier,
                                        d.reglages, titre)
            nom = rendu.nom_film(titre, d.format)
            _enregistrer_export(mid, d.format, nom)
            await BUS.publier({"type": "export", "mission": mid,
                               "format": d.format, "statut": "pret",
                               "nom": nom,
                               "dossier": str(film.parent),
                               "film": f"/api/mission/{mid}/film"
                                       f"?format={d.format}"})
        except asyncio.CancelledError:
            await BUS.publier({"type": "export", "mission": mid,
                               "format": d.format, "statut": "annule"})
            raise
        except Exception as exc:  # noqa: BLE001 — l'échec ne crashe pas le HUD
            await BUS.publier({"type": "export", "mission": mid,
                               "format": d.format, "statut": "echec",
                               "erreur": str(exc)[:300]})

    TACHES[("export", mid, d.format)] = asyncio.create_task(travail())
    return JSONResponse({"ok": True, "format": d.format,
                         "scenes": len(manifest)})


def _titre_mission(mid: int) -> str:
    mission = MISSIONS.get(mid)
    if mission and mission.article:
        return mission.article.split("\n")[0].lstrip("# ").strip()
    for e in maitre.charger_archive():
        if e.get("id") == mid:
            return e.get("titre") or e.get("question", "")
    return ""


def _enregistrer_export(mid: int, format_: str, nom: str) -> None:
    """Trace l'export dans l'archive (compteur vidéos, dernier vidéo)."""
    trace = {"format": format_, "nom": nom,
             "date": datetime.now(timezone.utc).isoformat(timespec="seconds"),
             "film": f"/api/mission/{mid}/film?format={format_}"}
    mission = MISSIONS.get(mid)
    if mission is not None:
        mission.exports = [x for x in mission.exports
                           if x.get("format") != format_] + [trace]
    entrees = maitre.charger_archive()
    for e in entrees:
        if e.get("id") == mid:
            e["exports"] = [x for x in (e.get("exports") or [])
                            if x.get("format") != format_] + [trace]
            maitre.sauver_archive(entrees)
            return


@app.delete("/api/mission/{mid}/export")
async def annuler_export(mid: int, format: str = "portrait") -> JSONResponse:
    tache = TACHES.get(("export", mid, format))
    if tache and not tache.done():
        tache.cancel()
        return JSONResponse({"ok": True, "annule": True})
    return JSONResponse({"ok": True, "annule": False})


@app.get("/api/mission/{mid}/film")
async def film(mid: int, format: str = "portrait") -> FileResponse:
    chemin = fleet.MEDIA / f"mission_{mid}" / f"film_{format}.mp4"
    if not chemin.exists():
        return JSONResponse({"erreur": "film non rendu : lance l'export "
                             "d'abord"}, status_code=404)
    return FileResponse(chemin, media_type="video/mp4",
                        filename=rendu.nom_film(_titre_mission(mid), format))


# ————— فيديو حقيقي بالذكاء الاصطناعي (Agnes Video، اختياري) —————
@app.post("/api/mission/{mid}/video-ia")
async def generer_video_ia(mid: int, d: DemandeVideoIA) -> JSONResponse:
    if d.format not in rendu.FORMATS:
        return JSONResponse({"erreur": "format inconnu"}, status_code=400)
    if not fleet.FLOTTE.cles:
        return JSONResponse({"erreur": "aucune clé Agnes armée"},
                            status_code=503)
    entree = next((e for e in maitre.charger_archive()
                   if e.get("id") == mid), None)
    mission = MISSIONS.get(mid)
    if not entree and not (mission and mission.article):
        return JSONResponse({"erreur": "article introuvable"},
                            status_code=404)
    titre = _titre_mission(mid)
    question = (mission.question if mission else entree.get("question", ""))
    article = (mission.article if mission else entree.get("article", ""))
    style_cle = (mission.style_image if mission
                 else entree.get("style_image", ""))
    style_label = styles.directive(style_cle)
    secondes = video_ia.normaliser_secondes(d.secondes)
    prompt = video_ia.prompt_video(titre, question, article, style_label)
    destination = fleet.MEDIA / f"mission_{mid}" / "video_ia.mp4"

    async def travail() -> None:
        try:
            await video_ia.generer(prompt, d.format, secondes, destination,
                                   BUS.publier, mid)
            nom = rendu.nom_film(titre + "-video-ia", d.format)
            _enregistrer_export(mid, "video-ia", nom)
            await BUS.publier({"type": "video_ia", "mission": mid,
                               "statut": "pret", "progres": 100, "nom": nom,
                               "film": f"/api/mission/{mid}/film-ia"})
        except asyncio.CancelledError:
            await BUS.publier({"type": "video_ia", "mission": mid,
                               "statut": "annule"})
            raise
        except Exception as exc:  # noqa: BLE001 — jamais silencieux
            await BUS.publier({"type": "video_ia", "mission": mid,
                               "statut": "echec", "erreur": str(exc)[:300]})

    TACHES[("video-ia", mid)] = asyncio.create_task(travail())
    return JSONResponse({"ok": True, "secondes": secondes,
                         "cout_estime": video_ia.cout_estime(secondes)})


@app.delete("/api/mission/{mid}/video-ia")
async def annuler_video_ia(mid: int) -> JSONResponse:
    tache = TACHES.get(("video-ia", mid))
    if tache and not tache.done():
        tache.cancel()
        return JSONResponse({"ok": True, "annule": True})
    return JSONResponse({"ok": True, "annule": False})


@app.get("/api/mission/{mid}/film-ia")
async def film_ia(mid: int) -> FileResponse:
    chemin = fleet.MEDIA / f"mission_{mid}" / "video_ia.mp4"
    if not chemin.exists():
        return JSONResponse({"erreur": "vidéo IA non générée"},
                            status_code=404)
    return FileResponse(chemin, media_type="video/mp4",
                        filename=rendu.nom_film(
                            _titre_mission(mid) + "-video-ia", "portrait"))


@app.get("/api/mission/{mid}/pdf")
async def article_pdf(mid: int) -> Response:
    """L'article en PDF téléchargeable (mission en cours ou archivée)."""
    mission = MISSIONS.get(mid)
    if mission and mission.article:
        entree = {
            "id": mission.id, "question": mission.question,
            "date": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            "titre": _titre_mission(mid), "article": mission.article,
            "images": mission.images, "charts": mission.charts,
            "langue": mission.langue,
            "sources": [{"titre": d.get("titre", ""), "url": d.get("url", "")}
                        for d in mission.docs[:20] if d.get("url")],
        }
    else:
        entree = next((e for e in maitre.charger_archive()
                       if e.get("id") == mid), None)
    if not entree or not (entree.get("article") or "").strip():
        return JSONResponse({"erreur": "article introuvable dans l'archive"},
                            status_code=404)
    try:
        contenu = await asyncio.to_thread(pdf.generer_pdf, entree)
    except Exception as exc:  # noqa: BLE001 — message clair, jamais silencieux
        return JSONResponse({"erreur": f"PDF impossible : {str(exc)[:200]}"},
                            status_code=503)
    nom = pdf.nom_pdf(entree.get("titre") or _titre_mission(mid))
    return Response(
        contenu, media_type="application/pdf",
        headers={"Content-Disposition":
                 f"attachment; filename=\"article-{mid}.pdf\"; "
                 f"filename*=UTF-8''{quote(nom)}"})


def _etat(mission: maitre.Mission) -> dict:
    return {
        "id": mission.id, "question": mission.question,
        "prenom": mission.prenom, "langue": mission.langue,
        "style_image": mission.style_image, "exports": mission.exports,
        "statut": mission.statut, "phase": mission.phase,
        "contrat": mission.contrat, "plan": mission.plan,
        "images": mission.images, "manifest": mission.manifest,
        "sections": [
            {"n": s["n"], "titre": s["titre"], "agent": s["agent"],
             "mots": s["mots"], "score": s.get("score")}
            for s in mission.sections],
        "article": mission.article, "charts": mission.charts,
        "donnees": mission.donnees, "data_note": mission.data_note}


@app.get("/api/mission/{mid}")
async def etat_mission(mid: int) -> JSONResponse:
    mission = MISSIONS.get(mid)
    if mission:
        return JSONResponse(_etat(mission))
    for e in maitre.charger_archive():
        if e.get("id") == mid:
            return JSONResponse({**e, "phase": "", "plan": {},
                                 "sections": []})
    return JSONResponse({"erreur": "mission inconnue"}, status_code=404)


@app.on_event("shutdown")
async def arret() -> None:
    if fleet.FLOTTE.client and not fleet.FLOTTE.client.is_closed:
        with contextlib.suppress(Exception):
            await fleet.FLOTTE.client.aclose()
