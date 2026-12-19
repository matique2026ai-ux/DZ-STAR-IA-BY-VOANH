"""Article en PDF téléchargeable : mise en page propre, images, sources,
numéros de page. Arabe façonné correctement (fpdf2 + uharfbuzz, comme le
texte arabe du MP4 rendu par Pillow+raqm) et aligné à droite ; français
aligné à gauche. Aucune dépendance système : les polices viennent de
Windows (Arial/Segoe) ou du système (Noto/DejaVu)."""
from __future__ import annotations

import re
from datetime import date, datetime
from pathlib import Path

from . import fleet

INDIGO = (44, 42, 114)
INDIGO_CLAIR = (239, 237, 251)
VIOLET = (140, 122, 230)
ENCRE = (27, 27, 47)
GRIS = (110, 110, 133)

# (régulier, gras) — Arial/Segoe portent l'arabe ET le latin sous Windows.
POLICES = [
    ("C:/Windows/Fonts/arial.ttf", "C:/Windows/Fonts/arialbd.ttf"),
    ("C:/Windows/Fonts/segoeui.ttf", "C:/Windows/Fonts/segoeuib.ttf"),
    ("C:/Windows/Fonts/tahoma.ttf", "C:/Windows/Fonts/tahomabd.ttf"),
    ("/usr/share/fonts/truetype/noto/NotoNaskhArabic-Regular.ttf",
     "/usr/share/fonts/truetype/noto/NotoNaskhArabic-Bold.ttf"),
    ("/usr/share/fonts/truetype/noto/NotoSansArabic-Regular.ttf",
     "/usr/share/fonts/truetype/noto/NotoSansArabic-Bold.ttf"),
    ("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
     "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"),
]
POLICES_SECOURS = [
    ("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
     "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"),
    ("C:/Windows/Fonts/arial.ttf", "C:/Windows/Fonts/arialbd.ttf"),
]

MOIS_AR = ["جانفي", "فيفري", "مارس", "أفريل", "ماي", "جوان", "جويلية",
           "أوت", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]
MOIS_FR = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet",
           "août", "septembre", "octobre", "novembre", "décembre"]


def nom_pdf(titre: str, jour: date | None = None) -> str:
    """Nom de fichier téléchargeable : titre de l'article + date."""
    base = re.sub(r"[^\w\u0600-\u06FF-]+", "-", (titre or "article").strip(),
                  flags=re.UNICODE).strip("-")[:60] or "article"
    return f"{base}-{(jour or date.today()).isoformat()}.pdf"


def _est_arabe(texte: str) -> bool:
    lettres = re.findall(r"[A-Za-z\u0600-\u06FF]", texte or "")
    if not lettres:
        return False
    arabes = sum(1 for c in lettres if "\u0600" <= c <= "\u06FF")
    return arabes / len(lettres) > 0.3


def _date_lisible(iso: str, arabe: bool) -> str:
    try:
        d = datetime.fromisoformat(str(iso).replace("Z", "+00:00")).date()
    except Exception:
        return str(iso or "")[:10]
    mois = (MOIS_AR if arabe else MOIS_FR)[d.month - 1]
    return f"{d.day} {mois} {d.year}"


def _texte_propre(md: str) -> str:
    """Markdown en ligne -> texte lisible (gras, liens, code)."""
    texte = re.sub(r"!\[([^\]]*)\]\([^)]*\)", r"\1", md or "")
    texte = re.sub(r"\[([^\]]+)\]\((https?://[^)\s]+)\)", r"\1", texte)
    texte = re.sub(r"(\*\*|__)(.+?)\1", r"\2", texte)
    texte = re.sub(r"(\*|_)(.+?)\1", r"\2", texte)
    texte = re.sub(r"`([^`]+)`", r"\1", texte)
    return texte.strip()


def analyser_markdown(article: str) -> list[tuple[str, str]]:
    """Blocs (type, contenu) : titre, titre2, titre3, image, para, liste,
    citation. Les images portent leur chemin relatif à /media/."""
    blocs: list[tuple[str, str]] = []
    paragraphe: list[str] = []

    def vider() -> None:
        if paragraphe:
            texte = _texte_propre(" ".join(paragraphe))
            if texte:
                blocs.append(("para", texte))
            paragraphe.clear()

    for ligne in (article or "").splitlines():
        ligne = ligne.rstrip()
        image = re.fullmatch(r"\s*!\[([^\]]*)\]\(/media/([^)]+)\)\s*", ligne)
        if image:
            vider()
            blocs.append(("image", image.group(2).strip()))
            continue
        titre = re.match(r"^(#{1,3})\s+(.*)$", ligne)
        if titre:
            vider()
            niveau = {1: "titre", 2: "titre2", 3: "titre3"}[len(titre.group(1))]
            blocs.append((niveau, _texte_propre(titre.group(2))))
            continue
        if re.fullmatch(r"\s*(-{3,}|\*{3,}|_{3,})\s*", ligne):
            vider()
            continue
        item = re.match(r"^\s*(?:[-*+]|\d+[.)])\s+(.*)$", ligne)
        if item:
            vider()
            blocs.append(("liste", _texte_propre(item.group(1))))
            continue
        if ligne.lstrip().startswith(">"):
            vider()
            blocs.append(("citation", _texte_propre(ligne.lstrip()[1:])))
            continue
        if not ligne.strip():
            vider()
            continue
        paragraphe.append(ligne.strip())
    vider()
    return blocs


def sources_de(entree: dict) -> list[dict]:
    """Sources connues de l'article : archivées avec la mission, sinon
    URLs des données chiffrées et du texte. Dédupliquées, ordre gardé."""
    vues: dict[str, dict] = {}
    for source in entree.get("sources") or []:
        if isinstance(source, dict) and source.get("url"):
            vues.setdefault(source["url"], {
                "titre": str(source.get("titre") or source["url"]),
                "url": str(source["url"])})
    for graphe in entree.get("charts") or []:
        for url in (graphe.get("sources") or []) if isinstance(graphe, dict) else []:
            if isinstance(url, str) and url.startswith("http"):
                vues.setdefault(url, {"titre": url, "url": url})
    for url in re.findall(r"https?://[^\s)\]\"']+", entree.get("article") or ""):
        url = url.rstrip(".,;")
        vues.setdefault(url, {"titre": url, "url": url})
    return list(vues.values())[:30]


def _police() -> tuple[str, str] | None:
    for regulier, gras in POLICES:
        if Path(regulier).exists():
            return regulier, gras if Path(gras).exists() else regulier
    return None


def generer_pdf(entree: dict) -> bytes:
    """PDF complet de l'article archivé. Lève RuntimeError avec un message
    clair si fpdf2 ou une police manquent — jamais d'échec silencieux."""
    try:
        from fpdf import FPDF
    except Exception as exc:  # pragma: no cover - dépend de l'installation
        raise RuntimeError(
            "générateur PDF absent : relance STARSHIP.bat, il installe "
            "les dépendances automatiquement") from exc
    police = _police()
    if not police:
        raise RuntimeError("aucune police trouvée pour le PDF")

    article = entree.get("article") or ""
    arabe = (entree.get("langue") == "ar") or (
        entree.get("langue") not in ("ar", "fr") and _est_arabe(article))
    align = "R" if arabe else "L"
    blocs = analyser_markdown(article)
    titre = entree.get("titre") or next(
        (c for t, c in blocs if t == "titre"), "") or entree.get("question", "")
    # Le titre est déjà en couverture : ne pas le répéter dans le corps.
    blocs = [b for i, b in enumerate(blocs)
             if not (b[0] == "titre" and i == 0)]
    images_vues = {c for t, c in blocs if t == "image"}
    restantes = [img for img in (entree.get("images") or [])
                 if img not in images_vues
                 and (fleet.MEDIA / img).exists()]

    class ArticlePDF(FPDF):
        def footer(self) -> None:
            self.set_y(-15)
            self.set_font("article", "", 8)
            self.set_text_color(*GRIS)
            self.cell(0, 8, f"DZ-STAR-IA  ·  {self.page_no()}/{{nb}}",
                      align="C")

    pdf = ArticlePDF(format="A4")
    pdf.set_margins(18, 16, 18)
    pdf.set_auto_page_break(True, 20)
    pdf.set_title(titre)
    pdf.set_author("DZ-STAR-IA")
    pdf.add_font("article", "", police[0])
    pdf.add_font("article", "B", police[1])
    for regulier, gras in POLICES_SECOURS:
        if Path(regulier).exists() and regulier != police[0]:
            pdf.add_font("secours", "", regulier)
            pdf.add_font("secours", "B",
                         gras if Path(gras).exists() else regulier)
            pdf.set_fallback_fonts(["secours"])
            break
    try:
        pdf.set_text_shaping(True)
    except Exception:
        pass  # sans uharfbuzz : le français reste parfait, l'arabe dégradé
    pdf.add_page()
    largeur = pdf.w - pdf.l_margin - pdf.r_margin

    def ecrire(texte: str, taille: float, gras: bool = False,
               hauteur: float | None = None, couleur=ENCRE,
               alignement: str | None = None, lien: str = "") -> None:
        if not (texte or "").strip():
            return
        pdf.set_font("article", "B" if gras else "", taille)
        pdf.set_text_color(*couleur)
        pdf.multi_cell(0, hauteur or taille * 0.62, texte,
                       align=alignement or align,
                       new_x="LMARGIN", new_y="NEXT",
                       link=lien or None)

    def image(relatif: str, max_hauteur: float = 95) -> None:
        chemin = fleet.MEDIA / relatif
        if not chemin.exists():
            return
        try:
            from PIL import Image
            with Image.open(chemin) as img:
                ratio = img.height / max(1, img.width)
        except Exception:
            ratio = 0.62
        h = min(max_hauteur, largeur * ratio)
        w = h / ratio if ratio else largeur
        if pdf.get_y() + h > pdf.h - 22:
            pdf.add_page()
        pdf.image(str(chemin), x=(pdf.w - w) / 2, y=pdf.get_y(), w=w, h=h)
        pdf.set_y(pdf.get_y() + h + 4)

    # — couverture : bandeau, titre, date, question, première image —
    pdf.set_fill_color(*INDIGO)
    pdf.rect(0, 0, pdf.w, 26, style="F")
    pdf.set_fill_color(*VIOLET)
    pdf.rect(0, 26, pdf.w, 1.6, style="F")
    pdf.set_y(8)
    pdf.set_font("article", "B", 15)
    pdf.set_text_color(255, 255, 255)
    pdf.cell(0, 9, "DZ-STAR-IA", align="C", new_x="LMARGIN", new_y="NEXT")
    pdf.set_y(36)
    ecrire(titre, 24, gras=True, hauteur=11, couleur=INDIGO)
    pdf.ln(2)
    ecrire(_date_lisible(entree.get("date", ""), arabe), 11, couleur=GRIS)
    question = (entree.get("question") or "").strip()
    if question and question != titre:
        pdf.ln(3)
        y = pdf.get_y()
        pdf.set_fill_color(*INDIGO_CLAIR)
        etiquette = "السؤال: " if arabe else "Question : "
        pdf.set_font("article", "", 11)
        lignes = pdf.multi_cell(largeur - 8, 6.5, etiquette + question,
                                align=align, dry_run=True,
                                output="LINES")
        pdf.rect(pdf.l_margin, y, largeur, len(lignes) * 6.5 + 6, style="F")
        pdf.set_xy(pdf.l_margin + 4, y + 3)
        pdf.set_text_color(*ENCRE)
        pdf.multi_cell(largeur - 8, 6.5, etiquette + question, align=align,
                       new_x="LMARGIN", new_y="NEXT")
        pdf.set_y(y + len(lignes) * 6.5 + 10)
    else:
        pdf.ln(4)

    premiere_image = next((c for t, c in blocs if t == "image"), None)
    if premiere_image:
        image(premiere_image, max_hauteur=110)
        blocs.remove(("image", premiere_image))
    elif restantes:
        image(restantes.pop(0), max_hauteur=110)

    # — corps : titres, paragraphes, listes, citations, images —
    for type_, contenu in blocs:
        if type_ == "image":
            image(contenu)
        elif type_ in ("titre", "titre2"):
            if pdf.get_y() > pdf.h - 45:
                pdf.add_page()
            pdf.ln(4)
            ecrire(contenu, 16, gras=True, hauteur=8, couleur=INDIGO)
            pdf.set_draw_color(*VIOLET)
            pdf.set_line_width(0.7)
            y = pdf.get_y() + 1
            if arabe:
                pdf.line(pdf.w - pdf.r_margin - 28, y,
                         pdf.w - pdf.r_margin, y)
            else:
                pdf.line(pdf.l_margin, y, pdf.l_margin + 28, y)
            pdf.set_y(y + 4)
        elif type_ == "titre3":
            pdf.ln(3)
            ecrire(contenu, 13, gras=True, hauteur=7, couleur=INDIGO)
            pdf.ln(1)
        elif type_ == "liste":
            puce = "•  " if not arabe else "  •"
            ecrire(contenu + puce if arabe else puce + contenu, 11.5,
                   hauteur=6.8)
            pdf.ln(1)
        elif type_ == "citation":
            ecrire(contenu, 11.5, hauteur=6.8, couleur=GRIS)
            pdf.ln(2)
        else:
            ecrire(contenu, 11.5, hauteur=6.8)
            pdf.ln(2.5)

    # Images de scènes restantes (non placées dans le texte) en galerie.
    if restantes:
        pdf.ln(2)
        ecrire("معرض الصور" if arabe else "Galerie d’images", 16,
               gras=True, hauteur=8, couleur=INDIGO)
        pdf.ln(2)
        for relatif in restantes[:9]:
            image(relatif)

    sources = sources_de(entree)
    if sources:
        if pdf.get_y() > pdf.h - 55:
            pdf.add_page()
        pdf.ln(4)
        ecrire("المصادر" if arabe else "Sources", 16, gras=True,
               hauteur=8, couleur=INDIGO)
        pdf.ln(2)
        for i, source in enumerate(sources, 1):
            texte = f"{i}. {source['titre']}"
            if source["url"] not in texte:
                texte += f" — {source['url']}"
            ecrire(texte, 9.5, hauteur=5.6, couleur=GRIS,
                   alignement="L", lien=source["url"])
            pdf.ln(1)

    return bytes(pdf.output())
