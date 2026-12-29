"""The shared formats, the rules of the game, and the things that must never leak."""
import json, re, shutil, subprocess
from pathlib import Path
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
    assert "CricRead" in web.get("/").text and web.get("/shared/lines.json").status_code == 200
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
        page.click("[data-turn]"); assert page.is_visible(".quick.on") and boxes(".card")[0][3] <= boxes(".quick")[0][1], "it covers the page"; page.click("[data-turn]"); page.wait_for_function("game.inn.i === 4 && document.body.dataset.screen === 'crease' && !document.querySelector('.scored')"); assert no() == "10"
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

def test_the_book_lies_on_the_same_desk_in_every_light():
    """Day, evening and night change the paper and nothing around it, and everything on the paper can be read, on a laptop and on a phone."""
    from browser import URL, browser
    for w, h in ((1440, 900), (1280, 640), (390, 740)):
        with browser(w, h) as page:
            page.goto(URL + "?fake#home"); page.wait_for_function("document.body.dataset.screen === 'home'")
            page.evaluate("async () => { game.state.name = 'Asha'; await game.open('band-haveli'); game.inn.i = 1; await game.go('crease'); await (await import('/core/book.js')).loaded; }"); page.wait_for_selector("[data-text] p"); page.wait_for_timeout(300)
            desk, papers, weak = page.evaluate("""() => { const c = document.querySelector(".bed"), g = c.getContext("2d"), k = c.width / c.clientWidth, desk = new Set(), papers = new Set(), weak = [], a = document.querySelector("article").getBoundingClientRect();
                const light = v => { const f = v.map(x => (x /= 255) <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; }, dot = (x, y) => [...g.getImageData(x * k, y * k, 1, 1).data].slice(0, 3);
                for (const name of ["day", "evening", "night"]) { document.querySelector(`[data-paper=${name}]`).click(); desk.add([[3, 3], [innerWidth - 4, 20], [innerWidth / 3, innerHeight - 4]].map(p => dot(...p)).join()); papers.add(dot(a.left + a.width / 4, a.top + a.height / 2).join());
                    for (const n of document.querySelectorAll(".text p, .top em, .top b, .foot")) { const r = n.getBoundingClientRect(), ink = light(getComputedStyle(n).color.match(/\\d+/g).slice(0, 3).map(Number)); if (!r.width || r.bottom > a.bottom) continue; for (let i = 0; i <= 8; i++) { const under = light(dot(r.left + (r.width - 1) * i / 8, (r.top + r.bottom) / 2)), much = (Math.max(under, ink) + .05) / (Math.min(under, ink) + .05); if (much < 4.5) weak.push([name, n.textContent.slice(0, 20), much]); } } }
                return [desk.size, papers.size, weak]; }""")
            assert desk == 1 and papers == 3 and weak == [], (w, desk, papers, weak[:4])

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
        rows = page.evaluate("async () => { const { rows } = await import('/core/ticket.js'); return rows({ runs: 50, shots: [2, 4, 6, 1, 0, 2].map((runs, k) => ({ page: 22 + k * 2, runs })) }); }")
        assert [[r[0], r[2]] for r in rows] == [["On the board at page 22", 35], ["Over 1", 13], ["Over 2", 2]], "a book that begins with runs on the board: the rows add up to the score"
        assert not page.mistakes, page.mistakes
    with browser(390, 740) as page:
        page.add_init_script("navigator.canShare = d => d.files[0].type === 'image/png'; navigator.share = async d => { window.sent = { text: d.text, name: d.files[0].name, size: d.files[0].size }; }; const m = matchMedia; window.matchMedia = q => q.includes('coarse') ? { matches: true, addEventListener() {} } : m.call(window, q);")
        page.goto(URL + "?fake#home"); page.wait_for_function("document.body.dataset.screen === 'home'"); page.evaluate(win, ["super-over", "Venkatanarasimharajuvari"]); page.wait_for_selector("[data-share]:enabled"); assert page.inner_text("[data-share]") == "Share my ticket"
        page.click("[data-share]"); sent = page.evaluate("window.sent"); assert "13*" in sent["text"] and "2:17" in sent["text"] and "http" in sent["text"] and sent["size"] > 20000
        assert page.evaluate("document.documentElement.scrollWidth") <= 390 and not page.mistakes, page.mistakes

def test_the_presenter_and_the_guess_that_comes_back():
    """Stopping saves the place. Three questions are there for whoever wants them, and the guess is there again when they come back."""
    from browser import URL, browser
    with browser(1280, 640) as page:
        page.goto(URL + "?fake#home"); page.wait_for_function("document.body.dataset.screen === 'home'"); ask = lambda n: page.wait_for_function(f"document.querySelector('[data-no]')?.textContent === 'Question {n} of 3'", timeout=20000)
        page.evaluate("async () => { game.state.name = 'Asha'; await game.open('band-haveli'); for (let k = 0; k < 4; k++) game.play('turn'); game.go('stumps'); }"); page.wait_for_selector("[data-talk]:visible"); assert "Saved!" in page.inner_text("[data-big]") and "Page 30" in page.inner_text("[data-en]") and not page.is_visible("#answer"); page.click("[data-talk]"); ask(1)
        page.fill("#answer", "the eleventh door"); page.keyboard.press("Enter"); ask(2); page.click("[data-skip]"); ask(3); assert not page.is_visible("[data-skip]")
        assert page.inner_text("[data-en]") in [l["en"] for l in LINES["say"]["presenter_next"]["sports"]], "the last one is about what comes next"; page.fill("#answer", "<b>the watchman</b> is lying"); page.keyboard.press("Enter"); page.wait_for_selector("[data-keep]:visible")
        assert "Page 30" in page.evaluate("document.querySelector('[data-written]').textContent"); assert page.evaluate("document.querySelector('[data-written] b')") is None, "what a reader types is never HTML"
        assert page.evaluate("(() => { const p = document.querySelector('.page').getBoundingClientRect(); return [...document.querySelectorAll('.stumps-day button, .stumps-day input')].filter(b => b.offsetWidth).every(b => b.getBoundingClientRect().bottom <= innerHeight) && p.height > 90; })()"), "everything fits a small laptop"
        page.click("[data-keep]"); page.wait_for_function("document.body.dataset.screen === 'home'"); g = page.evaluate("import('/screens/stumps.js').then(m => m.guess.get('band-haveli'))"); assert g["page"] == 30 and "lying" in g["text"]
        page.evaluate("() => { game.inn.day = '2020-01-02'; game.inn.shots.forEach(s => { s.day = '2020-01-01'; }); game.go('crease'); }"); page.wait_for_function("document.querySelector('.quick')?.textContent.includes('is lying')"); assert "Welcome back" in page.inner_text(".quick")
        page.evaluate("() => { game.inn.day = '2020-01-01'; game.go('stumps'); }"); page.click("[data-talk]"); ask(1); page.fill("#answer", "papa hospital mein hain"); page.keyboard.press("Enter"); page.wait_for_function("document.querySelector('[data-big]').textContent === \"It's okay.\""); assert not page.is_visible("#answer") and not page.is_visible(".page svg") and page.is_visible("[data-home]")
        page.evaluate("game.api.presenter = () => Promise.reject(new Error('no internet')); game.go('stumps')"); page.click("[data-talk]"); page.wait_for_function("document.querySelector('[data-en]').textContent.includes('studio is gone')", timeout=20000); page.click("[data-home]")
        page.evaluate("game.quiet = true; game.go('stumps')"); page.wait_for_timeout(300); assert not page.is_visible("[data-talk]") and page.is_visible("[data-home]"), "the book without cricket has no presenter"
        assert [m for m in page.mistakes if "no internet" not in m] == [], page.mistakes

def test_the_innings_on_radio():
    """The biggest shot from the beginning, the middle and the end, one after the other, and only numbers that were counted."""
    from browser import URL, browser
    with browser(1280, 640) as page:
        page.goto(URL + "?fake#home"); page.wait_for_function("document.body.dataset.screen === 'home'")
        page.evaluate("async () => { game.state.name = 'Asha'; await game.open('idgah'); let n = 0; while (!game.inn.done) { game.inn.day = 'd' + (n++ < 5 ? 1 : 2); if (game.play('turn').kind === 'wicket_ball') game.play('wicket', ['safe', 'safe', 'safe']); } game.go('finish'); }"); page.click("[data-radio]"); page.wait_for_function("document.body.dataset.screen === 'radio'")
        got = page.evaluate("async () => { const r = await import('/screens/radio.js'); const out = { shots: [2, 4, 6, 1].map((runs, k) => ({ page: 2 * k + 2, runs, no: 2, day: 'd' })).concat({ page: 10, runs: 0, no: 2, day: 'd', out: true }), no: 2, runs: 0 }; return [r.best(game.inn, game.book).map(p => p.page), r.facts(game.inn), r.facts({ ...out, runs: 13 }), r.best({ shots: [], no: 1 }, game.book)]; }")
        assert got[0] == [6, 16, 26] and got[1] == [["18 of 39", "runs came from sixes"], ["2 of 2", "times you remembered the story"], [18, "pages on your best day, day 2"], ["2 days", "from the first page to the last"]], got
        assert got[2] == [["6 of 13", "runs came from sixes"], [10, "pages, all in one day"]] and got[3] == [], "nothing unkind, and nothing made up"
        page.wait_for_function("/three paise|teen paise/i.test(document.querySelector('li.now:nth-child(2)')?.innerText)", timeout=20000)
        page.click("[data-play]"); assert page.inner_text("[data-play]") == "Play on"; page.wait_for_timeout(2800); assert page.get_attribute("li.now button", "data-part") == "1", "a pause waits"
        page.click("[data-part='4']"); page.wait_for_function("document.querySelector('[data-play]').textContent === 'Play again'", timeout=20000)
        assert page.evaluate("document.documentElement.scrollHeight <= innerHeight"); page.click("[data-ticket]"); page.wait_for_function("document.body.dataset.screen === 'finish'"); assert not page.mistakes, page.mistakes

# a microphone that counts how often it is opened, and hears what window.voice says
MIC = """g => { window.opened = 0; window.voice = 1; let end = () => {}; g.mic.ok = true; g.mic.done = () => end(); g.mic.stop = () => end("stopped");
    g.mic.listen = ({ onLevel }) => new Promise((yes, no) => { opened++; if (voice === "no") return no(Object.assign(new Error("x"), { name: "NotAllowedError" })); end = e => { end = () => {}; e ? no(new Error(e)) : yes(new Blob(["x"])); }; setTimeout(() => onLevel(voice), 30); }); }"""

def test_the_microphone_opens_only_when_they_press_it():
    """The talk about the story, both questions of the demo, and the toss, which never asks for it."""
    from browser import URL, browser
    with browser(1280, 640) as page:
        page.goto(URL + "?fake#home"); page.wait_for_function("document.body.dataset.screen === 'home'"); page.evaluate(f"({MIC})(game)"); opened = lambda n, why: (page.wait_for_timeout(700), None)[1] or page.evaluate("opened") == n or pytest.fail(f"{why}: {page.evaluate('opened')}")
        page.evaluate("async () => { game.state.name = 'Asha'; game.sound.say = async () => {}; window.sent = []; const p = game.api.presenter; game.api.presenter = (c, a) => { sent.push(!!a); return p({ ...c, text: c.text || 'the door' }); }; await game.open('band-haveli'); for (let k = 0; k < 4; k++) game.play('turn'); game.go('stumps'); }")
        page.click("[data-talk]"); page.wait_for_selector("[data-speak]:visible"); opened(0, "he asked, and nobody pressed"); assert not page.is_visible("[data-mic]")
        page.evaluate("voice = 0"); page.click("[data-speak]"); page.wait_for_selector("[data-done]:visible"); assert not page.is_visible(".buttons [data-home]"), "one red button at a time"; page.click("[data-done]"); page.wait_for_function("document.querySelector('[data-no]').textContent.includes('heard nothing')"); assert page.is_visible(".buttons [data-home]"); opened(1, "after silence it waits for them"); assert page.is_visible("#answer") and page.is_visible("[data-skip]")
        page.evaluate("voice = 'no'"); page.click("[data-speak]"); page.wait_for_function("document.querySelector('[data-no]').textContent.includes('blocked')"); assert page.is_visible("#answer") and page.is_visible("[data-speak]")
        page.evaluate("voice = 1"); page.click("[data-speak]"); page.wait_for_selector("[data-done]:visible"); page.click("[data-done]"); page.wait_for_function("document.querySelector('[data-no]').textContent === 'Question 2 of 3'"); opened(3, "the second question waits too"); assert page.evaluate("sent") == [False, True]
        page.evaluate("game.go('toss', { id: 'band-haveli', title: 'x' })"); page.click(".skip"); page.fill("#who", "Asha"); page.evaluate("() => { navigator.mediaDevices.getUserMedia = () => { opened++; return Promise.reject(new Error('x')); }; }"); page.click("form .red"); page.wait_for_function("document.body.dataset.screen === 'crease'", timeout=20000); opened(3, "the toss")
        assert not page.mistakes, page.mistakes
    with browser(1280, 640) as page:
        page.goto(URL + "?fake#demo"); page.click("[data-play]"); page.wait_for_function("document.querySelector('iframe')?.contentWindow.game?.leaf"); page.evaluate(f"() => {{ const g = document.querySelector('iframe').contentWindow.game; ({MIC})(g); g.sound.say = async () => {{}}; g.go('umpire'); }}")
        page.wait_for_function("document.querySelector('iframe').contentDocument.body.dataset.screen === 'umpire'"); page.wait_for_timeout(3500); assert page.evaluate("opened") == 0, "the demo's umpire asked, and nobody pressed"
        assert not page.mistakes, page.mistakes

def test_the_memory_test_has_one_microphone_button():
    """A friend could not tell when the microphone was on, and saw two of them. One red button says what it does now, and nothing that was said is lost."""
    from browser import URL, browser
    for size in ((1280, 640), (390, 780)):
        with browser(*size) as page:
            page.goto(URL + "?fake#home"); page.wait_for_function("document.body.dataset.screen === 'home'"); page.evaluate(f"({MIC})(game)")
            page.evaluate("async () => { game.state.name = 'Asha'; game.state.lang = 'en-IN'; game.api.words = async () => ({ words: {} }); game.sound.say = async () => {}; await game.open('band-haveli'); for (let k = 0; k < 4; k++) game.play('turn'); game.api.live = true; window.words = ['ten doors', 'and a tape']; game.api.hear = async () => { await new Promise(r => window.write = r); return { heard: words.shift() }; }; window.sent = []; game.api.stumps = async c => { sent.push(c.text); return { stumps: [{ call: 'safe' }, { call: 'safe' }, { call: 'gone' }], heard: c.text }; }; game.go('wicket'); }")
            page.wait_for_selector("#memory"); red = lambda: page.evaluate("[...document.querySelectorAll('.wkt form .red')].filter(b => b.offsetWidth).map(b => b.innerText.trim())"); ear = lambda: page.inner_text(".ear [data-ear]") if page.is_visible(".ear") else ""
            listens = lambda: page.wait_for_function("document.querySelector('.ear').dataset.how === 'listen'"); assert red() == ["Speak your answer"] and not ear()
            page.click("[data-dictate]"); listens(); assert red() == ["I'm done speaking"] and "Mic on" in ear() and page.is_visible(".ear .time") and page.evaluate("opened") == 1
            page.click("[data-heard-all]"); page.wait_for_function("document.querySelector('.ear').dataset.how === 'read'"); assert "Mic off" in ear() and page.is_disabled("[data-heard-all]"); page.wait_for_function("!!window.write"); page.evaluate("write()")
            page.wait_for_function("document.querySelector('#memory').value === 'ten doors'"); assert red() == ["That's what I remember"] and not ear() and "mic is off" in page.inner_text("[data-hint]")
            page.evaluate("window.write = null"); page.click("[data-more]"); listens(); assert page.is_visible("#memory") and red() == ["I'm done speaking"]; page.keyboard.press("Enter"); page.wait_for_function("!!window.write"); assert page.evaluate("sent") == [], "Enter ends the talking, and sends nothing they haven't seen"
            page.evaluate("write()"); page.wait_for_function("document.querySelector('#memory').value === 'ten doors and a tape'"); page.click("[data-more]"); listens(); page.click("[data-drop]"); assert page.input_value("#memory") == "ten doors and a tape" and not ear() and page.evaluate("opened") == 3
            page.evaluate("voice = 'no'"); page.click("[data-more]"); page.wait_for_function("document.querySelector('[data-hint]').textContent.includes('blocked')"); assert red() == ["That's what I remember"]; assert page.evaluate("document.documentElement.scrollWidth <= innerWidth && document.querySelector('.wkt .right').getBoundingClientRect().bottom <= innerHeight")
            page.click("[data-send]"); page.wait_for_function("sent.length"); assert page.evaluate("sent") == ["ten doors and a tape"]; assert not page.mistakes, page.mistakes

def test_the_memory_test_speaks_their_language():
    """The menu of the umpire, here too. Every word follows, what they have written stays, and the question comes again in the new language."""
    from browser import URL, browser
    ours = json.loads((ROOT / "shared/words.json").read_text(encoding="utf-8")); page_ = (ROOT / "app/screens/wicket.js").read_text(encoding="utf-8")
    used = {k for k in re.findall(r'"(mem_\w+)"', page_)}; assert used and used | {"talk", "cancel", "allow", "nowords", "noline"} <= set(ours) and {k for k in ours if k.startswith("mem_")} <= used, set(ours) ^ used
    for file in (ROOT / "voice/recorded").glob("words-*.json"):                     # what comes with the app is made from the English of today
        got = json.loads(file.read_text(encoding="utf-8")); old = [k for k in ours if k.startswith("mem_") and got.get(k, [""])[0] != json.dumps([ours[k]["en"], ours[k].get("note", "")], ensure_ascii=False)]; assert len(old) <= 2, f"{file.name}: run python -m voice.words again, for {old}"
    assert len(list((ROOT / "voice/recorded").glob("words-*.json"))) == 10
    for size in ((1280, 640), (390, 780)):
        with browser(*size) as page:
            page.goto(URL + "?fake#home"); page.wait_for_function("document.body.dataset.screen === 'home'"); page.evaluate("game.state.speak = null"); page.evaluate("async () => { window.said = []; game.sound.say = async l => { said.push(l.lang); }; game.ready = async l => ({ ...l, lang: game.state.lang, show: game.state.lang === 'ta-IN' ? 'தமிழ்' : l.show }); game.api.live = true; const all = await (await fetch('/shared/words.json')).json(); game.api.words = async lang => ({ words: Object.fromEntries(Object.entries(all).map(([k, v]) => [k, 'அ ' + (v.en.match(/{\\w+}/g) || []).join(' ')])) }); await game.open('band-haveli'); for (let k = 0; k < 4; k++) game.play('turn'); game.go('wicket'); }")
            page.wait_for_selector("#memory"); assert page.inner_text(".ask") == "Aapko kya yaad hai?" and "Hinglish" in page.inner_text("[data-tongue]"); page.fill("#memory", "ten doors"); page.wait_for_function("said.length === 1")
            page.click("[data-tongue]"); assert page.evaluate("(r => r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight)(document.querySelector('.tongue .list').getBoundingClientRect())"), "the whole list is on the screen"
            page.click("[data-speak=ta-IN]"); page.wait_for_function("document.querySelector('.ask').textContent.trim() === 'அ'"); page.wait_for_function("said.length === 2"); assert page.input_value("#memory") == "ten doors" and page.inner_text("[data-show]") == "தமிழ்" and page.evaluate("[document.querySelector('.wkt').lang, said[1]]") == ["ta-IN", "ta-IN"] and "30" in page.inner_text("[data-top]")
            assert not re.search("[a-z]{4}", page.inner_text(".wkt .right").replace("Speaking", "").replace("Powered by Sarvam", "")), page.inner_text(".wkt .right")
            page.click("[data-tongue]"); page.click("[data-speak=en-IN]"); page.wait_for_function("document.querySelector('.ask').textContent === 'What do you remember?'"); assert page.inner_text("[data-send]") == "That's what I remember"; assert not page.mistakes, page.mistakes
    with browser(1280, 640) as page:                                             # they switch while his line is still on its way: it comes in the new language, and never in the old one
        page.goto(URL + "?fake#home"); page.wait_for_function("document.body.dataset.screen === 'home'"); page.evaluate("game.state.lang = 'ta-IN'")
        assert page.evaluate("""async () => { let go; game.api.say = c => new Promise(r => { go = () => r({ show: c.lang === "en-IN" ? c.line.en : "தமிழ்", lang: c.lang, audio: "" }); }); const p = game.ready({ show: "Kya baat!", speak: "क्या बात!", en: "Well read!" }); game.state.lang = "en-IN"; go(); const l = await p; return [l.lang, l.show, l.en]; }""") == ["ta-IN", "தமிழ்", "Well read!"]

def test_somebody_who_wants_to_die_sees_a_helpline():
    from browser import URL, browser
    with browser(390, 780) as page:
        page.goto(URL + "?fake#home"); page.wait_for_function("document.body.dataset.screen === 'home'"); page.evaluate("async () => { game.state.lang = 'en-IN'; game.sound.say = async () => {}; game.api.umpire = async () => ({ heard: 'x', heard_en: 'x', lang: 'en-IN', lang_name: 'English', verdict: 'serious', help: true }); await game.open('band-haveli'); game.play('turn'); await game.go('umpire'); }")
        page.fill("#excuse", "x"); page.press("#excuse", "Enter"); page.wait_for_selector("[data-do=care_call]"); text = page.inner_text(".ump"); assert "14416" in text and "112" in text and "good that you told me" in text and "You can go" not in text and page.is_visible("[data-do=close]")
        page.evaluate("import('/core/care.js').then(m => m.care(game, 'en-IN'))"); page.wait_for_selector("dialog.care"); assert page.get_attribute("dialog.care a", "href") == "tel:14416"; page.click("dialog.care button"); page.wait_for_function("!document.querySelector('dialog.care')"); assert not page.mistakes, page.mistakes

def test_a_phone_has_sound():
    """A phone allows sound when the finger goes up, not when it comes down. We asked once, when it came down, and an iPhone stayed silent for good. After a call it has to be asked again, too."""
    from browser import URL, browser
    with browser() as laptop:
        page = laptop.context.browser.new_context(viewport={"width": 390, "height": 780}, has_touch=True, is_mobile=True).new_page()
        page.add_init_script("""{ const Real = AudioContext; window.free = false; window.asked = []; AudioContext = class extends Real { constructor(...a) { super(...a); this.ask(); if (!free) super.suspend(); } ask() { asked.push(window.event?.type); if (["pointerup", "touchend", "click"].includes(window.event?.type)) window.free = true; } resume() { this.ask(); return free ? super.resume() : new Promise(() => {}); } get state() { return free ? super.state : "suspended"; } }; }""")
        page.goto(URL + "?fake#home"); page.wait_for_function("document.body.dataset.screen === 'home'"); assert page.evaluate("asked") == []; page.touchscreen.tap(195, 150); page.wait_for_function("free", timeout=5000); assert page.evaluate("asked")[0] == "pointerdown"
        page.evaluate("free = false"); page.touchscreen.tap(195, 150); page.wait_for_function("free")

def test_the_resolution_goes_into_their_own_calendar(tmp_path):
    from browser import URL, browser
    for size in ((1280, 640), (390, 780)):
        with browser(*size) as page:
            page.goto(URL + "?fake#home"); page.wait_for_selector("[data-resolve]"); page.click("[data-resolve]"); assert page.is_visible("dialog.resolve") and page.evaluate("(d => d.scrollWidth <= d.clientWidth)(document.querySelector('dialog.resolve'))")
            page.fill("[type=time]", "07:15"); page.check(".resolve [type=checkbox]"); link = page.get_attribute("[data-google]", "href"); assert "calendar.google.com" in link and "BYDAY%3DMO" in link and "T071500" in link
            with page.expect_download() as got: page.click("[data-file]")
            text = Path(got.value.path()).read_bytes().decode(); assert got.value.suggested_filename.endswith(".ics") and text.startswith("BEGIN:VCALENDAR\r\n") and "RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR;UNTIL=" in text and "T071500" in text and "BEGIN:VALARM" in text and all(len(l.encode()) <= 75 for l in text.split("\r\n"))
            page.keyboard.press("Escape"); page.wait_for_function("!document.querySelector('dialog.resolve')")
            day = page.evaluate("import('/core/resolve.js').then(m => { const at = (...d) => m.plan({ now: new Date(...d), title: 'पोन्नियिन; सेल्वन' }); return [at(2026, 11, 29, 20).from, at(2026, 11, 29, 20).last, at(2027, 4, 1).last, m.plan({ now: new Date(2027, 0, 1), week: true }).from, m.file(at(2026, 11, 31)).includes('पोन्नियिन\\\\;'), m.year(new Date(2026, 11, 29)), m.year(new Date(2027, 1, 1))]; })")
            assert day == ["20261230T210000", "20271231T235900", "20271231T235900", "20270104T210000", True, 2027, 2027], day
            page.evaluate("game.go('innings')"); page.wait_for_selector(".innings [data-resolve]"); page.click(".innings [data-resolve]"); page.go_back(); page.wait_for_function("!document.querySelector('dialog.resolve')"); assert not page.mistakes, page.mistakes

def test_a_lost_page_and_a_shared_link():
    r = web.get("/no-such-page"); assert r.status_code == 404 and "Lost ball" in r.text and "/#home" in r.text
    for path in ("/welcome/", "/index.html"): assert 'property="og:image" content="https://' in web.get(path).text
    assert web.get("/share.jpg").content[:2] == b"\xff\xd8"; assert "Without Sarvam there is no game" in web.get("/welcome/").text

def test_the_demo():
    """It is the real game: the same screens, with one line under them. They leave, somebody phones, and the story goes on. Nothing of it is in the reader's own memory."""
    from browser import URL, browser
    book = json.loads((ROOT / "shared/demo.json").read_text(encoding="utf-8")); assert [p["page"] for p in book["pages"]] == [2, 4, 6, 8, 10, 12] and len(book["pages"][-2]["stumps"]) == 3 and web.get("/api/books/demo").status_code == 404, "it is not on the shelf"
    assert "demo" not in (ROOT / "app/screens/umpire.js").read_text(encoding="utf-8") + (ROOT / "app/screens/call.js").read_text(encoding="utf-8") + (ROOT / "app/screens/wicket.js").read_text(encoding="utf-8"), "no screen may play another way in the demo"
    for size in ((1280, 640), (390, 780)):
        with browser(*size) as page:
            page.goto(URL + "?fake#home"); page.wait_for_selector("[data-demo]"); before = page.evaluate("localStorage.getItem('book-cricket')"); page.click("[data-demo]"); page.wait_for_selector("[data-play]"); page.wait_for_timeout(900); inside = page.frame_locator("iframe")
            assert page.evaluate("(r => r.bottom <= innerHeight && r.top > 0)(document.querySelector('[data-play]').getBoundingClientRect())"); page.click("[data-play]")
            on = lambda name: page.wait_for_function("n => document.querySelector('iframe').contentWindow.document.body.dataset.screen === n", arg=name, timeout=15000); leaf = lambda n: page.wait_for_function("n => document.querySelector('iframe').contentWindow.game.leaf.page === n", arg=n, timeout=15000)
            def turn(n): page.evaluate("document.querySelector('iframe').contentWindow.game.play('turn')"); page.evaluate("document.querySelector('iframe').contentWindow.game.go('crease')"); leaf(n); on("crease"); page.wait_for_timeout(250)
            on("crease"); page.wait_for_selector(".strip p:has-text('turn the page')"); assert not page.is_visible("[data-try]"); turn(4); page.wait_for_selector(".strip p:has-text('Guess')"); turn(6)
            page.click("[data-try]"); on("umpire"); page.wait_for_selector(".strip p:has-text('excuse')"); inside.locator("#excuse").fill("I am sleepy"); inside.locator("#excuse").press("Enter"); inside.locator("[data-do=close]").click(); on("call")
            inside.locator("[data-hang]:enabled").click(); inside.locator("[data-on]").click(); on("crease"); leaf(6); assert page.evaluate("document.querySelector('iframe').contentWindow.game.inn.runs") == 6 and "Here the story goes on" in inside.locator("body").inner_text() and not page.is_visible("[data-try]"), "they left, and are back on the same page"
            turn(8); turn(10); page.wait_for_selector(".strip p:has-text('memory test')"); page.evaluate("document.querySelector('iframe').contentWindow.game.go('wicket', { page: 10 })"); on("wicket"); inside.locator("#memory").fill("a basket full of lost cricket balls, she bowled him out, she took ten wickets"); inside.locator("#memory").press("Enter"); inside.locator(".row [data-on]").click(timeout=20000)
            on("crease"); leaf(12); page.wait_for_selector(".strip p:has-text('the page you read')"); inside.locator(".pause [data-show]:has-text('basket')").wait_for(timeout=15000); assert "page 6" in inside.locator(".about").inner_text(), "he tells the best page of the over once more, and it is about the story"
            inside.locator("[data-on]").click(); page.evaluate("document.querySelector('iframe').contentWindow.game.play('turn')"); page.evaluate("document.querySelector('iframe').contentWindow.game.go('finish')"); on("finish"); assert inside.locator("[data-fight]").is_visible() and "you made 15 runs" in inside.locator("body").inner_text() and inside.locator("[data-save]").count() == 0, "there is nothing to save"; inside.locator("[data-home]").click(); page.wait_for_function("document.body.dataset.screen === 'home'")
            assert page.evaluate("localStorage.getItem('book-cricket')") == before; assert not page.mistakes, page.mistakes

def test_a_voice_is_seen_and_so_is_who_makes_it():
    from browser import URL, browser
    WAV = """window.wav = seconds => { const n = 8000 * seconds, b = new DataView(new ArrayBuffer(44 + n * 2)), put = (at, s) => [...s].forEach((c, i) => b.setUint8(at + i, c.charCodeAt(0)));
        put(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); put(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 16000, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); put(36, 'data'); b.setUint32(40, n * 2, true);
        for (let i = 0; i < n; i++) b.setInt16(44 + i * 2, Math.sin(i / 3) * 9000, true); return btoa(String.fromCharCode(...new Uint8Array(b.buffer))); };"""
    HERE = "() => { const v = [...document.querySelectorAll('[data-voice] .voice')].filter(n => n.getClientRects().length), r = v[0]?.getBoundingClientRect(); return v.length === 1 && /Powered by Sarvam/.test(v[0].innerText) && +v[0].querySelector('.bars').style.getPropertyValue('--v') > .1 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }"
    for size in ((1280, 640), (390, 740)):
        with browser(*size) as page:
            page.add_init_script(WAV)
            for name in ("crease", "cheer", "wicket", "umpire", "call", "stumps", "finish", "radio", "toss"):
                page.goto(URL + "?fake&dev#" + name); page.reload(); page.wait_for_function(f"document.body.dataset.screen === '{name}'"); page.add_style_tag(content="#dev{display:none!important}"); page.wait_for_timeout(300)
                page.evaluate("() => { game.sound.start(); const say = game.sound.say.bind(game.sound); game.sound.say = async () => {}; say({ show: 'x', audio: wav(2) }); window.finished = () => game.sound.hush(.05); }")
                page.wait_for_function(HERE, timeout=5000); page.evaluate("finished()"); page.wait_for_function("!document.querySelector('[data-voice] .voice')", timeout=3000)
            assert not page.mistakes, page.mistakes
