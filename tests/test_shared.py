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

def test_what_only_a_real_browser_shows():
    """A slow sound, F12 at the toss, a book that starts in the middle, and a reader whose internet is gone for minutes."""
    from browser import URL, browser
    with browser(1280, 640) as page:
        page.clock.install(); page.goto(URL + "?fake#home"); page.wait_for_function("document.body.dataset.screen === 'home'")
        assert page.evaluate("game.mic.ok") is False, "the stand-in can't hear, so nobody should talk to it"
        page.evaluate("""() => { window.played = []; const start = AudioBufferSourceNode.prototype.start, get = fetch; let let_go; window.arrive = new Promise(r => { let_go = r; }); window.deliver = let_go;
            AudioBufferSourceNode.prototype.start = function () { played.push("sound"); return start.call(this); };
            window.fetch = async (url, ...more) => { if (String(url).includes("roar")) await arrive; return get(url, ...more); };
            game.sound.start(); game.sound.play("roar"); game.sound.hush(); deliver(); }""")
        page.evaluate("async () => { await arrive; await game.sound.play('roar'); }"); assert page.evaluate("played.length") == 1, "a sound that came late was heard while they were reading"

        page.evaluate("game.go('toss')"); page.wait_for_selector(".skip"); page.keyboard.press("F8"); page.keyboard.press("Tab"); assert not page.is_visible("#who"), "a key that belongs to the browser skipped the toss"
        page.keyboard.press("ArrowRight"); assert page.is_visible("#who")

        page.evaluate("async () => { await game.open('band-haveli'); game.go('crease'); }"); page.wait_for_selector(".note"); assert "twelve years after the fire" in page.inner_text(".note")
        page.keyboard.press("n"); assert page.is_visible(".note"); page.evaluate("game.play('turn'); game.go('crease')"); page.wait_for_selector(".crease"); page.wait_for_function("game.leaf.page === 24"); assert not page.query_selector(".note")

        page.evaluate("""async () => { const book = await game.api.book("super-over"), first = { ...book, id: "my-1", more: true }; window.asked = [];
            game.api.uploadStatus = async (id, have) => { asked.push(have); if (asked.length < 12) throw new Error("no internet");
                return { status: "ready", note: "", pages_found: 12, leaves_ready: 6, leaves_total: 6, book: { ...first, more: false, pages: [first.pages[4], { ...first.pages[0], page: 12 }] } }; };
            game.api.forgetUpload = () => {}; await game.mybooks.put(first); await game.open("my-1"); while (game.leaf) game.play(game.rules.isWicketBall(game.leaf.page) ? "badLight" : "turn"); game.go("crease"); }""")
        page.wait_for_selector("text=still being prepared")
        for _ in range(14): page.clock.run_for(15000)
        page.wait_for_selector("[data-turn]", timeout=5000); assert page.evaluate("[game.leaf.page, game.book.pages.length, game.book.more, asked.every(n => n === 4)]") == [12, 6, False, True]
        assert not page.mistakes, page.mistakes
