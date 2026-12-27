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

def test_the_reading_page_on_a_phone():
    """Both pages are one long page there, with small margins, and the question has a page of its own after them."""
    from browser import URL, browser
    with browser(390, 740) as page:
        page.goto(URL + "?fake#home"); page.wait_for_function("document.body.dataset.screen === 'home'")
        page.evaluate("async () => { game.state.name = 'Asha'; await game.open('super-over'); for (let k = 0; k < 3; k++) game.play('turn'); game.go('crease'); }"); page.wait_for_selector("[data-text] p"); page.wait_for_timeout(300)
        boxes = lambda s: page.eval_on_selector_all(s, "all => all.map(n => n.getBoundingClientRect()).filter(r => r.width).map(r => [r.left, r.top, r.right, r.bottom])")
        no = lambda: page.inner_text(".top .no").strip(); words = page.evaluate("document.querySelector('[data-text]').textContent.replace(/\\s/g, '') === game.rules.textOf(game.leaf).replace(/\\s/g, '')"); assert words, "both pages, and every word of them"
        lines = page.evaluate("(() => { const a = document.querySelector('article').getBoundingClientRect(), t = document.querySelector('[data-text]'); return (a.bottom - t.getBoundingClientRect().top) / parseFloat(getComputedStyle(t).lineHeight); })()"); assert lines > 23 and boxes("[data-text]")[0][2] - boxes("[data-text]")[0][0] > 335, "a phone should show as much as it can"
        buttons = boxes(".crease footer button"); assert len(buttons) == 4 and all(b[0] >= 0 and b[2] <= 390 and b[3] <= 740 for b in buttons), "a button is outside the screen"
        page.evaluate("document.querySelector('article').scrollTop = 1e6"); (_, _, _, foot), = boxes("article"); said = page.inner_text(".after"); assert boxes(".after")[0][3] < foot and "This page gives you 1 run\n" in said and "Page 8 ends in 8" in said and "ball" not in said, "plain words, and all of them can be reached"
        page.click("[data-turn]"); assert not page.is_visible("article") and page.inner_text(".card .q") == "Who is ringing the bell?", "the question has a page of its own"
        right, wrong = boxes(".card [data-prize] i"); assert wrong[1] >= right[3] - 1 and right[3] - right[1] < 30, "right on one line, wrong on the line below it"
        page.click(".card [data-pick='1']"); assert "You guessed" in page.inner_text(".card [data-prize]") and page.evaluate("game.inn.guess[10]") == 1
        page.click("[data-back]"); assert page.is_visible("article") and no() == "8"
        page.click("[data-back]"); assert no() == "6" and page.is_visible("text=Already read"); page.click("[data-turn]"); assert no() == "8"
        page.click("[data-aa]"); buttons = boxes(".crease footer button"); assert len(buttons) == 16 and not any(a[0] < b[2] - 1 and b[0] < a[2] - 1 and a[1] < b[3] - 1 and b[1] < a[3] - 1 for k, a in enumerate(buttons) for b in buttons[k + 1:]), "two buttons on top of each other"
        line = boxes("[data-text] p")[0]; page.evaluate("getSelection().selectAllChildren(document.querySelector('[data-text] p'))"); page.click(".middle .help"); page.wait_for_selector(".middle .note"); assert boxes("[data-text] p")[0] == line, "the text jumped"
        page.click("[data-turn]"); assert page.is_visible(".card")
        page.click("[data-turn]"); assert page.is_visible(".quick.on") and boxes(".card")[0][3] <= boxes(".quick")[0][1], "it covers the page"; page.click("[data-turn]"); page.wait_for_function("document.body.dataset.screen === 'cheer'")
        assert not page.mistakes, page.mistakes

def test_a_phone_held_sideways():
    """There is little height, so the pages scroll. The last line and the answer box must be within reach."""
    from browser import URL, browser
    with browser(844, 390) as page:
        page.goto(URL + "?fake#home"); page.wait_for_function("document.body.dataset.screen === 'home'")
        page.evaluate("async () => { game.state.name = 'Asha'; await game.open('band-haveli'); game.go('crease'); }"); page.wait_for_selector("[data-text] p"); page.evaluate("document.querySelector('article').scrollTop = 1e6")
        assert page.evaluate("[...document.querySelectorAll('[data-text] p')].at(-1).getBoundingClientRect().bottom < document.querySelector('.crease footer').getBoundingClientRect().top")
        page.evaluate("async () => { for (let k = 0; k < 4; k++) game.play('turn'); game.go('wicket'); }"); page.wait_for_selector("#memory")
        assert page.evaluate("document.querySelector('.ask').getBoundingClientRect().top >= document.querySelector('.wkt header').getBoundingClientRect().bottom && document.documentElement.scrollHeight >= document.querySelector('[data-blank]').getBoundingClientRect().bottom")
        assert not page.mistakes, page.mistakes

def test_the_reading_page_is_a_book():
    """Whatever letters and spacing somebody picks, no page of any book may lose a line. And the guide moves only when they move it."""
    from browser import URL, browser
    with browser(1280, 640) as page:
        page.goto(URL + "?fake#home"); page.wait_for_function("document.body.dataset.screen === 'home'")
        page.evaluate("async () => { game.state.name = 'Asha'; await game.open('super-over'); game.go('crease'); }"); page.wait_for_selector("[data-text] p"); page.click("[data-aa]")
        page.click("[data-guide]"); at = lambda: page.evaluate("document.querySelector('.guide').getBoundingClientRect().top"); first = at(); page.clock.install(); page.clock.run_for(5000); assert at() == first; page.keyboard.press("ArrowDown"); assert at() > first
        page.keyboard.press("g"); assert not page.query_selector(".guide")
        lost = """async a => { const [id, face, air] = a; Object.assign(game.state, { face, air }); await game.open(id); const out = []; for (let i = 0; i < game.book.pages.length; i++) { game.inn.i = i; await game.go("crease"); await document.fonts.ready; await new Promise(r => requestAnimationFrame(r));
            for (const n of document.querySelectorAll("[data-text]")) if (n.scrollHeight > n.clientHeight + 1 || n.scrollWidth > n.clientWidth + 1) out.push(id + " " + i); } return out; }"""
        for book in ("band-haveli", "idgah", "ponniyin-selvan", "indulekha"):
            for face, air in (("book", "normal"), ("plain", "airy"), ("book", "snug")): assert page.evaluate(lost, [book, face, air]) == [], (book, face, air)
        assert not page.mistakes, page.mistakes

def test_the_line_guide_on_the_first_page_of_a_phone():
    """A title, a note and a big letter stand above and beside the first line there."""
    from browser import URL, browser
    with browser(390, 664) as page:
        page.goto(URL + "?fake#home"); page.wait_for_function("document.body.dataset.screen === 'home'"); page.evaluate("async () => { game.state.name = 'Asha'; game.state.guide = true; await game.open('band-haveli'); game.go('crease'); }"); page.wait_for_selector(".guide"); page.wait_for_timeout(300)
        for face in ("book", "clear"):
            page.evaluate("f => document.querySelector(`[data-face=${f}]`).click()", face); page.wait_for_timeout(300)
            assert page.evaluate("(() => { const g = document.querySelector('.guide').getBoundingClientRect(), r = document.createRange(), p = document.querySelector('[data-text] p').firstChild; r.setStart(p, 6); r.setEnd(p, 9); const w = r.getBoundingClientRect(); return g.top <= w.top && g.bottom >= w.bottom; })()"), face

def test_the_text_size_on_a_phone():
    from browser import URL, browser
    with browser(390, 664) as page:
        page.goto(URL + "?fake#home"); page.wait_for_function("document.body.dataset.screen === 'home'"); page.evaluate("async () => { game.state.name = 'Asha'; await game.open('band-haveli'); game.go('crease'); }"); page.wait_for_selector("[data-text] p"); page.wait_for_timeout(300); page.click("[data-aa]")
        size = lambda: page.evaluate("getComputedStyle(document.querySelector('[data-text] p')).fontSize"); seen = [size()]
        while page.is_enabled("[data-size='-1']"): page.click("[data-size='-1']"); seen.append(size())
        assert seen == ["16px", "14px", "12px", "10px"]

def test_every_guess_can_be_read_whole():
    """The question, what they get for it and the two answers stand in the bar under the book, on a small laptop. A phone has a card for it."""
    from browser import URL, browser
    for w, h in ((1280, 640),):
        with browser(w, h) as page:
            page.goto(URL + "?fake#home"); page.wait_for_function("document.body.dataset.screen === 'home'")
            bad = page.evaluate("""async ids => { const out = []; let seen = 0; game.state.name = "Asha"; for (const id of ids) { await game.open(id); for (let i = 0; i < game.book.pages.length; i++) { if (!game.book.pages[i].next?.ask) continue; seen++; game.inn.i = i; await game.go("crease");
                const f = document.querySelector(".crease footer").getBoundingClientRect(), b = document.querySelector("article").getBoundingClientRect(); for (const n of document.querySelectorAll(".told, .told *, footer [data-pick]")) { const r = n.getBoundingClientRect(); if (r.top < b.bottom + 15 || r.bottom > f.bottom || n.scrollHeight > n.clientHeight + 2 && n.tagName !== "SMALL") out.push(id + " " + i + " " + n.textContent.slice(0, 60)); } } } return [seen, out]; }""", [f.stem for f in (ROOT / "shared/books").glob("*.json")])
            assert bad[0] > 3 and bad[1] == [], bad

def test_the_ticket_can_be_shared_and_saved():
    """The picture is made in the browser. A phone opens its own share menu, a laptop saves a file, and a long name or a long book still fits."""
    import io, struct
    from browser import URL, browser
    size = lambda png: struct.unpack(">II", png[16:24])
    win = "async ([id, name]) => { game.state.name = name; await game.open(id); while (!game.inn.done) if (game.play('turn').kind === 'wicket_ball') game.play('wicket', ['safe', 'safe', 'safe']); game.go('finish'); }"
    with browser(1280, 640) as page:
        page.goto(URL + "?fake#home"); page.wait_for_function("document.body.dataset.screen === 'home'"); page.evaluate(win, ["idgah", "Asha"]); page.wait_for_selector("[data-share]:enabled")
        assert page.inner_text("[data-share]") == "Save my ticket" and "39 not out" in page.get_attribute(".card canvas", "aria-label")
        with page.expect_download() as got: page.click("[data-share]")
        assert got.value.suggested_filename.endswith(".png") and size(open(got.value.path(), "rb").read(24)) == (1080, 1350) and "Saved" in page.inner_text("[data-share]")
        rows = page.evaluate("async () => { const { rows } = await import('/core/ticket.js'); return [rows(game.inn), rows({ shots: Array.from({ length: 40 }, (_, k) => ({ page: k * 2 + 2, runs: [2, 4, 6, 1, 0][k % 5] })) })]; }")
        assert [r[0] for r in rows[0]] == ["Over 1", "Over 2", "Over 3"] and [r[2] for r in rows[0]] == [13, 13, 13] and [[r[0], r[2]] for r in rows[1]] == [["Fours", 8], ["Sixes", 8], ["Wicket balls survived", 8]]
        assert not page.mistakes, page.mistakes
    with browser(390, 740) as page:
        page.add_init_script("navigator.canShare = d => d.files[0].type === 'image/png'; navigator.share = async d => { window.sent = { text: d.text, name: d.files[0].name, size: d.files[0].size }; }; const m = matchMedia; window.matchMedia = q => q.includes('coarse') ? { matches: true, addEventListener() {} } : m.call(window, q);")
        page.goto(URL + "?fake#home"); page.wait_for_function("document.body.dataset.screen === 'home'"); page.evaluate(win, ["super-over", "Venkatanarasimharajuvari"]); page.wait_for_selector("[data-share]:enabled"); assert page.inner_text("[data-share]") == "Share my ticket"
        page.click("[data-share]"); sent = page.evaluate("window.sent"); assert "13*" in sent["text"] and "2:17" in sent["text"] and "http" in sent["text"] and sent["size"] > 20000
        assert page.evaluate("document.documentElement.scrollWidth") <= 390 and not page.mistakes, page.mistakes
