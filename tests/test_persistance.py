"""Persistance après mise à jour : prénom + clés + archive reconnus au
lancement, sans rien redemander. Simule un profil semé dans l'ancien
emplacement stable (~/STARTRECK) lu par le nouveau code."""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from server import fleet, memoire  # noqa: E402


def _semer_profil(tmp_path, monkeypatch):
    dossier = tmp_path / "STARTRECK"
    dossier.mkdir()
    (dossier / "cles.json").write_text(
        json.dumps({"cles": ["aria|30|sk-test-persistance"]}),
        encoding="utf-8")
    (dossier / "memoire_algerienne.json").write_text(
        json.dumps({"prenom": "Aria", "valeurs": memoire.VALEURS,
                    "observations": [], "mis_a_jour": "2026-12-19"},
                   ensure_ascii=False), encoding="utf-8")
    monkeypatch.setattr(memoire, "DOSSIER", dossier)
    monkeypatch.setattr(memoire, "FICHIER",
                        dossier / "memoire_algerienne.json")
    monkeypatch.setattr(fleet.Path, "home", staticmethod(lambda: tmp_path))
    return dossier


def test_prenom_reconnu_apres_mise_a_jour(tmp_path, monkeypatch):
    _semer_profil(tmp_path, monkeypatch)
    assert memoire.charger()["prenom"] == "Aria"


def test_cles_reconnues_apres_mise_a_jour(tmp_path, monkeypatch):
    _semer_profil(tmp_path, monkeypatch)
    flotte = fleet.Flotte()
    assert flotte.charger() == 1
    assert flotte.cles[0].api_key == "sk-test-persistance"


def test_sauvegarde_cles_hors_dossier_code(tmp_path, monkeypatch):
    _semer_profil(tmp_path, monkeypatch)
    chemin = fleet.Flotte._chemin_sauvegarde()
    assert chemin == tmp_path / "STARTRECK" / "cles.json"
