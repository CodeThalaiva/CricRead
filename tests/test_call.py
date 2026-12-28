"""The phone call: somebody from the story phones before the book opens again. Written from finished pages only."""
import json
import pytest
from helpers import *
from voice import prompts as P, sarvam

READ = "Tara found an eleventh door. The lock turned from the inside."
NOTE = {"who": "Tara", "moment": "Tara hears the lock turn from the inside.", "secret": "Who locked the eleventh door?", "danger": "Will the lamp go out?", "wish": "no question", "mood": "scared"}
LINE = "Hello? The lock just turned from the inside! Who is there? Please come back!"
C = {"name": "Asha", "runs": 11, "page": 28, "lang": "en-IN", "box": "sports", "read": READ, "names": ["Tara"]}

@pytest.fixture
def story(monkeypatch):
    note, asked = dict(NOTE), []
    monkeypatch.setattr(sarvam, "as_json", lambda task, text, *a: dict(note) if task == P.PHONE_NOTE else (asked.append(f"{task}\n{text}"), {"line": LINE})[1])
    real = sarvam.judge; monkeypatch.setattr(sarvam, "judge", lambda state, asks: {k: .9 if k == "mine" else note.get("open", .9 if k == "secret" else .6) for k in asks} if "danger" in asks else real(state, asks))
    note["asked"] = asked; return note

def test_the_main_person_phones_with_a_voice(story):
    r = send("call", **C).json(); assert r["who"] == "Tara" and "lock" in r["line"]["show"] and r["line"]["audio"]
    prompts = story["asked"]; assert prompts and all("Tara hears the lock turn" in p and "Who locked the eleventh door?" in p and "lamp" not in p and "found an eleventh door" not in p for p in prompts), "the call is written from the checked note, not from the pages"

def test_what_is_not_on_the_pages_is_never_said(story, monkeypatch):
    fake.S["ahead"] = .9; assert send("call", **C).status_code == 503, "a line that tells more than they have read is refused"
    fake.S["ahead"] = .05; story["who"] = "Ravi"; assert send("call", **C).status_code == 503, "a name from our example is not a person in this book"
    story["who"] = "Tara"; monkeypatch.setattr(sarvam, "are_stated", lambda ideas, pages: [False]); assert send("call", **C).status_code == 503, "a moment that never happened"
    assert send("call", **{**C, "read": " "}).status_code == 422

def test_a_book_on_our_shelf_needs_no_note(story, monkeypatch):
    kept = [{"who": "तारा", "roman": "Tara", "role": "woman", "moment": "Tara finds a wet lamp.", "hook": "Who lit it?", "mood": "scared"}]
    monkeypatch.setattr(sarvam, "HOOKS", {sarvam.page_key(READ): kept}); monkeypatch.setattr(sarvam, "_note", lambda *a: 1 / 0)
    r = send("call", **{**C, "read": READ.replace(". ", ".\n\n")}).json(); assert r["who"] == "Tara" and all("Who lit it?" in p for p in story["asked"])

def test_every_kept_hook_belongs_to_a_page():
    from voice import hooks
    pages = {sarvam.page_key(hooks.pages_before(b, i)) for b in (json.loads(p.read_text(encoding="utf-8")) for p in (hooks.ROOT / "shared/books").glob("*.json")) for i in range(1, len(b["pages"]))}
    assert set(sarvam.HOOKS) <= pages, "a book's text has changed: delete its lines and run python start.py -m voice.hooks"
    for kept in sarvam.HOOKS.values():
        assert all(n["hook"].endswith("?") and n["who"] and n["roman"] and n["role"] in P.PHONE_VOICES for n in kept)

def test_a_question_that_the_pages_already_answer_is_left_out(story):
    story["open"] = .1
    assert send("call", **C).status_code == 200 and all("Who locked" not in p and "lamp" not in p for p in story["asked"]), "he still phones, with his own question"

def test_the_phone_screen():
    from browser import URL, browser
    with browser(1280, 640) as page:
        page.goto(URL + "?fake#home"); page.wait_for_function("document.body.dataset.screen === 'home'"); at = lambda s: page.wait_for_function(f"document.body.dataset.screen === '{s}'", timeout=15000)
        page.evaluate("""async () => { game.state.name = 'Asha'; game.state.lang = 'en-IN'; await game.open('band-haveli'); for (let k = 0; k < 3; k++) game.play('turn'); window.asked = [];
            game.api.call = async ctx => { asked.push(ctx.read); return { who: 'Tara', line: { show: 'Hello? The <b>lock</b> turned! Who is there? Please come back!', speak: 'x', en: '', lang: 'en-IN' } }; };
            window.verdict = v => { game.api.umpire = async () => ({ heard: 'x', lang: 'en-IN', lang_name: 'English', verdict: v }); return game.go('umpire'); }; }""")
        ask = lambda v: (page.evaluate(f"verdict('{v}')"), page.fill("#excuse", "bored"), page.keyboard.press("Enter"))
        page.evaluate("game.go('umpire')"); at("umpire"); page.click("[data-do=stay]"); at("crease"); assert page.evaluate("asked.length") == 0, "nobody phones before he has decided"
        ask("serious"); page.wait_for_selector("[data-do=close]"); page.wait_for_timeout(300); assert page.evaluate("document.body.dataset.screen") == "umpire" and page.locator("[data-do]").count() == 1, "a sad reason gets no call"; page.evaluate("asked.length = 0")
        ask("not_out"); page.wait_for_selector("[data-do=last]:visible"); page.click("[data-do=last]"); at("call"); page.wait_for_function("document.querySelector('[data-who]').textContent === 'Tara'", timeout=9000)
        assert "<b>lock</b>" in page.inner_text("[data-talk]") and page.inner_text("[data-talk] b").strip() == "Who is there?" and "runs go" in page.inner_text("[data-cost]")
        assert page.evaluate("[...document.querySelectorAll('.call button, .cost')].every(b => b.getBoundingClientRect().bottom <= innerHeight)"), "everything fits a small laptop"
        assert sarvam.page_key(page.evaluate("asked.at(-1)")) in sarvam.HOOKS, "the app and voice/hooks.py must cut the pages in the same way"
        assert page.evaluate("asked.every(t => !t.includes(game.leaf.left?.[0] || 'the next page'))"), "only pages they have finished"
        score = page.evaluate("game.inn.runs"); page.click("[data-on]"); at("crease"); assert page.evaluate("game.inn.runs") == score > 0
        ask("not_out"); page.click("[data-do=last]"); at("call"); assert page.evaluate("asked.length") == 2, "every time, also on the same page"; page.click("[data-on]"); at("crease")
        for verdict, button in (("retired_hurt", "close"), ("wrong_book", "pick"), ("retired_hurt", "more")):
            ask(verdict); page.click(f"[data-do={button}]"); at("call"); assert "runs" not in page.inner_text("[data-cost]"), "with a good reason it costs nothing"; page.click("[data-on]"); at("crease")
        page.evaluate("game.api.umpire = () => Promise.reject(new Error('no internet')); game.go('umpire')"); at("umpire"); page.fill("#excuse", "bored"); page.keyboard.press("Enter"); page.click("[data-do=leave]"); at("call"); page.click("[data-on]"); at("crease"); page.mistakes.clear()      # the app writes down that the line was gone
        page.evaluate("game.go('call', { how: 'retired_hurt' })"); at("call"); assert "runs" not in page.inner_text("[data-cost]"); page.wait_for_selector("[data-hang]:enabled"); page.click("[data-hang]"); assert page.evaluate("game.inn.runs") == score; page.click("[data-on]"); at("home")
        page.evaluate("game.api.call = () => Promise.reject(new Error('no internet')); game.go('call', { how: 'retired_out' })"); at("call"); page.wait_for_function("document.querySelector('[data-talk]').textContent.toLowerCase().includes('your book')", timeout=9000)
        page.click("[data-hang]"); page.wait_for_function("document.querySelector('[data-who]').textContent === 'You hung up.'"); i = page.evaluate("[game.inn.runs, game.inn.i]"); assert i == [0, 3], "the runs go, the page stays"; page.go_back(); at("home")
        assert not page.mistakes, page.mistakes

def test_every_book_phones_also_on_its_first_page_and_without_sarvam():
    from browser import URL, browser
    with browser(1280, 800) as page:
        page.goto(URL + "?fake#home"); page.wait_for_function("document.body.dataset.screen === 'home'"); at = lambda s: page.wait_for_function(f"document.body.dataset.screen === '{s}'", timeout=15000)
        page.evaluate("game.state.name = 'Asha'; game.state.lang = 'en-IN'; game.state.mute = true; game.api.umpire = async () => ({ heard: 'x', lang: 'en-IN', lang_name: 'English', verdict: 'retired_hurt' })")
        for book in page.evaluate("game.api.books().then(all => all.map(b => b.id))"):
            page.evaluate("async id => { await game.open(id); return game.go('umpire'); }", book); at("umpire"); page.fill("#excuse", "sleepy"); page.keyboard.press("Enter"); page.click("[data-do=close]"); at("call")
            page.wait_for_function("document.querySelector('[data-who]').textContent === 'Your book'", timeout=15000); assert page.inner_text("[data-talk]").startswith("Hello?"), book
            page.click("[data-hang]"); page.click("[data-on]"); at("home")
        assert not page.mistakes, page.mistakes

def test_an_added_book_decides_by_itself_who_phones(monkeypatch):
    """Nothing about this book is known before: a story nobody has prepared, and another person in the middle of it."""
    from books import make_book
    text = " ".join(f"Kirti counted boat {k} at the ghat and it had no owner. She wrote the number down and waited for the tide to turn again." for k in range(120)); asked = []
    def note(read, names): asked.append(read); who = "Bhanu" if "boat 60 " in read else "Kirti"; return {"who": who, "moment": f"{who} counts a boat with no owner.", "hook": "Whose boat is this?", "mood": "curious", "score": 1.8}
    monkeypatch.setattr(sarvam, "_note", note)
    parts = make_book.leaves(text); pages = list(make_book.make_pages(parts, names=lambda: ["Kirti"])); have = [i for i, p in enumerate(pages) if p.get("call")]
    assert have == [i for i in range(len(pages)) if i < 5 or i % 2], "every leaf of the first over, and then every second one"
    assert {p["call"]["who"] for p in pages if "call" in p} == {"Kirti", "Bhanu"} and all(p["call"]["role"] in P.PHONE_VOICES and p["call"]["roman"] for p in pages if "call" in p)
    assert all(make_book.words_of(parts[-1]) not in r for r in asked if r != asked[-1] and not r.endswith(make_book.words_of(parts[-1]))), "never a later leaf"
    monkeypatch.setattr(sarvam, "as_json", lambda *a, **k: {"line": LINE}); monkeypatch.setattr(sarvam, "_note", lambda *a: 1 / 0); r = send("call", **{**C, "read": make_book.words_of(pages[2]), "caller": pages[2]["call"]}).json(); assert r["who"] == "Kirti" and r["line"]["audio"], "the line is live, the caller is from the book"
    monkeypatch.undo(); monkeypatch.setattr(sarvam, "casting", lambda *a: 1 / 0); assert all("call" not in p for p in make_book.make_pages(parts[:3])), "a caller that fails never stops a book"

def test_a_caller_never_makes_up_a_page_number(story, monkeypatch):
    global LINE
    real = LINE; LINE = "Hello? The lock just turned! Who is there? I am waiting on page 23."
    try: assert send("call", **C).status_code == 503
    finally: LINE = real

def test_everybody_in_an_added_book_keeps_their_voice(monkeypatch):
    cast = {}; one = {"who": "Mini", "moment": "Mini hides a coin.", "hook": "Who saw me?", "mood": "scared"}
    first = sarvam._caller(one, READ, cast); monkeypatch.setattr(sarvam, "client", None); assert sarvam._caller({**one, "hook": "Where do I hide it?"}, READ, cast)["role"] == first["role"]
