"""Tests du PDF téléchargeable : nom, markdown, sources, génération
arabe (RTL façonné) et française, avec image de scène."""
import tempfile
import unittest
from datetime import date
from pathlib import Path

from server import fleet, pdf


class NomPdfTest(unittest.TestCase):
    def test_nom_titre_et_date(self):
        self.assertEqual(
            pdf.nom_pdf("Le dialecte stétifien", date(2026, 12, 19)),
            "Le-dialecte-stétifien-2026-12-19.pdf")

    def test_nom_arabe(self):
        nom = pdf.nom_pdf("اللهجة السطايفية", date(2026, 12, 19))
        self.assertTrue(nom.endswith("-2026-12-19.pdf"))
        self.assertIn("اللهجة", nom)


class MarkdownTest(unittest.TestCase):
    def test_blocs(self):
        blocs = pdf.analyser_markdown(
            "# Titre\n\n![Couv](/media/mission_1/image_01.png)\n\n"
            "Intro **gras** et [lien](https://exemple.fr).\n\n"
            "## §1 — Section\n\n- point un\n- point deux\n\n> citation\n")
        types = [t for t, _ in blocs]
        self.assertEqual(types, ["titre", "image", "para", "titre2",
                                 "liste", "liste", "citation"])
        self.assertEqual(blocs[1][1], "mission_1/image_01.png")
        self.assertIn("gras", blocs[2][1])
        self.assertNotIn("**", blocs[2][1])

    def test_sources_dedupliquees(self):
        entree = {
            "article": "Voir https://a.fr/x et https://a.fr/x.",
            "sources": [{"titre": "Source A", "url": "https://a.fr/x"},
                        {"titre": "Source B", "url": "https://b.fr/y"}],
            "charts": [{"sources": ["https://c.fr/z"]}],
        }
        urls = [s["url"] for s in pdf.sources_de(entree)]
        self.assertEqual(urls, ["https://a.fr/x", "https://b.fr/y",
                                "https://c.fr/z"])


class GenerationTest(unittest.TestCase):
    def _entree(self, langue):
        if langue == "ar":
            return {
                "id": 1, "langue": "ar",
                "question": "احكيلي على اللهجة السطايفية",
                "date": "2026-12-19T13:00:52+00:00",
                "titre": "اللهجة السطايفية: فسيفساء الوحدة",
                "article": "# اللهجة السطايفية: فسيفساء الوحدة\n\n"
                           "مقدمة المقال بالعربية، فيها شرح واضح ومفصل "
                           "على الموضوع من كل الجوانب المهمة للقارئ.\n\n"
                           "## §1 — الأصول\n\n"
                           + "نص القسم الأول طويل بما يكفي باش يتعمر "
                             "السطر ويبان التشكيل والاتجاه. " * 12
                           + "\n\n## الخاتمة\n\nخلاصة قصيرة وواضحة.",
                "images": [], "charts": [],
                "sources": [{"titre": "مصدر تجريبي",
                             "url": "https://exemple.fr/source"}],
            }
        return {
            "id": 2, "langue": "fr",
            "question": "Parle-moi du dialecte stétifien",
            "date": "2026-12-19T13:00:52+00:00",
            "titre": "Le dialecte stétifien",
            "article": "# Le dialecte stétifien\n\n"
                       "Introduction en français, avec des accents : "
                       "mémoire, où, être.\n\n## §1 — Origines\n\n"
                       + "Texte de la première section, assez long pour "
                         "remplir les lignes de la page. " * 12
                       + "\n\n## Conclusion\n\nConclusion courte.",
            "images": [], "charts": [],
            "sources": [{"titre": "Source exemple",
                         "url": "https://exemple.fr/source"}],
        }

    def test_pdf_arabe(self):
        contenu = pdf.generer_pdf(self._entree("ar"))
        self.assertTrue(contenu.startswith(b"%PDF"))
        self.assertGreater(len(contenu), 5000)

    def test_pdf_francais(self):
        contenu = pdf.generer_pdf(self._entree("fr"))
        self.assertTrue(contenu.startswith(b"%PDF"))
        self.assertGreater(len(contenu), 5000)

    def test_pdf_avec_image(self):
        from PIL import Image
        with tempfile.TemporaryDirectory() as tmp:
            ancien = fleet.MEDIA
            fleet.MEDIA = Path(tmp)
            try:
                dossier = Path(tmp) / "mission_9"
                dossier.mkdir()
                Image.new("RGB", (800, 500), (11, 61, 46)).save(
                    dossier / "image_01.png")
                entree = self._entree("ar")
                entree["images"] = ["mission_9/image_01.png"]
                entree["article"] = entree["article"].replace(
                    "مقدمة المقال",
                    "![غلاف](/media/mission_9/image_01.png)\n\nمقدمة المقال")
                contenu = pdf.generer_pdf(entree)
                self.assertTrue(contenu.startswith(b"%PDF"))
                self.assertGreater(len(contenu), 8000)
            finally:
                fleet.MEDIA = ancien


if __name__ == "__main__":
    unittest.main()
