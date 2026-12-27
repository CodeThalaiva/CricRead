"""The voice half against the free stand-in. No key, no credits."""
import base64, json, re, socket, time, types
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

def test_live_line_knows_what_was_read_and_nothing_more():
    r = send("line", hit=4, **C).json()
    assert r["show"] and r["audio"] and HINDI.search(r["speak"]) and r["lang"] == "hi-IN"
    prompt = calls("chat")[0][2]
    assert "Three steps went down" in prompt and "eleventh door" not in prompt and "Saharsh" not in prompt      # he mixes the reader into the story if he knows the name
    assert calls("tts")[0][1] == "ratan_hi_sports"

def test_the_judge_knows_the_score_so_it_is_no_spoiler():
    send("umpire", text="kal padhunga", **C)
    assert "The score is now 32" in str(calls("prism"))

TRAIN = 'SPEAK: "Train निकल गई!"\nSHOW: "Train nikal gayi!"\nEN: "The train has gone!"'

def test_two_commentators_sound_different():
    fake.S["line"] = TRAIN
    r = send("line", hit=6, **{**C, "box": "shayari"}).json(); assert re.match("Train nikal gayi (yaar|janaab|huzoor), .*chhakk", r["show"]) and calls("tts")[0][1] == "ashok_hi_character"
    fake.S["line"] = "SPEAK: The train has gone.\nSHOW: The train has gone.\nEN: The train has gone."
    r = send("line", hit=6, **{**C, "box": "shayari", "lang": "en-IN"}).json(); assert re.match("The train has gone, my (friend|dear), a six", r["show"]) and r["show"] == r["speak"]

@pytest.mark.parametrize("hit, word", [(1, "run|single"), (2, "do run"), (4, "chauka"), (6, "chhakk")])
def test_the_shot_is_ours_so_it_is_always_right_and_always_rhymes(hit, word):
    for box in ("sports", "shayari"):
        for speak, show, en in P.SHOT[box][hit]:
            assert speak.count("{}") == show.count("{}") == en.count("{}") == 1 and ("{n}" in speak) == ("{n}" in show) == ("{n}" in en) and re.search(word, show.lower())
            if box == "shayari": first, second = speak.split(", ", 1); assert first[-2:] == second.rstrip("!")[-2:], speak
    fake.S["line"] = TRAIN
    for _ in range(12):
        r = send("line", hit=hit, **C).json(); assert "Train nikal gayi!" in r["show"] and re.search(word, r["show"].lower()) and not re.search('[{}"]', "".join(r[k] for k in ("show", "speak", "en")))
    assert {c[1]["line"] for c in calls("prism")} == {'"The train has gone!"'}          # Prism judges the page only, so our words are never taken for a spoiler
    assert "Saharsh" not in str([sarvam.commentary(READ, hit) for _ in range(12)])        # a line that is kept in a book has no name in it

def test_live_lines_in_the_other_languages():
    fake.S["line"] = "SPEAK: ரயில் போயிடுச்சு!\nSHOW: ரயில் போயிடுச்சு!\nEN: The train has gone!"
    r = send("line", hit=6, **{**C, "lang": "ta-IN"}).json(); assert r["show"] == r["speak"] == "Six! ரயில் போயிடுச்சு!" and r["en"] == "Six! The train has gone!" and calls("tts")[0][1] == "aravind_ta_ads"

@pytest.mark.parametrize("change", [{"ahead": .9}, {"rude": .8}, {"line": "Sure! Here is a line."}, {"line": "SPEAK: " + "बहुत " * 18 + "\nSHOW: bahut\nEN: very"}, {"line": "SPEAK: Train निकल गई\nSHOW: Train nikal gayi"}])
def test_a_bad_live_line_is_refused(change):
    fake.S.update(change)
    assert send("line", hit=4, **C).status_code == 503

@pytest.mark.parametrize("line", [
    "SPEAK: और ये लगाया छक्का!\nSHOW: और ये लगाया छक्का!\nEN: That's a six!",
    "SPEAK: और ये लगाया छक्का!\nSHOW: Aur yeh lagaya chhakka!\nEN: और ये लगाया छक्का!",
    "SPEAK: और ये लगाया छक्का!",
    "SPEAK: Aur yeh lagaya chhakka!\nSHOW: Aur yeh lagaya chhakka!\nEN: That's a six!",
    "SPEAK: और ये কি ছক্কা!\nSHOW: Aur yeh ki chhakka!\nEN: That's a six!"])
def test_a_line_in_the_wrong_script_is_refused(line):
    """The real 105B sometimes repeats the Hindi script where Roman letters or English belong."""
    fake.S["line"] = line
    assert sarvam.write("{language} {show}", "hi-IN") is None

def test_prepared_lines_are_filled_in():
    r = send("say", key="start", **C).json(); assert "Saharsh" in r["show"] and "32" in r["en"] and r["audio"]
    r = send("say", key="walk", **C).json(); assert "24" in r["show"] and calls("tts")[-1][1] == sarvam.LANGS["hi-IN"]["umpire"]
    r = send("say", key="why_near", near={"mark": 50, "turns": 2}, **C).json(); assert "50" in r["show"] and "2" in r["show"]
    r = send("say", line=B["pages"][2]["line"], **C).json(); assert "Chhakka" in r["show"]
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
    r = send("umpire", files=AUDIO, **C).json()
    assert r["lang"] == lang and r["line"]["lang"] == answered and calls("tts")[0][2] == answered and r["lang_name"] == sarvam.lang_name(lang)
    assert f"Answer in {sarvam.LANGS[answered]['name']}" in calls("chat")[0][2]

def test_he_hears_three_ways_and_survives_losing_two():
    fake.S.update(lang="hi-IN", heard="कल पढ़ूँगा", english="I'll read tomorrow")
    r = send("umpire", files=AUDIO, **C).json()
    assert r["heard"] == "[roman] कल पढ़ूँगा" and r["heard_en"] == "I'll read tomorrow" and {c[2] for c in calls("stt")} == {"transcribe", "translit", "translate"}
    assert calls("stt")[0][1] == "audio/webm" and "Tara" in calls("stt")[0][3]
    fake.S["deaf_to"] = "translit"; assert send("umpire", files=AUDIO, **C).json()["heard"] == "कल पढ़ूँगा"
    fake.S["deaf_to"] = "transcribe"; assert send("umpire", files=AUDIO, client=quiet, **C).status_code >= 500

def test_the_second_ask_knows_the_first():
    send("umpire", text="I have other projects", round=2, before="kal padhunga", near={"mark": 50, "turns": 1}, **C)
    p = calls("chat")[0][2]
    assert "second excuse" in p and "kal padhunga" in p and "50 is only 1 page turns away" in p and "Three steps went down" in p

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

TAMIL = "SPEAK: நாளைக்கா? Not out!\nSHOW: நாளைக்கா? Not out!\nEN: "

@pytest.mark.parametrize("en", ["நாளைக்கா? Not out!", "நாளை? Tara is at the door."])
def test_a_good_tamil_line_is_kept_when_only_its_english_is_wrong(en, monkeypatch):
    monkeypatch.setattr(sarvam, "translate", lambda text, lang: f"[{lang}] Tomorrow?"); fake.S["line"] = TAMIL + en
    r = send("umpire", text="நாளைக்கு", **C).json(); assert r["line"]["speak"] == "நாளைக்கா? Not out!" and r["line"]["en"].startswith("[en-IN]") and r["line"]["lang"] == "ta-IN"

def test_he_tries_again_and_then_still_answers_in_their_language():
    fake.S.update(line=TAMIL + "Tomorrow? Not out!", ahead=.9)
    r = send("umpire", text="நாளைக்கு", round=2, **C).json(); assert r["verdict"] == "not_out" and len(calls("chat")) == 2
    assert r["line"]["lang"] == "ta-IN" and r["line"]["show"].startswith("[ta-IN]") and r["line"]["audio"]

def test_he_does_not_try_again_when_they_have_waited_long(monkeypatch):
    fake.S.update(line=TAMIL + "Tomorrow? Not out!", ahead=.9); ticks = iter([0, 4])
    monkeypatch.setattr(routes, "time", types.SimpleNamespace(time=time.time, monotonic=lambda: next(ticks)))
    r = send("umpire", text="நாளைக்கு", **C).json(); assert len(calls("chat")) == 1 and r["line"]["lang"] == "ta-IN"

def test_a_couplet_on_two_lines_stays_whole():
    fake.S["line"] = "SPEAK: ट्रेन गई छूट,\nदिल गया टूट!\nSHOW: Train gayi chhoot,\nDil gaya toot!\nEN: The train left,\nthe heart broke!\nRULES: all good"
    assert sarvam.write("{language} {show}", "hi-IN") == {"speak": "ट्रेन गई छूट, दिल गया टूट!", "show": "Train gayi chhoot, Dil gaya toot!", "en": "The train left, the heart broke!"}

def test_he_never_only_repeats_the_excuse():
    fake.S["line"] = 'SPEAK: "I am bored!"\nSHOW: "I am bored!"\nEN: "I am bored!"'
    assert "line" not in send("umpire", text="I am bored", **{**C, "lang": "en-IN"}).json()

@pytest.mark.parametrize("said, wanted, never", [("kal padhunga", "platform", "save your seat"), ("I am sleepy", "save your seat", "platform")])
def test_he_argues_only_with_weak_excuses(said, wanted, never):
    r = send("umpire", text=said, **C).json(); prompts = [c[2] for c in calls("chat")]      # the "not out" he wrote in advance may arrive last, so look at all of them
    assert (r["verdict"] == "not_out") == (wanted == "platform") and any(wanted in p and never not in p.split("EXAMPLES")[1] for p in prompts if "EXAMPLES" in p), prompts

def test_a_guess_never_reaches_someone_with_a_serious_reason():
    """He starts writing "not out" before the judge has decided. That line must be thrown away, and never be spoken."""
    r = send("umpire", text="papa hospital mein hain", **C).json()
    assert r["verdict"] == "serious" and "line" not in r and not calls("tts")

def test_twelfth_man():
    assert send("meaning", **{**C, "read": "She stopped to trim it."}).json()["text"] == "[hi-IN] She stopped to trim it."
    assert send("meaning", **{**C, "read": " "}).status_code == 422
    r = send("meaning", text="a mischievous smile came to her face", explain=True, **{**C, "lang": "en-IN", "read": "mischievous"}).json(); assert r["text"] and "[" not in r["text"] and "ten-year-old" in calls("chat")[-1][2], "an English reader of an English book gets simple words, not the same word again"

def test_an_outage_is_never_a_pass():
    fake.S["down"] = True
    for path, more in (("stumps", {"stumps": STUMPS, "text": "eleven, nobody, tape"}), ("umpire", {"text": "kal"}), ("line", {"hit": 4}), ("meaning", {})):
        assert send(path, client=quiet, **more, **C).status_code >= 500, path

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

def test_every_voice_exists():
    for lang in sarvam.LANGS.values():
        assert all(v in fake.SPEAKERS for k, v in lang.items() if k != "name"), lang

def test_stats_compare_cricket_with_the_plain_reader(monkeypatch):
    import sqlite3
    d = sqlite3.connect(":memory:", check_same_thread=False); d.execute("CREATE TABLE log (visitor TEXT, variant TEXT, event TEXT, page INT, at REAL)"); monkeypatch.setattr(routes, "db", d)
    def log(v, var, e, p): web.post("/api/log", data={"visitor": v, "variant": var, "event": e, "page": p}); time.sleep(.01)
    for p in (22, 24, 26): log("a", "cricket", "page", p)
    log("a", "cricket", "ask", 28); log("a", "cricket", "page", 28); log("b", "cricket", "ask", 22); log("c", "quiet", "page", 22); log("c", "quiet", "leave", 24)
    r = web.get("/api/stats").json()
    assert r["cricket"] == {"people": 2, "pages_each": 2.0} and r["quiet"]["pages_each"] == 1.0 and (r["tried_to_quit"], r["then_read_on"]) == (2, 1)

def test_try_it_reports_every_call(capsys, tmp_path, monkeypatch):
    from voice import try_it
    monkeypatch.setattr(try_it, "out", tmp_path / "listen"); try_it.results.clear(); try_it.main(); said = capsys.readouterr().out
    assert not re.search(r"^  FAILED", said, re.M), said
    assert len(re.findall(r"^  works", said, re.M)) == try_it.count and len(list((tmp_path / "listen").glob("*.mp3"))) == len(try_it.VOICES)
    try_it.attempt("a broken call", lambda: 1 / 0); assert re.search(r"^  FAILED .*division by zero", capsys.readouterr().out)

def test_no_key_means_the_app_plays_its_stand_in(monkeypatch):
    monkeypatch.setattr(sarvam, "READY", False); assert web.get("/api/health").json()["ok"] is False

def test_lines_that_never_change_are_recorded_once(tmp_path, monkeypatch):
    from voice import prepare
    monkeypatch.setattr(sarvam, "RECORDED", tmp_path / "recorded"); monkeypatch.setattr("sys.argv", ["prepare", "--yes"])
    want = prepare.wanted(); assert len(want) > 60 and not any("{" in text for _, _, text in want.values())
    real, first = sarvam.record, []
    def odd(*a):
        first.append(a); return {3: lambda: 1 / 0, 9: lambda: base64.b64encode(b"0" * 200_000).decode()}.get(len(first), lambda: real(*a))()
    monkeypatch.setattr(sarvam, "record", odd)
    prepare.main(); made = list((tmp_path / "recorded").glob("*.mp3"))
    assert len(calls("tts")) == len(want) == len(made) == len(first) - 2 and all(f.stat().st_size < prepare.LONG for f in made)          # one answer never came and one voice dragged: both are tried again, and nothing stops
    prepare.main(); r = send("say", key="chant", **C).json(); assert r["audio"] and len(calls("tts")) == len(want)          # nothing is paid for twice

def test_the_presenter_asks_three_questions():
    """At the end of the day. Round 0 is his first question, and the third is always what happens next. He may only talk about finished pages."""
    ask = lambda n, **k: send("presenter", round=n, **{**C, "read": "Tara found an eleventh door.", **k})
    r = ask(0).json(); assert r["heard"] == "" and r["line"]["speak"] and r["line"]["audio"] and not calls("prism") == [] and "Tara found an eleventh door" in calls("chat")[0][2]
    r = ask(1, text="the door surprised me").json(); assert r["heard"] == "the door surprised me" and r["verdict"] == "go_on" and r["line"]["audio"] and any("the door surprised me" in c[2] for c in calls("chat"))
    before = len(calls("chat")); r = ask(2, text="nobody").json(); assert r["line"]["show"] == "Last question. What do you think happens next?" and len(calls("chat")) == before, "always the same words, already recorded"
    r = ask(3, text="her father is there", before="nobody").json(); assert r["line"]["audio"] and r["verdict"] == "go_on"
    assert ask(1).status_code == 422, "nothing was heard"

def test_the_presenter_makes_no_joke_of_real_trouble():
    r = send("presenter", round=1, text="papa hospital mein hain", **C).json(); assert r["verdict"] == "serious" and "line" not in r

def test_the_presenter_has_words_when_sarvam_does_not():
    fake.S["line"] = "nonsense"; r = send("presenter", round=0, lang="en-IN", **{k: v for k, v in C.items() if k != "lang"}).json(); assert r["line"]["show"] == "Which moment in today's pages surprised you most?"

@pytest.mark.parametrize("lang, heard, line, bye", [
    ("hi-IN", "padhai karne ja raha hoon", "SPEAK: पढ़ाई पहले!\nSHOW: Padhai pehle!\nEN: Studies first!\nBYE: Padhne ja raha hoon.", "Padhne ja raha hoon"),
    ("hi-IN", "bhook lagi hai", "SPEAK: खाना खाइए!\nSHOW: Khaana khaiye!\nEN: Go and eat!\nBYE: खाना खाने", None),
    ("en-IN", "I am sleepy", "SPEAK: Sleep well!\nBYE: a very long button that never ends at all", None),
    ("ta-IN", "I am sleepy", "SPEAK: நல்லா தூங்குங்க!\nSHOW: நல்லா தூங்குங்க!\nEN: Sleep well!\nBYE: தூங்கப் போறேன்", "தூங்கப் போறேன்")])
def test_the_button_to_leave_fits_the_reason(lang, heard, line, bye, monkeypatch):
    fake.S["line"] = line; monkeypatch.setattr(sarvam, "umpire", lambda said: {"verdict": "retired_hurt", "sure": .9})
    r = send("umpire", text=heard, said_lang=lang, **C).json(); prompts = [c[2] for c in calls("chat")]      # the "not out" he wrote in advance may arrive last
    assert r["line"].get("bye") == bye and any("Say good night only if they are going to sleep" in p and "\nBYE: the words" in p for p in prompts)

def test_someone_who_may_go_hears_about_their_day_and_not_about_the_story():
    """The spoiler check used to refuse "all the best for your exam", so people who were off to study or to eat heard a line from the list."""
    fake.S["line"] = "SPEAK: All the best for your exam! Your page is safe.\nSHOW: All the best for your exam! Your page is safe.\nEN: All the best for your exam! Your page is safe.\nBYE: Off to study"
    r = send("umpire", text="I have an exam", near={"mark": 50, "turns": 2}, **C).json(); mine = [c[2] for c in calls("chat") if "\nBYE: the words" in c[2]]
    assert r["verdict"] == "retired_hurt" and mine and all("Three steps went down" not in p and "50 is only" not in p for p in mine)
    checks = [c for c in calls("prism") if "odd" in c[2]]; assert checks and checks[0][1]["reader_said"] == "I have an exam" and "not the story" in checks[0][2]["ahead"]["instructions"]
    fake.S["odd"] = .9; r = send("umpire", text="I have an exam", **C).json(); assert "All the best" not in str(r.get("line")), "a line that doesn't fit the reason must not be shown"

def test_nobody_gets_a_leaving_button_while_he_still_argues():
    send("umpire", text="kal padhunga", **C); assert all("\nBYE:" not in c[2] for c in calls("chat"))

def test_hearing_only_writes_down_and_judges_nothing():
    fake.S.update(lang="ta-IN", heard="நாளைக்கு", english="Tomorrow")
    r = send("hear", files=AUDIO, **C).json(); assert r == {"heard": "நாளைக்கு", "heard_en": "Tomorrow", "lang": "ta-IN", "lang_name": "Tamil"} and {c[0] for c in fake.CALLS} == {"stt"}
    r = send("umpire", text=r["heard"], said_en=r["heard_en"], said_lang=r["lang"], **C).json(); assert r["lang"] == "ta-IN" and "நாளைக்கு (Tomorrow)" in str(calls("prism")) and not calls("lid"), "he already knows the language"
    fake.S.update(heard=" ", english=""); assert send("hear", files=AUDIO, **C).status_code == 422 and send("hear", **C).status_code == 422
    fake.S["down"] = True; assert send("hear", files=AUDIO, client=quiet, **C).status_code >= 500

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
        page.wait_for_timeout(150); assert page.evaluate("log") == ["says why"], "the microphone opens only when they press it"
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
        page.evaluate("""() => { log.length = 0; late = 600; answer = { heard: "papa hospital mein hain", lang_name: "Hindi", verdict: "serious" }; return game.go("umpire"); }""")
        page.fill("#excuse", "papa hospital mein hain"); page.keyboard.press("Enter"); page.wait_for_timeout(200); kind = page.inner_text("[data-show]"); page.wait_for_timeout(900)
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
    monkeypatch.setattr(sarvam, "as_json", made); write(send={"en": "Send", "hinglish": "Bhejiye"}, safe={"en": "Your {n} is safe"}); yield types.SimpleNamespace(write=write, asked=asked, words=words); words.known.clear(); words.resting.clear()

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

def test_the_kind_words_are_read_back_first(our_words, monkeypatch):
    our_words.write(serious={"en": "It's okay. You can go.", "careful": True}, send={"en": "Send"}); monkeypatch.setattr(sarvam, "lets_them_go", lambda words: False)
    assert web.get("/api/words?lang=ta-IN").json() == {"words": {"send": "\u0b85"}}
    our_words.words.resting.clear(); monkeypatch.setattr(sarvam, "lets_them_go", lambda words: True); assert "serious" in web.get("/api/words?lang=ta-IN").json()["words"]
    assert json.loads((ROOT / "shared/words.json").read_text(encoding="utf-8"))["serious"]["careful"] is True

def test_every_word_on_the_umpires_page_is_in_the_list():
    ours = json.loads((ROOT / "shared/words.json").read_text(encoding="utf-8")); page = (ROOT / "app/screens/umpire.js").read_text(encoding="utf-8")
    assert all(w["en"] and w["hinglish"] and sorted(re.findall(r"{\w+}", w["en"])) == sorted(re.findall(r"{\w+}", w["hinglish"])) for w in ours.values())
    assert set(re.findall(r'words\("(\w+)"', page)) | set(re.findall(r'paint\.(?:big|hint|live|ear)\("(\w+)"[,)]', page)) | set(re.findall(r'again\("(\w+)"', page)) <= set(ours)

def test_a_crowd_of_readers_at_once(monkeypatch):
    """Every judge turns a page in the same second. One connection to the counter can't do two things at a time, and it used to fall over."""
    import sqlite3
    from concurrent.futures import ThreadPoolExecutor
    from voice import routes
    mine = sqlite3.connect(":memory:", check_same_thread=False); mine.execute("CREATE TABLE log (visitor TEXT, variant TEXT, event TEXT, page INT, at REAL)"); monkeypatch.setattr(routes, "db", mine)
    def one(i):
        try: routes.record(f"crowd{i}", "cricket", "page", 2) if i % 3 else routes.stats()
        except Exception as e: return repr(e)
    with ThreadPoolExecutor(16) as pool: bad = [r for r in pool.map(one, range(900)) if r]
    assert not bad, (len(bad), bad[:2])
    assert mine.execute("SELECT COUNT(*) FROM log").fetchone()[0] == 600
