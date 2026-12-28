"""The voice half of the server. shared/API.md is the contract. OWNER: person 1.
Every call carries all it needs, so nothing here looks up a book. If a call fails, the app shows bad light and nobody loses anything."""
import json, logging, random, sqlite3, threading, time
from collections import defaultdict, deque
from pathlib import Path
from fastapi import APIRouter, File, Form, HTTPException, Request, UploadFile
from pydantic import BaseModel, Field, ValidationError
from voice import prompts as P, sarvam, words as ours

log = logging.getLogger("voice")
router = APIRouter()
ROOT = Path(__file__).resolve().parent.parent
SAY = json.loads((ROOT / "shared/lines.json").read_text(encoding="utf-8"))["say"]
UMPIRE = ("why", "why_near", "not_out_1", "not_out_2", "retired_hurt", "short_time", "wrong_book", "walk")      # he says these, not the commentator
PRESENTER = ("presenter_first", "presenter_second", "presenter_next", "presenter_bye", "presenter_serious")
MAX_AUDIO = 2_000_000                                     # fifteen seconds of speech is far below this

class Line(BaseModel):
    show: str = Field(max_length=300); speak: str = Field(max_length=300); en: str = Field("", max_length=300)

class Stump(BaseModel):
    cue: str = Field(max_length=60); idea: str = Field(max_length=200)

class Near(BaseModel):
    mark: int; turns: int; runs: int = 0

class Ask(BaseModel):
    """What the app may send. API.md says which call needs which field."""
    name: str = "Batter"; runs: int = 0; page: int = 0
    lang: str = "hi-IN"; box: str = "sports"
    read: str = Field("", max_length=6000)                # only what the reader has finished. Never the page after it.
    names: list[str] = []
    text: str = Field("", max_length=300)                 # a typed answer
    explain: bool = False                                 # meaning: an English book for someone who reads English
    hit: int = 0; key: str = ""; line: Line | None = None
    said_lang: str = ""; said_en: str = Field("", max_length=600)      # with a text that came from /hear and was not changed: what Saaras already knew about it
    round: int = 1; before: str = Field("", max_length=300); near: Near | None = None
    stumps: list[Stump] = Field([], max_length=3)

def ask(data: str) -> Ask:
    try:
        a = Ask.model_validate_json(data or "{}")
    except ValidationError as e:
        raise HTTPException(422, f"The app sent something wrong: {e.errors()[0]['loc']} {e.errors()[0]['msg']}")
    # the name gets shouted on air, so letters and spaces only
    a.name = " ".join("".join(c for c in a.name if c.isalpha() or c.isspace() or "\u0900" <= c <= "\u0d7f").split())[:16] or "Batter"
    a.lang = a.lang if a.lang in sarvam.LANGS else "hi-IN"
    a.box = a.box if a.box in P.MANNER else "sports"
    return a

recent: dict[str, deque] = defaultdict(deque)
def guard(request: Request, limit: int = 300, window: int = 600):
    """The credits sit behind a public link, so one address gets 300 calls in ten minutes. A whole hostel can share one address."""
    ip = request.headers.get("x-forwarded-for", request.client.host).split(",")[0].strip()   # on a host, request.client is the proxy
    q, now = recent[ip], time.time()
    while q and now - q[0] > window:
        q.popleft()
    q.append(now)
    if len(q) > limit:
        raise HTTPException(429, "Too many calls. Try again in a few minutes.")

def with_voice(line: dict, lang: str, role: str) -> dict:
    try:
        return {**line, "lang": lang, "audio": sarvam.speak(line["speak"], lang, role)}
    except LookupError:
        return {**line, "lang": lang}
    except Exception:
        log.exception("no voice, the app only shows the words")
        return {**line, "lang": lang}

def answer(a: Ask, audio: UploadFile | None) -> dict:
    """What the reader said or typed: heard, heard_en and lang."""
    if a.text.strip():
        known = a.said_lang if a.said_lang in sarvam.LANGS or a.said_lang in sarvam.ONLY_HEARD else ""
        said = {"heard": a.text.strip(), "heard_en": a.said_en.strip() if known else "", "lang": known or sarvam.language(a.text) or a.lang}
    elif audio:
        said = sarvam.hear(audio.file.read(MAX_AUDIO), audio.content_type or "", a.names)
    else:
        said = {"heard": ""}
    if not said["heard"]:
        raise HTTPException(422, "Nothing was heard")
    return said


@router.get("/health")
def health():
    return {"ok": sarvam.READY, "speaks": {k: v["name"] for k, v in sarvam.LANGS.items()}, "hears": {k: sarvam.lang_name(k) for k in (*sarvam.LANGS, *sarvam.ONLY_HEARD)}}

@router.post("/line")
def line(request: Request, data: str = Form()):
    """Live commentary. The app asks for it while the reader is still on the page, so it is ready at the turn."""
    guard(request)
    a = ask(data)
    if a.hit not in P.SHOT["sports"] or not a.read:
        raise HTTPException(422, "line needs hit (1, 2, 4 or 6) and read")
    for _ in range(2):                                     # they are still reading, so a second try costs nobody any time
        got = sarvam.commentary(a.read, a.hit, a.lang, a.box, a.name)
        if got:
            return with_voice(got, a.lang, a.box)
    raise HTTPException(503, "The line was not good enough, use the prepared one")

@router.post("/say")
def say(request: Request, data: str = Form()):
    """Speaks a prepared line. Send the line itself, and its key if it has one, because the key decides whose voice it is. With only a key, one is picked."""
    guard(request)
    a = ask(data)
    if a.line:
        raw = a.line.model_dump()
    elif a.key in SAY:
        raw = random.choice(SAY[a.key].get(a.box) or SAY[a.key]["sports"])
    elif a.key:
        raise HTTPException(404, "No such line")
    else:
        raise HTTPException(422, "say needs key or line")
    role = role_of(a.key, a.box)
    if not sarvam.READY and a.lang not in ("hi-IN", "en-IN"):
        raise HTTPException(503, "This language needs a Sarvam key")
    return with_voice(sarvam.localise(filled(raw, a), a.lang), a.lang, role)

def role_of(key: str, box: str) -> str:
    return "umpire" if key in UMPIRE else "woman" if key == "call" else "presenter" if key in PRESENTER else box

def filled(raw: dict, a: Ask) -> dict:
    """A prepared line with the name and the numbers in it."""
    facts = {"{n}": a.name, "{r}": str(a.runs), "{p}": str(a.page), "{mark}": str(a.near.mark if a.near else 50), "{turns}": str(a.near.turns if a.near else 1)}
    full = {}
    for k in ("show", "speak", "en"):
        full[k] = raw[k]
        for hole, value in facts.items():
            full[k] = full[k].replace(hole, value)
    return full

@router.get("/words")
def words(request: Request, lang: str):
    """The words of shared/words.json in this language, translated by Sarvam when somebody first needs them. Only our own file, so nobody can use our key to translate theirs."""
    guard(request)
    if lang not in (*sarvam.LANGS, "hinglish"):
        raise HTTPException(422, "No such language")
    return {"words": ours.translated(lang) if sarvam.READY else {}}

@router.post("/hear")
def hear(request: Request, data: str = Form(), audio: UploadFile = File()):
    """Only writes down what they said, so that they can read it, correct it and then send it. Nothing is judged and nothing is kept."""
    guard(request)
    a = ask(data)
    said = answer(a.model_copy(update={"text": ""}), audio)
    return {**said, "lang_name": sarvam.lang_name(said["lang"] or a.lang)}

@router.post("/umpire")
def umpire(request: Request, data: str = Form(), audio: UploadFile | None = File(None)):
    """One turn of the talk. He may ask twice. The app sends round 1 or 2 and what was said before."""
    guard(request)
    a = ask(data)
    began, said = time.monotonic(), answer(a, audio)
    lang = sarvam.can_speak(said["lang"], a.lang)
    key = lambda verdict: f"not_out_{2 if a.round >= 2 else 1}" if verdict == "not_out" else verdict
    def write(verdict):
        job, bye = key(verdict), verdict == "retired_hurt"      # someone who may go hears about their own day, not about the story
        read = "(leave the story out of it)" if bye else a.read or "(nothing yet)"
        return sarvam.write(P.UMPIRE, lang, manner=P.MANNER[a.box], said=said["heard"], name=a.name, runs=a.runs, read=read, job=P.JOB[job], last=read[-300:],
                            example=P.EXAMPLE[("umpire" if verdict == "not_out" else "let_go") + ("" if lang == "hi-IN" else "_en")],
                            before=f'\nEARLIER THEY SAID\n"{a.before}"\n' if a.before else "",
                            bye=P.BYE.format(language=sarvam.lang_name(lang), letters=", in Roman letters" if lang == "hi-IN" else "") if bye else "",
                            near=f"Their {a.near.mark} is only {a.near.turns} page turns away. Use that." if a.near and not bye else "")
    guess = sarvam.together.submit(write, "not_out")      # most excuses are weak, so he starts on that answer while the judge is still deciding
    call = sarvam.umpire(f"{said['heard']} ({said['heard_en']})" if said["heard_en"] else said["heard"])
    out = {**said, "lang_name": sarvam.lang_name(said["lang"] or a.lang), **call}
    if call["verdict"] == "serious":                      # only ever the prepared, kind line. The guess is thrown away unread.
        return out
    for go in range(2):                                    # a line can be refused, and the second one is nearly always fine
        if go and time.monotonic() - began > (3 if call["verdict"] == "not_out" else 6):      # a good reason has no line written in advance, so it gets longer. They are waiting. A prepared line now is better than a live one after eight seconds
            break
        try:
            got = guess.result() if call["verdict"] == "not_out" and go == 0 else write(call["verdict"])
            echo = got and got["speak"].strip(' ."?!।').lower() == said["heard"].strip(' ."?!।').lower()      # now and then he only repeats the excuse
            if got and not echo:
                voice = sarvam.together.submit(with_voice, got, lang, "umpire")      # recorded during the check, and thrown away if the check fails
                if sarvam.is_fine({**got, "en": f"{got['en'] or got['speak']} {got.get('bye', '')}".strip()}, f"{a.read}\n{said['heard']}" + P.MATCH.format(name=a.name, page=a.page, runs=a.runs) + P.RULINGS, (said["heard_en"] or said["heard"]) if call["verdict"] == "retired_hurt" else ""):
                    return {**out, "line": {**voice.result(), **({"en": ""} if lang == "en-IN" else {})}}      # English needs no English under it
            log.warning("his line for %s was refused: %s", call["verdict"], "it failed the check" if got and not echo else "it only repeated them" if got else "wrong shape")      # never what they said
        except Exception:
            log.exception("no live line")
            break                                          # Sarvam is in trouble, so don't make them wait again
    if lang != a.lang:                                     # the app has a prepared line, but only in the commentary's language, and they spoke another one
        try:
            out["line"] = with_voice(sarvam.localise(filled(random.choice(SAY[key(call["verdict"])]["sports"]), a), lang), lang, "umpire")
        except Exception:
            log.exception("no prepared line in their language, the app will use its own")
    return out

@router.post("/stumps")
def stumps(request: Request, data: str = Form(), audio: UploadFile | None = File(None)):
    """The wicket ball: was each of the three ideas in what the reader said?"""
    guard(request)
    a = ask(data)
    if len(a.stumps) != 3:
        raise HTTPException(422, "stumps needs exactly three")
    said = answer(a, audio)
    sure = sarvam.stumps(said, [(s.cue, s.idea) for s in a.stumps])
    return {**said, "lang_name": sarvam.lang_name(said["lang"] or a.lang),
            "stumps": [{**s.model_dump(), "p": p, "call": c} for s, p, c in zip(a.stumps, sure, sarvam.calls(sure))]}

@router.post("/presenter")
def presenter(request: Request, data: str = Form(), audio: UploadFile | None = File(None)):
    """The talk after the day's play. round 0: his first question. 1 to 3: what they answered, and he asks on or says good night. The third question is always the same one."""
    guard(request)
    a = ask(data)
    said = answer(a, audio) if a.round else {"heard": "", "heard_en": "", "lang": a.lang}
    lang, job = sarvam.can_speak(said["lang"], a.lang), a.round if a.round in P.ASKS else 2
    def write():
        for _ in range(2):
            got = sarvam.write(P.PRESENTER, lang, name=a.name, read=a.read or "(nothing yet)", job=P.ASKS[job], example=P.ask_example(job, lang == "hi-IN"), said=f'\nTHEY SAID\n"{said["heard"]}"\n' if a.round else "")
            if got and sarvam.is_fine(got, f"{a.read}\n{said['heard']}\n{said['heard_en']}\nThe reader is called {a.name}."):
                return got
    live = sarvam.together.submit(write) if job != 2 else None
    if a.round:                                            # real trouble? Then there is no question and no show
        said = {**said, "verdict": "serious" if sarvam.in_trouble(f"{said['heard']} ({said['heard_en']})" if said["heard_en"] else said["heard"], a.read) else "go_on"}
        if said["verdict"] == "serious":
            return said
    try:
        line = live and live.result()
    except Exception:
        log.exception("the presenter has no live line"); line = None
    line = line or sarvam.localise(random.choice(SAY[PRESENTER[job]]["sports"]), lang)
    return {**said, "line": with_voice(line, lang, "presenter")}

@router.post("/call")
def call(request: Request, data: str = Form()):
    """Before the book opens again after a talk with the umpire, somebody from the story phones. read: only the pages they have finished."""
    guard(request)
    a = ask(data)
    if not a.read.strip():
        raise HTTPException(422, "call needs read")
    got = sarvam.call(a.read, a.lang, a.names)
    if not got:
        raise HTTPException(503, "The call was not good enough, use the prepared one")
    return {"who": got["who"], "line": with_voice(got["line"], a.lang, got["voice"])}

@router.post("/new_ball")
def new_ball(request: Request, data: str = Form(), audio: UploadFile | None = File(None)):
    """The next morning: one idea from the pages they have finished. Nobody can get out on it, so a close answer is enough."""
    guard(request)
    a = ask(data)
    if len(a.stumps) != 1:
        raise HTTPException(422, "new_ball needs exactly one stump")
    said = answer(a, audio)
    sure = sarvam.stumps(said, [(a.stumps[0].cue, a.stumps[0].idea)])
    return {**said, "lang_name": sarvam.lang_name(said["lang"] or a.lang), "held": sarvam.calls(sure)[0] != "gone"}

@router.post("/meaning")
def meaning(request: Request, data: str = Form()):
    guard(request)
    a = ask(data)
    if not a.read.strip():
        raise HTTPException(422, "meaning needs read: the words to explain")
    if a.lang == "en-IN" and a.explain:
        return {"text": sarvam.explain(a.read.strip()[:300], a.text)}
    return {"text": sarvam.translate(a.read.strip()[:1000], a.lang)}


# ---------- how people play. It proves whether the cricket works: /?quiet is the same book with no cricket. ----------
db = sqlite3.connect(ROOT / "game.db", check_same_thread=False)
one_at_a_time = threading.Lock()                          # the requests come from many threads, and share this one connection
db.execute("CREATE TABLE IF NOT EXISTS log (visitor TEXT, variant TEXT, event TEXT, page INT, at REAL)")

@router.post("/log")
def record(visitor: str = Form(), variant: str = Form(), event: str = Form(), page: int = Form()):
    with one_at_a_time, db:
        db.execute("INSERT INTO log VALUES (?,?,?,?,?)", (visitor[:20], variant[:8], event[:8], page, time.time()))
    return {"ok": True}

@router.get("/stats")
def stats():
    """Do people read further with cricket than without it?"""
    out = {}
    with one_at_a_time:
        for variant, people, pages in db.execute("""SELECT variant, COUNT(*), AVG(n) FROM (SELECT variant, visitor,
                COUNT(DISTINCT CASE WHEN event='page' THEN page END) n FROM log GROUP BY variant, visitor) GROUP BY variant"""):
            out[variant] = {"people": people, "pages_each": round(pages, 1)}
        asked, stayed = db.execute("""SELECT COUNT(*), COALESCE(SUM(EXISTS(SELECT 1 FROM log p WHERE p.visitor=a.visitor AND p.event='page' AND p.at>a.at)),0)
                FROM (SELECT visitor, MIN(at) at FROM log WHERE event='ask' GROUP BY visitor) a""").fetchone()
    return {**out, "tried_to_quit": asked, "then_read_on": stayed}
