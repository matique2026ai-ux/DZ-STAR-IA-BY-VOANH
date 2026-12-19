"""Tests du passage « professionnel » : langue de l'article = langue de la
question, sujet non forcé vers l'Algérie, styles d'images, nom de film,
garde anti-anglais."""
import unittest
from datetime import date

from server import agents, maitre, rendu, styles


class LangueArticleTest(unittest.TestCase):
    def test_question_arabe_article_arabe(self):
        self.assertEqual(agents.detecter_langue("اكتب مقال على كرة القدم"), "ar")
        m = maitre.Mission(1, "اكتب مقال على كرة القدم")
        self.assertEqual(m.langue, "ar")

    def test_question_francaise_article_francais(self):
        self.assertEqual(agents.detecter_langue("Écris sur le football"), "fr")
        m = maitre.Mission(2, "Écris sur le football")
        self.assertEqual(m.langue, "fr")

    def test_choix_explicite_ecrase_detection(self):
        m = maitre.Mission(3, "اكتب مقال على كرة القدم", langue="fr")
        self.assertEqual(m.langue, "fr")
        m = maitre.Mission(4, "Écris sur le football", langue="ar")
        self.assertEqual(m.langue, "ar")

    def test_consigne_langue(self):
        self.assertIn("arabe", agents.consigne_langue("ar"))
        self.assertIn("français", agents.consigne_langue("fr"))


class SujetNonForceTest(unittest.TestCase):
    def test_sujet_neutre_pas_angle_algerien(self):
        consigne = agents.consigne_sujet("اكتب على كرة القدم العالمية")
        self.assertIn("Ne force AUCUN angle algérien", consigne)

    def test_sujet_algerien_reconnu(self):
        self.assertTrue(agents.sujet_algerien("تاريخ الجزائر"))
        self.assertTrue(agents.sujet_algerien("le dialecte de Sétif"))
        self.assertFalse(agents.sujet_algerien("la cuisine italienne"))
        self.assertIn("références algériennes",
                      agents.consigne_sujet("تاريخ الجزائر"))

    def test_charte_sans_francais_force(self):
        self.assertNotIn("écrire en français", agents.CHARTE_ALGERIENNE)


class GardeLangueTest(unittest.TestCase):
    def test_anglais_rejete_quand_arabe_demande(self):
        self.assertFalse(maitre.Maitre._langue_ok(
            "The history of football and its greatest players", "ar"))
        self.assertTrue(maitre.Maitre._langue_ok(
            "تاريخ كرة القدم وأعظم لاعبيها", "ar"))

    def test_arabe_rejete_quand_francais_demande(self):
        self.assertFalse(maitre.Maitre._langue_ok("تاريخ كرة القدم", "fr"))
        self.assertTrue(maitre.Maitre._langue_ok("Histoire du football", "fr"))

    def test_emission_secours_dans_la_langue(self):
        m = maitre.Mission(5, "اكتب على البحر")
        repliques = maitre._emission_secours(m)
        self.assertEqual(len(repliques), 13)
        self.assertTrue(all(agents.detecter_langue(r["texte"]) == "ar"
                            for r in repliques))


class StylesImagesTest(unittest.TestCase):
    def test_catalogue_riche_et_groupe(self):
        self.assertGreaterEqual(len(styles.STYLES), 70)
        groupes = {v[0] for v in styles.STYLES.values()}
        self.assertEqual(groupes, set(styles.GROUPES))
        for cle, (_g, ar, fr, directive) in styles.STYLES.items():
            self.assertTrue(ar and fr and directive, cle)

    def test_directive_atteint_le_prompt(self):
        m = maitre.Mission(6, "موضوع", style_image="anime")
        self.assertEqual(m.style_image, "anime")
        self.assertIn("anime", styles.directive(m.style_image))

    def test_style_inconnu_retombe_sur_defaut(self):
        self.assertEqual(styles.normaliser("nimporte"), styles.STYLE_DEFAUT)
        self.assertEqual(styles.normaliser("troisd"), "pixar3d")  # alias

    def test_prompt_style_gouverne_en_tete(self):
        # Aria 2026-12-19 : style choisi, images restées dans l'ancien
        # look. Le prompt doit ouvrir sur le style, interdire l'ancien
        # rendu, et différer franchement d'un style à l'autre.
        anime = styles.prompt_image("anime", "la mer", "les vagues")
        photo = styles.prompt_image("realiste", "la mer", "les vagues")
        self.assertNotEqual(anime, photo)
        for prompt, cle in ((anime, "anime"), (photo, "realiste")):
            self.assertTrue(prompt.startswith("MANDATORY IMAGE STYLE"))
            self.assertIn(styles.directive(cle), prompt)
            self.assertIn("STRICTLY FORBIDDEN: editorial magazine "
                          "illustration", prompt)
            self.assertNotIn("Editorial illustration for the article",
                             prompt)
            self.assertNotIn("warm light", prompt)

    def test_prompt_look_historique_sans_interdiction(self):
        prompt = styles.prompt_image("illustration", "la mer")
        self.assertNotIn("STRICTLY FORBIDDEN", prompt)
        self.assertIn(styles.directive("illustration"), prompt)

    def test_aller_retour_style_mission_archive(self):
        m = maitre.Mission(7, "موضوع", style_image="aquarelle")
        sauve = {}
        vrai_charger, vrai_sauver = maitre.charger_archive, maitre.sauver_archive
        maitre.charger_archive = lambda: []
        maitre.sauver_archive = lambda entrees: sauve.update(entrees=entrees)
        try:
            maitre.archiver(m)
        finally:
            maitre.charger_archive, maitre.sauver_archive = vrai_charger, vrai_sauver
        entree = sauve["entrees"][0]
        self.assertEqual(entree["style_image"], "aquarelle")
        self.assertEqual(styles.normaliser(entree["style_image"]),
                         "aquarelle")

    def test_traditionnel_option_pas_defaut(self):
        self.assertIn("traditionnel", styles.STYLES)
        self.assertNotEqual(styles.STYLE_DEFAUT, "traditionnel")


class NomFilmTest(unittest.TestCase):
    def test_nom_avec_titre_et_date(self):
        nom = rendu.nom_film("Le dialecte stétifien : mosaïque", "portrait",
                             date(2026, 12, 19))
        self.assertEqual(nom, "Le-dialecte-stétifien-mosaïque-2026-12-19-portrait.mp4")

    def test_nom_arabe(self):
        nom = rendu.nom_film("اللهجة السطايفية", "carre", date(2026, 12, 19))
        self.assertTrue(nom.startswith("اللهجة-السطايفية-2026-12-19-carre"))
        self.assertTrue(nom.endswith(".mp4"))

    def test_formats(self):
        self.assertEqual(rendu.FORMATS["carre"], (1080, 1080))
        self.assertIn("portrait", rendu.FORMATS)
        self.assertIn("paysage", rendu.FORMATS)


if __name__ == "__main__":
    unittest.main()
