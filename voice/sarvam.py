"""Every call to Sarvam lives in this file, one function per job. Nothing else in the project imports sarvamai.
OWNER: person 1. Person 2 uses ball(), as_json(), write() and scan() from here, so keep their names."""
import base64, hashlib, io, json, logging, os, random, re, time
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
from pathlib import Path
import httpx
from sarvamai import SarvamAI
from sarvamai.environment import SarvamAIEnvironment
from voice import prompts as P

log = logging.getLogger("sarvam")
ROOT = Path(__file__).resolve().parent.parent
RECORDED = Path(__file__).parent / "recorded"              # lines that never change, made by voice/prepare.py. In the repo.
together = ThreadPoolExecutor(32)                        # these threads only wait for Sarvam

_base = os.environ.get("SARVAM_BASE")                     # set this to practise on the free stand-in
CACHE = Path(__file__).parent / ("cache-practice" if _base else "cache")      # lines recorded while people play. Not in the repo.
_key = os.environ.get("SARVAM_API_KEY", "").strip()
READY = bool(_base) or (bool(_key) and "paste" not in _key)      # with no key, the app plays its own stand-in

class Twice(httpx.HTTPTransport):
    """On some networks a connection goes silent halfway, and the answer never comes. Then we ask once more, or the reader's ball doesn't count.
    That is safe, because nothing we ask changes anything at Sarvam."""
    def handle_request(self, request):
        try:
            answer = super().handle_request(request)
            answer.read()                                 # a voice can stop in the middle too
            return answer
        except (httpx.ReadTimeout, httpx.WriteTimeout, httpx.ReadError, httpx.WriteError, httpx.RemoteProtocolError):
            return super().handle_request(request)

# A new connection that isn't there after 1.5 seconds never comes, so we try the next one, three in all. The longest line takes four seconds, so after six it is lost.
# The library sends its own timeout with every call, so the limits have to be in that timeout, not in _http.
# An open connection answers four times faster than a new one, and Sarvam keeps an idle one for at least 50 seconds.
# Some networks let nothing out except through their own gateway, and name it in HTTPS_PROXY.
_http = httpx.Client(transport=Twice(retries=2, proxy=None if _base else os.environ.get("HTTPS_PROXY") or None, limits=httpx.Limits(max_keepalive_connections=20, keepalive_expiry=45)), follow_redirects=True)
client = SarvamAI(api_subscription_key=_key or "missing", timeout=httpx.Timeout(6, connect=1.5), httpx_client=_http,
                  **({"environment": SarvamAIEnvironment(base=_base, creative="", production="")} if _base else {}))

# The 11 languages Bulbul can speak, and a voice for each job. All first guesses: audition them on Sarvam's Voices page.
LANGS = {
    "hi-IN": {"name": "Hindi", "sports": "ratan_hi_sports", "shayari": "ashok_hi_character", "umpire": "mahesh_hi_documentary", "presenter": "kavya_hi_conversational",
              "woman": "roopa_hi_companion", "man": "ratan_hi_latenight", "girl": "chhavi_hi_kids", "boy": "kunal_hi_kids"},      # somebody from the story, on the phone,
    "en-IN": {"name": "English", "sports": "ashwin_en_sports_energetic", "shayari": "shubh_en_sports", "umpire": "rustom_en_suspense", "presenter": "roopa_en_conversational",
              "woman": "neha_en_latenight", "man": "varun_en_suspense", "girl": "nupur_en_kids", "boy": "nupur_en_kids"},
    "ta-IN": {"name": "Tamil", "sports": "aravind_ta_ads"},
    "te-IN": {"name": "Telugu", "sports": "tarun_te_narration", "woman": "kavitha_te_conversation"},
    "bn-IN": {"name": "Bengali", "sports": "arnab_bn_conversation", "woman": "roopa_bn_conversational"},
    "mr-IN": {"name": "Marathi", "sports": "nilesh_mr_conversation", "woman": "ishita_mr_conversational"},
    "gu-IN": {"name": "Gujarati", "sports": "bhavik_gu_conversation", "woman": "pooja_gu_conversational"},
    "kn-IN": {"name": "Kannada", "sports": "chetan_kn_conversation", "woman": "chaitra_kn_conversation"},
    "pa-IN": {"name": "Punjabi", "sports": "anand_pa_conversation"},
    "ml-IN": {"name": "Malayalam", "sports": "sreejith_ml_customer"},       # new from Sarvam on 23 December
    "od-IN": {"name": "Odia", "sports": "ipsita_or_customer"},              # new from Sarvam on 23 December
}
# Saaras also understands these 12. Bulbul can't speak them, so the umpire answers in Hindi.
ONLY_HEARD = {"as-IN": "Assamese", "ur-IN": "Urdu", "ne-IN": "Nepali", "kok-IN": "Konkani", "ks-IN": "Kashmiri", "sd-IN": "Sindhi",
              "sa-IN": "Sanskrit", "sat-IN": "Santali", "mni-IN": "Manipuri", "brx-IN": "Bodo", "mai-IN": "Maithili", "doi-IN": "Dogri"}

SAFE, CLOSE = 0.45, 0.30   # a stump is safe from 0.45, and umpire's call from 0.30. Measured with voice/try_memories.py: wrong answers score 0.17 or less
SERIOUS = 0.20             # above this there are no jokes. Measured on 80 excuses: serious ones score 0.30 or more, nearly all others 0.12 or less
CHARS_A_DAY = 60_000       # about Rs 120 of Bulbul a day. After that new lines are only shown, and the recorded ones still play.

def lang_name(code: str) -> str:
    return LANGS[code]["name"] if code in LANGS else ONLY_HEARD.get(code, "Hindi")

def can_speak(code: str | None, otherwise: str = "hi-IN") -> str:
    return code if code in LANGS else "hi-IN" if code in ONLY_HEARD else otherwise if otherwise in LANGS else "hi-IN"


# ---------- Saaras: the stump mic ----------
def _hear(audio: bytes, mime: str, mode: str, names: list[str]):
    mime = (mime or "").split(";")[0] or "audio/webm"     # drop ";codecs=opus"
    ending = next((e for k, e in (("mp4", "mp4"), ("mpeg", "mp3"), ("wav", "wav"), ("ogg", "ogg")) if k in mime), "webm")
    return client.speech_to_text.transcribe(file=("say." + ending, io.BytesIO(audio), mime), model="saaras:v4", mode=mode,      # BytesIO goes out in small pieces, and each has six seconds. Bytes would have six for everything
                                            language_code="unknown", keyterms=[n[:64] for n in names[:50]])

def hear(audio: bytes, mime: str, names: list[str]) -> dict:
    """Listens once in three ways at the same time: their own words, Roman letters, and English for the judge."""
    jobs = {m: together.submit(_hear, audio, mime, m, names) for m in ("transcribe", "translit", "translate")}
    main = jobs["transcribe"].result()                    # if this one fails, the whole call fails, and the app shows bad light
    lang, said = main.language_code or "", (main.transcript or "").strip()
    known = {w for n in names for w in re.findall(r"\w+", n.lower())}
    if set(re.findall(r"\w+", said.lower())) <= known:    # in silence it sometimes answers with the names we gave it
        return {"heard": "", "heard_en": "", "lang": lang}
    def quietly(mode):
        try:
            return (jobs[mode].result().transcript or "").strip()
        except Exception:
            log.exception("%s failed, carrying on without it", mode)
            return ""
    return {"heard": (quietly("translit") or said) if lang == "hi-IN" else said, "heard_en": "" if lang == "en-IN" else quietly("translate"), "lang": lang}

def language(text: str) -> str:
    """For typed answers. Returns "" when it can't tell."""
    try:
        return client.text.identify_language(input=text[:1000]).language_code or ""
    except Exception:
        log.exception("could not tell the language")
        return ""


# ---------- Prism: the third umpire. It returns probabilities, so there is no text to parse. ----------
def umpire(said: str) -> dict:
    r = client.decisions.create(
        model="sarvam-prism",
        state={"situation": "A reader wants to close a book and was asked why.", "reader_said": said},
        questions={"why": {"type": "choice", "criteria": P.WHY, "instructions": P.WHY_ASK},
                   "serious": {"type": "noul", "instructions": P.SERIOUS_ASK}})
    why, serious = r.answers["why"], r.answers["serious"].noul
    sure = why.probabilities[why.choice]
    pick = why.choice if sure >= 0.5 else "weak"
    verdict = {"weak": "not_out", "real": "retired_hurt"}.get(pick, pick)
    return {"verdict": "serious" if serious >= SERIOUS else verdict, "sure": round(sure, 2)}

def stumps(said: dict, asked: list[tuple[str, str]]) -> list[float]:
    """All the stumps in one call, each as (cue, idea). Each answer is the probability that the reader really said that idea.
    The judge gets their own words and the English. With only one of the two it misses more right answers."""
    own, en = said["heard"], said["heard_en"]
    if not en and said["lang"] != "en-IN":                # they typed it
        try:
            en = translate(own, "en-IN")
        except Exception:
            log.exception("no English for the judge, so only their own words")
    r = client.decisions.create(model="sarvam-prism", state={"reader_said": f"{own} ({en})" if en else own},
                                questions={f"s{i}": {"type": "noul", "instructions": P.STUMP_ASK.format(cue=c, idea=x)} for i, (c, x) in enumerate(asked)})
    return [round(r.answers[f"s{i}"].noul, 2) for i in range(len(asked))]

def calls(sure: list[float]) -> list[str]:
    """safe, call (umpire's call, the closest one only) or gone."""
    out = ["safe" if p >= SAFE else "call" if p >= CLOSE else "gone" for p in sure]
    close = [i for i, c in enumerate(out) if c == "call"]
    for i in close:
        if i != max(close, key=lambda j: sure[j]):
            out[i] = "gone"
    return out

BALLS = {
    "length": "Calm and steady. The story moves along.",
    "full_toss": "Funny, warm or happy.",
    "yorker": "Danger close by, a risk, a warning.",
    "bouncer": "A shock, a fright, a sudden arrival.",
    "slower": "Quiet tension, waiting, something held back.",
    "googly": "A twist. Something is not what it seemed.",
}

def ball(page_text: str) -> str:
    r = client.decisions.create(model="sarvam-prism", state={"page": page_text}, questions={
        "kind": {"type": "choice", "instructions": "What does this page of a story feel like to read?", "criteria": BALLS}})
    return r.answers["kind"].choice

def in_trouble(said: str, read: str) -> bool:
    """In a talk about the story, the umpire's question would take every ghost for a real one."""
    return client.decisions.create(model="sarvam-prism", state={"the_story": read, "reader_said": said}, questions={"trouble": {"type": "noul", "instructions": P.TROUBLE_ASK}}).answers["trouble"].noul >= 0.5

def lets_them_go(words: str) -> bool:
    """Our kind words after a serious reason, translated. Mayura puts them back into English and Prism reads that: once, "you can go" had become "you can read"."""
    back = translate(words, "en-IN")
    a = client.decisions.create(model="sarvam-prism", state={"line": back}, questions={"go": {"type": "noul", "instructions": P.GO_ASK}, "asks": {"type": "noul", "instructions": P.ASKS_ASK}}).answers
    return a["go"].noul >= 0.5 and a["asks"].noul < 0.5

def are_stated(ideas: list[str], pages: str) -> list[bool]:
    """Used by the books part: did these things really happen on these pages, and to exactly these people? In our test it caught 17 of 18 false facts, and let 30 of 36 true ones pass."""
    a = client.decisions.create(model="sarvam-prism", state={"pages": pages}, questions={f"s{i}": {"type": "noul", "instructions": P.STATED_ASK.format(idea=x)} for i, x in enumerate(ideas)}).answers
    return [a[f"s{i}"].noul >= 0.5 for i in range(len(ideas))]

def is_fine(line: dict, read: str, leaving: str = "") -> bool:
    """105B may already know a famous book, so check that the line stays on the page and is kind. leaving: the reason of somebody who may go. Then the line must also fit it."""
    if len(line["speak"]) > 260:
        return False
    a = client.decisions.create(model="sarvam-prism", state={"has_read": read, "line": line["en"] or line["speak"], **({"reader_said": leaving} if leaving else {})},
                                questions={"ahead": {"type": "noul", "instructions": P.LEAVE_ASK if leaving else P.AHEAD_ASK}, "rude": {"type": "noul", "instructions": P.RUDE_ASK},
                                           **({"odd": {"type": "noul", "instructions": P.FIT_ASK}} if leaving else {})}).answers
    return a["ahead"].noul < 0.5 and a["rude"].noul < 0.4 and not (leaving and a["odd"].noul >= 0.5)


# ---------- Sarvam 105B: the scriptwriter ----------
def write(prompt: str, lang: str, **facts) -> dict | None:
    """Fills one of the prompts and returns {show, speak, en}, or None if the answer had the wrong shape."""
    show = "the same line in Roman letters" if lang == "hi-IN" else "the same line again"
    r = client.chat.completions(
        model="sarvam-105b-conversations", temperature=0.8, max_tokens=300,
        messages=[{"role": "system", "content": prompt.format(language=lang_name(lang), show=show, **{"example": "", "bye": "", **facts})}, {"role": "user", "content": "Your line, please."}])
    got = dict(reversed(re.findall(r"^\W*(SPEAK|SHOW|EN|BYE)\W*:\s*(.+?(?:,\s*\n(?!\W*(?:SPEAK|SHOW|EN|BYE)\W*:).+)?)$", r.choices[0].message.content or "", flags=re.M)))      # it may write several tries, so keep the first
    if "SPEAK" not in got:
        return None
    got = {k: " ".join(v.split()) for k, v in got.items()}              # the second half of a couplet sometimes comes on a line of its own
    line = {"speak": got["SPEAK"].strip(), "show": got.get("SHOW", got["SPEAK"]).strip(), "en": got.get("EN", "").strip()}
    bye = got.get("BYE", "").strip(" .!?।\"'“”")
    if bye and len(bye) <= 28 and not (lang in ("hi-IN", "en-IN") and re.search("[\u0900-\u0d7f]", bye)):      # it goes on a button, so it is short and readable, or it isn't there
        line["bye"] = bye
    if lang not in ("hi-IN", "en-IN") and (not line["en"] or re.search("[\u0900-\u0d7f]", line["en"])):      # one time in four its English is half Tamil or Bengali, though the line itself is fine
        line["en"] = translate(line["speak"], "en-IN")
    roman = line["en"] + (line["show"] if lang == "hi-IN" else "")      # 105B sometimes writes these in an Indian script, and nobody could read them
    if re.search("[\u0900-\u0d7f]", roman) or lang == "hi-IN" and (not re.search("[\u0900-\u097f]", line["speak"]) or re.search("[\u0980-\u0d7f]", line["speak"])):      # Bulbul reads Roman Hindi badly, and a Bengali or Tamil book can leave its own letters in the Hindi
        return None
    if lang not in ("hi-IN", "mr-IN") and re.search("[\u0900-\u0963]", line["speak"]):      # now and then a Hindi word slips into Bengali or Tamil
        return None
    return line

def commentary(read: str, hit: int, lang: str = "hi-IN", box: str = "sports", name: str = "") -> dict | None:
    """One live line: what happened on the page, from 105B and checked by Prism, and the shot, from prompts.py. None if it wasn't good enough.
    Without a name, as in a book's own lines, he doesn't use one."""
    got = write(P.LINE, lang, read=read, example=P.EXAMPLE["line"] if lang == "hi-IN" else "")
    if not got or not got["en"] or len(got["speak"].split()) > 17 or not is_fine(got, read):      # longer than that, he is still talking when the lights go down
        return None
    page = {k: re.sub(r'["“”]', "", got[k]).strip(" .!?।,") for k in ("speak", "show", "en")}
    if lang == "en-IN" and box == "shayari":
        shot = (random.choice(P.SHOT["shayari_en"][hit]),) * 3
    elif lang in ("hi-IN", "en-IN"):
        shot = random.choice([s for s in P.SHOT[box][hit] if name or "{n}" not in s[0]])
    else:
        shot = P.SHOT["sports"][hit][0]
    said = shot if lang == "hi-IN" else (shot[2],) * 3
    return {k: words.replace("{n}", name).replace("{}", page[k]) for k, words in zip(("speak", "show", "en"), said)}

def call(read: str, lang: str, names: list[str] = ()) -> dict | None:
    """Somebody from the story phones: {who, voice, speak, show, en}. None if nothing was good enough.
    A note about the pages first, checked by Prism. The call is written from the note alone, so it can't tell what comes later in a book that 105B knows."""
    known = set(re.findall(r"\w+", f"{read} {' '.join(names)}".lower()))
    def look(_):
        try:
            n = {k: " ".join(v.split()) for k, v in as_json(P.CALL_NOTE, f"People in this book: {', '.join(names[:12])}\n\n{read}" if names else read, P.CALL_FIELDS).items()}
            own = re.fullmatch(r"(?i)the \w+", n["who"]) or not re.search("[a-z]", read, re.I)
            if not 2 <= len(n["who"]) <= 24 or not own and not set(re.findall(r"\w+", n["who"].lower())) <= known or len(n["moment"]) > 160:
                return None                               # a name that is not on the pages came from our example
            moment, detail = are_stated([n["moment"], n["detail"]], read)
            return {**n, "detail": n["detail"] if detail and len(n["detail"]) < 160 else ""} if moment else None
        except Exception:
            log.exception("one note for the call failed")
    def write_it(_):
        try:
            got = write(P.CALL, "hi-IN" if lang == "hi-IN" else "en-IN", example=P.CALL_EXAMPLE["hi-IN" if lang == "hi-IN" else "en-IN"], **note)
            if not got or len(got["speak"]) > 260:
                return None
            a = client.decisions.create(model="sarvam-prism", state={"has_read": f"{note['who']}: {note['moment']} {note['detail']}", "line": got["en"] or got["speak"]},
                                        questions={"ahead": {"type": "noul", "instructions": P.CALL_ASK}, "rude": {"type": "noul", "instructions": P.RUDE_ASK}}).answers
            return (a["ahead"].noul, got) if a["ahead"].noul < 0.5 and a["rude"].noul < 0.4 else None
        except Exception:
            log.exception("one try at the call failed")
    notes = [n for n in together.map(look, range(3)) if n]      # three at once, because they are waiting
    if not notes:
        return None
    most = lambda k, of: max((n[k] for n in of), key=[n[k] for n in of].count)
    note = max((n for n in notes if n["who"] == most("who", notes)), key=lambda n: bool(n["detail"]))
    voice = together.submit(lambda: client.decisions.create(model="sarvam-prism", state={"pages": read, "person": note["who"]}, questions={"v": {"type": "choice", "instructions": P.CALL_VOICE, "criteria": P.CALL_VOICES}}).answers["v"].choice)
    good = [x for x in together.map(write_it, range(3)) if x]
    if not good:
        return None
    line = min(good, key=lambda x: x[0])[1]
    who = note["who"]
    if lang in ("hi-IN", "en-IN") and re.search("[\u0900-\u0d7f]", who):      # the pages are Bengali or Tamil, and the reader reads Roman letters
        try:
            who = client.text.transliterate(input=who, source_language_code="auto", target_language_code="en-IN").transliterated_text
        except Exception:
            log.exception("the caller's name stays as the book writes it")
    return {"who": who, "voice": voice.result(), "line": line if lang == "hi-IN" else localise({**line, "en": line["en"] or line["speak"]}, lang)}

def as_json(task: str, text: str, fields: dict) -> dict:
    """Used by the books part. fields is {name: description}. Every value comes back as a string."""
    schema = {"type": "object", "additionalProperties": False, "required": list(fields),
              "properties": {k: {"type": "string", "description": v} for k, v in fields.items()}}
    r = client.chat.completions(
        model="sarvam-105b", temperature=0.3, max_tokens=1200, reasoning_effort=None,      # None turns its thinking off. Thinking is on by default, slow, and counts as tokens
        messages=[{"role": "system", "content": task}, {"role": "user", "content": text}],
        response_format={"type": "json_schema", "json_schema": {"name": "answer", "strict": True, "schema": schema}})
    return json.loads(r.choices[0].message.content)


# ---------- Mayura: the twelfth man ----------
@lru_cache(maxsize=4000)
def translate(text: str, lang: str) -> str:
    r = client.text.translate(input=text[:1000], source_language_code="auto", target_language_code=lang, model="mayura:v1", mode="modern-colloquial")
    return r.translated_text

@lru_cache(maxsize=4000)
def explain(words: str, sentence: str) -> str:
    """An English book for someone who reads English: a translation would explain nothing, so 105B says it in simple words. The words themselves again are no answer."""
    try:
        got = as_json(P.MEANING, f"WORDS: {words}\nWHERE THEY STAND: {sentence}", {"meaning": "the meaning in simple English, at most 12 words"})["meaning"].strip().rstrip(".")
    except Exception as e:
        logging.warning("explain: %s", e); got = ""
    return got if got and got.lower() != words.lower() else translate(words, "hi-IN")

def localise(line: dict, lang: str) -> dict:
    """The prepared lines are written in Hindi and English. Other languages come from Mayura."""
    if lang == "hi-IN" or not line["en"]:
        return line
    if lang == "en-IN":
        return {"show": line["en"], "speak": line["en"], "en": ""}
    t = translate(line["en"], lang)
    return {"show": t, "speak": t, "en": line["en"]}


# ---------- Bulbul: every voice ----------
_spent = {"day": "", "chars": 0}

def record(text: str, lang: str, voice: str) -> str:
    r = client.text_to_speech.convert(text=text, language_code=lang, model="bulbul:v4-flash", speaker=voice,
                                      pace=1.1, temperature=0.8, output_audio_codec="mp3", speech_sample_rate=24000)
    return r.audios[0]

def voice_for(lang: str, role: str) -> str:
    return LANGS[lang].get(role) or role == "girl" and LANGS[lang].get("woman") or LANGS[lang]["sports"]

def key(voice: str, text: str) -> str:
    return hashlib.sha1(f"{voice}|{text}".encode()).hexdigest()

def speak(text: str, lang: str, role: str = "sports") -> str:
    """role is sports, shayari, umpire or presenter. Returns base64 mp3. Every line is kept, so nothing is paid for twice."""
    voice = voice_for(lang, role)
    done, file = RECORDED / f"{key(voice, text)}.mp3", CACHE / f"{key(voice, text)}.b64"
    if done.exists():
        return base64.b64encode(done.read_bytes()).decode()
    if file.exists():
        return file.read_text()
    if not READY:
        raise LookupError("no key, and this line is not recorded")
    day = time.strftime("%Y-%m-%d")
    if _spent["day"] != day:
        _spent.update(day=day, chars=0)
    if _spent["chars"] + len(text) > CHARS_A_DAY:
        raise RuntimeError("today's voice budget is used up")
    _spent["chars"] += len(text)
    audio = record(text, lang, voice)
    CACHE.mkdir(exist_ok=True)
    file.write_text(audio)
    return audio


# ---------- Document AI: the ground staff ----------
def scan(name: str, data: bytes, lang: str) -> list[str]:
    """Reads a scanned PDF or a photo, one string per page. It is a queue, so call it from a background job only."""
    # The form says English until somebody changes it. As en-IN it misreads 2.5% of a Tamil page, as hi-IN 0.3%, and English comes out the same letter for letter.
    job = client.doc_ai.parse(file=[(name, io.BytesIO(data))], language="hi-IN" if lang == "en-IN" else lang, output_format="md",
                              request_options={"timeout_in_seconds": httpx.Timeout(60, connect=1.5)}).job_id      # a big file takes a while
    for _ in range(150):
        status = client.doc_ai.get_status(job).status
        if status in ("completed", "partially_completed"):
            break
        if status in ("failed", "rejected"):
            raise RuntimeError(f"Document AI could not read {name}: {status}")
        time.sleep(2)
    else:
        raise TimeoutError("Document AI is still working after five minutes")
    pages = [pg for d in client.doc_ai.get_results(job).documents for pg in d.pages or []]
    return ["\n\n".join(b.text for b in sorted(pg.blocks or [], key=lambda b: b.reading_order or 0) if b.text) for pg in pages]
