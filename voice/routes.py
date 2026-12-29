"""The voice half of the server. shared/API.md is the contract. OWNER: person 1.
Every call carries all it needs, so nothing here looks up a book. If a call fails, the app shows bad light and nobody loses anything."""
import hmac, json, logging, math, random, re, time
from collections import defaultdict, deque
from pathlib import Path
from typing import Literal
from fastapi import APIRouter, File, Form, HTTPException, Request, UploadFile
from pydantic import BaseModel, Field, ValidationError
import accounts
from voice import debate, prompts as P, sarvam, show, words as ours

log = logging.getLogger("voice")
router = APIRouter()
ROOT = Path(__file__).resolve().parent.parent
SAY = json.loads((ROOT / "shared/lines.json").read_text(encoding="utf-8"))["say"]
WHOSE = {      # who says a prepared line. Everything that isn't here belongs to the caller, sports or shayari
    "sports": ("c1", "c2", "c4", "c6", "c50", "c100"),      # the ball itself is always called by him, and the poet waits for the end of the over
    "umpire": ("hold", "why", "why_near", "not_out_1", "not_out_2", "retired_hurt", "short_time", "wrong_book", "walk"),
    "presenter": ("presenter_first", "presenter_second", "presenter_next", "presenter_bye"),
    "friend": ("near", "waah", "bravo", "friend_safe", "friend_call", "friend_free_hit", "friend_review", "friend_held", "friend_missed"), "soft": ("friend_out",),
    "toss": ("toss_six", "toss_out", "rule"), "morning": ("morning",), "night": ("stumps_day", "finish", "reel_open", "reel_close"), "woman": ("call",),
}
SILENT = ("serious", "presenter_serious")                 # kind words on the screen. No voice, no crowd
ROLE = {key: role for role, keys in WHOSE.items() for key in keys}
MAX_AUDIO = 2_000_000                                     # fifteen seconds of speech is far below this

class Line(BaseModel):
    show: str = Field(max_length=300); speak: str = Field(max_length=300); en: str = Field("", max_length=300)

class Stump(BaseModel):
    cue: str = Field(max_length=60); idea: str = Field(max_length=200)

class Near(BaseModel):
    mark: int; turns: int; runs: int = 0

class Caller(BaseModel):
    """Who phones from an added book: `call` on its pages, made by books/make_book.py."""
    who: str = Field(max_length=24); roman: str = Field(max_length=40); role: Literal["woman", "man", "girl", "boy"]; moment: str = Field(max_length=160); hook: str = Field("", max_length=120); mood: str = Field("", max_length=40)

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
    keep: bool = False                                    # umpire: they picked lang themselves, so he answers in it, whatever they speak
    round: int = 1; before: str = Field("", max_length=300); near: Near | None = None
    stumps: list[Stump] = Field([], max_length=3)
    caller: Caller | None = None                          # call: who phones, when the book knows it
    now: Line | None = None                               # umpire: where the story stands, as /live "why" gave it
    title: str = Field("", max_length=300); today: int = 0; cues: list[str] = Field([], max_length=3)      # live
    free: bool = False                                    # say: only if it is recorded already. The stand-in asks like this

def ask(data: str) -> Ask:
    try:
        a = Ask.model_validate_json(data or "{}")
    except ValidationError as e:
        raise HTTPException(422, f"The app sent something wrong: {e.errors()[0]['loc']} {e.errors()[0]['msg']}")
    # the name gets shouted on air, so letters and spaces only
    a.name = " ".join("".join(c for c in a.name if c.isalpha() or c.isspace() or "\u0900" <= c <= "\u0d7f").split())[:16] or "Batter"
    a.lang = a.lang if a.lang in sarvam.LANGS else "hi-IN"
    a.box = a.box if a.box in P.CALLER else "sports"
    a.title, a.cues = " ".join(re.sub(r'["“”{}\n]', " ", a.title).split())[:80], [c[:60] for c in a.cues]
    return a

def address(request: Request) -> str:
    return request.headers.get("x-forwarded-for", request.client.host).split(",")[0].strip()      # on a host, request.client is the proxy

told: dict[str, deque] = defaultdict(lambda: deque(maxlen=60))
def unheard(request: Request, lines: list[tuple]) -> tuple:
    """One that this reader hasn't heard lately."""
    heard = told[address(request)]
    one = random.choice([l for l in lines if l[0] not in heard] or lines)
    heard.append(one[0])
    return one

recent: dict[str, deque] = defaultdict(deque)
def guard(request: Request, limit: int = 300, window: int = 600):
    """The credits sit behind a public link, so one address gets 300 calls in ten minutes. A whole hostel can share one address."""
    q, now = recent[address(request)], time.time()
    while q and now - q[0] > window:
        q.popleft()
    q.append(now)
    if len(q) > limit:
        raise HTTPException(429, "Too many calls. Try again in a few minutes.")

def nothing(why: str) -> dict:
    """Sarvam has answered, and what it wrote did not pass the checks. That is no failure, so it is no error: the app plays a prepared line."""
    return {"none": why}

def with_voice(line: dict, lang: str, role: str, pace: float = 0, free: bool = False) -> dict:
    line = {**line, "lang": lang, **({"en": ""} if lang == "en-IN" else {})}      # English needs no English under it
    if "audio" in line:
        return line
    try:
        return {**line, "audio": sarvam.speak(line["speak"], lang, role, pace, free)}
    except LookupError:
        return line                                        # no key. The words are on the screen
    except Exception:
        log.exception("no voice, so it is only text")
        return line

def typed_in(text: str, lang: str) -> str:
    """The language of a typed answer. In Roman letters only English and Hindi can be told for sure: "neend aa rahi" was once taken for Malayalam. Everything else is then the language of the page."""
    guess = sarvam.language(text)
    return guess if guess in ("hi-IN", "en-IN") or guess and not re.search("[A-Za-z]", text) else lang

def answer(a: Ask, audio: UploadFile | None) -> dict:
    """What the reader said or typed: heard, heard_en and lang."""
    if a.text.strip():
        known = a.said_lang if a.said_lang in sarvam.LANGS or a.said_lang in sarvam.ONLY_HEARD else ""
        said = {"heard": a.text.strip(), "heard_en": a.said_en.strip() if known else "", "lang": known or typed_in(a.text, a.lang)}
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
    """One ball in the commentary box: the caller, and mostly a friend who answers him. The app asks for it while the reader is still on the page, so there is time to write several and choose the best."""
    guard(request)
    a = ask(data)
    if a.hit not in P.TONE or not a.read:
        raise HTTPException(422, "line needs hit (1, 2, 4 or 6) and read")
    for _ in range(2):
        got = sarvam.commentary(a.read, a.hit, a.lang, a.box, a.names, a.before, sarvam.tries())
        if got:
            calm, reply = got["mood"] in sarvam.CALM, got.pop("reply")
            pace = sarvam.PACE.get(a.box, 1.0) + (-.05 if calm else .05 if a.hit == 6 else 0)      # a sad page is told slower, and a six a little faster
            answer = reply and sarvam.recording.submit(with_voice, reply, a.lang, "soft" if calm else "friend")
            return {**with_voice(got, a.lang, a.box, round(pace, 2)), "reply": answer.result() if answer else None}
    return nothing("The line was not good enough, use the prepared one")

@router.post("/live")
def live(request: Request, data: str = Form()):
    """A line for this one moment, that nobody has heard before. P.MOMENTS has the moments and who speaks. "why" is the umpire's question and "wicket" the caller's. If it isn't here in time, the app plays a line from lines.json."""
    guard(request)
    a = ask(data)
    if a.key == "why":                                     # the umpire asks why they are leaving, and puts the last page in front of them. now: another sentence like that, for his answer
        got = stands(a)
        if not got:
            return nothing("Nothing good to say about this page, use the prepared one")
        first, *more = got["lines"]
        return {**with_voice(joined([{k: v.rstrip(" .!।") for k, v in first.items()}, unheard(request, P.AND_WHY)], a.lang), a.lang, "umpire"), "now": more[0] if more else None}
    if a.key not in P.MOMENTS:
        raise HTTPException(404, "No such moment")
    if a.key == "wicket" and len(a.cues) != 3:
        raise HTTPException(422, "wicket needs the three cues")
    role, lists = P.MOMENTS[a.key]
    live = sarvam.together.submit(stands, a) if "now" in lists else None
    small = sarvam.thing(a.text, a.lang) if a.text else None
    title = a.title if a.title and (sarvam.readable(a.title, "en-IN") or sarvam.readable(a.title, a.lang)) else ""      # nobody can read out a Tamil title in a Hindi line
    parts = []
    for options in lists:
        if options == "now":
            got = live.result()
            parts = [*parts, got["lines"][0]] if got else parts[:-1]      # without it, the words that lead to it go too
            continue
        options = [(l["en"], l["speak"], l["show"]) for l in SAY[options]["sports"]] if isinstance(options, str) else [o for o in options if (title or "{t}" not in o[0]) and (small or "{x}" not in o[0])]
        if options:
            facts = [{"n": a.name, "r": a.runs, "t": title, "today": a.today, "x": x, **dict(zip("abc", a.cues))} for x in ([small[k] for k in ("en", "speak", "show")] if small else ["", "", ""])]
            parts.append(tuple(re.sub(r"{(\w+)}", lambda m: str(f[m[1]]), text) for text, f in zip(unheard(request, options), facts)))
    return with_voice(joined(parts, a.lang), a.lang, role)

def stands(a: Ask) -> dict | None:
    """Where the story stands now, in one or two live sentences: {lines}. None if there is nothing good to say."""
    return sarvam.best([sarvam.together.submit(sarvam.now, a.read, a.lang) for _ in range(min(2, sarvam.tries()))]) if a.read else None

@router.post("/say")
def say(request: Request, data: str = Form()):
    """Speaks a prepared line. Send the line itself, and its key if it has one, because the key decides whose voice it is. With only a key, one is picked."""
    guard(request)
    a = ask(data)
    if a.key[:1] in ("r", "c") and a.key[1:].isdigit() and int(a.key[1:]) in P.SHOUT.get(a.lang, {}):      # what people really shout there, and not our Hindi in translation
        shout = random.choice(P.SHOUT[a.lang][int(a.key[1:])])
        return with_voice({"show": shout, "speak": shout, "en": f"{int(a.key[1:])}!"}, a.lang, role_of(a.key, a.box), free=a.free)
    if a.line:
        raw = a.line.model_dump()
    elif a.key in SAY:
        raw = random.choice(SAY[a.key].get(a.box) or SAY[a.key]["sports"])
    elif a.key:
        raise HTTPException(404, "No such line")
    else:
        raise HTTPException(422, "say needs key or line")
    raw = filled(raw, a)
    if (a.free or not sarvam.READY) and a.lang not in ("hi-IN", "en-IN"):
        return {**raw, "lang": "hi-IN"}                    # nobody here to translate it
    return with_voice(sarvam.localise(raw, a.lang), a.lang, role_of(a.key, a.box), free=a.free)

def role_of(key: str, box: str) -> str:
    return ROLE.get(key, box)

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
    said = answer(a, audio)
    lang, words = sarvam.can_speak(a.lang if a.keep else said["lang"], a.lang), both(said)
    try:
        call = sarvam.umpire(words)
    except Exception:
        if sarvam.PLAIN.search(words):
            return {**said, "lang_name": sarvam.lang_name(said["lang"] or a.lang), "verdict": "serious", "sure": 1, "help": True}
        raise
    verdict, kind = call["verdict"], call.pop("kind")
    out = {**said, "lang_name": sarvam.lang_name(said["lang"] or a.lang), **call}
    if verdict == "serious":                               # only ever the prepared, kind line. help: they may want to hurt themselves, so the page shows a helpline
        return {**out, "help": sarvam.needs_help(words)}
    if verdict == "not_out":                               # a joke for this kind of excuse, the decision, where the story stands or how near the fifty is, and a page to ask for
        parts = [unheard(request, P.EXCUSES.get(kind, P.EXCUSES["other"])[1]), P.NOT_OUT]
        if a.round < 2 and a.near:
            parts.append(tuple(t.format(mark=a.near.mark, turns=a.near.turns) for t in random.choice(P.NEARLY)))
        elif a.round < 2 and a.now and lang == a.lang:
            parts.append(a.now.model_dump())
        if "page" not in parts[0][0]:
            parts.append(random.choice(P.ONE_PAGE[2 if a.round >= 2 else 1]))
        button = []
    else:
        en, hindi, roman, *button = unheard(request, {"retired_hurt": P.GOODBYES.get(kind, P.GOODBYES["other"])[1], "short_time": P.SHORT, "wrong_book": P.WRONG}[verdict])
        parts = [(en, hindi, roman)]
    try:
        line = joined(parts, lang)
    except Exception:
        log.exception("nobody could translate his answer, so the app uses its own")
        return out
    return {**out, "line": with_voice(line, lang, "umpire") | ({"bye": button[lang != "hi-IN"]} if button and lang in ("hi-IN", "en-IN") else {})}

def joined(parts: list, lang: str) -> dict:
    """One line out of several. Ours are (English, Hindi, Roman), and Mayura translates them for the other nine languages. A live one is {show, speak, en} already."""
    lines = [p if isinstance(p, dict) else sarvam.localise({"en": p[0], "speak": p[1], "show": p[2]}, lang) for p in parts]
    return {k: " ".join(l[k] for l in lines if l[k]).replace(" ...", "...") for k in ("show", "speak", "en")}

def both(said: dict) -> str:
    """Their own words, and the English next to them if we have it."""
    return f"{said['heard']} ({said['heard_en']})" if said.get("heard_en") else said["heard"]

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
    """The talk after the day's play. round 0: his first question. 1 to 3: what they answered, and he asks on or says good night. before: the question they are answering."""
    guard(request)
    a = ask(data)
    said = answer(a, audio) if a.round else {"heard": "", "heard_en": "", "lang": a.lang}
    lang, job, words = sarvam.can_speak(said["lang"], a.lang), a.round if a.round in P.ASKS else 2, both(said)
    ways = random.sample(P.ASKS[job], min(2, len(P.ASKS[job])))
    facts = {"THE PAGES THEY READ TODAY": a.read or "(nothing yet)", "YOU ASKED": re.split(r"(?<=[.!?।])\s+", a.before.strip())[-1] if a.round > 1 else a.before, "THE READER ANSWERED": words}
    # only the question from round 2 on. With the reaction before it, 105B said the same reaction again to the next answer
    jobs = [sarvam.together.submit(sarvam.says, P.PRESENTER, todo, lang, "presenter", facts, name=a.name, said=words, most=22, examples=[example if a.round else example[1:]],
                                   read=f"{a.read}\n{words}\nThe reader is called {a.name}.") for todo, *example in (ways * 2)[:min(2, sarvam.tries())]]
    if a.round:                                            # real trouble? Then there is no question and no show
        said = {**said, "verdict": "serious" if sarvam.in_trouble(words, a.read) else "go_on"}
        if said["verdict"] == "serious":
            return {**said, "help": sarvam.needs_help(words)}
    line = sarvam.best(jobs, 4) or sarvam.localise(random.choice(SAY[WHOSE["presenter"][job]]["sports"]), lang)
    return {**said, "line": with_voice(line, lang, "presenter")}

@router.post("/call")
def call(request: Request, data: str = Form()):
    """Before the book opens again after a talk with the umpire, somebody from the story phones. read: only the pages they have finished."""
    guard(request)
    a = ask(data)
    if not a.read.strip():
        raise HTTPException(422, "call needs read")
    got = sarvam.phone(a.read, a.lang, a.names, a.name, a.caller and a.caller.model_dump()) or sarvam.phone(a.read, a.lang, a.names, a.name)      # it rings long enough for a second try
    if not got:
        return nothing("The call was not good enough, use the prepared one")
    return {"who": got["who"], "line": with_voice(got["line"], a.lang, got["role"])}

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
# The counts are kept beside the accounts, so a restart doesn't lose them. No names, and no link to an account.
# ---------- Selection Day: the Book Specialist, and the books that fight. voice/show.py does the work ----------
class Book(BaseModel):
    id: str = Field(max_length=80); title: str = Field(max_length=200); author: str = Field("", max_length=200); lang: str = Field("en-IN", max_length=8); about: str = Field("", max_length=400)
    pages: int = 0; minutes: int = 0; text: str = Field("", max_length=9500)      # text: the first pages, about half of a short book, so that nobody tells the end. Needed only for an added book, because ours are here

class Card(BaseModel):
    """As /show/cast made it. show.seal() knows whether somebody wrote on it."""
    model_config = {"extra": "allow"}
    id: str = Field(max_length=80); title: str = Field(max_length=200); kind: str = Field(max_length=60); habit: str = Field(max_length=160); facts: list[str] = Field([], max_length=4); suits: str = Field("", max_length=130)
    voice: Literal["woman", "man", "girl", "boy"]; lines: dict[Literal["boast", "jab", "exit", "win"], str]; pages: int = 0

class Show(BaseModel):
    """What the app sends. The server keeps nothing about a show."""
    lang: str = "hi-IN"; name: str = Field("", max_length=16); wish: str = Field("", max_length=600); said: str = Field("", max_length=600); answer: str = Field("", max_length=600)
    asked_in: str = Field("", max_length=8); names: list[str] = Field([], max_length=8); tickets: list[str] = Field([], max_length=14); number: int = Field(0, ge=0, le=99)
    side: list[str] = Field([], max_length=6); used: list[str] = Field([], max_length=40); fewer: int = Field(0, ge=0, le=2); books: list[Book] = Field([], max_length=60); cards: list[Card] = Field([], max_length=6); out: list[Card] = Field([], max_length=6); before: list[str] = Field([], max_length=30)
    stage: Literal["open", "middle", "final", "end"] = "open"; stay: int = Field(2, ge=1, le=5); win: str = Field("", max_length=80); most: int = Field(5, ge=2, le=5); decide: bool = False; keep: bool = False

def on_shelf(b: dict) -> dict:
    from books.routes import card as shelf_card           # late, because the books half needs the voice half
    """A book of ours, as the show needs it."""
    return {**{k: b.get(k, "") for k in ("id", "title", "author", "lang", "about")}, "pages": len(b["pages"]) * 2, "minutes": shelf_card(b)["minutes"], "text": " ".join(" ".join(p["left"] + p["right"]) for p in b["pages"][:min(14, max(3, math.ceil(len(b["pages"]) * .45)))])[:9000]}

def the_show(request: Request, data: str) -> tuple[Show, list[dict]]:
    guard(request)
    try:
        s = Show.model_validate_json(data or "{}")
    except ValidationError as e:
        raise HTTPException(422, f"The app sent something wrong: {e.errors()[0]['loc']} {e.errors()[0]['msg']}")
    s.lang, s.before = s.lang if s.lang in sarvam.LANGS else "hi-IN", [b[:300] for b in s.before]
    books = []
    for b in s.books:
        file = ROOT / "shared/books" / f"{re.sub('[^a-z0-9-]', '', b.id)}.json"
        books.append(on_shelf(json.loads(file.read_text(encoding="utf-8"))) if not b.id.startswith("my-") and file.exists() else b.model_dump())
    return s, books

@router.post("/show/cast")
def show_cast(request: Request, data: str = Form()):
    """Who this book is: a character with a joke, a voice and a cartoon. One book for each call, so that they walk in one by one."""
    s, books = the_show(request, data)
    if len(books) != 1:
        raise HTTPException(422, "cast needs one book")
    card = show.cast(books[0])
    return {**card, "seal": show.seal(card)}

@router.post("/show/rank")
def show_rank(request: Request, data: str = Form()):
    """Who comes on the stage, out of all the books that the reader lets in."""
    s, books = the_show(request, data)
    look = sarvam.together.submit(show.is_serious, s.wish); ids = show.rank(s.wish, books, s.most)
    if look.result():                                      # nobody fights over this wish
        return {"ids": [], "verdict": "serious", "help": sarvam.needs_help(s.wish)}
    return {"ids": ids}

def the_cards(some: list[Card]) -> list[dict]:
    cards = [c.model_dump() for c in some]
    if any(not hmac.compare_digest(str(c.get("seal", "")), show.seal(c)) for c in cards):
        raise HTTPException(409, "This card is from another day. Cast the book again.")
    return cards

@router.post("/show/intro")
def show_intro(request: Request, data: str = Form()):
    """What the host says at once, while the first round is being written."""
    s, _ = the_show(request, data)
    cards = the_cards(s.cards)
    return {"line": show.voiced([debate.intro(cards, s.wish, s.lang)], cards)[0]}

@router.post("/show/act")
def show_act(request: Request, data: str = Form()):
    s, _ = the_show(request, data)
    cards, out = the_cards(s.cards), the_cards(s.out)
    if not cards or s.stage == "end" and s.win not in {c["id"] for c in cards}:
        raise HTTPException(422, "act needs the books on the stage")
    round_ = debate.act(s.stage, cards, out, s.lang, s.wish, s.before, s.answer, s.said, s.win, s.used, s.fewer)
    return {**round_, "lines": show.voiced(round_["lines"], cards + out, s.fewer > 0)}

@router.post("/show/ask")
def show_ask(request: Request, data: str = Form()):
    """The question after a round. The app asks for it while the books are still talking."""
    s, _ = the_show(request, data)
    return with_ticket(debate.question(the_cards(s.cards), s.wish, s.lang, s.before))

def with_ticket(ask: dict) -> dict:
    """The question, and how the host asks it. It is remembered, so that it can be asked again in another language."""
    ask = {**ask}; spoken, lang, ticket = ask.pop("speak", ask["q"]), ask.pop("lang", "en-IN"), show.uuid.uuid4().hex[:16]
    show.remember(ticket, {"ask": {k: ask.get(f"{k}_en") or ask.get(k, "") for k in ("sum", "q", "a", "b")} | {"for": ask.get("for") or {}}})
    return {**ask, "voice": show.keep(ticket, [(spoken, *debate.MOOD["host"])], lang, show.specialist(lang))}

@router.post("/show/heard")
def show_heard(request: Request, data: str = Form(), audio: UploadFile | None = File(None)):
    """What the reader has called out or answered, and the language in which it goes on. only: they want nothing but another language."""
    s, _ = the_show(request, data)
    said = answer(Ask(lang=s.lang, text=s.said[:300], names=[n[:60] for n in s.names]), audio) if audio or s.said else None
    if not said:
        raise HTTPException(422, "Nothing was heard")
    if show.is_serious(both(said)):
        return {**said, "verdict": "serious", "help": sarvam.needs_help(both(said))}
    return said | show.go_on_in(said, s.lang, s.asked_in)

@router.post("/show/again")
def show_again(request: Request, data: str = Form()):
    """The same lines, or the same question, in another language. tickets: the voices that they came with. The app sends no text, because what is spoken here is spoken with our key."""
    s, _ = the_show(request, data)
    cards, kept = the_cards(s.cards) + the_cards(s.out), [show._lines.get(t) for t in s.tickets]
    if not kept or None in kept or not sarvam.READY:
        raise HTTPException(404, "Nobody remembers these lines. Ask for a new round.")
    if "ask" in kept[0]:
        return {"ask": with_ticket(debate.asked_in(kept[0]["ask"], s.lang))}
    there = {c["id"] for c in cards} | {debate.HOST}
    return {"live": True, "lines": show.voiced(debate.told_in([l for l in kept if l.get("id") in there], cards, s.lang), cards)}

@router.post("/show/prove")
def show_prove(request: Request, data: str = Form()):
    """One true thing about a book, said by the book itself in their language."""
    s, _ = the_show(request, data)
    card = the_cards(s.cards)[0]; true = [t["en"] for t in card.get("tales", [])] or card["facts"]
    if not true:
        raise HTTPException(422, "This book has told nothing yet")
    return {"line": show.voiced(debate.told_in([{"id": card["id"], "show": true[s.number % len(true)], "say": true[s.number % len(true)], "mood": "tale"}], [card], s.lang), [card])[0]}

@router.post("/show/leave")
def show_leave(request: Request, data: str = Form()):
    """Who goes home, after everything that the reader has said. side: the books that their answer speaks for."""
    s, _ = the_show(request, data)
    return {"ids": show.leave(the_cards(s.cards), s.said, s.stay, s.side)}

@router.get("/show/voice/{ticket}")
def show_voice(ticket: str):
    try:
        return {"audio": show.voice(ticket)}
    except Exception:
        return {"audio": None}                             # no key, no credits or too late: then the line is only text

@router.post("/show/talk")
def show_talk(request: Request, data: str = Form(), audio: UploadFile | None = File(None)):
    """One turn with the Book Specialist. said: what they typed, or audio. They may speak any language, and he answers in it."""
    s, books = the_show(request, data)
    said = answer(Ask(lang=s.lang, text=s.said[:300], names=[b["title"] for b in books][:20]), audio) if audio or s.said else {"heard": "", "heard_en": "", "lang": s.lang}
    if not said["heard"] or not books:
        raise HTTPException(422, "talk needs books, and something that was said")
    way = {"lang": s.lang, "asked_in": s.asked_in} if s.keep else show.go_on_in(said, s.lang, s.asked_in, bool(s.before)); lang = way["lang"]
    got = show.talk(both(said), books, s.before, lang, s.decide, turned=bool(way.get("asked_in")) and lang != s.lang)
    if not got:
        return {**said, "verdict": "serious", "help": sarvam.needs_help(both(said))}
    named = {b["title"]: show.said_as(b) for b in books if b["id"] in got["books"] and b["title"] not in sarvam.TITLES}; line = show.voiced([got["line"] | {"id": debate.HOST, "mood": "host"}], [], titles=named)[0]
    return {**said, "lang": lang, "asked_in": way["asked_in"], "verdict": "go_on", "next": got["next"], "book": got["book"], "books": got["books"], "line": line}

@router.get("/show/hello")
def show_hello(request: Request, lang: str = "en-IN"):
    """How the Specialist says hello in this language, the little words while he thinks, and the host's own short lines."""
    guard(request)
    return show.ready_lines(lang)

@router.post("/log")
def record(request: Request, visitor: str = Form(), variant: str = Form(), event: str = Form(), page: int = Form(ge=0, le=100_000)):
    accounts.limit(f"log {address(request)}", 1000)       # a whole hostel can share one address, but nobody may fill the database
    with accounts.database() as run:
        run("INSERT INTO log VALUES (?,?,?,?,?)", visitor[:20], variant[:8], event[:8], page, time.time())
    return {"ok": True}

@router.get("/stats")
def stats():
    """Do people read further with cricket than without it?"""
    with accounts.database() as run:
        rows = run("""SELECT variant, COUNT(*), AVG(n) FROM (SELECT variant, visitor,
                COUNT(DISTINCT CASE WHEN event='page' THEN page END) AS n FROM log GROUP BY variant, visitor) AS each_reader GROUP BY variant""")
        asked, stayed = run("""SELECT COUNT(*), COALESCE(SUM(CASE WHEN EXISTS(SELECT 1 FROM log p WHERE p.visitor=a.visitor AND p.event='page' AND p.at>a.first) THEN 1 ELSE 0 END),0)
                FROM (SELECT visitor, MIN(at) AS first FROM log WHERE event='ask' GROUP BY visitor) AS a""")[0]
    return {**{variant: {"people": people, "pages_each": round(float(pages), 1)} for variant, people, pages in rows}, "tried_to_quit": asked, "then_read_on": stayed}
