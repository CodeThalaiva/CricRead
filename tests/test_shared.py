"""The shared formats, the rules of the game, and the things that must never leak."""
import json, re, shutil, subprocess
import pytest
from helpers import ROOT, web

LINES = json.loads((ROOT / "shared/lines.json").read_text(encoding="utf-8"))
HINDI = re.compile(r"[\u0900-\u097f]")

def test_prepared_lines():
    for key, boxes in LINES["say"].items():
        assert "sports" in boxes and set(boxes) <= {"sports", "shayari"}, key
        for l in (l for ls in boxes.values() for l in ls):
            holes = [set(re.findall(r"{\w+}", l[k])) for k in ("show", "speak", "en")]
            assert set(l) == {"show", "speak", "en"} and HINDI.search(l["speak"]) and not HINDI.search(l["show"] + l["en"]) and holes[0] == holes[1] == holes[2], (key, l)
            assert len(l["show"].split()) <= 20 and not re.search(r"\{n\}[^.!?]*\b(raha|rahi|gaya|gayi|aaya|aayi)\b", l["show"]), (key, l)

def test_pages_are_served_and_the_key_is_not():
    assert "Book cricket" in web.get("/").text and web.get("/shared/lines.json").status_code == 200
    assert web.get("/core/main.js").headers["content-type"].startswith("text/javascript")          # or the browser refuses to run it
    assert all(web.get(u).status_code == 404 for u in ("/.env", "/shared/../.env", "/voice/sarvam.py", "/main.py"))

def test_no_key_is_ever_committed():
    for f in ROOT.rglob("*"):
        if f.is_file() and f.suffix in (".py", ".js", ".html", ".md", ".json", ".yaml", ".yml", ".example") and ".venv" not in f.parts and "node_modules" not in f.parts:
            assert not re.search(r"\bsk_[a-z0-9]{6,}_[A-Za-z0-9]{16,}", f.read_text(encoding="utf-8", errors="ignore")), f"{f} seems to hold a Sarvam key"

@pytest.mark.skipif(not shutil.which("node"), reason="Node isn't installed. Open /rules.html in the browser instead, it runs the same checks.")
def test_the_rules_of_the_game():
    r = subprocess.run(["node", "--input-type=module", "-e", "const m = await import(process.argv[1]); const bad = m.check(JSON.parse((await import('node:fs')).readFileSync(process.argv[2], 'utf8'))); console.log(bad.join('\\n')); process.exit(bad.length ? 1 : 0)",
                        (ROOT / "app/core/rules.check.js").as_uri(), str(ROOT / "shared/books/band-haveli.json")], capture_output=True, text=True, encoding="utf-8")
    assert r.returncode == 0, r.stdout + r.stderr
