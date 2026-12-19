"""Money Press : vidéo réelle Agnes (mockée) + réglages motion graphics."""
import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from server import fleet, rendu, video_ia


def test_prompt_et_corps():
    p = video_ia.prompt_video("تاسيلي ناجر", "q", "# عنوان\nنص المقال هنا",
                              "cinematic")
    assert "تاسيلي" in p and "no text" in p and "cinematic" in p
    corps = video_ia.corps_requete(p, "portrait", 5)
    assert corps == {"model": video_ia.MODELE, "prompt": p, "mode": "text",
                     "seconds": "5", "size": "720P",
                     "aspect_ratio": "9:16", "n": 1}
    assert video_ia.normaliser_secondes(99) == 12
    assert video_ia.normaliser_secondes("x") == 5
    assert video_ia.cout_estime(5) == 0.125


class _Rep:
    def __init__(self, status, data=None, content=b"", text=""):
        self.status_code, self._data = status, data or {}
        self.content, self.text = content, text

    def json(self):
        return self._data


class _HttpMock:
    """Agnes simulé : création, progression, complétion, téléchargement."""

    def __init__(self):
        self.appels = []
        self.polls = 0

    async def post(self, url, json=None, headers=None, timeout=None):
        self.appels.append(("POST", url, json))
        assert headers["Authorization"].startswith("Bearer ")
        return _Rep(200, {"video_id": "vid-1", "status": "queued"})

    async def get(self, url, params=None, headers=None, timeout=None):
        self.appels.append(("GET", url, params))
        if "agnesapi" in url:
            self.polls += 1
            if self.polls == 1:
                return _Rep(200, {"status": "in_progress", "progress": 40})
            return _Rep(200, {"status": "completed", "progress": 100,
                              "url": "https://cdn.example/clip.mp4"})
        return _Rep(200, content=b"FAKE-MP4")


def test_generation_mockee(tmp_path):
    fleet.FLOTTE.cles = [fleet.Cle("test", "sk-fake", 30)]
    evenements = []

    async def publier(ev):
        evenements.append(ev)

    async def aucun_delai(_):
        return None

    dest = tmp_path / "video_ia.mp4"
    out = asyncio.run(video_ia.generer(
        "prompt", "paysage", 5, dest, publier, 7,
        http=_HttpMock(), dormir=aucun_delai))
    assert out.read_bytes() == b"FAKE-MP4"
    statuts = [e["statut"] for e in evenements]
    assert statuts[0] == "file" and "encours" in statuts
    assert statuts[-1] == "telechargement"


def test_reglages_motion():
    r = rendu.normaliser_reglages({"duree_scene": 99, "transition": "x",
                                   "volume": 500, "musique": 0})
    assert r["duree_scene"] == 12 and r["transition"] == "fondu"
    assert r["volume"] == 100 and r["musique"] is False
    assert rendu.normaliser_reglages(None)["watermark"] == "Money Press"
    assert rendu._duree("un deux trois", "scene",
                        {"duree_scene": 6}) == 6


def test_camera_variee():
    mouvements = [rendu.mouvement_scene(i, "alterne") for i in range(7)]
    assert len(set(mouvements)) == 7          # jamais identique deux fois
    for i in range(7):
        chaine = rendu._zoompan(i, 4.0, 1080, 1920, "alterne")
        assert "zoompan" in chaine
    assert rendu._zoompan(0, 4, 1080, 1920, "alterne") != \
        rendu._zoompan(1, 4, 1080, 1920, "alterne")


def test_cartes_intro_outro():
    manifest = [{"role": "scene", "texte": "x", "image": ""}]
    toutes = rendu._scenes_avec_cartes(manifest, "Titre",
                                       rendu.normaliser_reglages(None))
    assert [s["role"] for s in toutes] == ["intro", "scene", "outro"]
    sans = rendu._scenes_avec_cartes(
        manifest, "Titre",
        rendu.normaliser_reglages({"intro": False, "outro": False}))
    assert len(sans) == 1
