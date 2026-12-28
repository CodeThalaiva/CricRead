import pytest
import helpers
from helpers import fake
from voice import routes, sarvam

@pytest.fixture(autouse=True)
def fresh(tmp_path, monkeypatch):
    fake.CALLS.clear()
    fake.S.clear(); fake.S.update(heard="I have other projects to judge", english="I have other projects to judge", lang="en-IN", ahead=.05, rude=.02, say={}, broken=False, down=False, deaf_to="", sure=None, status=["running", "completed"])
    routes.recent.clear(); sarvam._spent.update(day="", chars=0); sarvam.translate.cache_clear()
    monkeypatch.setattr(sarvam, "CACHE", tmp_path); monkeypatch.setattr(sarvam, "RECORDED", tmp_path / "none")
