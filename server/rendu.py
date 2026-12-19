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
                       forcer_sans_raqm: bool = False) -> Path | None:
    """Texte arabe rendu en PNG (fond sombre translucide) à incruster par
    ffmpeg, qui ne façonne pas l'arabe. Sans Pillow/police, retourne None
    et l'appelant retombe sur drawtext."""
    try:
        from PIL import Image, ImageDraw, ImageFont
    except Exception:
        return None
    police = trouver_police()
    if not police:
        return None
    lignes, taille = _texte_scene(texte, largeur, role)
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


def trouver_police() -> str | None:
    candidats = list(POLICES)
    perso = Path.home() / ".fonts" / "DejaVuSans-Bold.ttf"
    if perso.exists():
        candidats.append(str(perso))
    for p in candidats:
        if Path(p).exists():
            return p
    return None


def _echapper_chemin(p: str) -> str:
    return p.replace("\\", "/").replace(":", "\\:").replace("'", "\\'")


def _duree(texte: str, role: str) -> float:
    if role in ("titre", "générique de fin"):
        return 4.0
    return max(3.0, min(16.0, len((texte or "").split()) * 0.38))


def _texte_scene(texte: str, largeur: int, role: str) -> tuple[str, int]:
    """Pré-enroule le texte et réduit la police pour garder la scène dans le cadre."""
    titre = role == "titre"
    tailles = [88, 72, 60, 48] if titre else [46, 40, 34, 28, 24]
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


def _zoompan(index: int, duree: float, W: int, H: int) -> str:
    """Ken Burns alterné (zoom avant / zoom arrière) sur image fixe."""
    frames = max(1, int(duree * FPS))
    if index % 2 == 0:
        z = "min(1+0.0004*on,1.10)"
    else:
        z = "max(1.10-0.0004*on,1.0)"
    return (f"zoompan=z='{z}':x='iw/2-(iw/zoom/2)'"
            f":y='ih/2-(ih/zoom/2)':d={frames}:s={W}x{H}:fps={FPS}")


def _filtres(sc: dict, index: int, dims: tuple[int, int],
             police: str | None, fichier_txt: Path | None) -> tuple[str, float]:
    """Chaîne de filtres ffmpeg de la scène (sans l'entrée)."""
    W, H = dims
    role = sc.get("role", "")
    duree = _duree(sc.get("texte", ""), role)
    avec_image = bool(sc.get("image")) and (fleet.MEDIA / sc["image"]).exists()
    etapes: list[str] = []
    if avec_image:
        etapes.append(f"scale={W}:{H}:force_original_aspect_ratio=increase")
        etapes.append(f"crop={W}:{H}")
        etapes.append(_zoompan(index, duree, W, H))
    if police and fichier_txt:
        texte, taille = _texte_scene(sc.get("texte", ""), W, role)
        fichier_txt.write_text(texte, encoding="utf-8")
        y = "(h-text_h)/2" if role == "titre" else "h-text_h-140"
        etapes.append(
            f"drawtext=fontfile='{_echapper_chemin(police)}'"
            f":textfile='{_echapper_chemin(str(fichier_txt))}'"
            f":fontcolor=white:fontsize={taille}"
            f":line_spacing={int(taille * 0.45)}"
            f":x=(w-text_w)/2:y={y}"
            f":box=1:boxcolor=0x02050E@0.55:boxborderw=30")
    if not etapes:
        return "null", duree
    return ",".join(etapes), duree


async def _lancer(ffmpeg: str, args: list[str]) -> None:
    proc = await asyncio.create_subprocess_exec(
        ffmpeg, *args, stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE)
    _, stderr = await proc.communicate()
    if proc.returncode != 0:
        detail = (stderr or b"").decode("utf-8", "replace")[-500:]
        raise RuntimeError(f"ffmpeg a échoué : {detail}")


async def exporter(manifest: list[dict], mission_id: int, format_: str,
                   publier) -> Path:
    """Rend le film complet du manifest : un segment par scène, concaténés.
    `publier(ev)` reçoit la progression ; lève une exception en cas d'échec
    (ffmpeg absent, encodage impossible)."""
    ffmpeg = trouver_ffmpeg()
    if not ffmpeg:
        raise RuntimeError("ffmpeg introuvable : relance STARSHIP.bat (il "
                           "l'installe automatiquement) ou installe-le "
                           "depuis https://www.gyan.dev/ffmpeg/builds/")
    W, H = FORMATS.get(format_, FORMATS["portrait"])
    dossier = fleet.MEDIA / f"mission_{mission_id}"
    travail = dossier / "_rendu"
    travail.mkdir(parents=True, exist_ok=True)
    police = trouver_police()
    segments: list[Path] = []
    total = len(manifest)
    try:
        for i, sc in enumerate(manifest):
            fichier_txt = travail / f"txt_{i}.txt"
            png_arabe = None
            if _est_arabe(sc.get("texte", "")):
                png_arabe = _image_texte_arabe(
                    sc.get("texte", ""), W, sc.get("role", ""),
                    travail / f"ar_{i}.png")
            filtres, duree = _filtres(
                sc, i, (W, H), None if png_arabe else police, fichier_txt)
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
                chaine = (f"[0:v]{filtres}[fond];"
                          f"[fond][1:v]overlay=(W-w)/2:H-h-110[v]")
            else:
                chaine = f"[0:v]{filtres}[v]"
            args += ["-filter_complex", chaine,
                     "-map", "[v]", "-t", f"{duree:.2f}",
                     "-r", str(FPS), "-c:v", "libx264",
                     "-pix_fmt", "yuv420p", "-preset", "veryfast",
                     "-crf", "21", str(segment)]
            await _lancer(ffmpeg, args)
            segments.append(segment)
            await publier({"type": "export", "mission": mission_id,
                           "format": format_, "statut": "encours",
                           "fait": i + 1, "total": total})
        liste = travail / "liste.txt"
        liste.write_text("".join(f"file '{seg.name}'\n"
                                 for seg in segments), encoding="utf-8")
        film = dossier / f"film_{format_}.mp4"
        await _lancer(ffmpeg, ["-y", "-hide_banner", "-loglevel", "error",
                               "-f", "concat", "-safe", "0", "-i",
                               str(liste), "-c", "copy",
                               "-movflags", "+faststart", str(film)])
    finally:
        shutil.rmtree(travail, ignore_errors=True)
    if not film.exists():
        raise RuntimeError("le film n'a pas été produit")
    return film
