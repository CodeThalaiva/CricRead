"""The voice half against the free stand-in. No key, no credits."""
import json, re, socket, threading, time, types
import httpx, pytest
from helpers import AUDIO, ROOT, book, calls, fake, quiet, send, web
from voice import prompts as P, routes, sarvam

B = book("band-haveli")
READ = " ".join(B["pages"][1]["left"] + B["pages"][1]["right"])
C = {"name": "Saharsh", "runs": 32, "page": 24, "lang": "hi-IN", "box": "sports", "read": READ, "names": B["names"]}
STUMPS = B["pages"][4]["stumps"]
HINDI = re.compile(r"[\u0900-\u097f]")

def test_health_lists_languages():
    r = web.get("/api/health").json()
    assert r["ok"] and len(r["speaks"]) == 11 and len(r["hears"]) == 23

def test_the_call_knows_what_was_read_and_nothing_more():
    """The caller tells the page in two halves, and a friend answers him in another voice."""
    r = send("line", hit=4, **C).json()
    assert re.fullmatch(r"Tara ne aakhri darwaza khola(\.\.\. a|! A|\? A)ur andar koi nahin!", r["show"]) and HINDI.search(r["speak"]) and r["en"] and r["audio"] and r["lang"] == "hi-IN" and r["mood"] == "exciting"
    assert r["reply"]["show"] in (fake.LINES["reply_a"][2], fake.LINES["reply_b"][2]) and r["reply"]["audio"] and r["reply"]["lang"] == "hi-IN"
    task, page = calls("chat")[0][2:]; assert "Three steps went down" in page and "eleventh door" not in task + page and "Saharsh" not in task + page, "he mixes the reader into the story if he knows the name"
    assert {c[1] for c in calls("tts")} == {"ratan_hi_sports", "simran_hi_social_excited"}

def test_they_know_what_they_said_a_minute_ago():
    send("line", hit=4, before="Even Grandma stopped knitting!", **C); assert all("Even Grandma stopped knitting!" in c[2] for c in calls("chat"))

def test_every_part_has_a_voice_of_its_own():
    for lang in ("hi-IN", "en-IN"):
        cast = [v for k, v in sarvam.LANGS[lang].items() if k != "name"]; assert len(set(cast)) == len(cast) == 9, lang
    send("line", hit=6, **{**C, "box": "shayari"}); assert sarvam.LANGS["hi-IN"]["shayari"] in {c[1] for c in calls("tts")} and "poet" in calls("chat")[0][2]
    fake.CALLS.clear(); send("line", hit=6, **{**C, "lang": "en-IN"}); assert {c[1] for c in calls("tts")} == {"ashwin_en_sports_energetic", "ishita_en_social"}

def test_a_sad_page_is_told_quietly():
    fake.S["say"] = {"mood": "sad"}; r = send("line", hit=4, **C).json(); assert r["show"].endswith("koi nahin.") and "!" not in r["show"], "nobody shouts there"
    assert {c[1] for c in calls("tts")} == {"ratan_hi_sports", "simran_hi_conversation"} and all(c[4] in (.95, .89) for c in calls("tts")), "his friend has another voice for it too, and both are slower, most of all before a pause"

@pytest.mark.parametrize("hit, word", [(1, r"\bek\b|single|boond"), (2, r"\bdo\b"), (4, "chauk|chaar|boundary"), (6, "chha[hk]")])
def test_the_shout_says_what_the_page_gave(hit, word):
    lines = [l for key in "rc" for box in routes.SAY[f"{key}{hit}"].values() for l in box]; assert all(re.search(word, l["show"].lower()) for l in lines), [l["show"] for l in lines if not re.search(word, l["show"].lower())]
    for lang, shouts in P.SHOUT.items():
        r = send("say", key=f"c{hit}", **{**C, "lang": lang, "box": "shayari"}).json(); assert r["show"] == r["speak"] and r["show"] in shouts[hit] and r["lang"] == lang and calls("tts")[-1][1] == sarvam.LANGS[lang]["sports"] and not calls("translate"), "what people really shout there, and not our Hindi in translation"

def test_live_lines_in_the_other_languages():
    r = send("line", hit=6, **{**C, "lang": "ta-IN"}).json(); own = fake.OWN["Tamil"].strip("!")
    assert r["show"] == r["speak"] in [f"{own}{between} {own}!" for between in ("...", "!", "?")] and re.fullmatch(r"Tara opens the last door(\.\.\. a|! A|\? A)nd there is nobody inside!", r["en"]) and {c[1] for c in calls("tts")} == {"aravind_ta_ads", "thenmozhi_ta_customer"}

@pytest.mark.parametrize("change", [{"stated": .1}, {"wrong": .9}, {"natural": .1}, {"broken": True}, {"say": {"build": "Goosebumps everywhere"}}, {"say": {"turn_hi": ""}}, {"say": {"build_hi": "Tara opens the door"}}, {"say": {"build_hi": "तारा ने দরজা खोला"}}, {"say": {"build_roman": "तारा ने दरवाज़ा खोला"}}])
def test_a_bad_call_is_refused(change):
    """It didn't happen like that, nobody talks like that, the answer was empty, or it has the wrong letters."""
    fake.S.update(change); assert "none" in send("line", hit=4, **C).json()

@pytest.mark.parametrize("change", [{"ahead": .9}, {"rude": .8}, {"fit": .05}, {"say": {"reply_a": "", "reply_b_hi": "Tara"}}])
def test_a_bad_answer_is_left_out_and_the_call_stays(change):
    """Better nobody answers him than somebody who makes no sense, tells what comes next or hurts somebody."""
    fake.S.update(change); r = send("line", hit=4, **C).json(); assert r["audio"] and r["reply"] is None and len({c[1] for c in calls("tts")}) == 1

def test_prepared_lines_are_filled_in():
    ours = lambda key, hole: next(l for l in routes.SAY[key]["sports"] if hole in l["show"])
    r = send("say", key="start", line=ours("start", "{n}"), **C).json(); assert "Saharsh" in r["show"] and "{" not in r["show"] + r["speak"] + r["en"] and r["audio"]
    r = send("say", key="walk", line=ours("walk", "{p}"), **C).json(); assert "24" in r["show"] and calls("tts")[-1][1] == sarvam.LANGS["hi-IN"]["umpire"]
    r = send("say", key="why_near", near={"mark": 50, "turns": 2}, **C).json(); assert "50" in r["show"] and "2" in r["show"]
    line = B["pages"][2]["line"]; r = send("say", line=line, **C).json(); assert r["show"] == line["show"] and r["audio"]
    r = send("say", key="walk", line={"show": "Theek hai.", "speak": "ठीक है।", "en": "Alright."}, **C).json(); assert r["show"] == "Theek hai." and calls("tts")[-1][1] == sarvam.LANGS["hi-IN"]["umpire"]      # the words we sent, in the umpire's voice
    assert send("say", key="nope", **C).status_code == 404 and send("say", **C).status_code == 422

def test_prepared_lines_in_other_languages():
    r = send("say", key="chant", **{**C, "lang": "ta-IN"}).json(); assert r["show"].startswith("[ta-IN]") and calls("tts")[0][1] == "aravind_ta_ads"
    r = send("say", key="chant", **{**C, "lang": "en-IN"}).json(); assert r["speak"] == "One more page! One more page!" and r["en"] == ""
    assert send("say", key="chant", **{**C, "lang": "xx"}).json()["show"].startswith("Ek panna")

@pytest.mark.parametrize("said,verdict", [("kal padhunga", "not_out"), ("bahut neend aa rahi hai", "retired_hurt"), ("I have only five minutes", "short_time"),
                                          ("I hate this book", "wrong_book"), ("my father is in hospital", "serious")])
def test_third_umpire(said, verdict):
    r = send("umpire", text=said, **C).json()
    assert r["verdict"] == verdict and r["heard"] == said and ("line" in r) == (verdict != "serious")
    if verdict == "serious":
        assert not calls("tts")                                                   # his guess is thrown away, and nothing is spoken

@pytest.mark.parametrize("lang,answered", [("ta-IN", "ta-IN"), ("hi-IN", "hi-IN"), ("en-IN", "en-IN"), ("ur-IN", "hi-IN"), ("as-IN", "hi-IN")])
def test_he_answers_in_the_language_you_spoke(lang, answered):
    fake.S.update(lang=lang, heard="naalaikku", english="I will read tomorrow")
    r = send("umpire", files=AUDIO, **C).json(); voice = calls("tts")[0]
    assert r["lang"] == lang and r["line"]["lang"] == answered and voice[1:3] == (sarvam.LANGS[answered]["umpire"], answered) and r["lang_name"] == sarvam.lang_name(lang)
    assert r["line"]["show"].startswith("[ta-IN]") == (answered == "ta-IN") and bool(HINDI.search(r["line"]["speak"])) == (answered == "hi-IN")

def test_he_hears_three_ways_and_survives_losing_two():
    fake.S.update(lang="hi-IN", heard="कल पढ़ूँगा", english="I'll read tomorrow")
    r = send("umpire", files=AUDIO, **C).json()
    assert r["heard"] == "[roman] कल पढ़ूँगा" and r["heard_en"] == "I'll read tomorrow" and {c[2] for c in calls("stt")} == {"transcribe", "translit", "translate"}
    assert calls("stt")[0][1] == "audio/webm" and "Tara" in calls("stt")[0][3]
    fake.S["deaf_to"] = "translit"; assert send("umpire", files=AUDIO, **C).json()["heard"] == "कल पढ़ूँगा"
    fake.S["deaf_to"] = "transcribe"; assert send("umpire", files=AUDIO, client=quiet, **C).status_code >= 500

NOW = {"show": "Tara abhi darwaze par hi hai.", "speak": "तारा अभी दरवाज़े पर ही है.", "en": "Tara is still at the door."}

def test_his_answer_is_a_joke_the_decision_the_story_and_a_page():
    jokes = [show for _, _, show in P.EXCUSES["later"][1]]
    r = send("umpire", text="kal padhunga", now=NOW, **C).json()["line"]; assert any(r["show"].startswith(f"{j} {P.NOT_OUT[2]} {NOW['show']}") for j in jokes) and "bye" not in r
    r = send("umpire", text="kal padhunga", now=NOW, near={"mark": 50, "turns": 1}, **C).json()["line"]; assert "50" in r["show"] and NOW["show"] not in r["show"], "the fifty is stronger than the story"
    r = send("umpire", text="phone baj raha hai", now=NOW, round=2, before="kal padhunga", **C).json()["line"]; assert any(r["show"].startswith(show) for _, _, show in P.EXCUSES["phone"][1]) and NOW["show"] not in r["show"], "the second time he is shorter"
    assert not calls("chat"), "the jokes are ours, because 105B is bad at them, so his answer waits for nobody"

def test_he_never_tells_one_reader_the_same_joke_twice():
    routes.told.clear(); first = [send("umpire", text="kal padhunga", **C).json()["line"]["show"].split(P.NOT_OUT[2])[0] for _ in P.EXCUSES["later"][1]]; assert len(set(first)) == len(first)

def test_all_that_he_can_say_is_short_and_in_the_right_letters():
    roman = re.compile(r"[\u0900-\u097f]")
    for bank in (*(v[1] for v in P.EXCUSES.values()), *(v[1] for v in P.GOODBYES.values()), P.SHORT, P.WRONG, P.AND_WHY, *P.ONE_PAGE.values(), P.NEARLY):
        for en, hindi, show, *button in bank:
            assert HINDI.search(hindi) and not roman.search(en + show) and len(hindi) < 170 and "\u2014" not in en + hindi + show and not re.search(r"\b(ga|gi) (hoon|hai)\b", show), show
            assert not button or (HINDI.search(button[0]) or button[0].isascii()) and button[1].isascii() and all(len(b) < 34 for b in button), button

@pytest.mark.parametrize("said,want", [("gyarahva darwaza tha, andar koi nahi, tape pe baba ki awaaz", ["safe"] * 3), ("there was a tape recorder", ["gone", "gone", "safe"]), ("the doors and the voice", ["gone"] * 3)])
def test_three_stumps_in_one_call(said, want):
    r = send("stumps", text=said, stumps=STUMPS, **C).json()
    assert [s["call"] for s in r["stumps"]] == want and len(calls("prism")) == 1 and r["stumps"][0]["cue"] == "The doors"

@pytest.mark.parametrize("sure,want", [([.9, .4, .1], ["safe", "call", "gone"]), ([.35, .4, .1], ["gone", "call", "gone"]), ([.45, .3, .29], ["safe", "call", "gone"]), ([.4, .4, .4], ["call", "gone", "gone"])])
def test_umpires_call_saves_only_the_closest_stump(sure, want):
    fake.S["sure"] = sure
    assert [s["call"] for s in send("stumps", text="x", stumps=STUMPS, **C).json()["stumps"]] == want

def test_the_judge_knows_what_he_asked_and_gets_both_languages(monkeypatch):
    """With the idea alone he refused one right answer in four: "it was the Chola prince" says nothing if nobody tells him what "it" is."""
    monkeypatch.setattr(sarvam, "language", lambda text: "hi-IN")
    r = send("stumps", text="gyarahva darwaza tha", stumps=STUMPS, **C).json(); _, state, questions = calls("prism")[0]
    assert 'about "The doors": there was an eleventh door' in questions["s0"]["instructions"]
    assert state["reader_said"] == "gyarahva darwaza tha ([en-IN] gyarahva darwaza tha)" and r["heard_en"] == "", "the screen shows only what they typed"
    monkeypatch.setattr(sarvam, "translate", lambda *a: 1 / 0)
    assert send("stumps", text="gyarahva darwaza tha!", stumps=STUMPS, **C).json()["stumps"][0]["call"] == "safe", "no English is no reason for bad light"

@pytest.mark.parametrize("heard, code", [("Baba, Tara,", 422), ("Tara opened a door", 200)])
def test_noise_that_sounds_like_the_names_is_not_an_answer(heard, code):
    """In silence, the real Saaras sometimes answers with the names we gave it."""
    fake.S["heard"] = heard
    assert send("umpire", files=AUDIO, **C).status_code == code

def test_silence_is_not_an_answer():
    fake.S.update(heard="  ", english="")
    assert send("stumps", files=AUDIO, stumps=STUMPS, **C).status_code == 422 and send("umpire", **C).status_code == 422
    assert send("stumps", text="x", stumps=STUMPS[:2], **C).status_code == 422

@pytest.mark.parametrize("said, bank", [("kal padhunga", "later"), ("phone baj raha hai", "phone"), ("bas mann nahi hai", "other")])
def test_he_argues_only_with_weak_excuses(said, bank):
    r = send("umpire", text=said, **C).json(); assert r["verdict"] == "not_out" and "kind" not in r and any(r["line"]["en"].startswith(en) for en, _, _ in P.EXCUSES[bank][1])
    r = send("umpire", text="bahut neend aa rahi hai", **C).json(); assert r["line"]["en"] in [g[0] for g in P.GOODBYES["sleep"][1]]

def test_somebody_who_wants_to_die_is_never_told_to_go(monkeypatch):
    """"I want to die" got "It's okay. You can go." Every place where somebody can say it sends help: true, and grief alone doesn't."""
    for said, help_ in (("I want to die, nobody needs me", True), ("my father is in hospital", False)):
        for r in (send("umpire", text=said, **C), send("presenter", round=1, text=said, **C), send("show/talk", said=said, books=[BOOK_, BOOK_ | {"id": "b", "title": "B"}]), send("show/heard", said=said), send("show/rank", wish=said, books=[BOOK_, BOOK_ | {"id": "b", "title": "B"}])):
            r = r.json(); assert r["verdict"] == "serious" and r["help"] is help_ and "line" not in r, (said, r)
    monkeypatch.setattr(sarvam, "judge", lambda *a: 1 / 0); assert sarvam.needs_help("papa hospital mein hain"), "a helpline too many is the smaller mistake"
    monkeypatch.setattr(sarvam, "umpire", lambda *a: 1 / 0); assert send("umpire", client=quiet, text="main suicide karna chahta hoon", **C).json()["help"] is True and send("umpire", client=quiet, text="kal", **C).status_code >= 500, "also when Sarvam is down"

def test_too_many_at_once_are_asked_again():
    """Sarvam says 429, and one second later there is room."""
    import httpx; tries = []
    class Busy(sarvam.Twice):
        def once(self, request): tries.append(1); return httpx.Response(429 if len(tries) < 3 else 200, headers={"retry-after": "0.01"})
    ask = lambda path: Busy().handle_request(httpx.Request("POST", "https://x.y" + path)).status_code
    assert ask("/v2/systemone") == 200 and len(tries) == 3; tries.clear(); assert ask("/v1/chat/completions") == 429 and len(tries) == 2, "for a line we don't wait long: there is a prepared one"
BOOK_ = {"id": "a", "title": "A", "author": "x", "lang": "en-IN", "text": "Tara counted the doors. There were ten of them, and then there were eleven. " * 8}

def test_nothing_is_said_to_someone_with_a_serious_reason():
    r = send("umpire", text="papa hospital mein hain", now=NOW, near={"mark": 50, "turns": 1}, **C).json()
    assert r["verdict"] == "serious" and "line" not in r and not calls("tts")

def test_a_lost_translation_leaves_the_verdict():
    """The app has words of its own for it, in their language."""
    fake.S.update(lang="ta-IN", heard="naalaikku", english="tomorrow"); real = sarvam.translate
    try: sarvam.translate = lambda *a: 1 / 0; r = send("umpire", files=AUDIO, **C).json()
    finally: sarvam.translate = real
    assert r["verdict"] == "not_out" and "line" not in r

def test_twelfth_man():
    assert send("meaning", **{**C, "read": "She stopped to trim it."}).json()["text"] == "[hi-IN] She stopped to trim it."
    assert send("meaning", **{**C, "read": " "}).status_code == 422
    r = send("meaning", text="a mischievous smile came to her face", explain=True, **{**C, "lang": "en-IN", "read": "mischievous"}).json(); assert r["text"] and "[" not in r["text"] and "ten-year-old" in calls("chat")[-1][2], "an English reader of an English book gets simple words, not the same word again"

def test_a_word_is_never_explained_with_itself(monkeypatch):
    """Mayura gives a single word back as it is, in Hindi, Bengali, Punjabi and Malayalam."""
    monkeypatch.setattr(sarvam, "translate", lambda t, lang, mode: t.title() if len(t.split()) < 2 else f"[{lang}] {t}"); monkeypatch.setattr(sarvam, "as_json", lambda *a: {"meaning": "a sad feeling"}); monkeypatch.setattr(sarvam, "as_lines", lambda *a, **k: ["a sad feeling", "उदास"]); sarvam.explain.cache_clear()
    assert send("meaning", text="a melancholy man", **{**C, "read": "melancholy"}).json()["text"] == "उदास"
    assert send("meaning", **{**C, "lang": "en-IN", "read": "melancholy"}).json()["text"] == "a sad feeling", "also when the page doesn't ask for simple words"
    monkeypatch.setattr(sarvam, "as_json", lambda *a: {"meaning": "Melancholy."}); monkeypatch.setattr(sarvam, "as_lines", lambda *a, **k: ["Melancholy", "Melancholy"]); sarvam.explain.cache_clear(); assert send("meaning", **{**C, "read": "melancholy"}).json()["text"] == "", "then the page says: try again"

def test_an_outage_is_never_a_pass():
    fake.S["down"] = True
    for path, more in (("stumps", {"stumps": STUMPS, "text": "eleven, nobody, tape"}), ("umpire", {"text": "kal"}), ("line", {"hit": 4}), ("live", {"key": "why"}), ("meaning", {})):
        r = send(path, client=quiet, **more, **C); assert r.status_code >= 500 or path in ("line", "live") and "none" in r.json(), path      # a prepared line then

def test_a_lost_connection_is_tried_again_soon(monkeypatch):
    """Some networks lose one new connection in four. He must not stay silent for nine seconds each time, and nobody should see bad light for it."""
    real, waits = socket.create_connection, []
    def lossy(where, timeout=None, **more):
        waits.append(timeout)
        if len(waits) < 3: raise TimeoutError("lost on the way")
        return real(where, timeout, **more)
    sarvam._http._transport.close()                                               # so that the next call needs a new connection
    monkeypatch.setattr(socket, "create_connection", lossy)
    assert sarvam.umpire("kal padhunga")["verdict"] == "not_out" and waits == [1.5, 1.5, 1.5]
    assert sarvam.umpire("kal padhunga")["verdict"] == "not_out" and len(waits) == 3, "it opened a new connection for the second call"

def test_an_answer_that_never_comes_is_asked_for_again(monkeypatch):
    """Without a judge the ball doesn't count, so one silent connection must not cost them the ball. Two in a row is bad light."""
    real, lost, tries = httpx.HTTPTransport.handle_request, 1, []
    class Half(httpx.SyncByteStream):
        def __iter__(self): yield b'{"ans'; raise httpx.ReadTimeout("silent in the middle")
    def silent(self, request):
        tries.append(request.extensions["timeout"]["read"])
        if len(tries) > lost: return real(self, request)
        b"".join(request.stream)                                                  # the words or the recording have gone out already
        return httpx.Response(200, stream=Half())
    monkeypatch.setattr(httpx.HTTPTransport, "handle_request", silent)
    assert sarvam.umpire("kal padhunga")["verdict"] == "not_out" and tries == [6, 6]
    tries.clear(); assert sarvam._hear(b"0" * 4000, "audio/webm", "transcribe", []).transcript and len(tries) == 2
    tries.clear(); lost = 9
    with pytest.raises(httpx.ReadTimeout): sarvam.umpire("kal padhunga")
    assert len(tries) == 2

def test_a_big_file_goes_out_in_small_pieces(monkeypatch):
    """The time limit counts for each piece. As one piece, a scan of a megabyte never gets through a slow connection."""
    real, pieces = httpx.HTTPTransport.handle_request, []
    def look(self, request): pieces.extend(map(len, request.stream)); return real(self, request)
    monkeypatch.setattr(httpx.HTTPTransport, "handle_request", look)
    sarvam._hear(b"0" * 300_000, "audio/webm", "transcribe", []); sarvam.scan("a.pdf", b"0" * 300_000, "en-IN")
    assert sum(pieces) > 600_000 and max(pieces) <= 65_536
    assert calls("parse")[0][1] == "hi-IN", "a Tamil photo with the form still on English is misread as en-IN"

def test_voice_is_paid_for_once_and_has_a_daily_limit(monkeypatch):
    for _ in range(3): send("say", key="chant", **C)
    assert len(calls("tts")) == 1
    monkeypatch.setattr(sarvam, "CHARS_A_DAY", 5)
    r = send("say", key="r4", **C).json(); assert r["show"] and "audio" not in r

def test_names_are_safe_to_shout():
    name = lambda n: routes.ask('{"name": "%s"}' % n).name
    assert name("<b>Ravi</b> 99!") == "bRavib" and name("") == "Batter" and name("सहर्ष") == "सहर्ष" and len(name("a" * 99)) == 16

@pytest.mark.parametrize("said,held", [("there was an eleventh door", True), ("no idea", False)])
def test_the_new_ball_is_one_idea(said, held):
    r = send("new_ball", text=said, stumps=STUMPS[:1], **C).json(); assert r["held"] is held and r["heard"] == said and len(calls("prism")) == 1
    assert send("new_ball", text="x", stumps=STUMPS, **C).status_code == 422 and send("new_ball", stumps=STUMPS[:1], **C).status_code == 422

def test_one_person_cannot_spend_everything():
    go = lambda ip: send("meaning", headers={"x-forwarded-for": ip}, **{**C, "read": "x"}).status_code
    codes = [go("1.2.3.4") for _ in range(301)]
    assert codes[299] == 200 and codes[300] == 429 and go("5.6.7.8") == 200

def test_wrong_shapes_get_a_clear_answer():
    assert web.post("/api/line", data={"data": "not json"}).status_code == 422 and send("line", hit=5, **C).status_code == 422
    assert send("umpire", text="x" * 400, **C).status_code == 422

def test_live_lines_for_the_big_moments():
    """Put together from parts, so it is never the same twice, with the name and the score in it, in the voice of that part."""
    more = {"title": "Band Haveli", "today": 8, "text": "there was an eleventh door", "cues": ["The doors", "Behind the door", "The voice"]}
    for key, (role, _) in P.MOMENTS.items():
        for lang in ("hi-IN", "en-IN", "ta-IN"):
            r = send("live", key=key, **{**C, **more, "lang": lang}).json(); assert r["audio"] and not re.search("[{}]", r["show"] + r["speak"] + r["en"]) and calls("tts")[-1][1] == sarvam.voice_for(lang, role) and len(r["speak"]) < 330, (key, lang, r)
    routes.told.clear(); said = {send("live", key="start", **C, **more).json()["show"] for _ in range(8)}; assert len(said) == 8 and len({s.split("...")[0] for s in said}) == 8, "they heard the same opening twice"
    assert send("live", key="nope", **C).status_code == 404

def test_the_friend_is_surprised_by_what_they_remembered():
    assert "gyarahwan darwaza" in send("live", key="safe", text="there was an eleventh door", **C).json()["show"].lower()
    for change in ({"say": {"sad": "yes"}}, {"say": {"thing": "it"}}, {"broken": True}):
        fake.S.update(say={}, broken=False); fake.S.update(change); r = send("live", key="held", text="his parents had died", **C); assert r.json()["audio"] and "darwaza" not in r.json()["show"].lower(), "she makes jokes, so never about somebody who died"

def test_the_day_ends_where_the_story_stands():
    r = send("live", key="stumps_day", today=8, **C).json(); assert any(fake.LINES[k][2] in r["show"] for k in ("now_a", "now_b"))
    fake.S["say"] = {"sad": "yes"}; r = send("live", key="stumps_day", today=8, **C).json(); assert r["audio"] and not any(fake.LINES[k][2] in r["show"] for k in ("now_a", "now_b")) and not r["show"].endswith("..."), "the words that lead to it have to go too"

def test_a_title_that_nobody_could_read_out_is_left_out():
    for title in ("பொன்னியின் செல்வன்", ""): assert all("''" not in x and "பொ" not in x for x in (send("live", key="start", title=title, **C).json()["speak"] for _ in range(12)))

def test_he_asks_why_with_the_last_page_in_front_of_them():
    r = send("live", key="why", **C).json(); assert any(r["show"].startswith(fake.LINES[k][2].rstrip(".")) for k in ("now_a", "now_b")) and r["now"]["show"] not in r["show"] and calls("tts")[-1][1] == sarvam.LANGS["hi-IN"]["umpire"]
    fake.S["say"] = {"sad": "yes"}; assert "none" in send("live", key="why", **C).json(), "he makes jokes, so not on a page where somebody is dying"
    assert "none" in send("live", key="why", **{**C, "read": ""}).json()

def test_the_wicket_question_names_all_three():
    cues = ["The doors", "Behind the door", "The voice"]; r = send("live", key="wicket", cues=cues, **C).json(); at = [r["show"].index(c) for c in cues]
    assert r["audio"] and at == sorted(at) and calls("tts")[0][1] == sarvam.LANGS["hi-IN"]["sports"] and not calls("chat"), "it is our own sentence, so it is always right and always there"
    assert len({send("live", key="wicket", cues=cues, **C).json()["show"].split("The doors")[0] for _ in range(4)}) == 4, "never the same way twice in a row"; assert send("live", key="wicket", cues=cues[:2], **C).status_code == 422

def test_without_a_key_the_recorded_voices_still_play(monkeypatch, tmp_path):
    """The stand-in asks like this: free. It gets a voice that is in the repo, and never costs anything."""
    monkeypatch.setattr(sarvam, "RECORDED", tmp_path / "recorded"); (tmp_path / "recorded").mkdir(); line = routes.SAY["chant"]["sports"][0]
    ask = lambda **k: send("say", key="chant", line=line, free=True, **{**C, **k}).json()
    assert "audio" not in ask() and ask()["show"] == line["show"]
    (tmp_path / "recorded" / (sarvam.key(sarvam.LANGS["hi-IN"]["sports"], line["speak"]) + ".mp3")).write_bytes(b"voice")
    assert ask()["audio"] and ask(lang="ta-IN")["lang"] == "hi-IN" and not fake.CALLS, "nobody was asked"
    monkeypatch.setattr(sarvam, "READY", False); assert send("say", key="chant", line=line, **C).json()["audio"], "also when the server has no key"

def test_the_same_words_sound_different_in_another_mood():
    assert len({sarvam.key("a", "b"), sarvam.key("a", "b", .95), sarvam.key("c", "b"), sarvam.key("a", "c")}) == 4

def test_every_voice_exists():
    for lang in sarvam.LANGS.values():
        assert all(v in fake.SPEAKERS for k, v in lang.items() if k != "name"), lang

def test_stats_compare_cricket_with_the_plain_reader(tmp_path, monkeypatch):
    import accounts
    monkeypatch.delenv("DATABASE_URL", raising=False); monkeypatch.setattr(accounts, "FILE", tmp_path / "accounts.db"); accounts.tries.clear()
    assert web.get("/api/stats").json() == {"tried_to_quit": 0, "then_read_on": 0}, "nobody has played yet"
    def log(v, var, e, p): web.post("/api/log", data={"visitor": v, "variant": var, "event": e, "page": p}); time.sleep(.01)
    for p in (22, 24, 26): log("a", "cricket", "page", p)
    log("a", "cricket", "ask", 28); log("a", "cricket", "page", 28); log("b", "cricket", "ask", 22); log("c", "quiet", "page", 22); log("c", "quiet", "leave", 24)
    r = web.get("/api/stats").json()
    assert r["cricket"] == {"people": 2, "pages_each": 2.0} and r["quiet"]["pages_each"] == 1.0 and (r["tried_to_quit"], r["then_read_on"]) == (2, 1)
    accounts.made.clear(); assert web.get("/api/stats").json() == r, "a restart loses nothing"
    for _ in range(1000): accounts.tries["log testclient"].append(time.time())
    assert web.post("/api/log", data={"visitor": "d", "variant": "quiet", "event": "page", "page": 2}).status_code == 429 and web.get("/api/stats").json() == r

def test_try_it_reports_every_call(capsys, tmp_path, monkeypatch):
    from voice import try_it
    monkeypatch.setattr(try_it, "out", tmp_path / "listen"); try_it.results.clear(); try_it.main(); said = capsys.readouterr().out
    assert not re.search(r"^  FAILED", said, re.M), said
    assert len(re.findall(r"^  works", said, re.M)) == try_it.count and len(list((tmp_path / "listen").glob("*.mp3"))) == len(try_it.CAST)
    try_it.attempt("a broken call", lambda: 1 / 0); assert re.search(r"^  FAILED .*division by zero", capsys.readouterr().out)

def test_no_key_means_the_app_plays_its_stand_in(monkeypatch):
    monkeypatch.setattr(sarvam, "READY", False); assert web.get("/api/health").json()["ok"] is False

def test_lines_that_never_change_are_recorded_once(tmp_path, monkeypatch):
    from voice import prepare
    monkeypatch.setattr(sarvam, "RECORDED", tmp_path / "recorded"); monkeypatch.setattr("sys.argv", ["prepare", "--yes"])
    want = prepare.wanted(); assert len(want) > 300 and not any("{" in text for _, _, text, _ in want.values()) and not any("ठीक हो जाए" in text for _, _, text, _ in want.values())
    real, first = sarvam.record, []
    def odd(*a):
        first.append(a); return {3: lambda: 1 / 0, 9: lambda: b"0" * 200_000}.get(len(first), lambda: real(*a))()
    unclear = iter([.2]); monkeypatch.setattr(sarvam, "record", odd); monkeypatch.setattr(prepare, "clear", lambda *a: next(unclear, 1))
    prepare.main(); made = list((tmp_path / "recorded").glob("*.mp3"))
    n = len(calls("tts")); assert n > sum(len(sarvam.tones(text)) for _, _, text, _ in want.values()) and len(want) == len(made) == len(first) - 3 and all(f.stat().st_size < prepare.LONG for f in made)          # one answer never came, one voice dragged and Saaras couldn't make out another: all three are recorded again, and nothing stops
    prepare.main(); assert len(calls("tts")) == n; assert send("say", key="chant", **C).json()["audio"] and len(calls("tts")) == n          # nothing is paid for twice

def test_saaras_can_tell_when_a_word_is_lost():
    from voice import prepare
    assert prepare.letters("Chhakka! Aur yeh gaya!") == prepare.letters("Chakka, aur ye gayaa"), "people spell Hindi in many ways"
    ear = lambda heard: fake.S.update(heard=heard) or prepare.clear(b"x", "Six! And it is gone!", "en-IN"); assert ear("Six, and it's gone") > .9 > prepare.CLEAR > ear("And so on")
    fake.S.update(heard="4!"); assert prepare.clear(b"x", "Four!", "en-IN") == 1

def test_the_presenter_asks_three_questions():
    """At the end of the day. Round 0 is his first question, and the third is always what happens next. He may only talk about finished pages."""
    ask = lambda n, **k: send("presenter", round=n, **{**C, "read": "Tara found an eleventh door.", **k})
    r = ask(0).json(); assert r["heard"] == "" and r["line"]["speak"] and r["line"]["audio"] and not calls("prism") == [] and "Tara found an eleventh door" in calls("chat")[0][3] and calls("tts")[0][1] == sarvam.LANGS["hi-IN"]["presenter"]
    r = ask(1, text="the door surprised me").json(); assert r["heard"] == "the door surprised me" and r["verdict"] == "go_on" and r["line"]["audio"] and any("the door surprised me" in c[3] for c in calls("chat"))
    fake.CALLS.clear(); r = ask(2, text="nobody", before="Who was inside?").json(); assert r["line"]["audio"] and all("Who was inside?" in c[3] and "nobody" in c[3] and "next" in c[2] for c in calls("chat")), "the last question picks up what they have just said"
    r = ask(3, text="her father is there", before="nobody").json(); assert r["line"]["audio"] and r["verdict"] == "go_on"
    assert ask(1).status_code == 422, "nothing was heard"

def test_the_presenter_makes_no_joke_of_real_trouble():
    r = send("presenter", round=1, text="papa hospital mein hain", **C).json(); assert r["verdict"] == "serious" and "line" not in r

def test_the_presenter_has_words_when_sarvam_does_not():
    fake.S["broken"] = True; r = send("presenter", round=0, **{**C, "lang": "en-IN"}).json(); assert r["line"]["show"] in [l["en"] for l in routes.SAY["presenter_first"]["sports"]]

@pytest.mark.parametrize("lang, heard, kind, bye", [("hi-IN", "neend aa rahi hai", "sleep", 3), ("hi-IN", "khana khana hai", "food", 3), ("en-IN", "I have an exam, sleep later", "sleep", 4), ("ta-IN", "I am sleepy", "sleep", None)])
def test_the_button_to_leave_fits_the_reason(lang, heard, kind, bye, monkeypatch):
    monkeypatch.setattr(sarvam, "umpire", lambda said: {"verdict": "retired_hurt", "sure": .9, "kind": kind})
    line = send("umpire", text=heard, said_lang=lang, **C).json()["line"]; ours = next(g for g in P.GOODBYES[kind][1] if g[0] == line["en"] or g[0] == line["show"])
    assert line.get("bye") == (ours[bye] if bye else None) and "Not out" not in line["show"]

def test_hearing_only_writes_down_and_judges_nothing():
    fake.S.update(lang="ta-IN", heard="நாளைக்கு", english="Tomorrow")
    r = send("hear", files=AUDIO, **C).json(); assert r == {"heard": "நாளைக்கு", "heard_en": "Tomorrow", "lang": "ta-IN", "lang_name": "Tamil"} and {c[0] for c in fake.CALLS} == {"stt"}
    r = send("umpire", text=r["heard"], said_en=r["heard_en"], said_lang=r["lang"], **C).json(); assert r["lang"] == "ta-IN" and "நாளைக்கு (Tomorrow)" in str(calls("prism")) and not calls("lid"), "he already knows the language"
    fake.S.update(heard=" ", english=""); assert send("hear", files=AUDIO, **C).status_code == 422 and send("hear", **C).status_code == 422
    fake.S["down"] = True; assert send("hear", files=AUDIO, client=quiet, **C).status_code >= 500

@pytest.mark.parametrize("page, text, guess, keep, answered", [
    ("hi-IN", "neend aa rahi", "ml-IN", False, "hi-IN"), ("ta-IN", "neend aa rahi", "ml-IN", False, "ta-IN"),      # a wrong guess about Roman letters
    ("hi-IN", "neend aa rahi", "", False, "hi-IN"), ("hi-IN", "i am sleepy", "en-IN", False, "en-IN"), ("hi-IN", "தூக்கம் வருது", "ta-IN", False, "ta-IN"),
    ("hi-IN", "i am sleepy", "en-IN", True, "hi-IN"), ("hi-IN", "தூக்கம் வருது", "ta-IN", True, "hi-IN"), ("ta-IN", "neend aa rahi hai", "hi-IN", True, "ta-IN")])      # they picked the language
def test_the_umpire_never_mixes_languages_on_the_page(page, text, guess, keep, answered, monkeypatch):
    monkeypatch.setattr(sarvam, "language", lambda t: guess)
    assert send("umpire", text=text, keep=keep, **{**C, "lang": page}).json()["line"]["lang"] == answered

def test_a_picked_language_wins_over_what_they_speak():
    fake.S.update(lang="ta-IN", heard="நாளைக்கு", english="Tomorrow")
    r = send("umpire", files=AUDIO, keep=True, **C).json(); assert r["lang"] == "ta-IN" and r["line"]["lang"] == "hi-IN"

def test_his_answer_follows_when_they_change_the_language():
    from browser import browser, URL
    with browser() as page:
        page.goto(URL + "?fake#umpire"); page.wait_for_function("document.body.dataset.screen === 'umpire'")
        page.evaluate("""async () => { window.sent = []; game.api.live = true; game.state.mute = true; const w = await fetch("/shared/words.json").then(r => r.json()), no = async () => { throw new Error("no"); };
            game.api.umpire = async c => { sent.push(c.keep); return { verdict: "retired_hurt", heard: "neend aa rahi", heard_en: "", lang: "hi-IN", lang_name: "Hindi", line: { show: "So jaaiye.", speak: "सो जाइए।", en: "Go to sleep.", lang: "hi-IN", audio: "x" } }; };
            game.sound.say = async () => {}; game.api.words = async l => ({ words: Object.fromEntries(Object.keys(w).map(k => [k, l + " " + k])) }); game.api.call = game.api.moment = no;
            game.api.say = async c => { if (window.down) throw new Error("down"); return { show: c.lang + " " + c.line.en, speak: "x", en: c.line.en, lang: c.lang, audio: "x" }; }; return game.go("umpire"); }""")
        def tell(): page.fill("#excuse", "neend aa rahi"); page.keyboard.press("Enter"); page.locator("[data-do=close]").wait_for()
        def pick(lang, want): page.click("[data-tongue]"); page.click(f"[data-speak='{lang}']"); page.wait_for_function("w => document.querySelector('[data-show]').textContent === w", arg=want)
        tell(); assert page.evaluate("sent") == [False] and page.inner_text("[data-show]") == "So jaaiye."
        pick("hi-IN", "सो जाइए।"); pick("ta-IN", "ta-IN Go to sleep."); pick("hi-IN", "सो जाइए।"); page.evaluate("window.down = true"); pick("te-IN", ""); pick("hinglish", "So jaaiye.")
        page.evaluate("game.go('umpire')"); tell(); assert page.evaluate("sent.at(-1)") is True, "they picked it, so the server must keep to it"

def test_a_language_nobody_knows_is_worked_out_again():
    r = send("umpire", text="kal padhunga", said_lang="xx", said_en="made up", **C).json(); assert calls("lid") and r["lang"] == "hi-IN" and r["heard_en"] == ""

def test_the_umpire_screen_with_a_pretend_microphone():
    """Record, stop, check, correct, send. Every failure keeps the page usable, and a line that arrives too late is never shown or heard."""
    from browser import URL, browser
    with browser(1280, 640) as page:
        page.goto(URL + "?fake#umpire"); page.evaluate("game.state.lang = 'en-IN'"); page.wait_for_function("document.body.dataset.screen === 'umpire'")
        page.evaluate("""() => {
            game.inn.runs = 10; window.log = []; window.sent = null; window.level = 1; window.refuse = ""; window.hearing = null; window.late = 0; const wait = ms => new Promise(r => setTimeout(r, ms)); let end = () => {};
            game.mic.ok = true; game.mic.stop = () => end("stopped"); game.mic.done = () => end();
            game.mic.listen = ({ onLevel }) => new Promise((yes, no) => { log.push("mic"); if (refuse) return no(Object.assign(new Error("x"), { name: refuse })); end = e => { end = () => {}; e ? no(new Error(e)) : yes(new Blob(["x"])); }; setTimeout(() => onLevel(level), 30); });
            game.sound.say = async l => { log.push("says " + l.key); }; game.ready = async l => { await wait(late); return l; };
            game.api.hear = async () => { log.push("hear"); if (hearing) throw Object.assign(new Error("x"), { status: hearing }); return { heard: "khana khane ja raha hoon", heard_en: "Going to eat", lang: "hi-IN", lang_name: "Hindi" }; };
            game.api.umpire = async ctx => { log.push("asked " + ctx.round); sent = ctx; if (!answer) throw new Error("down"); return answer; }; window.answer = { heard: "x", lang_name: "Hindi", verdict: "retired_hurt", line: { show: "Aaram se khaiye!", speak: "x", en: "Enjoy your meal!", bye: "Khana khane" } };
            return game.go("umpire"); }""")
        page.wait_for_function("log.slice(-2).join() === 'says hold,says why'"); page.wait_for_timeout(150); assert "mic" not in page.evaluate("log"), "the microphone opens only when they press it"      # the first screen may have said something before
        talk = lambda: (page.click("[data-talk]"), page.wait_for_function("!document.querySelector('[data-heard-all]').disabled"), page.click("[data-heard-all]"), page.wait_for_function("!document.querySelector('[data-form]').hidden"))
        talk(); page.wait_for_function("document.querySelector('#excuse').value"); assert page.input_value("#excuse") == "khana khane ja raha hoon" and page.evaluate("sent") is None, "it was sent before they saw it"
        assert "Hindi" in page.inner_text("[data-hint]"); page.click("[data-send]"); page.get_by_role("button", name="Khana khane").wait_for()
        assert page.evaluate("[sent.text, sent.said_en, sent.said_lang]") == ["khana khane ja raha hoon", "Going to eat", "hi-IN"] and page.inner_text("[data-show]") == "Aaram se khaiye!" and page.get_by_text("Good night").count() == 0
        page.evaluate("game.go('umpire')"); talk(); page.wait_for_function("document.querySelector('#excuse').value"); page.fill("#excuse", "sone ja raha hoon"); page.keyboard.press("Enter"); page.wait_for_function("sent.text === 'sone ja raha hoon'")
        assert page.evaluate("'said_en' in sent") is False, "the old English went along with the corrected words"
        for set_up, words in (("refuse = 'NotAllowedError'", "blocked"), ("refuse = 'NotFoundError'", "find a microphone"), ("refuse = ''; hearing = 422", "make out"), ("hearing = 501", "isn't available"), ("hearing = 500", "connection"), ("hearing = null; level = 0", "didn't hear")):
            page.evaluate(f"() => {{ {set_up}; return game.go('umpire'); }}"); page.fill("#excuse", "typed already"); page.click("[data-talk]")
            if "refuse = 'N" not in set_up: page.wait_for_function("!document.querySelector('[data-heard-all]').disabled"); page.click("[data-heard-all]")
            page.wait_for_function("w => document.querySelector('[data-hint]').textContent.includes(w)", arg=words); assert page.input_value("#excuse") == "typed already" and page.is_enabled("[data-send]")
        page.evaluate("() => { level = 1; log.length = 0; return game.go('umpire'); }"); page.click("[data-talk]"); page.wait_for_function("!document.querySelector('[data-heard-all]').disabled"); page.keyboard.press("Escape"); page.wait_for_selector("#excuse:visible")
        assert "hear" not in page.evaluate("log") and page.evaluate("document.body.dataset.screen") == "umpire", "cancel throws the recording away and stays here"
        page.evaluate("() => { answer = null; return game.go('umpire'); }"); page.fill("#excuse", "khana"); page.keyboard.press("Enter"); page.locator("[data-do=again]").wait_for(); assert page.evaluate("game.inn.runs") == 10
        page.evaluate("() => { answer = { heard: 'khana', lang_name: 'Hindi', verdict: 'retired_hurt' }; }"); page.locator("[data-do=again]").click(); page.locator("[data-do=close]").wait_for(); page.wait_for_timeout(150)
        page.evaluate("""() => { log.length = 0; late = 3000; answer = { heard: "papa hospital mein hain", lang_name: "Hindi", verdict: "serious" }; return game.go("umpire"); }""")
        page.fill("#excuse", "papa hospital mein hain"); page.keyboard.press("Enter"); page.wait_for_function("log.includes('asked 1')"); page.wait_for_timeout(200); kind = page.inner_text("[data-show]"); page.wait_for_timeout(3000)
        assert page.inner_text("[data-show]") == kind and page.evaluate("log") == ["asked 1"], "his old question came back after a serious answer"
        page.evaluate("""() => { late = 0; game.mic.ok = false; const long = "mujhe aaj bahut kaam hai yaar ".repeat(10), tamil = "பதினோராவது கதவுக்குப் பின்னாடி யாரோ மூச்சு விடுற சத்தம் ".repeat(3); answer = { heard: long, heard_en: long, lang_name: "Tamil", verdict: "not_out", line: { show: tamil, speak: tamil, en: long.slice(0, 150) } }; return game.go("umpire"); }""")
        page.click("[data-talk]"); assert "isn't available" in page.inner_text("[data-hint]"); page.fill("#excuse", "x"); page.keyboard.press("Enter"); page.wait_for_timeout(600); box = page.locator("[data-do=leaving]").bounding_box()
        assert box["y"] + box["height"] <= 640, "the button to leave is off the screen"
        page.evaluate("game.api.umpire = null; game.go('umpire')"); page.wait_for_timeout(300); runs = page.evaluate("game.inn.runs"); box = page.locator("[data-do=quiet]").bounding_box()
        for _ in range(3):
            page.mouse.click(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
        page.wait_for_timeout(200); assert runs and page.evaluate("game.inn.runs") == runs, "three impatient clicks lost the score"

@pytest.fixture
def our_words(tmp_path, monkeypatch):
    """shared/words.json with three lines, and a translator that says what it was asked."""
    from voice import words
    file = tmp_path / "words.json"; asked = []
    write = lambda **w: file.write_text(json.dumps(w), encoding="utf-8")
    monkeypatch.setattr(words, "FILE", file); monkeypatch.setattr(sarvam, "CACHE", tmp_path); words.known.clear(); words.resting.clear()
    def made(task, text, fields): asked.append(sorted(fields)); return {k: "\u0b85" + "".join(re.findall(r"{\w+}", json.loads(text)[k]["english"])) for k in fields}
    monkeypatch.setattr(sarvam, "as_json", made); monkeypatch.setattr(sarvam, "still_says", lambda *a: True); write(send={"en": "Send", "hinglish": "Bhejiye"}, safe={"en": "Your {n} is safe"}); yield types.SimpleNamespace(write=write, asked=asked, words=words); words.known.clear(); words.resting.clear()

def test_a_line_that_is_written_today_is_translated_today(our_words):
    get = lambda lang="ta-IN": web.get("/api/words?lang=" + lang).json()["words"]
    assert get() == {"send": "\u0b85", "safe": "\u0b85{n}"} and get() and our_words.asked == [["safe", "send"]], "once is enough"
    our_words.write(send={"en": "Send it"}, safe={"en": "Your {n} is safe"}, new={"en": "Something new"})
    assert set(get()) == {"send", "safe", "new"} and our_words.asked[1:] == [["new", "send"]], "only the new line and the changed one"
    our_words.words.known.clear(); assert len(get()) == 3 and len(our_words.asked) == 2, "still known after the server starts again"
    assert get("en-IN")["new"] == "Something new" and web.get("/api/words?lang=fr-FR").status_code == 422

def test_a_bad_translation_is_left_out(our_words, monkeypatch):
    for wrong in ("", "Send", "\u0905", "\u0b85 {x}", "\u0b85 \u2014 \u0b85", "\u0b85" * 200):
        monkeypatch.setattr(sarvam, "as_json", lambda task, text, fields: {k: wrong for k in fields}); our_words.words.known.clear(); our_words.words.resting.clear()
        assert web.get("/api/words?lang=ta-IN").json() == {"words": {}}, wrong
    def down(*a): our_words.asked.append("down"); raise RuntimeError("down")
    monkeypatch.setattr(sarvam, "as_json", down); our_words.words.resting.clear()
    for _ in range(5): assert web.get("/api/words?lang=ta-IN").json() == {"words": {}}
    assert our_words.asked.count("down") == 2, "a bad minute must not cost a call for every reader"

def test_nonsense_in_the_right_letters_is_asked_for_again(our_words, monkeypatch):
    """Eight lines of the Gujarati memory test were no Gujarati at all. The letters were right, so nobody noticed."""
    tries = []; monkeypatch.setattr(sarvam, "still_says", lambda en, own, lang: tries.append((sorted(en), lang)) or len(tries) > 1)
    assert set(web.get("/api/words?lang=ta-IN").json()["words"]) == {"send", "safe"} and tries == [(["Send", "Your {n} is safe"], "ta-IN")] * 2
    our_words.words.known.clear(); our_words.words.resting.clear(); [f.unlink() for f in sarvam.CACHE.glob("words-*")]; monkeypatch.setattr(sarvam, "still_says", lambda *a: False); assert web.get("/api/words?lang=ta-IN").json() == {"words": {}}, "then the English stays"

def test_the_kind_words_are_read_back_first(our_words, monkeypatch):
    our_words.write(serious={"en": "It's okay. You can go.", "careful": True}, send={"en": "Send"}); monkeypatch.setattr(sarvam, "lets_them_go", lambda words: False)
    assert web.get("/api/words?lang=ta-IN").json() == {"words": {"send": "\u0b85"}}
    our_words.words.resting.clear(); monkeypatch.setattr(sarvam, "lets_them_go", lambda words: True); assert "serious" in web.get("/api/words?lang=ta-IN").json()["words"]
    assert json.loads((ROOT / "shared/words.json").read_text(encoding="utf-8"))["serious"]["careful"] is True

def test_every_word_on_the_umpires_page_is_in_the_list():
    ours = json.loads((ROOT / "shared/words.json").read_text(encoding="utf-8")); page = (ROOT / "app/screens/umpire.js").read_text(encoding="utf-8")
    assert all(w["en"] and w["hinglish"] and sorted(re.findall(r"{\w+}", w["en"])) == sorted(re.findall(r"{\w+}", w["hinglish"])) for w in ours.values())
    assert set(re.findall(r'words\("(\w+)"', page)) | set(re.findall(r'paint\.(?:big|hint|live|ear)\("(\w+)"[,)]', page)) | set(re.findall(r'again\("(\w+)"', page)) <= set(ours)

def test_a_crowd_of_readers_at_once(tmp_path, monkeypatch):
    """Every judge turns a page in the same second. The counter used to fall over."""
    import accounts
    from concurrent.futures import ThreadPoolExecutor
    monkeypatch.delenv("DATABASE_URL", raising=False); monkeypatch.setattr(accounts, "FILE", tmp_path / "accounts.db"); accounts.tries.clear()
    def one(i):
        r = web.post("/api/log", data={"visitor": f"crowd{i}", "variant": "cricket", "event": "page", "page": 2}) if i % 3 else web.get("/api/stats")
        return None if r.status_code == 200 else r.text
    with ThreadPoolExecutor(16) as pool: bad = [r for r in pool.map(one, range(900)) if r]
    assert not bad, (len(bad), bad[:2])
    assert web.get("/api/stats").json()["cricket"]["people"] == 600

def test_a_voice_that_hangs_is_asked_for_again(monkeypatch):
    """The second call is played when the first one hangs, and one that fails at once is not asked for twice."""
    seen, slow = [], threading.Event()
    def record(*a): seen.append(a); return slow.wait(9) and b"late" if len(seen) == 1 else b"quick"
    monkeypatch.setattr(sarvam, "record", record); assert sarvam.quickly("x", "hi-IN", "v", 1) == b"quick" and len(seen) == 2; slow.set()
    monkeypatch.setattr(sarvam, "record", lambda *a: seen.append(a) or 1 / 0); seen.clear()
    with pytest.raises(ZeroDivisionError): sarvam.quickly("x", "hi-IN", "v", 1)
    assert len(seen) == 1

def test_a_word_that_shows_who_the_reader_is_counts_in_every_spelling():
    assert all(sarvam._tells(f"आप अंदर {w}") for w in ("जाएँगे", "जाएंगे", "जायेंगे")) and not sarvam._tells("आप अंदर जाइए") and not sarvam._tells("वो अंदर जाएँगे")

def test_the_presenter_does_not_see_the_last_reaction_again():
    send("presenter", round=3, text="Tara's father is alive", before="So the watchman lied... what a twist! What happens next?", **C)
    asked = [c[3] for c in calls("chat") if "YOU ASKED" in c[3]]; assert asked and all("What happens next?" in t and "watchman lied" not in t for t in asked)

def test_the_voice_goes_up_and_down_with_the_words():
    t = sarvam.tones("वो अकेला रह गया, घर में... अरे, ये किसकी आवाज़ है? ग्यारहवाँ दरवाज़ा खुल गया! Tara went inside. She sat down there"); up = [p for _, p, _ in t]
    assert up[2] > up[1] > 0 > up[0] and up[3:] == [0, 0] and t[0][2] < 1 < t[2][2], "low and slow, then up, then highest and faster, then plain"
    assert sarvam.tones("वो चला गया, हमेशा के लिए!", .95)[0][1:] == (.05, 1), "nobody shouts on a sad page"
    assert len(sarvam.tones("Six! And it is gone!")) == 1 and sarvam.tones("Tara")[0][0] == "Tara" and " ".join(w for w, *_ in sarvam.tones("One two three four! Five... six seven eight")) == "One two three four! Five... six seven eight", "no word is lost"
