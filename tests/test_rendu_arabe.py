"""Sous-titres arabes MP4 : raqm ou repli reshaper+bidi, jamais miroir."""
from pathlib import Path
from server import rendu

TEXTE = "السلام عليكم، هذا مقال عن تاريخ مدينة سطيف"

def test_preparer_raqm_texte_brut_rtl():
    if not rendu._raqm_disponible():
        return
    texte, direction = rendu._preparer_ligne_arabe(TEXTE)
    assert (texte, direction) == (TEXTE, "rtl")

def test_preparer_sans_raqm_reshaped_une_fois():
    texte, direction = rendu._preparer_ligne_arabe(TEXTE, forcer_sans_raqm=True)
    assert direction == "ltr"
    assert texte != TEXTE  # ordre visuel + formes presentation
    assert any("\uFE70" <= c <= "\uFEFF" for c in texte)

def test_image_arabe_deux_chemins(tmp_path):
    for kw in ({}, {"forcer_sans_raqm": True}):
        p = rendu._image_texte_arabe(TEXTE, 1080, "scène",
                                     tmp_path / "ar.png", **kw)
        assert p is not None and Path(p).stat().st_size > 1000
