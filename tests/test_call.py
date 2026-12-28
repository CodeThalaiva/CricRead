"""The phone call: somebody from the story phones before the book opens again. Written from finished pages only."""
import json
from types import SimpleNamespace
import pytest
from helpers import *
from voice import sarvam

READ = "Tara found an eleventh door. The lock turned from the inside."
NOTE = {"who": "Tara", "moment": "Tara hears the lock turn from the inside.", "detail": "It is the eleventh door.", "mood": "scared"}
LINE = "SPEAK: Hello? The lock just turned from the inside! Who is there? Please come back!\nSHOW: Hello? The lock just turned from the inside! Who is there? Please come back!\nEN: Hello? The lock just turned from the inside! Who is there? Please come back!"
C = {"name": "Asha", "runs": 11, "page": 28, "lang": "en-IN", "box": "sports", "read": READ, "names": ["Tara"]}

@pytest.fixture
def story(monkeypatch):
    note = dict(NOTE); monkeypatch.setattr(sarvam, "as_json", lambda *a: dict(note)); fake.S["line"] = LINE; return note

def test_the_main_person_phones_with_a_voice(story):
    r = send("call", **C).json(); assert r["who"] == "Tara" and "lock" in r["line"]["show"] and r["line"]["audio"]
    prompts = [c[2] for c in calls("chat")]; assert prompts and all("Tara hears the lock turn" in p and "found an eleventh door" not in p for p in prompts), "the call is written from the checked note, not from the pages"

def test_what_is_not_on_the_pages_is_never_said(story, monkeypatch):
    fake.S["ahead"] = .9; assert send("call", **C).status_code == 503, "a line that tells more than they have read is refused"
    fake.S["ahead"] = .05; story["who"] = "Ravi"; assert send("call", **C).status_code == 503, "a name from our example is not a person in this book"
    story["who"] = "Tara"; monkeypatch.setattr(sarvam, "are_stated", lambda ideas, pages: [False, True]); assert send("call", **C).status_code == 503, "a moment that never happened"
    assert send("call", **{**C, "read": " "}).status_code == 422

def test_the_phone_screen():
    from browser import URL, browser
    with browser(1280, 640) as page:
        page.goto(URL + "?fake#home"); page.wait_for_function("document.body.dataset.screen === 'home'"); at = lambda s: page.wait_for_function(f"document.body.dataset.screen === '{s}'", timeout=15000)
        page.evaluate("""async () => { game.state.name = 'Asha'; game.state.lang = 'en-IN'; await game.open('band-haveli'); for (let k = 0; k < 3; k++) game.play('turn'); window.asked = [];
            game.api.call = async ctx => { asked.push(ctx.read); return { who: 'Tara', line: { show: 'Hello? The <b>lock</b> turned! Who is there? Please come back!', speak: 'x', en: '', lang: 'en-IN' } }; };
            window.verdict = v => { game.api.umpire = async () => ({ heard: 'x', lang: 'en-IN', lang_name: 'English', verdict: v }); return game.go('umpire'); }; }""")
        ask = lambda v: (page.evaluate(f"verdict('{v}')"), page.fill("#excuse", "bored"), page.keyboard.press("Enter"))
        page.evaluate("game.go('umpire')"); at("umpire"); page.click("[data-do=stay]"); at("crease"); assert page.evaluate("asked.length") == 0, "nobody phones before he has decided"
        ask("serious"); page.wait_for_selector("[data-do=close]"); assert page.evaluate("asked.length") == 0, "a sad reason gets no call"
        ask("not_out"); page.wait_for_selector("[data-do=last]:visible"); page.click("[data-do=last]"); at("call"); page.wait_for_function("document.querySelector('[data-who]').textContent === 'Tara'", timeout=9000)
        assert "<b>lock</b>" in page.inner_text("[data-talk]") and page.inner_text("[data-talk] b").strip() == "Who is there?" and "runs go" in page.inner_text("[data-cost]")
        assert page.evaluate("[...document.querySelectorAll('.call button, .cost')].every(b => b.getBoundingClientRect().bottom <= innerHeight)"), "everything fits a small laptop"
        assert page.evaluate("asked.every(t => !t.includes(game.leaf.left?.[0] || 'the next page'))"), "only pages they have finished"
        score = page.evaluate("game.inn.runs"); page.click("[data-on]"); at("crease"); assert page.evaluate("game.inn.runs") == score > 0
        ask("not_out"); page.click("[data-do=last]"); at("crease"); assert page.evaluate("asked.length") == 1, "once for each page is enough"
        page.evaluate("game.go('call', { how: 'retired_hurt' })"); at("call"); assert "runs" not in page.inner_text("[data-cost]"); page.wait_for_selector("[data-hang]:enabled"); page.click("[data-hang]"); assert page.evaluate("game.inn.runs") == score; page.click("[data-on]"); at("home")
        page.evaluate("game.api.call = () => Promise.reject(new Error('no internet')); game.go('call', { how: 'retired_out' })"); at("call"); page.wait_for_function("document.querySelector('[data-talk]').textContent.includes('your book')", timeout=9000)
        page.click("[data-hang]"); page.wait_for_function("document.querySelector('[data-who]').textContent === 'You hung up.'"); i = page.evaluate("[game.inn.runs, game.inn.i]"); assert i == [0, 3], "the runs go, the page stays"; page.go_back(); at("home")
        assert not page.mistakes, page.mistakes
