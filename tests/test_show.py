"""Selection Day and the Book Specialist: voice/show.py, app/screens/talk.js, app/screens/selection.js and app/core/cartoon.js. Nothing in them may know a book by name, so most of these books don't exist."""
import json, re, subprocess
import pytest
from helpers import ROOT, calls, fake, quiet, send, web
from voice import sarvam, show

def book(i, **more): return {"id": f"my-{i}", "title": f"Unknown Book {i}", "author": "", "lang": "en-IN", "about": "", "pages": 40, "text": f"The rocket number {i} was a pressure cooker. Grandmother hid the matches in the rice. The parrot had not agreed to this.", **more}
def cast(n): return [send("show/cast", books=[book(i)]).json() for i in range(n)]

@pytest.fixture(autouse=True)
def empty(): show._cards.clear(); show._takes.clear(); sarvam._asked.clear()

def test_a_book_nobody_has_seen_becomes_somebody():
    c = send("show/cast", books=[book(1)]).json()
    assert (c["id"], c["title"], c["kind"], c["lines"]["exit"]) == ("my-1", "Unknown Book 1", "The counting uncle", "Fine, I am leaving with my pages.") and c["facts"] and "plain" not in c
    assert all(c["look"][k] in show.LOOK[k] for k in show.LOOK)
    n = len(calls("chat")); again = send("show/cast", books=[book(1, id="my-other")]).json(); assert again["kind"] == c["kind"] and again["id"] == "my-other" and len(calls("chat")) == n      # the same book is never paid for twice
    assert send("show/cast", books=[]).status_code == 422 and send("show/cast", books=[book(1), book(2)]).status_code == 422

@pytest.mark.parametrize("what", [{"habit": "says a prayer before every page"}, {"habit": "talks about her dead children"}, {"kind": "Unknown Book 7"}])
def test_no_jokes_about_gods_or_death_and_nobody_is_called_like_the_book(what):
    fake.S["say"] = what; c = send("show/cast", books=[book(7)]).json(); assert c["plain"] and c["habit"] != what.get("habit")      # then it is the mystery guest

def test_a_sad_or_rude_line_is_replaced_and_a_sad_fact_left_out():
    fake.S["say"] = {"boast": "My children died of hunger, open me.", "fact_a": "Three of the children are dead."}; c = send("show/cast", books=[book(8)]).json()
    assert not re.search("died|dead", json.dumps(c)) and c["lines"]["boast"]
    show._cards.clear(); fake.S["say"] = {}; fake.S.update(rjab0=.9, rjab1=.9); assert send("show/cast", books=[book(9)]).json()["lines"]["jab"] != "Is that all you have?"

def test_our_shelf_is_cast_already_and_nothing_sad_is_in_it():
    ours = [b["id"] for b in web.get("/api/books").json()]; fake.CALLS.clear()
    for id in ours: c = send("show/cast", books=[{"id": id, "title": "x"}]).json(); assert "plain" not in c and c["id"] == id and not show.HARM.search(json.dumps(c["lines"])) and not show.HOLY.search(json.dumps(c["lines"])), id
    assert not fake.CALLS

def test_a_long_shelf_sends_five_and_every_book_is_judged():
    assert len(send("show/rank", books=[book(i) for i in range(4)], wish="funny").json()["ids"]) == 4
    ids = send("show/rank", books=[book(i) for i in range(30)], wish="something funny").json()["ids"]; assert len(set(ids)) == 5
    asked = [q for c in calls("prism") for q in c[2].values()]; assert sum("Unknown Book" in q["instructions"] for q in asked) >= 30
    assert len(set(send("show/rank", books=[book(i) for i in range(30)], wish="").json()["ids"])) == 5 and send("show/rank", books=[book(i) for i in range(61)]).status_code == 422

@pytest.mark.parametrize("lang, letters", [("en-IN", "[A-Za-z]"), ("hi-IN", "[A-Za-z]"), ("ta-IN", "[\u0b80-\u0bff]")])
def test_a_round_in_their_language_with_a_voice_for_every_line(lang, letters):
    if lang == "ta-IN": fake.S["say"] = {"q_own": "பேருந்து தாமதம். என்ன செய்வீர்கள்?", "a_own": "எண்ணுவேன்", "b_own": "நடப்பேன்"}
    cards = cast(5); r = send("show/act", cards=cards, lang=lang, wish="funny", stage="open").json(); assert r["live"] and len(r["lines"]) >= 6 and r["ask"]["q"] and r["ask"]["a_en"]
    assert {l["id"] for l in r["lines"]} == {c["id"] for c in cards} and all(re.search(letters, l["show"]) and "speak" not in l and l["lang"] == lang for l in r["lines"]) and "speak" not in r["ask"]
    assert web.get("/api/show/voice/" + r["lines"][0]["voice"]).json()["audio"] and web.get("/api/show/voice/" + r["ask"]["voice"]).json()["audio"] and web.get("/api/show/voice/nothing").json() == {"audio": None}
    spoken = [c for c in calls("tts")] if calls("tts") else []; assert not spoken or len({str(c) for c in spoken}) > 1

def test_whoever_leaves_has_the_last_word_and_the_winner_too():
    cards = cast(5); ids = send("show/leave", cards=cards, said="I open the box", stay=3).json()["ids"]; assert len(ids) == 2
    out, left = [c for c in cards if c["id"] in ids], [c for c in cards if c["id"] not in ids]
    r = send("show/act", cards=left, out=out, stage="middle", lang="en-IN", answer="I open it").json(); assert set(ids) <= {l["id"] for l in r["lines"]}
    f = send("show/act", cards=left[:2], out=left[2:], stage="final", lang="en-IN").json(); assert f["ask"] is None
    e = send("show/act", cards=left[:1], out=left[1:2], stage="end", win=left[0]["id"], lang="en-IN").json(); assert left[0]["id"] in {l["id"] for l in e["lines"]}
    assert send("show/act", cards=left, stage="end", win="nobody").status_code == 422

def test_what_the_reader_shouts_is_in_the_next_round_and_a_harmful_line_is_not():
    cards = cast(3); fake.CALLS.clear(); send("show/act", cards=cards, lang="en-IN", said="Stop crying, all of you!"); assert any("Stop crying, all of you!" in c[3] for c in calls("chat"))
    fake.S["say"] = {"lines": [{"who": c["title"], "says_in_english": "Take a sleeping pill and read me."} for c in cards] * 3}
    r = send("show/act", cards=cards, lang="en-IN").json(); assert not r["live"] and "pill" not in json.dumps(r)      # the lines on the cards are played instead

def test_the_show_goes_on_when_sarvam_is_gone(monkeypatch):
    cards = cast(5); fake.S["down"] = True; r = send("show/act", cards=cards, lang="hi-IN", client=quiet).json(); assert not r["live"] and len(r["lines"]) == 5 and r["ask"]["q"]
    monkeypatch.setattr(sarvam, "READY", False); fake.CALLS.clear()
    assert send("show/cast", books=[book(50)]).json()["plain"] and len(send("show/rank", books=[book(i) for i in range(9)], wish="rocket").json()["ids"]) == 5 and len(send("show/leave", cards=cards, said="rocket", stay=3).json()["ids"]) == 2
    t = send("show/talk", said="something funny", books=[book(1), book(2)]).json(); assert t["next"] == "choose" and t["line"]["show"] and send("show/talk", said="You decide", books=[book(1), book(2)], decide=True).json()["book"] in ("my-1", "my-2")
    assert not fake.CALLS

def test_the_specialist_answers_in_their_language_and_stops_when_it_is_serious():
    fake.S["say"] = {"next": "pick", "book": "Unknown Book 2"}
    r = send("show/talk", said="yaar kuch mazedaar hai kya", books=[book(1), book(2)], lang="en-IN").json(); assert (r["next"], r["book"], r["line"]["lang"]) == ("choose", "my-2", "hi-IN") and r["line"]["voice"] and "speak" not in r["line"]
    r = send("show/talk", files={"audio": ("blob", b"0" * 4000, "audio/webm")}, books=[book(1), book(2)]).json(); assert r["heard"] and r["line"]["lang"] == "en-IN"
    r = send("show/talk", said="my father died in the hospital", books=[book(1), book(2)]).json(); assert r["verdict"] == "serious" and "line" not in r

def test_he_says_that_he_is_an_ai_and_never_a_person():
    books = [book(1), book(2)]; fake.S["say"] = {"next": "talk", "book": "none", "line": "I am just a human with a shop."}
    r = send("show/talk", said="are you a robot?", books=books, lang="en-IN").json(); assert any("ABOUT YOU, AND THEY ARE ASKING" in c[3] for c in calls("chat"))
    from voice.show import ABOUT_ME; assert ABOUT_ME.search("which model are you?") and not ABOUT_ME.search("a story about rain")

def test_a_yes_takes_the_book_he_has_just_named_and_a_question_does_not():
    books, before = [book(1), book(2)], ["Reader: funny", "Specialist: Unknown Book 2 is about a rocket."]; fake.S["say"] = {"line": "Good. Unknown Book 2 it is.", "line_hi": "बढ़िया, यही लीजिए.", "line_roman": "Badhiya, yahi lijiye."}
    for yes in ("ok I will read it", "haan theek hai yahi", "yes"): assert send("show/talk", said=yes, books=books, before=before, lang="en-IN").json()["book"] == "my-2", yes
    fake.S["say"] |= {"next": "pick", "book": "Unknown Book 1"}; assert send("show/talk", said="is it sad?", books=books, before=before, lang="en-IN").json()["next"] == "choose"
    assert send("show/talk", said="just pick one", books=books, lang="en-IN").json()["next"] == "pick"

def test_a_small_word_does_not_change_the_language_and_sadness_is_gentle():
    books = [book(1), book(2)]; r = send("show/talk", said="ok", books=books, before=["Reader: x", "Specialist: y"], lang="hi-IN").json(); assert r["line"]["lang"] == "hi-IN"
    fake.CALLS.clear(); fake.S["low"] = .9; send("show/talk", said="I feel lonely", books=books, lang="en-IN"); assert any("No jokes and no cheek now" in c[2] for c in calls("chat"))

def test_hello_and_the_little_words_have_voices_and_a_talk_needs_books():
    h = web.get("/api/show/hello?lang=hi-IN").json(); assert h["hello"]["en"] and len(h["hmm"]) == 3 and web.get("/api/show/voice/" + h["hmm"][0]["voice"]).json()["audio"]
    assert web.get("/api/show/hello?lang=ta-IN").json()["hello"]["lang"] == "en-IN" and send("show/talk", said="hi", books=[]).status_code == 422

def test_everybody_speaks_and_no_question_comes_twice():
    cards = [{"id": str(i), "title": f"T{i}"} for i in range(5)]; called = {c["id"]: c["title"] for c in cards}
    for _ in range(60): plan = show.beats("open", cards, called, []); assert len(plan.splitlines()) == 6 and all(re.search(rf"^\d\. {t}\b", plan, re.M) for t in called.values()), plan
    q = [f"Question: {a[0]}" for a in show.ASK[:-1]]; assert all(show.plain_question(q)["q"] == show.ASK[-1][0] for _ in range(9))
    fake.S["say"] = {}; r = send("show/act", cards=cast(3), lang="en-IN", before=["Question: The bus is late. What do you do?"]).json(); assert r["ask"]["q"] != "The bus is late. What do you do?"

def test_every_part_that_can_be_chosen_can_be_drawn():
    out = subprocess.run(["node", "--input-type=module", "-e", "import('./app/core/cartoon.js').then(m => { const all = Object.values(m.PARTS), n = Math.max(...all.map(a => a.length)), svg = Array.from({ length: n }, (_, i) => m.cartoon({ id: 'x', title: '<b>\"' + i, look: Object.fromEntries(Object.entries(m.PARTS).map(([k, v]) => [k, v[i % v.length]])) })).join(''); const twins = m.dress(Array.from({ length: 5 }, (_, i) => ({ id: 'b' + i, title: 'Same', voice: 'man', look: { colour: 'brown', head: 'turban', extra: 'moustache' } }))); console.log(JSON.stringify([m.PARTS, /undefined|NaN|<b>/.test(svg), new Set(twins.map(t => t.look.head)).size, new Set(twins.map(t => t.look.colour)).size])) })"], cwd=ROOT, capture_output=True, text=True, encoding="utf-8")
    parts, wrong, heads, colours = json.loads(out.stdout); assert {k: set(v) for k, v in parts.items()} == {k: set(v) for k, v in show.LOOK.items()} and not wrong and (heads, colours) == (5, 5)

def test_no_book_is_named_in_the_engine():
    words = [t for f in (ROOT / "shared/books").glob("*.json") for b in [json.loads(f.read_text(encoding="utf-8"))] for t in (b["id"], b["title"]) if b.get("checked")]
    for f in ("voice/show.py", "app/core/cartoon.js", "app/screens/talk.js"): text = (ROOT / f).read_text(encoding="utf-8"); assert not [w for w in words if w in text], f
