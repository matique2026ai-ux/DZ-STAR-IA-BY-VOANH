"""Money Press — vidéo RÉELLE générée par Agnes Video (optionnel).

Deuxième section vidéo, séparée du motion graphics local : un clip court
(4–12 s) généré par le modèle agnes-video-2.5 depuis le titre/résumé de
l'article et son style d'images. API asynchrone : POST /v1/videos puis
poll GET /agnesapi?video_id=…&model_name=agnes-video-2.5 (docs Agnes).
Les images locales ne sont pas publiques : mode texte uniquement.
Coût indicatif 720P : 0.025 $/seconde (docs 2026-12-19)."""
from __future__ import annotations

import asyncio
import os
import re
import time
from pathlib import Path

from . import fleet

MODELE = os.environ.get("STARTRECK_VIDEO_MODEL", "agnes-video-2.5")
RACINE = fleet.BASE.rsplit("/v1", 1)[0]          # https://apihub.agnes-ai.com
PRIX_SECONDE_720P = 0.025
SECONDES_OK = (4, 5, 6, 8, 10, 12)
RATIOS = {"portrait": "9:16", "paysage": "16:9", "carre": "1:1"}
DELAI_MAX = 900.0          # 15 min max, jamais d'attente infinie
_VERROU = asyncio.Semaphore(1)   # un seul clip IA à la fois (charge serveur)


def normaliser_secondes(valeur) -> int:
    try:
        n = int(valeur)
    except (TypeError, ValueError):
        return 5
    return min(SECONDES_OK, key=lambda s: abs(s - max(4, min(12, n))))


def cout_estime(secondes: int) -> float:
    return round(secondes * PRIX_SECONDE_720P, 3)


def prompt_video(titre: str, question: str, article: str,
                 style_label: str = "") -> str:
    """Prompt texte->vidéo : sujet, action, caméra, style (ordre des docs)."""
    resume = re.sub(r"[#>*_`\-]+", " ", article or "")
    resume = re.sub(r"\s+", " ", resume).strip()[:420]
    sujet = (titre or question or "un sujet captivant").strip()[:160]
    style = f" Visual style: {style_label}." if style_label else ""
    return (
        f"Cinematic short clip about: {sujet}. {resume} "
        "Subject and setting clearly visible, natural motion, the scene "
        "evolves smoothly. Camera: slow push-in then gentle pan, steady, "
        f"professional framing.{style} Rich light, vivid colours, no text, "
        "no subtitles, no watermark, fully clothed figures only."
    )[:900]


def corps_requete(prompt: str, format_: str, secondes: int) -> dict:
    return {"model": MODELE, "prompt": prompt, "mode": "text",
            "seconds": str(secondes), "size": "720P",
            "aspect_ratio": RATIOS.get(format_, "9:16"), "n": 1}


async def generer(prompt: str, format_: str, secondes: int,
                  destination: Path, publier, mission_id: int,
                  http=None, dormir=asyncio.sleep) -> Path:
    """Crée la tâche Agnes, suit sa progression (événements video_ia),
    télécharge le MP4. Lève RuntimeError avec message clair en cas d'échec ;
    CancelledError si l'utilisatrice arrête (le clip distant peut continuer
    côté Agnes, on cesse simplement de l'attendre)."""
    if not fleet.FLOTTE.cles:
        raise RuntimeError("aucune clé Agnes armée")
    cle = fleet.FLOTTE.cles[0]
    entetes = {"Authorization": f"Bearer {cle.api_key}"}
    client = http or await fleet.FLOTTE._http()
    async with _VERROU:
        await publier({"type": "video_ia", "mission": mission_id,
                       "statut": "file", "progres": 0})
        resp = await client.post(f"{fleet.BASE}/videos",
                                 json=corps_requete(prompt, format_, secondes),
                                 headers=entetes, timeout=120)
        if resp.status_code >= 400:
            raise RuntimeError(f"Agnes vidéo a refusé ({resp.status_code}) : "
                               f"{resp.text[:200]}")
        data = resp.json()
        video_id = data.get("video_id") or data.get("id") or data.get("task_id")
        if not video_id:
            raise RuntimeError("Agnes vidéo n'a pas renvoyé d'identifiant")
        debut = time.monotonic()
        url = ""
        while time.monotonic() - debut < DELAI_MAX:
            await dormir(4)
            r = await client.get(
                f"{RACINE}/agnesapi",
                params={"video_id": video_id, "model_name": MODELE},
                headers=entetes, timeout=60)
            if r.status_code == 429:
                await dormir(8)
                continue
            if r.status_code >= 400:
                raise RuntimeError(f"suivi Agnes vidéo impossible "
                                   f"({r.status_code}) : {r.text[:200]}")
            etat = r.json()
            statut = str(etat.get("status", "")).lower()
            progres = etat.get("progress") or 0
            await publier({"type": "video_ia", "mission": mission_id,
                           "statut": "encours", "progres": int(progres)})
            if statut == "completed" and etat.get("url"):
                url = etat["url"]
                break
            if statut in ("failed", "error", "cancelled"):
                raise RuntimeError(f"Agnes vidéo a échoué : "
                                   f"{str(etat.get('error'))[:200]}")
        if not url:
            raise RuntimeError("Agnes vidéo n'a pas fini dans le délai "
                               "(15 min) — réessaie plus tard")
        await publier({"type": "video_ia", "mission": mission_id,
                       "statut": "telechargement", "progres": 100})
        flux = await client.get(url, timeout=300)
        if flux.status_code >= 400 or not flux.content:
            raise RuntimeError("téléchargement du clip Agnes impossible")
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_bytes(flux.content)
        return destination
