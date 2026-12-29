"""Selection Day and the Book Specialist: voice/show.py, app/screens/talk.js, app/screens/selection.js and app/core/cartoon.js. Nothing in them may know a book by name, so most of these books don't exist."""
import json, re, subprocess, time
import pytest
from helpers import ROOT, calls, fake, quiet, send, web
from voice import debate, sarvam, show

def book(i, **more): return {"id": f"my-{i}", "title": f"Unknown Book {i}", "author": "", "lang": "en-IN", "about": "", "pages": 40, "text": f"The rocket number {i} was a pressure cooker. Grandmother hid the matches in the rice. The parrot had not agreed to this.", **more}
N = {"open": 6, "middle": 7, "final": 5, "end": 3}
def cast(n): return [send("show/cast", books=[book(i)]).json() for i in range(n)]

@pytest.fixture(autouse=True)
def empty(): show._cards.clear(); show._takes.clear(); sarvam._asked.clear()

def test_a_book_nobody_has_seen_becomes_somebody():
    c = send("show/cast", books=[book(1)]).json()
    assert (c["id"], c["title"], c["kind"], c["lines"]["exit"]) == ("my-1", "Unknown Book 1", "The counting uncle", "Fine, I am leaving with my pages.") and "plain" not in c and c["seal"] and c["pages"] == 40
    assert c["pitch"] == "A girl builds rockets at home." and c["weak"] == "a slow start" and len(c["tales"]) == 8 and c["facts"] == ["A girl uses a pressure cooker as a rocket.", "The grandmother hides the matches in the rice.", "A parrot is put on board without being asked.", "The neighbour finds a rocket in his bathtub."]
    assert all(c["look"][k] in show.LOOK[k] for k in show.LOOK)
    n = len(calls("chat")); again = send("show/cast", books=[book(1, id="my-other")]).json(); assert again["kind"] == c["kind"] and again["id"] == "my-other" and len(calls("chat")) == n      # the same book is never paid for twice
    assert send("show/cast", books=[]).status_code == 422 and send("show/cast", books=[book(1), book(2)]).status_code == 422

@pytest.mark.parametrize("what", [{"habit": "says a prayer before every page"}, {"habit": "talks about her dead children"}, {"kind": "Unknown Book 7"}])
def test_no_jokes_about_gods_or_death_and_nobody_is_called_like_the_book(what):
    fake.S["say"] = what; c = send("show/cast", books=[book(7)]).json(); assert c["plain"] and c["habit"] != what.get("habit")      # then it is the mystery guest

def test_a_sad_or_rude_line_is_replaced_and_a_sad_moment_left_out():
    fake.S["say"] = {"boast": "My children died of hunger, open me.", "thing_1": "Three of the children are dead and buried.", "thing_2": "He hides from everybody on the roof."}; c = send("show/cast", books=[book(8)]).json()
    assert not re.search("died|dead|buried", json.dumps(c)) and c["lines"]["boast"] and len(c["tales"]) == 6, "nobody knows who 'he' is"
    show._cards.clear(); fake.S["say"] = {}; fake.S.update(jab=.9); assert send("show/cast", books=[book(9)]).json()["lines"]["jab"] != "Is that all you have?"

def test_our_shelf_is_cast_already_and_nothing_sad_is_in_it():
    ours = [b["id"] for b in web.get("/api/books").json()]; fake.CALLS.clear()
    for id in ours: c = send("show/cast", books=[{"id": id, "title": "x"}]).json(); assert "plain" not in c and c["id"] == id and not show.HARM.search(json.dumps(c["lines"])) and not show.HOLY.search(json.dumps(c["lines"])) and len(c["tales"]) >= 4 and not any(show.HARM.search(t["en"]) or show.HOLY.search(t["en"]) or debate.ALONE.match(t["en"]) for t in c["tales"]) and c["pitch"] and c["weak"], id
    assert not fake.CALLS

def test_a_long_shelf_sends_five_and_every_book_is_judged():
    assert len(send("show/rank", books=[book(i) for i in range(4)], wish="funny").json()["ids"]) == 4
    ids = send("show/rank", books=[book(i) for i in range(30)], wish="something funny").json()["ids"]; assert len(set(ids)) == 5
    asked = [q for c in calls("prism") for q in c[2].values()]; assert sum("Unknown Book" in q["instructions"] for q in asked) >= 30
    assert len(set(send("show/rank", books=[book(i) for i in range(30)], wish="").json()["ids"])) == 5 and send("show/rank", books=[book(i) for i in range(61)]).status_code == 422

@pytest.mark.parametrize("lang, letters", [("en-IN", "[A-Za-z]"), ("hi-IN", "[A-Za-z]"), ("ta-IN", "[\u0b80-\u0bff]")])
def test_a_round_in_their_language_with_a_voice_for_every_line(lang, letters):
    cards = cast(5); r = send("show/act", cards=cards, lang=lang, wish="funny", stage="open").json(); assert r["live"] and len(r["lines"]) == N["open"]
    assert {l["id"] for l in r["lines"]} == {c["id"] for c in cards} and all(re.search(letters, l["show"]) and not {"speak", "say", "parts"} & set(l) and l["lang"] == lang and l["mood"] in debate.MOOD and bool(l["en"]) == (lang != "en-IN") for l in r["lines"])
    assert web.get("/api/show/voice/" + r["lines"][0]["voice"]).json()["audio"] and web.get("/api/show/voice/nothing").json() == {"audio": None}
    q = send("show/ask", cards=cards, lang=lang, wish="funny", before=["T: hello"]).json(); assert q["q_en"] == "The bus is late. What do you do?" and all((q[k] == q[k + "_en"]) == (lang == "en-IN") for k in ("sum", "q", "a", "b")) and q["a"] and "speak" not in q and sorted(q["for"]["a"] + q["for"]["b"]) == sorted(c["id"] for c in cards) and len(q["for"]["a"]) == 3 and web.get("/api/show/voice/" + q["voice"]).json()["audio"]

def test_a_round_that_may_never_be_played_is_not_recorded():
    cards = cast(3); r = send("show/act", cards=cards, lang="en-IN", fewer=1).json()["lines"]; time.sleep(.6)
    assert not callable(show._takes[r[0]["voice"]]) and all(callable(show._takes[l["voice"]]) for l in r[1:]); assert web.get("/api/show/voice/" + r[2]["voice"]).json()["audio"] and not callable(show._takes[r[2]["voice"]])

def test_the_plan_gives_everybody_a_reason_and_nobody_tells_a_thing_twice():
    cards = cast(5); tales = {c["id"]: c["tales"][i:] for i, c in enumerate(cards)}; plan = debate.steps("open", cards, [], tales, "", "")
    assert len(plan) == N["open"] and {x["id"] for x in plan} == {c["id"] for c in cards} and sum(bool(x["tale"]) for x in plan) >= 4 and "a slow start" in plan[1]["does"] and sum(x["cuts"] for x in plan) == 1
    assert [x["id"] for x in debate.steps("middle", cards[:3], cards[3:], tales, "", "")][:3] == ["host", cards[3]["id"], cards[4]["id"]], "first the reason, then the last words"
    assert debate.steps("final", cards[:2], [], tales, "", "")[0]["id"] == "host" and debate.steps("end", cards[:1], cards[1:2], tales, cards[0]["id"], "")[-1]["id"] == "host"
    fresh = debate.ready(cards[:1], "", {cards[0]["tales"][0]["en"]}); assert cards[0]["tales"][0] not in fresh[cards[0]["id"]]
    long = {**cards[1], "pages": 176}; assert "176 pages long" in debate.steps("open", [long, *cards[2:]], [], tales, "", "")[1]["does"]

@pytest.mark.parametrize("lang, goes, won", [("en-IN", "So Unknown Book 3 and Unknown Book 4... sorry, that's you out.", "So it is Unknown Book 0. Page one is waiting for you."), ("hi-IN", "Toh Unknown Book 3 aur Unknown Book 4... sorry, aapko jaana padega.", "Toh pakka, Unknown Book 0! Page one aapka intezaar kar raha hai.")])
def test_who_goes_and_who_has_won_is_never_left_to_a_model(lang, goes, won):
    cards = cast(5); fake.S["say"] = {"line_": "Word{i} says Unknown Book 1 must go, and nobody else."}      # a model that throws out the wrong one
    r = send("show/act", cards=cards[:3], out=cards[3:], stage="middle", lang=lang).json()["lines"][0]; assert r["id"] == "host" and r["show"].endswith(goes) and "Unknown Book 1" not in r["show"]
    assert send("show/act", cards=cards[:1], out=cards[1:2], stage="end", win="my-0", lang=lang).json()["lines"][-1]["show"].endswith(won)
    left = send("show/act", cards=cards[:2], out=cards[2:3], stage="final", lang="en-IN").json()["lines"][0]["show"]; assert "Only Unknown Book 0 and Unknown Book 1 are left" in left or "Only Unknown Book 1 and Unknown Book 0 are left" in left

def test_a_wrong_number_of_pages_is_never_said():
    cards = [{"id": "a", "pages": 12}, {"id": "b", "pages": 176}]; ok = lambda s: debate.right(s, "a", cards)
    assert ok("I have twelve pages.") and ok("But you have 176 pages!") and ok("On the last page nobody knows.") and not ok("I have sixteen pages.") and not ok("I have 176 pages.") and debate.number("twenty-six") == 26 and debate.number("many") is None

def test_whoever_leaves_has_the_last_word_and_the_winner_too():
    cards = cast(5); ids = send("show/leave", cards=cards, said="I open the box", stay=3).json()["ids"]; assert len(ids) == 2
    assert set(send("show/leave", cards=cards, said="x", stay=3, side=[c["id"] for c in cards[:3]]).json()["ids"]) == {c["id"] for c in cards[3:]}, "their answer stands up for these"
    out, left = [c for c in cards if c["id"] in ids], [c for c in cards if c["id"] not in ids]
    r = send("show/act", cards=left, out=out, stage="middle", lang="en-IN", answer="I open it").json(); assert r["lines"][0]["id"] == "host" and r["lines"][1]["id"] in ids, "the other one may go without a word"
    e = send("show/act", cards=left[:1], out=left[1:2], stage="end", win=left[0]["id"], lang="en-IN").json(); assert [l["id"] for l in e["lines"]] == [left[0]["id"], left[1]["id"], "host"]
    assert send("show/act", cards=left, stage="end", win="nobody").status_code == 422

def test_nobody_can_write_on_a_card_and_have_it_spoken_with_our_key():
    c = cast(1)[0]; assert send("show/intro", cards=[c], lang="hi-IN").json()["line"]["voice"]
    for wrong in ({**c, "lines": {**c["lines"], "exit": "Buy my shoes!"}}, {**c, "tales": [{"en": "Buy my shoes!"}]}, {**c, "title": "Shoes"}, {k: v for k, v in c.items() if k != "seal"}): assert send("show/act", cards=[wrong]).status_code == 409
    assert send("show/intro", cards=[{**c, "look": {"head": "cap"}, "told": 3}]).status_code == 200, "a new hat is only a drawing"

def test_what_the_reader_shouts_is_in_the_next_round_and_a_harmful_line_is_not():
    cards = cast(3); fake.CALLS.clear(); send("show/act", cards=cards, lang="en-IN", said="Stop crying, all of you!"); assert any("Stop crying, all of you!" in c[3] for c in calls("chat"))
    fake.S["say"] = {"line_": "Word{i} says take a sleeping pill and read me."}; r = send("show/act", cards=cards, lang="en-IN").json(); assert "pill" not in json.dumps(r) and r["lines"]

LANGS = [l for l in sarvam.LANGS]
@pytest.mark.parametrize("lang", LANGS)
def test_the_host_has_every_line_in_every_language(lang):
    h, en = sarvam.HOSTS[lang], sarvam.HOSTS["en-IN"]; two = lambda v: v if isinstance(v, list) else [v, v]
    for key in ("hello", "hmm1", "hmm2", "hmm3", "intro1", "intro2", "books", "out1", "out2", "left", "both", "won", "switch", "who", "skip", "do", "scare", "laugh", "ten", "any"):
        for text in two(h[key]): assert sorted(re.findall(r"{\w}", text)) == sorted(re.findall(r"{\w}", en[key])) and text.strip(), (lang, key)
        assert sarvam.readable(re.sub(r"{\w}", "", two(h[key])[1]), lang), (lang, key)
    assert len(h["numbers"]) == 4 and show.ours(lang, "books", n="5")["speak"].count("{") == 0 and (lang == "en-IN" or show.ours(lang, "switch")["en"] == f"Sure! {sarvam.lang_name(lang)} from now on.")
    r = web.get(f"/api/show/hello?lang={lang}").json(); assert r["hello"]["lang"] == lang and len(r["hmm"]) == 3 and len(r["wishes"]) == 4 and {"turn", "who", "skip"} <= set(r) and web.get("/api/show/voice/" + r["turn"]["voice"]).json()["audio"]
    cast_ = [{"id": f"b{i}", "voice": v} for i, v in enumerate(["man", "man", "woman", "man", "boy"])]; who = show.voices(cast_, lang); assert len(set(who.values())) == 5 and show.specialist(lang) not in who.values(), "five people, and the host is another one"
    if lang not in ("hi-IN", "en-IN"): how, slow, mean, pairs = debate.spoken_in(lang); assert h["you"][0] in how and len(slow) == 3 and mean and pairs.count("->") == 4 and all(.85 <= v <= 1.15 for v in h["speed"].values())

def judge(monkeypatch, **sure): monkeypatch.setattr(sarvam, "judge", lambda state, asks: {k: sure.get(k.replace("-", "_"), .9) for k in asks})
@pytest.mark.parametrize("said, sure, want", [("Can you switch the language to Gujarati? I'm not able to understand that much", dict(gu_IN=.9, more=.1), ("gu-IN", True)), ("Speak Marathi, and I want to laugh", dict(mr_IN=.8, more=.9), ("mr-IN", False)), ("I want a Tamil book", dict(ta_IN=.1, more=.9), ("", False)), ("தமிழ்ல பேசுங்க", dict(ta_IN=.9, more=.1), ("ta-IN", True)), ("I open the door", {}, ("", False)), ("I don't understand Hindi, talk in Bangla", dict(hi_IN=.1, bn_IN=.9, more=.1), ("bn-IN", True))])
def test_they_can_ask_for_another_language(monkeypatch, said, sure, want): judge(monkeypatch, **sure); assert show.asked_language(said) == want

def test_the_answer_comes_in_the_language_they_talk_in(monkeypatch):
    judge(monkeypatch, gu_IN=.9, more=.1); go = lambda heard, lang, now, asked="", before=True: tuple(show.go_on_in({"heard": heard, "heard_en": "", "lang": lang}, now, asked, before).values())
    assert go("मुझे कुछ मज़ेदार पढ़ना है", "hi-IN", "ta-IN") == ("hi-IN", "", False) and go("ok", "en-IN", "ta-IN") == ("ta-IN", "", False), "an ok changes nothing"
    assert go("please switch to Gujarati", "en-IN", "hi-IN") == ("gu-IN", "en-IN", True) and go("I want something funny now", "en-IN", "gu-IN", "en-IN") == ("gu-IN", "en-IN", False), "they asked for Gujarati in English, so English doesn't pull it back"
    assert go("मुझे कुछ मज़ेदार पढ़ना है", "hi-IN", "gu-IN", "en-IN") == ("hi-IN", "", False), "but another one does"
    r = send("show/heard", said="please switch to Gujarati", lang="hi-IN").json(); assert (r["lang"], r["only"]) == ("gu-IN", True); assert send("show/heard", lang="hi-IN").status_code == 422

def test_a_round_goes_on_in_another_language_and_nobody_can_send_a_text_of_their_own():
    cards = cast(5); r = send("show/act", cards=cards[:3], out=cards[3:], stage="middle", lang="hi-IN").json()["lines"]; assert not {"reason", "fact", "say"} & set(r[0])
    more = send("show/again", cards=cards[:3], out=cards[3:], lang="ta-IN", tickets=[l["voice"] for l in r]).json()["lines"]
    assert [l["id"] for l in more] == [l["id"] for l in r] and all(l["lang"] == "ta-IN" and re.search("[\u0b80-\u0bff]", l["show"]) for l in more) and [l["tale"] for l in more] == [l["tale"] for l in r] and [l["mood"] for l in more] == [l["mood"] for l in r]
    assert more[0]["show"].endswith(show.ours("ta-IN", "out2", a=cards[3]["title"], b=cards[4]["title"])["show"]) or more[0]["show"].endswith(show.ours("ta-IN", "out2", a=cards[4]["title"], b=cards[3]["title"])["show"]), "who goes is still our own sentence"
    back = send("show/again", cards=cards[:3], out=cards[3:], lang="en-IN", tickets=[more[1]["voice"]]).json()["lines"][0]; assert back["lang"] == "en-IN" and back["en"] == "" and not re.search("[\u0b80-\u0bff]", back["show"])
    q = send("show/ask", cards=cards, lang="hi-IN", wish="funny").json(); t = send("show/again", cards=cards, lang="ta-IN", tickets=[q["voice"]]).json()["ask"]; assert t["q_en"] == q["q_en"] and t["q"] != q["q"] and t["for"] == q["for"] and re.search("[\u0b80-\u0bff]", t["q"]) and web.get("/api/show/voice/" + t["voice"]).json()["audio"]
    assert send("show/again", cards=cards, lang="ta-IN", tickets=["Buy my shoes!"]).status_code == 404 and send("show/again", cards=cards, lang="ta-IN", tickets=[]).status_code == 404
    p = send("show/prove", cards=cards[:1], lang="ta-IN", number=1).json()["line"]; assert p["en"] == cards[0]["tales"][1]["en"] and p["lang"] == "ta-IN" and web.get("/api/show/voice/" + p["voice"]).json()["audio"]

@pytest.mark.parametrize("lang, polite, casual", [("gu-IN", "આ તમને ગમશે.", "આ તને ગમશે."), ("ta-IN", "உங்களுக்கு பிடிக்கும், நீங்க பாருங்க.", "இது உனக்கு பிடிக்கும்."), ("bn-IN", "আপনার ভালো লাগবে।", "তোমার ভালো লাগবে।"), ("mr-IN", "तुम्हाला आवडेल.", "तुला आवडेल."), ("ml-IN", "നിങ്ങൾക്ക് ഇഷ്ടപ്പെടും.", "നിനക്ക് ഇഷ്ടപ്പെടും."), ("hi-IN", "आपको पसंद आएगी।", "")])
def test_the_host_is_polite(lang, polite, casual): assert not debate.rude(polite, lang) and (not casual or debate.rude(casual, lang)); assert not any(debate.rude(show.ours(lang, k)["speak"], lang) for k in ("hello", "books", "out1", "out2", "won", "both", "who", "do", "switch"))

def test_a_line_that_says_something_else_than_its_english_is_never_spoken(monkeypatch):
    judge(monkeypatch, n0=.9, k0=.1, n1=.9, k1=.1, n2=.9, k2=.1); l = debate.in_their_language([{"id": "a", "say": "The eleventh door opens.", "show": "The eleventh door opens.", "speak": "The eleventh door opens.", "en": "", "lang": "en-IN", "mood": "tale"}], {"a": "Band Haveli"}, {"a": "man"}, "ta-IN")[0]
    assert "பக்கங்களை" not in l["show"] and "The eleventh door opens." in (l["en"] or l["show"]), "Mayura says it then"

def test_band_haveli_is_a_closed_house_and_not_a_music_band():
    assert set(sarvam.TITLES) >= {"Band Haveli", "Shyamchi Aai", "Godaan"}
    for title, said in sarvam.TITLES.items():
        assert set(said) == set(sarvam.LANGS) and all(sarvam.readable(t, l) for l, t in said.items()), title
        for l in sarvam.LANGS: assert said[l] in sarvam.aloud(f"... {title}!", l) and (l == "en-IN" or title not in sarvam.aloud(title, l))
    assert sarvam.aloud("Toh pakka, BAND HAVELI! A band plays.", "en-IN") == "Toh pakka, Bund Haveli! A band plays." and sarvam.aloud("Husband Haveli", "en-IN") == "Husband Haveli"
    assert sarvam.titles_right("मुझे बैंड हवेली पसंद है, और वो बैंड भी", "hi-IN") == "मुझे बंद हवेली पसंद है, और वो बैंड भी" and sarvam.titles_right("બેન્ડ હવેલી", "gu-IN") == "બંદ હવેલી" and sarvam.titles_right("பேண்ட் ஹவேலி", "ta-IN") == "பந்த் ஹவேலி"
    assert sarvam.aloud("यह है Man Ke Rang.", "hi-IN", {"Man Ke Rang": {"hi-IN": "मन के रंग"}}) == "यह है मन के रंग."

def test_the_voice_gets_the_right_title_and_the_screen_the_usual_one():
    fake.CALLS.clear(); card = {"id": "a", "voice": "man", "title": "Man Ke Rang", "aloud": {"hi-IN": "मन के रंग"}}
    l = show.voiced([{"id": "a", "show": "Main Man Ke Rang hoon, Band Haveli nahi.", "speak": "मैं Man Ke Rang हूँ, Band Haveli नहीं।", "en": "x", "lang": "hi-IN", "mood": "tale"}], [card])[0]; assert web.get("/api/show/voice/" + l["voice"]).json()["audio"]
    assert "Man Ke Rang" in l["show"] and "Band Haveli" in l["show"] and any("मन के रंग" in c[3] and "बंद हवेली" in c[3] for c in calls("tts"))
    fake.CALLS.clear(); sarvam.speak("So it is Band Haveli.", "en-IN", "sports"); assert any("Bund Haveli" in c[3] for c in calls("tts")), "the commentators, too"

def test_nobody_is_in_a_hurry():
    assert all(.85 <= v <= 1.15 for v in sarvam.NATURAL.values()) and all(.85 <= m[0] <= 1.06 for m in debate.MOOD.values()), "we had them at 1.7 once, and they sounded out of breath"
    line = debate.spoken({"speak": "I have ten doors.", "mood": "excited"}); assert all(p[1] <= 1.06 for p in line)

@pytest.mark.parametrize("voice, said, right", [("woman", "मैं समझ रहा हूँ, कल बताऊँगा।", "मैं समझ रही हूँ, कल बताऊँगी।"), ("girl", "Main samajh raha hoon, kal bataunga.", "Main samajh rahi hoon, kal bataungi."), ("man", "मैं जाती हूँ... पर आऊँगी!", "मैं जाता हूँ... पर आऊँगा!"), ("boy", "Main gayi hoon, main jaati hoon.", "Main gaya hoon, main jaata hoon."), ("man", "वो जा रही है, गंगा में।", "वो जा रही है, गंगा में।"), ("woman", "Ganga mein ek ladka gaata hai.", "Ganga mein ek ladka gaata hai.")])
def test_a_woman_speaks_of_herself_like_a_woman(voice, said, right): assert debate.of_themselves(said, voice) == right

def test_the_host_does_not_guess_who_is_listening():
    say = debate.to_the_reader; assert say("Yaar, aap noise ke bajaye quiet choose karti hain. Kuch books phusphusati hain.") == "Yaar, aap noise ke bajaye quiet choose karte hain. Kuch books phusphusati hain."
    assert say("तुम बहुत सोचती हो!") == "तुम बहुत सोचते हो!" and say("ये books आपको डराती हैं।") == "ये books आपको डराती हैं।"

def test_a_line_is_said_in_one_breath_and_somebody_unwilling_starts_slowly():
    slow, quick = debate.spoken({"speak": "Fine... fine, the grandmother is sweet, but one recipe needs forty things.", "mood": "grudging"}); assert slow[0].endswith("sweet,") and slow[1] < quick[1] <= 1
    assert len(debate.spoken({"speak": "One. Two! Three?", "mood": "excited"})) == 1 and set(sum((list(v.values()) for v in show.VOICES.values()), []) and [v for l in show.VOICES.values() for w in l.values() for v in w]) <= set(sarvam.NATURAL)

def test_the_show_goes_on_when_sarvam_is_gone(monkeypatch):
    cards = cast(5); fake.S["down"] = True; r = send("show/act", cards=cards, lang="hi-IN", client=quiet).json(); assert not r["live"] and len(r["lines"]) == 5 and {l["show"] for l in r["lines"]} <= {t["en"] for c in cards for t in c["tales"]}, "their true moments need nobody"
    assert send("show/ask", cards=cards, client=quiet).json()["q"]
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

def test_he_stays_with_the_book_they_talk_about_and_knows_how_long_it_is():
    books, before = [book(1), book(2) | {"minutes": 47}], ["Reader: funny", "Specialist: Unknown Book 2 is about a rocket."]; fake.CALLS.clear(); fake.S["say"] = {"next": "fight", "book": "none", "line": "It takes about 47 minutes."}
    r = send("show/talk", said="how long does it take?", books=books, before=before, lang="en-IN").json(); asked = [c[3] for c in calls("chat")]; assert r["next"] == "talk", "nobody is taken to the fight who didn't ask for it"
    assert all("THE BOOK YOU ARE TALKING ABOUT\nUnknown Book 2" in a and "about 47 minutes" in a and "THERE ARE 2 BOOKS HERE" in a for a in asked) and asked
    assert send("show/talk", said="let them fight", books=books, before=before, lang="en-IN").json()["next"] == "fight"
    fake.S["say"] = {"next": "talk", "book": "none", "line": "Fine, man."}; assert send("show/talk", said="hello", books=books, lang="en-IN").json()["line"]["show"] == "Fine."

def test_a_small_word_does_not_change_the_language_and_sadness_is_gentle():
    books = [book(1), book(2)]; r = send("show/talk", said="ok", books=books, before=["Reader: x", "Specialist: y"], lang="hi-IN").json(); assert r["line"]["lang"] == "hi-IN"
    fake.CALLS.clear(); fake.S["low"] = .9; send("show/talk", said="I feel lonely", books=books, lang="en-IN"); assert any("No jokes and no cheek now" in c[2] for c in calls("chat"))

def test_hello_and_the_little_words_have_voices_and_a_talk_needs_books():
    h = web.get("/api/show/hello?lang=hi-IN").json(); assert h["hello"]["en"] and len(h["hmm"]) == 3 and web.get("/api/show/voice/" + h["hmm"][0]["voice"]).json()["audio"]
    assert web.get("/api/show/hello?lang=xx-IN").json()["hello"]["lang"] == "en-IN" and send("show/talk", said="hi", books=[]).status_code == 422

def test_no_question_comes_twice():
    q = [f"Question: {a[0]}" for a in show.ASK[:-1]]; assert all(show.plain_question(q)["q"] == show.ASK[-1][0] for _ in range(9))
    r = send("show/ask", cards=cast(3), lang="en-IN", before=["Question: The bus is late. What do you do?"]).json(); assert r["q"] != "The bus is late. What do you do?"

def test_every_part_that_can_be_chosen_can_be_drawn():
    out = subprocess.run(["node", "--input-type=module", "-e", "import('./app/core/cartoon.js').then(m => { const all = Object.values(m.PARTS), n = Math.max(...all.map(a => a.length)), svg = Array.from({ length: n }, (_, i) => m.cartoon({ id: 'x', title: '<b>\"' + i, look: Object.fromEntries(Object.entries(m.PARTS).map(([k, v]) => [k, v[i % v.length]])) })).join(''); const twins = m.dress(Array.from({ length: 5 }, (_, i) => ({ id: 'b' + i, title: 'Same', voice: 'man', look: { colour: 'brown', head: 'turban', extra: 'moustache' } }))); console.log(JSON.stringify([m.PARTS, /undefined|NaN|<b>/.test(svg), new Set(twins.map(t => t.look.head)).size, new Set(twins.map(t => t.look.colour)).size])) })"], cwd=ROOT, capture_output=True, text=True, encoding="utf-8")
    parts, wrong, heads, colours = json.loads(out.stdout); assert {k: set(v) for k, v in parts.items()} == {k: set(v) for k, v in show.LOOK.items()} and not wrong and (heads, colours) == (5, 5)

def test_no_book_is_named_in_the_engine():
    words = [t for f in (ROOT / "shared/books").glob("*.json") for b in [json.loads(f.read_text(encoding="utf-8"))] for t in (b["id"], b["title"]) if b.get("checked")]
    for f in ("voice/show.py", "voice/debate.py", "app/core/cartoon.js", "app/screens/talk.js"): text = (ROOT / f).read_text(encoding="utf-8"); assert not [w for w in words if w in text], f
