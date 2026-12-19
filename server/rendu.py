"""STARTRECK — le film en MP4 : chaque scène du manifest est rendue par
ffmpeg (image Agnes avec zoom Ken Burns, sinon dégradé aux couleurs de la
palette, texte de la scène incrusté en bas), puis les segments sont
concaténés en un seul film. Portrait TikTok 1080x1920 par défaut, paysage
1920x1080 en option. ffmpeg est installé par STARSHIP.bat ; la vidéo est
muette (les deux voix sont celles du navigateur, non exportables)."""
from __future__ import annotations

import asyncio
import re
import shutil
import textwrap
from datetime import date
from pathlib import Path

from . import fleet, scenes

FPS = 30
FORMATS = {"portrait": (1080, 1920), "paysage": (1920, 1080), "carre": (1080, 1080)}

# ————— إعدادات الموشن غرافيك (لوحة الإعدادات، محفوظة عند المستعملة) —————
REGLAGES_DEFAUT = {
    "duree_scene": 0,            # 0 = تلقائي حسب النص، وإلا ثوانٍ لكل مشهد
    "transition": "fondu",       # fondu | glissement | zoom | aucune
    "mouvement": "alterne",      # alterne | zoom_avant | zoom_arriere | panoramique | fixe
    "police": "tahoma",          # tahoma | arial | segoe | noto
    "taille_texte": "moyenne",   # petite | moyenne | grande
    "position_texte": "bas",     # bas | centre | haut
    "musique": True,
    "volume": 35,                # 0..100
    "qualite": "haute",          # haute | moyenne | legere
    "intro": True,
    "outro": True,
    "watermark": "Money Press",
}
_POLICES_NOMMEES = {
    "tahoma": ["C:/Windows/Fonts/tahomabd.ttf", "C:/Windows/Fonts/tahoma.ttf"],
    "arial": ["C:/Windows/Fonts/arialbd.ttf", "C:/Windows/Fonts/arial.ttf"],
    "segoe": ["C:/Windows/Fonts/segoeui.ttf"],
    "noto": ["/usr/share/fonts/truetype/noto/NotoSansArabic-Bold.ttf",
             "/usr/share/fonts/truetype/noto/NotoNaskhArabic-Bold.ttf"],
}
_QUALITES = {"haute": ("18", "medium"), "moyenne": ("21", "veryfast"),
             "legere": ("26", "faster")}
_ECHELLE_TEXTE = {"petite": 0.8, "moyenne": 1.0, "grande": 1.3}


def normaliser_reglages(brut) -> dict:
    """إعدادات نظيفة مهما جاء من الواجهة — قيم جميلة افتراضيًا."""
    r = dict(REGLAGES_DEFAUT)
    if isinstance(brut, dict):
        for cle in r:
            if cle in brut:
                r[cle] = brut[cle]
    try:
        r["duree_scene"] = max(0.0, min(12.0, float(r["duree_scene"])))
    except (TypeError, ValueError):
        r["duree_scene"] = 0
    if r["transition"] not in ("fondu", "glissement", "zoom", "aucune"):
        r["transition"] = "fondu"
    if r["mouvement"] not in ("alterne", "zoom_avant", "zoom_arriere",
                              "panoramique", "fixe"):
        r["mouvement"] = "alterne"
    if r["police"] not in _POLICES_NOMMEES:
        r["police"] = "tahoma"
    if r["taille_texte"] not in _ECHELLE_TEXTE:
        r["taille_texte"] = "moyenne"
    if r["position_texte"] not in ("bas", "centre", "haut"):
        r["position_texte"] = "bas"
    r["musique"] = bool(r["musique"])
    try:
        r["volume"] = max(0, min(100, int(r["volume"])))
    except (TypeError, ValueError):
        r["volume"] = 35
    if r["qualite"] not in _QUALITES:
        r["qualite"] = "haute"
    r["intro"] = bool(r["intro"])
    r["outro"] = bool(r["outro"])
    r["watermark"] = str(r["watermark"] or "")[:40]
    return r

POLICES = [
    "C:/Windows/Fonts/tahomabd.ttf", "C:/Windows/Fonts/tahoma.ttf",
    "C:/Windows/Fonts/arialbd.ttf", "C:/Windows/Fonts/arial.ttf",
    "/usr/share/fonts/truetype/noto/NotoSansArabic-Bold.ttf",
    "/usr/share/fonts/truetype/noto/NotoSansArabic-Regular.ttf",
    "/usr/share/fonts/truetype/noto/NotoNaskhArabic-Bold.ttf",
    "C:/Windows/Fonts/segoeui.ttf", "C:/Windows/Fonts/calibri.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
]


def nom_film(titre: str, format_: str, jour: date | None = None) -> str:
    """Nom de fichier téléchargeable : titre de l'article + date + format."""
    base = re.sub(r"[^\w\u0600-\u06FF-]+", "-", (titre or "article").strip(),
                  flags=re.UNICODE).strip("-")[:60] or "article"
    return f"{base}-{(jour or date.today()).isoformat()}-{format_}.mp4"


def _est_arabe(texte: str) -> bool:
    return bool(re.search(r"[\u0600-\u06FF]", texte or ""))


def _raqm_disponible() -> bool:
    try:
        from PIL import features
        return bool(features.check("raqm"))
    except Exception:
        return False


def _preparer_ligne_arabe(ligne: str,
                          forcer_sans_raqm: bool = False) -> tuple[str, str]:
    """(texte à dessiner, direction) pour une ligne arabe.

    Avec libraqm : texte logique brut + direction='rtl', raqm façonne et
    ordonne. SANS raqm (Pillow de base, cas Windows d'Aria 2026-12-19 :
    lettres inversées/déconnectées, illisible) : arabic_reshaper relie les
    lettres et python-bidi met la ligne en ordre visuel, dessinée en 'ltr'.
    Jamais les deux à la fois (double façonnage = texte miroir)."""
    if not forcer_sans_raqm and _raqm_disponible():
        return ligne, "rtl"
    try:
        import arabic_reshaper
        from bidi.algorithm import get_display
        return get_display(arabic_reshaper.reshape(ligne)), "ltr"
    except Exception:
        return ligne, "rtl"


def _image_texte_arabe(texte: str, largeur: int, role: str,
                       destination: Path,
                       forcer_sans_raqm: bool = False,
                       reglages: dict | None = None) -> Path | None:
    """Texte arabe rendu en PNG (fond sombre translucide) à incruster par
    ffmpeg, qui ne façonne pas l'arabe. Sans Pillow/police, retourne None
    et l'appelant retombe sur drawtext."""
    try:
        from PIL import Image, ImageDraw, ImageFont
    except Exception:
        return None
    reglages = normaliser_reglages(reglages)
    police = trouver_police(reglages["police"])
    if not police:
        return None
    lignes, taille = _texte_scene(texte, largeur, role,
                                  _ECHELLE_TEXTE[reglages["taille_texte"]])
    preparees = [_preparer_ligne_arabe(ligne, forcer_sans_raqm)
                 for ligne in lignes.split("\n")]
    try:
        if any(d == "ltr" for _, d in preparees):
            # Texte déjà façonné/ordonné : moteur BASIQUE obligatoire, sinon
            # raqm (s'il est là) réordonne une 2e fois = miroir illisible.
            font = ImageFont.truetype(
                police, taille, layout_engine=ImageFont.Layout.BASIC)
        else:
            font = ImageFont.truetype(police, taille)
    except Exception:
        return None

    def boite(dessin, texte_ligne, direction):
        kwargs = {"font": font, "direction": direction}
        if direction == "rtl":
            kwargs["language"] = "ar"
        try:
            return dessin.textbbox((0, 0), texte_ligne, **kwargs)
        except Exception:
            return dessin.textbbox((0, 0), texte_ligne, font=font)

    mesure = ImageDraw.Draw(Image.new("RGBA", (10, 10)))
    boites = [boite(mesure, t, d) for t, d in preparees]
    largeur_texte = max((b[2] - b[0] for b in boites), default=0)
    hauteur_ligne = int(taille * 1.45)
    marge = 30
    img = Image.new("RGBA", (min(largeur, largeur_texte + marge * 2),
                             hauteur_ligne * len(boites) + marge * 2),
                    (2, 5, 14, 140))
    dessin = ImageDraw.Draw(img)
    y = marge
    for (texte_ligne, direction), b in zip(preparees, boites):
        x = (img.width - (b[2] - b[0])) // 2 - b[0]
        kwargs = {"font": font, "fill": (255, 255, 255, 255),
                  "direction": direction}
        if direction == "rtl":
            kwargs["language"] = "ar"
        try:
            dessin.text((x, y), texte_ligne, **kwargs)
        except Exception:
            dessin.text((x, y), texte_ligne, font=font,
                        fill=(255, 255, 255, 255))
        y += hauteur_ligne
    img.save(destination)
    return destination


def trouver_ffmpeg() -> str | None:
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    candidats = [
        Path.home() / "AppData" / "Local" / "DZ-STAR-IA" / "ffmpeg" / "bin" / "ffmpeg.exe",
        Path.home() / "AppData" / "Local" / "STARSHIP" / "ffmpeg" / "bin" / "ffmpeg.exe",
    ]
    return next((str(chemin) for chemin in candidats if chemin.exists()), None)


def trouver_police(nom: str = "") -> str | None:
    candidats = list(_POLICES_NOMMEES.get(nom, [])) + list(POLICES)
    perso = Path.home() / ".fonts" / "DejaVuSans-Bold.ttf"
    if perso.exists():
        candidats.append(str(perso))
    for p in candidats:
        if Path(p).exists():
            return p
    return None


def _echapper_chemin(p: str) -> str:
    return p.replace("\\", "/").replace(":", "\\:").replace("'", "\\'")


def _duree(texte: str, role: str, reglages: dict | None = None) -> float:
    if role in ("titre", "générique de fin", "intro", "outro"):
        return 3.5
    fixe = normaliser_reglages(reglages)["duree_scene"]
    if fixe:
        return fixe
    return max(3.0, min(16.0, len((texte or "").split()) * 0.38))


def _texte_scene(texte: str, largeur: int, role: str,
                 echelle: float = 1.0) -> tuple[str, int]:
    """Pré-enroule le texte et réduit la police pour garder la scène dans le cadre."""
    titre = role in ("titre", "intro", "outro")
    tailles = [max(20, int(t * echelle))
               for t in ([88, 72, 60, 48] if titre else [46, 40, 34, 28, 24])]
    max_lignes = 5 if titre else (12 if largeur < 1200 else 7)
    lignes: list[str] = []
    taille = tailles[-1]
    for candidat in tailles:
        taille = candidat
        par_ligne = max(12, int(largeur * .88 / (taille * .55)))
        lignes = []
        for paragraphe in (texte or "").splitlines():
            lignes.extend(textwrap.wrap(
                paragraphe, par_ligne, break_long_words=True,
                break_on_hyphens=True) or [""])
        if len(lignes) <= max_lignes:
            break
    if len(lignes) > max_lignes:
        lignes = lignes[:max_lignes]
        lignes[-1] = lignes[-1].rstrip() + "…"
    return "\n".join(lignes), taille


_MOUVEMENTS = ("zoom_avant", "panoramique_droite", "zoom_arriere",
               "panoramique_gauche", "tilt_bas", "parallaxe", "tilt_haut")


def mouvement_scene(index: int, choix: str) -> str:
    """حركة كاميرا مختلفة لكل مشهد — ماشي نفس Ken Burns كل مرة."""
    if choix == "fixe":
        return "fixe"
    if choix == "zoom_avant":
        return "zoom_avant"
    if choix == "zoom_arriere":
        return "zoom_arriere"
    if choix == "panoramique":
        return "panoramique_droite" if index % 2 == 0 else "panoramique_gauche"
    return _MOUVEMENTS[index % len(_MOUVEMENTS)]


def _zoompan(index: int, duree: float, W: int, H: int,
             choix: str = "alterne") -> str:
    """كاميرا حية: زوم دخول/خروج، بان يمين/يسار، ميلان، بارالاكس."""
    frames = max(1, int(duree * FPS))
    mvt = mouvement_scene(index, choix)
    cx, cy = "iw/2-(iw/zoom/2)", "ih/2-(ih/zoom/2)"
    if mvt == "fixe":
        z, x, y = "1.02", cx, cy
    elif mvt == "zoom_avant":
        z, x, y = "min(1+0.0011*on,1.28)", cx, cy
    elif mvt == "zoom_arriere":
        z, x, y = "max(1.28-0.0011*on,1.02)", cx, cy
    elif mvt == "panoramique_droite":
        z = "1.18"
        x, y = f"(iw-iw/zoom)*on/{frames}", cy
    elif mvt == "panoramique_gauche":
        z = "1.18"
        x, y = f"(iw-iw/zoom)*(1-on/{frames})", cy
    elif mvt == "tilt_bas":
        z, x = "1.18", cx
        y = f"(ih-ih/zoom)*on/{frames}"
    elif mvt == "tilt_haut":
        z, x = "1.18", cx
        y = f"(ih-ih/zoom)*(1-on/{frames})"
    else:  # parallaxe: zoom + dérive diagonale, jamais identique
        z = "min(1.06+0.0007*on,1.24)"
        x = f"(iw-iw/zoom)*(0.25+0.5*on/{frames})"
        y = f"(ih-ih/zoom)*(0.75-0.5*on/{frames})"
    return (f"zoompan=z='{z}':x='{x}':y='{y}'"
            f":d={frames}:s={W}x{H}:fps={FPS}")


def _y_texte(role: str, position: str) -> str:
    if role in ("titre", "intro", "outro") or position == "centre":
        return "(h-text_h)/2"
    return "90" if position == "haut" else "h-text_h-170"


def _filtres(sc: dict, index: int, dims: tuple[int, int],
             police: str | None, fichier_txt: Path | None,
             reglages: dict | None = None, total: int = 1) -> tuple[str, float]:
    """Chaîne de filtres ffmpeg de la scène (sans l'entrée)."""
    r = normaliser_reglages(reglages)
    W, H = dims
    role = sc.get("role", "")
    duree = _duree(sc.get("texte", ""), role, r)
    avec_image = bool(sc.get("image")) and (fleet.MEDIA / sc["image"]).exists()
    etapes: list[str] = []
    if avec_image:
        # طبقة بارالاكس: تكبير أولي ثم حركة كاميرا مختلفة كل مشهد
        etapes.append(f"scale={int(W * 1.3)}:{int(H * 1.3)}"
                      ":force_original_aspect_ratio=increase")
        etapes.append(f"crop={int(W * 1.3)}:{int(H * 1.3)}")
        etapes.append(_zoompan(index, duree, W, H, r["mouvement"]))
    else:
        etapes.append(f"scale={W}:{H}")
    # تدرّج لوني خفيف + شريط سفلي (lower-third) وشريط تقدّم المشاهد
    etapes.append("eq=saturation=1.12:contrast=1.04")
    etapes.append(f"drawbox=x=0:y=ih-14:w=iw*{(index + 1) / max(1, total):.3f}"
                  ":h=14:color=0xE3B341@0.95:t=fill")
    if police and fichier_txt:
        texte, taille = _texte_scene(
            sc.get("texte", ""), W, role, _ECHELLE_TEXTE[r["taille_texte"]])
        fichier_txt.write_text(texte, encoding="utf-8")
        y = _y_texte(role, r["position_texte"])
        # ظهور تدريجي للكلمات: النص يبان ويختفي بنعومة (alpha animé)
        alpha = (f"if(lt(t,0.7),t/0.7,"
                 f"if(gt(t,{max(0.8, duree - 0.5):.2f}),"
                 f"max(0,({duree:.2f}-t)/0.5),1))")
        etapes.append(
            f"drawtext=fontfile='{_echapper_chemin(police)}'"
            f":textfile='{_echapper_chemin(str(fichier_txt))}'"
            f":fontcolor=white@{alpha}:fontsize={taille}"
            f":line_spacing={int(taille * 0.45)}"
            f":x=(w-text_w)/2:y={y}"
            f":box=1:boxcolor=0x02050E@0.55:boxborderw=30")
    if r["watermark"] and police:
        wm = r["watermark"].replace("'", "").replace(":", " ")
        etapes.append(
            f"drawtext=fontfile='{_echapper_chemin(police)}'"
            f":text='{wm}':fontcolor=white@0.75:fontsize=34"
            ":x=w-text_w-36:y=30:box=1:boxcolor=0x02050E@0.35:boxborderw=14")
    return ",".join(etapes), duree


async def _lancer(ffmpeg: str, args: list[str]) -> None:
    proc = await asyncio.create_subprocess_exec(
        ffmpeg, *args, stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE)
    _, stderr = await proc.communicate()
    if proc.returncode != 0:
        detail = (stderr or b"").decode("utf-8", "replace")[-500:]
        raise RuntimeError(f"ffmpeg a échoué : {detail}")


_TRANSITIONS = {"fondu": ("fade", "fadeblack", "dissolve"),
                "glissement": ("slideleft", "slideright", "slideup", "slidedown"),
                "zoom": ("zoomin", "circleopen", "radial")}


def _scenes_avec_cartes(manifest, titre, r):
    scenes_ = list(manifest)
    if r["intro"]:
        scenes_.insert(0, {"role": "intro", "image": "",
                           "texte": (titre or "Money Press") +
                           "\nحوّل سؤالك إلى مقال مصور موثق"})
    if r["outro"]:
        scenes_.append({"role": "outro", "image": "",
                        "texte": "Money Press\nحوّل سؤالك إلى مقال مصور موثق"})
    return scenes_


async def exporter(manifest: list[dict], mission_id: int, format_: str,
                   publier, reglages: dict | None = None,
                   titre: str = "") -> Path:
    """موشن غرافيك: مشاهد بكاميرا حية، انتقالات، موسيقى، بطاقتا عنوان."""
    ffmpeg = trouver_ffmpeg()
    if not ffmpeg:
        raise RuntimeError("ffmpeg introuvable : relance STARSHIP.bat (il "
                           "l'installe automatiquement) ou installe-le "
                           "depuis https://www.gyan.dev/ffmpeg/builds/")
    r = normaliser_reglages(reglages)
    crf, preset = _QUALITES[r["qualite"]]
    W, H = FORMATS.get(format_, FORMATS["portrait"])
    dossier = fleet.MEDIA / f"mission_{mission_id}"
    travail = dossier / "_rendu"
    travail.mkdir(parents=True, exist_ok=True)
    police = trouver_police(r["police"])
    toutes = _scenes_avec_cartes(manifest, titre, r)
    segments: list[Path] = []
    durees: list[float] = []
    total = len(toutes)
    film = dossier / f"film_{format_}.mp4"
    try:
        for i, sc in enumerate(toutes):
            fichier_txt = travail / f"txt_{i}.txt"
            png_arabe = None
            if _est_arabe(sc.get("texte", "")):
                png_arabe = _image_texte_arabe(
                    sc.get("texte", ""), W, sc.get("role", ""),
                    travail / f"ar_{i}.png", reglages=r)
            filtres, duree = _filtres(
                sc, i, (W, H), None if png_arabe else police, fichier_txt,
                r, total)
            segment = travail / f"seg_{i:03d}.mp4"
            args = ["-y", "-hide_banner", "-loglevel", "error"]
            img = fleet.MEDIA / sc["image"] if sc.get("image") else None
            if img and img.exists():
                args += ["-i", str(img)]
            else:
                palette = scenes.PALETTES.get(
                    (sc.get("decor") or {}).get("palette", "nuit"),
                    scenes.PALETTES["nuit"])
                fond = (f"gradients=s={W}x{H}"
                        f":c0=0x{palette['ciel2'][1:]}:c1=0x{palette['ciel1'][1:]}"
                        f":x0=0:y0=0:x1=0:y1={H}:d={duree:.2f}:r={FPS}")
                args += ["-f", "lavfi", "-t", f"{duree:.2f}", "-i", fond]
            if png_arabe:
                args += ["-i", str(png_arabe)]
                y_png = {"haut": "90", "centre": "(H-h)/2"}.get(
                    r["position_texte"], "H-h-140")
                if sc.get("role") in ("titre", "intro", "outro"):
                    y_png = "(H-h)/2"
                # ظهور تدريجي لعنوان/ترجمة عربية
                chaine = (f"[1:v]format=rgba,"
                          f"fade=t=in:st=0:d=0.7:alpha=1,"
                          f"fade=t=out:st={max(0.8, duree - 0.5):.2f}:d=0.5:alpha=1[txt];"
                          f"[0:v]{filtres}[fond];"
                          f"[fond][txt]overlay=(W-w)/2:{y_png}[v]")
            else:
                chaine = f"[0:v]{filtres}[v]"
            args += ["-filter_complex", chaine,
                     "-map", "[v]", "-t", f"{duree:.2f}",
                     "-r", str(FPS), "-c:v", "libx264",
                     "-pix_fmt", "yuv420p", "-preset", preset,
                     "-crf", crf, str(segment)]
            await _lancer(ffmpeg, args)
            segments.append(segment)
            durees.append(duree)
            await publier({"type": "export", "mission": mission_id,
                           "format": format_, "statut": "encours",
                           "fait": i + 1, "total": total})
        brut = travail / "brut.mp4"
        await _assembler(ffmpeg, segments, durees, r, brut, crf, preset)
        if r["musique"] and r["volume"] > 0:
            await _ajouter_musique(ffmpeg, brut, film,
                                   sum(durees), r["volume"])
        else:
            shutil.copyfile(brut, film)
    finally:
        shutil.rmtree(travail, ignore_errors=True)
    if not film.exists():
        raise RuntimeError("le film n'a pas été produit")
    return film


async def _assembler(ffmpeg, segments, durees, r, sortie, crf, preset):
    """انتقالات متنوعة بين المشاهد (xfade)، والاحتياط تجميع عادي."""
    if len(segments) == 1 or r["transition"] == "aucune":
        liste = sortie.parent / "liste.txt"
        liste.write_text("".join(f"file '{s.name}'\n" for s in segments),
                         encoding="utf-8")
        await _lancer(ffmpeg, ["-y", "-hide_banner", "-loglevel", "error",
                               "-f", "concat", "-safe", "0", "-i",
                               str(liste), "-c", "copy",
                               "-movflags", "+faststart", str(sortie)])
        return
    noms = _TRANSITIONS[r["transition"]]
    args = ["-y", "-hide_banner", "-loglevel", "error"]
    for seg in segments:
        args += ["-i", str(seg)]
    chaines, courant, offset = [], "[0:v]", 0.0
    for i in range(1, len(segments)):
        offset += durees[i - 1] - 0.5
        suivant = f"[x{i}]"
        chaines.append(f"{courant}[{i}:v]xfade=transition="
                       f"{noms[(i - 1) % len(noms)]}:duration=0.5"
                       f":offset={offset:.2f}{suivant}")
        courant = suivant
    args += ["-filter_complex", ";".join(chaines), "-map", courant,
             "-r", str(FPS), "-c:v", "libx264", "-pix_fmt", "yuv420p",
             "-preset", preset, "-crf", crf,
             "-movflags", "+faststart", str(sortie)]
    try:
        await _lancer(ffmpeg, args)
    except RuntimeError:
        r2 = dict(r, transition="aucune")
        await _assembler(ffmpeg, segments, durees, r2, sortie, crf, preset)


async def _ajouter_musique(ffmpeg, entree, sortie, duree, volume):
    """موسيقى هادئة مولّدة محليًا (أوتار ناعمة) بصوت قابل للضبط."""
    vol = max(0.0, min(1.0, volume / 100)) * 0.5
    fondu = max(0.5, duree - 2.0)
    filtre = ("[1:a][2:a][3:a]amix=inputs=3:duration=longest,"
              f"volume={vol:.3f},afade=t=in:d=1.5,"
              f"afade=t=out:st={fondu:.2f}:d=2[a]")
    args = ["-y", "-hide_banner", "-loglevel", "error", "-i", str(entree)]
    for freq in (220, 277.18, 329.63):      # لا–دو#–مي، وتر دافئ
        args += ["-f", "lavfi", "-t", f"{duree:.2f}",
                 "-i", f"sine=frequency={freq}:sample_rate=44100"]
    args += ["-filter_complex", filtre, "-map", "0:v", "-map", "[a]",
             "-c:v", "copy", "-c:a", "aac", "-shortest",
             "-movflags", "+faststart", str(sortie)]
    await _lancer(ffmpeg, args)
