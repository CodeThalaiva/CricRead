"""Every call to Sarvam lives in this file, one function per job. Nothing else in the project imports sarvamai.
OWNER: person 1. Person 2 uses ball(), as_json(), are_stated(), commentary() and scan() from here, so keep their names."""
import base64, difflib, hashlib, io, json, logging, os, random, re, time
from collections import deque
from concurrent.futures import FIRST_COMPLETED, Future, ThreadPoolExecutor, as_completed, wait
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
takes = ThreadPoolExecutor(24)                            # one call for one voice each, see quickly()
pieces = ThreadPoolExecutor(24)                           # one sentence of a voice each, see record()
recording = ThreadPoolExecutor(12)                       # voices have their own, because a thread of the other one waits for them

_base = os.environ.get("SARVAM_BASE")                     # set this to practise on the free stand-in
CACHE = Path(__file__).parent / ("cache-practice" if _base else "cache")      # lines recorded while people play. Not in the repo.
_key = os.environ.get("SARVAM_API_KEY", "").strip()
READY = bool(_base) or (bool(_key) and "paste" not in _key)      # with no key, the app plays its own stand-in

class Twice(httpx.HTTPTransport):
    """On some networks a connection goes silent halfway, and the answer never comes. Then we ask once more, or the reader's ball doesn't count.
    That is safe, because nothing we ask changes anything at Sarvam."""
    def handle_request(self, request):
        """Many readers in the same second: Sarvam says 429 and "retry after 1". With 15 at once, 9 had got an error. A judge at work waits longest, because nothing is lost while he thinks."""
        for n in range(5 if "systemone" in request.url.path else 2):
            answer = self.once(request)
            if answer.status_code != 429:
                break
            try: wait = float(answer.headers.get("retry-after", 1))
            except ValueError: wait = 1
            if wait > 3:                                  # the minute is used up. Our own lines are quicker
                break
            time.sleep(wait * random.uniform(.6, 1.3) + n * .3)
        return answer

    def once(self, request):
        try:
            answer = super().handle_request(request)
            answer.read()                                 # a voice can stop in the middle too
            return answer
        except (httpx.ReadTimeout, httpx.WriteTimeout, httpx.ReadError, httpx.WriteError, httpx.RemoteProtocolError):
            return super().handle_request(request)

# A new connection that isn't there after 1.5 seconds never comes, so we try the next one, three in all. The longest line takes four seconds, so after six it is lost.
# The library sends its own timeout with every call, so the limits have to be in that timeout, not in _http.
# Some networks let nothing out except through their own gateway, and name it in HTTPS_PROXY.
# An open connection answers four times faster than a new one, and Sarvam keeps an idle one for at least 50 seconds.
_http = httpx.Client(transport=Twice(retries=2, proxy=None if _base else os.environ.get("HTTPS_PROXY") or None, limits=httpx.Limits(max_keepalive_connections=20, keepalive_expiry=45)), follow_redirects=True)
client = SarvamAI(api_subscription_key=_key or "missing", timeout=httpx.Timeout(6, connect=1.5), httpx_client=_http,
                  **({"environment": SarvamAIEnvironment(base=_base, creative="", production="")} if _base else {}))

# The 11 languages Bulbul can speak, and who plays each part. In Hindi and English every part is another person. Chosen by recording the same lines with many voices and measuring them:
# how far a voice climbs in a shout, how much it moves in a talk, and whether Saaras hears every word.
# sports and shayari call the ball. friend sits next to them and answers, and soft is the same woman when the moment is sad, scary or warm. umpire and presenter talk with the reader.
# toss tells the toss, morning opens the day, night closes it and has the radio show.
LANGS = {
    "hi-IN": {"name": "Hindi", "sports": "ratan_hi_sports", "shayari": "nachiket_hi_devotional", "friend": "simran_hi_social_excited", "soft": "simran_hi_conversation", "umpire": "aditya_hi_conversational",
              "presenter": "sanchita_hi_interview", "toss": "sunny_hi_reels", "morning": "roopa_hi_companion", "night": "ratan_hi_latenight_warm"},
    "en-IN": {"name": "English", "sports": "ashwin_en_sports_energetic", "shayari": "shubh_en_audiobook", "friend": "ishita_en_social", "soft": "ishita_en_stories", "umpire": "ojas_en_social",
              "presenter": "aparna_en_companion", "toss": "aditi_en_stories", "morning": "sanchita_en_companion", "night": "neha_en_latenight"},
    "ta-IN": {"name": "Tamil", "sports": "aravind_ta_ads", "friend": "thenmozhi_ta_customer", "umpire": "gokul_ta_narration"},
    "te-IN": {"name": "Telugu", "sports": "tarun_te_narration", "friend": "pooja_te_conversation", "presenter": "kavitha_te_conversation"},
    "bn-IN": {"name": "Bengali", "sports": "arnab_bn_conversation", "friend": "roopa_bn_conversational", "umpire": "bimal_bn_suspense"},
    "mr-IN": {"name": "Marathi", "sports": "nilesh_mr_conversation", "friend": "ishita_mr_conversational", "umpire": "mukul_mr_stories", "presenter": "rupali_mr_stories"},
    "gu-IN": {"name": "Gujarati", "sports": "bhavik_gu_conversation", "friend": "pooja_gu_conversational"},
    "kn-IN": {"name": "Kannada", "sports": "chetan_kn_conversation", "friend": "chaitra_kn_conversation"},
    "pa-IN": {"name": "Punjabi", "sports": "anand_pa_conversation", "friend": "harpreet_pa_narration", "umpire": "jaspal_pa_banking"},
    "ml-IN": {"name": "Malayalam", "sports": "sreejith_ml_customer"},       # new from Sarvam on 23 December
    "od-IN": {"name": "Odia", "sports": "manas_or_customer", "friend": "rashmita_or_companion", "presenter": "ipsita_or_customer"},      # new from Sarvam on 23 December
}
# What the host of the argument always says, who speaks and how fast, in every language. Written with Sarvam 105B, judged by Prism, corrected by hand and translated back to English to check it
HOSTS = json.loads((ROOT / "voice/hosts.json").read_text(encoding="utf-8"))
# How the titles on our shelf are said aloud, in the letters of every language. "Band Haveli" in English letters was read like a music band, and it is बंद, the closed one
TITLES = json.loads((ROOT / "voice/titles.json").read_text(encoding="utf-8"))
MISREAD = {"hi-IN": "बैंड|बैण्ड|बेंड|बॅंड", "mr-IN": "बँड|बॅंड|बॅन्ड|बैंड|बेंड", "gu-IN": "બેન્ડ|બૅન્ડ|બેંડ|બૅંડ", "bn-IN": "ব্যান্ড|বেন্ড", "pa-IN": "ਬੈਂਡ|ਬੈੰਡ", "od-IN": "ବ୍ୟାଣ୍ଡ|ବ୍ୟାଣ୍ଡ୍|ବେଣ୍ଡ", "ta-IN": "பேண்ட்|பேண்டு|பேன்ட்|பாண்ட்", "te-IN": "బ్యాండ్|బాండ్", "kn-IN": "ಬ್ಯಾಂಡ್|ಬಾಂಡ್", "ml-IN": "ബാൻഡ്|ബാന്റ്|ബാന്‍ഡ്"}
def titles_right(text: str, lang: str) -> str:
    """Somebody who writes the closed haveli in Gujarati letters takes it for a band, too. Also for the screen."""
    if lang not in MISREAD: return text
    first, second = TITLES["Band Haveli"][lang].split(" ", 1); return re.sub(rf"(?:{MISREAD[lang]})(?=[\s-]+{second[:2]})", first, text)
def aloud(text: str, lang: str, more: dict | None = None) -> str:
    """The text as Bulbul gets it. more: {title: {lang: how it is said}} for books that aren't ours."""
    for title, said in sorted({**(more or {}), **TITLES}.items(), key=lambda x: -len(x[0])):
        if said.get(lang) and title.lower() in text.lower():
            text = re.sub(rf"(?<!\w){re.escape(title)}(?!\w)", lambda _: said[lang], text, flags=re.I)
    return titles_right(text, lang)
CALLERS = {"hi-IN": {"woman": "roopa_hi_market", "man": "ratan_hi_latenight", "girl": "chhavi_hi_kids", "boy": "kunal_hi_kids"},      # somebody from the story, on the phone
           "en-IN": {"woman": "aditi_en_stories", "man": "varun_en_suspense", "girl": "nupur_en_kids", "boy": "nupur_en_kids"}}
LIKE = {"woman": "friend", "girl": "friend", "soft": "friend", "presenter": "friend", "morning": "friend", "toss": "friend"}      # who takes the part in a language with fewer voices. Everything else is the caller
PACE = {"shayari": .95, "soft": .95, "umpire": 1.08}      # everybody else speaks at their own speed. 1.0 is the voice's own
# Saaras also understands these 12. Bulbul can't speak them, so the umpire answers in Hindi.
ONLY_HEARD = {"as-IN": "Assamese", "ur-IN": "Urdu", "ne-IN": "Nepali", "kok-IN": "Konkani", "ks-IN": "Kashmiri", "sd-IN": "Sindhi",
              "sa-IN": "Sanskrit", "sat-IN": "Santali", "mni-IN": "Manipuri", "brx-IN": "Bodo", "mai-IN": "Maithili", "doi-IN": "Dogri"}

SAFE, CLOSE = 0.45, 0.30   # a stump is safe from 0.45, and umpire's call from 0.30. Measured with voice/try_memories.py: wrong answers score 0.17 or less
SERIOUS = 0.20             # above this there are no jokes. Measured on 80 excuses: serious ones score 0.30 or more, nearly all others 0.12 or less
CHARS_A_DAY = int(os.environ.get("VOICE_CHARS_A_DAY") or 150_000)      # about Rs 300 of Bulbul a day at most. After that only what is recorded already can be heard, and the rest is text. A setting on Render changes it without a new version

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

def _soon(audio: bytes, mime: str, mode: str, names: list[str]):
    """Mostly it is here in one second, but now and then a call takes four. So after 1.4 a second one starts, and the first that is ready counts."""
    calls = [together.submit(_hear, audio, mime, mode, names)]
    if not wait(calls, 1.4).done:
        calls.append(together.submit(_hear, audio, mime, mode, names))
    for call in as_completed(calls):
        if not call.exception():
            return call.result()
    raise calls[0].exception()

def hear(audio: bytes, mime: str, names: list[str]) -> dict:
    """Listens once in three ways at the same time: their own words, Roman letters, and English for the judge."""
    jobs = {m: together.submit(_hear, audio, mime, m, names) for m in ("translit", "translate")}
    main = _soon(audio, mime, "transcribe", names)                    # if this one fails, the whole call fails, and the app shows bad light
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

def language_of(text: str) -> str:
    """The language that its letters give away. "" for Roman letters, which can be anything."""
    return next((lang for lang, own in OWN.items() if re.search(f"[{own}]", text)), "")

def language(text: str) -> str:
    """For typed answers. Returns "" when it can't tell."""
    try:
        return client.text.identify_language(input=text[:1000]).language_code or ""
    except Exception:
        log.exception("could not tell the language")
        return ""


# ---------- Prism: the third umpire. It returns probabilities, so there is no text to parse. ----------
def umpire(said: str) -> dict:
    """The verdict, how sure he is, and the kind of excuse or of good reason, which decides what his answer sounds like."""
    kinds = {"excuse": (P.EXCUSES, P.EXCUSE_ASK), "goodbye": (P.GOODBYES, P.GOODBYE_ASK)}
    r = client.decisions.create(
        model="sarvam-prism",
        state={"situation": "A reader wants to close a book and was asked why.", "reader_said": said},
        questions={"why": {"type": "choice", "criteria": P.WHY, "instructions": P.WHY_ASK},
                   "serious": {"type": "noul", "instructions": P.SERIOUS_ASK},
                   **{k: {"type": "choice", "criteria": {name: what for name, (what, _) in bank.items()}, "instructions": q} for k, (bank, q) in kinds.items()}})
    why, serious = r.answers["why"], r.answers["serious"].noul
    sure = why.probabilities[why.choice]
    pick = why.choice if sure >= 0.5 else "weak"
    verdict = {"weak": "not_out", "real": "retired_hurt"}.get(pick, pick)
    return {"verdict": "serious" if serious >= SERIOUS else verdict, "sure": round(sure, 2), "kind": r.answers["goodbye" if pick == "real" else "excuse"].choice}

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

def judge(state: dict, asks: dict) -> dict:
    """Several yes or no questions at once. Each answer is a probability."""
    return {k: a.noul for k, a in client.decisions.create(model="sarvam-prism", state=state, questions={k: {"type": "noul", "instructions": q} for k, q in asks.items()}).answers.items()}

def choose(state: dict, asks: dict[str, tuple[str, dict]]) -> dict:
    """Several choices at once: {name: (question, {option: what it means})}. Each answer is all the options, the best first."""
    got = client.decisions.create(model="sarvam-prism", state=state, questions={k: {"type": "choice", "instructions": q, "criteria": c} for k, (q, c) in asks.items()}).answers
    return {k: sorted(a.probabilities, key=a.probabilities.get, reverse=True) if getattr(a, "probabilities", None) else [a.choice] for k, a in got.items()}

def ball(page_text: str) -> str:
    r = client.decisions.create(model="sarvam-prism", state={"page": page_text}, questions={
        "kind": {"type": "choice", "instructions": "What does this page of a story feel like to read?", "criteria": BALLS}})
    return r.answers["kind"].choice

def needs_help(said: str) -> bool:
    """Asked only after a serious reason. "You can go" is kind to somebody whose father is in hospital, and terrible to somebody who wants to die. When Prism can't answer, a helpline too many is the smaller mistake."""
    try:
        return judge({"person_said": said}, {"harm": P.HARM_ASK})["harm"] >= 0.2      # measured on 24 sentences in five languages: .26 or more when they need help, .09 or less for grief, illness and slang
    except Exception:
        log.exception("nobody could ask whether they need help, so they see where to find it"); return True

# When Sarvam can't be reached at all, these words alone are enough
PLAIN = re.compile(r"\b(want(ed)? to die|kill(ing)? myself|end(ing)? my life|suicid\w*|hurt(ing)? myself|(mar|mer) ja+na? cha+ht\w+|khudkh?ushi|a+tma ?hatya|jeena? nahi+n? cha+ht\w+)\b|आत्महत्या|ख़ुदकुशी|खुदकुशी|मर(ना| जाना) चाहत|தற்கொலை|ఆత్మహత్య|আত্মহত্যা|আত্মহত্যা|આત્મહત્યા|ಆತ್ಮಹತ್ಯೆ|ആത്മഹത്യ|ਖ਼ੁਦਕੁਸ਼ੀ|ਖੁਦਕੁਸ਼ੀ|ଆତ୍ମହତ୍ୟା", re.I)

def in_trouble(said: str, read: str) -> bool:
    """In a talk about the story, the umpire's question would take every ghost for a real one."""
    return client.decisions.create(model="sarvam-prism", state={"the_story": read, "reader_said": said}, questions={"trouble": {"type": "noul", "instructions": P.TROUBLE_ASK}}).answers["trouble"].noul >= 0.5

def lets_them_go(words: str) -> bool:
    """Our kind words after a serious reason, translated. Mayura puts them back into English and Prism reads that: once, "you can go" had become "you can read"."""
    back = translate(words, "en-IN")
    a = client.decisions.create(model="sarvam-prism", state={"line": back}, questions={"go": {"type": "noul", "instructions": P.GO_ASK}, "asks": {"type": "noul", "instructions": P.ASKS_ASK}}).answers
    return a["go"].noul >= 0.5 and a["asks"].noul < 0.5

def still_says(english: list[str], own: list[str], lang: str) -> bool:
    """One batch in fifty came back from 105B as nonsense in the right letters, all of its lines together. Mayura puts it back into English and Prism compares: nonsense got .03 to .06, good batches .43 to .94."""
    back = client.text.translate(input="\n".join(own)[:1000], source_language_code=lang, target_language_code="en-IN", model="mayura:v1", mode="formal").translated_text
    return judge({"A": "\n".join(english), "B": back}, {"same": P.SAME_LIST})["same"] >= 0.25

def are_stated(ideas: list[str], pages: str) -> list[bool]:
    """Used by the books part: did these things really happen on these pages, and to exactly these people? In our test it caught 17 of 18 false facts, and let 30 of 36 true ones pass."""
    a = client.decisions.create(model="sarvam-prism", state={"pages": pages}, questions={f"s{i}": {"type": "noul", "instructions": P.STATED_ASK.format(idea=x)} for i, x in enumerate(ideas)}).answers
    return [a[f"s{i}"].noul >= 0.5 for i in range(len(ideas))]


# ---------- Sarvam 105B: the scriptwriter ----------
_asked: deque = deque()                                   # when 105B was asked in the last minute

def tries() -> int:
    """How many lines are written at the same time, so that the best one can be chosen. Sarvam allows 60 calls a minute to 105B, for all our readers together."""
    while _asked and time.time() - _asked[0] > 60:
        _asked.popleft()
    return 3 if len(_asked) < 24 else 2 if len(_asked) < 40 else 1

def as_json(task: str, text: str, fields: dict, temperature: float = 0.3, most: int = 1200, model: str = "sarvam-105b") -> dict:
    """Used by the books part too. fields is {name: description}, or {name: a schema of its own}. Raises if something is missing."""
    _asked.append(time.time())
    schema = {"type": "object", "additionalProperties": False, "required": list(fields),
              "properties": {k: v if isinstance(v, dict) else {"type": "string", "description": v} for k, v in fields.items()}}
    r = client.chat.completions(
        model=model, temperature=temperature, max_tokens=most, reasoning_effort=None,      # None turns its thinking off. Thinking is on by default, slow, and counts as tokens
        messages=[{"role": "system", "content": task + "\n\nAnswer in JSON, all of it on one line."}, {"role": "user", "content": text}],      # without this, one answer in eight was empty lines until the tokens ran out
        response_format={"type": "json_schema", "json_schema": {"name": "answer", "strict": True, "schema": schema}}, stop=["\n  \n  \n", "\n\n\n"])
    return json.loads(r.choices[0].message.content)

def as_lines(task: str, text: str, many: int, temperature: float = .85, most: int = 1000, model: str = "sarvam-105b-conversations") -> list[str]:
    """Numbered lines of plain text, "" where one is missing. For a scene this is better than JSON: quicker, never broken, and the same model writes livelier when it doesn't have to think about brackets."""
    _asked.append(time.time())
    r = client.chat.completions(model=model, temperature=temperature, max_tokens=most, reasoning_effort=None, messages=[{"role": "system", "content": task}, {"role": "user", "content": text}])
    out = [""] * many
    for m in re.finditer(r"^\W{0,3}(\d+)[.):]\s*(.+)$", r.choices[0].message.content or "", re.M):
        if 1 <= int(m[1]) <= many and not out[int(m[1]) - 1]:
            out[int(m[1]) - 1] = m[2].strip()
    if sum(map(bool, out)) < many * .6:
        raise ValueError("too few lines")
    return out

INDIC = "[\u0900-\u0963\u0966-\u0d7f]"                   # every Indian script, without the full stop that most of them share
OWN = {"hi-IN": "\u0900-\u097f", "mr-IN": "\u0900-\u097f", "bn-IN": "\u0980-\u09ff", "pa-IN": "\u0a00-\u0a7f", "gu-IN": "\u0a80-\u0aff", "od-IN": "\u0b00-\u0b7f",
       "ta-IN": "\u0b80-\u0bff", "te-IN": "\u0c00-\u0c7f", "kn-IN": "\u0c80-\u0cff", "ml-IN": "\u0d00-\u0d7f"}

def readable(text: str, lang: str) -> bool:
    """Only its own letters and English ones. A Bengali or Tamil book can leave its letters in the Hindi, Bulbul reads those badly, and nobody else can read them."""
    found = re.findall(INDIC, text)
    if lang not in OWN:
        return not found
    return bool(found) and all(re.match(f"[{OWN[lang]}]", c) for c in found) and not (lang == "hi-IN" and re.search("आहे|नाही|ळ", text))      # a Marathi book has the same letters, and these are never Hindi

def written(task: str, facts: str, lang: str, parts: dict, first: dict = {}, most: int = 1200) -> dict:
    """105B writes every part in English, and then again in their language. Each part comes back as {show, speak, en}, or None if its letters are wrong. first is asked for before the parts."""
    ends = {"hi-IN": ("_hi", "_roman"), "en-IN": ()}.get(lang, ("_own",))
    got = as_json(task, facts, {**first, **{p + e: d if not e else "" for e in ("", *ends) for p, d in parts.items()}}, .8, most)
    out = {k: str(got[k]).strip() for k in first}
    for p in parts:
        en, speak, show = [" ".join(re.sub('["“”*]', "", str(got[p + e])).split()) for e in ("", *(ends[:1] or [""]), *(ends[-1:] or [""]))]
        fine = en and readable(en, "en-IN") and readable(speak, lang) and (lang != "hi-IN" or readable(show, "en-IN"))
        out[p] = {"show": show, "speak": speak, "en": en} if fine else None
    return out

BANNED = re.compile(r"goosebump|\bchills?\b|creepy|suspense|\bdrama\b|\bscene\b|रोंगटे|cricket|छक्का|चौका", re.I)
NOBODY = re.compile(r"^(he|she|it|they|his|her|their|its)\b", re.I)      # a call that starts like this leaves everybody asking who
RUNS = re.compile(r"\bi\b.*\b(run|ran|running|flee|fled|turned back|scream\w*)\b", re.I)      # her favourite answer. Every second one was "I'd have run away"
CALM = ("sad", "scary", "warm", "calm")
FLAT = re.compile(r"\bi (completely |totally |really )?(get it|understand|agree)\b|\bfair (call|enough)\b|\bi know\b", re.I)      # polite and empty

def natural(line: dict, lang: str) -> str:
    """The question for Prism: would anybody say it like this?"""
    return P.ENGLISH.format(en=line["en"]) if lang == "en-IN" else P.NATURAL.format(language=lang_name(lang), own=line["speak"], en=line["en"])

def _call(read: str, hit: int, lang: str, box: str, names: list[str], before: str) -> dict | None:
    a, b = random.sample(list(P.ANGLES), 2); shape = random.choice(list(P.SHAPES)); between = P.SHAPES[shape][2]
    got = written(P.box(lang, lang_name(lang), hit, box, names, before, a, b, random.sample(P.STORIES, 3), shape), "THE PAGE\n" + read, lang,
                  {"build": "at most 7 words", "turn": "at most 8 words", "reply_a": "at most 9 words", "reply_b": "at most 9 words"},
                  {"moment": "at most 12 words", "mood": {"type": "string", "enum": P.MOODS}, "who": "a name, 1 to 3 words"})
    build, turn, mood = got["build"], got["turn"], got["mood"] if got["mood"] in P.MOODS else "exciting"
    if not build or not turn or BANNED.search(build["en"] + turn["en"] + build["speak"] + turn["speak"]):
        return None
    tidy = lambda s: s.strip(" .…!?,।-"); quiet = mood in CALM and hit < 6; first = lambda s: s[:1].upper() + s[1:] if between != "..." else s
    call = {k: f"{tidy(build[k])}{'...' if between == '!' and quiet else between} {first(tidy(turn[k]))}{'.' if quiet else '!'}" for k in ("show", "speak", "en")}
    replies = [r for r in (got["reply_a"], got["reply_b"]) if r and not BANNED.search(r["en"] + r["speak"]) and not RUNS.search(r["en"])]
    asks = {"stated": P.CALL_STATED.format(call=call["en"]), "wrong": P.CALL_WRONG.format(call=call["en"]), "clear": P.CALL_CLEAR.format(call=call["en"]), "natural": natural(call, lang)}
    for i, r in enumerate(replies):
        asks |= {f"fit{i}": P.REPLY_FIT.format(call=call["en"], reply=r["en"]), f"ahead{i}": P.REPLY_AHEAD.format(reply=r["en"]), f"rude{i}": P.REPLY_RUDE.format(reply=r["en"]), f"natural{i}": natural(r, lang)}
    p = judge({"page": read}, asks)
    if p["stated"] - p["wrong"] < .45 or p["natural"] < .3:       # it didn't happen like that, or nobody talks like that. One question alone let "Baba opens the door" through when only his voice is there
        log.info("a call was refused: %s", p)
        return None
    good = lambda i: p[f"fit{i}"] + .5 * p[f"natural{i}"] - (p[f"ahead{i}"] >= .5) - (p[f"rude{i}"] >= .4)
    top = max(range(len(replies)), key=good, default=None)
    reply = good(top) if top is not None else 0
    long = max(0, len(call["speak"].split()) - 13)          # five seconds. Longer than that is a report, not a call
    score = min(p["stated"], .9) + .5 * p["clear"] + .5 * p["natural"] + .5 * reply - .4 * bool(NOBODY.match(build["en"])) - .08 * long
    if score < 1:                                           # read side by side, those under 1 were the clumsy ones. The line that came with the page is better
        log.info("a clumsy call was left out: %.2f", score)
        return None
    return {**call, "mood": mood, "reply": replies[top] if reply > .6 else None, "score": score}      # better nobody answers him than somebody who makes no sense

def best(jobs: list[Future], seconds: float = 30) -> dict | None:
    """The best line of those that are ready in time. Nobody waits for the last one if another one is there."""
    done = wait(jobs, seconds).done or wait(jobs, 4, FIRST_COMPLETED).done
    good = []
    for j in done:
        try:
            good.append(j.result())
        except Exception as e:
            log.warning("a line failed: %s", type(e).__name__)      # broken JSON or a slow answer, about one in ten. The others are there for that
    line = max((g for g in good if g), key=lambda g: g["score"], default=None)
    return line and {k: v for k, v in line.items() if k != "score"}

def commentary(read: str, hit: int, lang: str = "hi-IN", box: str = "sports", names: list[str] = [], before: str = "", times: int = 1) -> dict | None:
    """One ball in the commentary box: {show, speak, en, mood, reply}. The caller tells the biggest moment of the page, and his friend answers him, or nobody does and reply is None.
    before: what they said a minute ago. None if nothing was good enough."""
    here = [n for n in names if n in read]                 # a name from a later page would tell too much
    if times == 1:
        return best([_here(_call, read, hit, lang, box, here, before)])
    return best([together.submit(_call, read, hit, lang, box, here, before) for _ in range(times)])

def _here(f, *a) -> Future:
    """Does it in this thread. The books part has its own threads."""
    j = Future()
    try:
        j.set_result(f(*a))
    except Exception as e:
        j.set_exception(e)
    return j

WRONG = {"रहे", "रही", "गए", "गई", "चले", "चली", "करेंगे", "करेंगी", "पढ़ेंगे", "पढ़ेंगी", "जाएँगे", "जाएँगी", "करते", "करती", "पढ़ते", "पढ़ती", "सकते", "सकती", "चाहते", "चाहती", "होते", "होती"}      # with "aap" these say if the reader is a man or a woman
_same = lambda word: word.replace("ँ", "ं").replace("ये", "ए")      # जाएँगे, जाएंगे and जायेंगे are one word
def _tells(hindi: str) -> bool:
    return any("आप" in words and {_same(w) for w in WRONG} & {_same(w) for w in words} for words in (part.split() for part in re.split("[.!?।,]", hindi)))

def says(who: str, job: str, lang: str, role: str, facts: dict, *, name: str = "Batter", read: str = "", said: str = "", most: int = 22, examples: list[tuple] = [], must: str = "") -> dict | None:
    """One person says one thing, written for this moment, judged by Prism and spoken by the voice of that part: {show, speak, en, audio, score}. None if it may not go on air.
    facts: {heading: text}, all that is true. read: what Prism may take as known. must: what the English of the line has to have."""
    line = written(P.one(lang, lang_name(lang), who, job, most, examples), "\n\n".join(f"{k}\n{v}" for k, v in facts.items() if v), lang, {"line": f"at most {most} words"}, most=600)["line"]
    line = line and {k: v.replace("{n}", name) for k, v in line.items()}      # it can't spell the name in two scripts, so it never sees it
    if not line or "{" in line["speak"] + line["show"] or len(line["speak"]) > 260 or not re.search(must, line["en"], re.I | re.S) or line["speak"].strip(' .?!।').lower() == said.strip(' .?!।').lower():      # now and then he only repeats them
        return None
    voice = recording.submit(speak, line["speak"], lang, role)      # recorded while Prism is reading, and thrown away if it may not go on air
    p = judge({"has_read": read, "line": line["en"], **({"reader_said": said} if said else {})}, {"ahead": P.AHEAD_ASK, "rude": P.RUDE_ASK} | {"natural": natural(line, lang)} | ({"answers": P.ANSWERS.format(said=said, line=line["en"])} if said else {}))
    if p["ahead"] >= .5 or p["rude"] >= .4 or p["natural"] < .3:
        log.info("a line was refused: %s", p)              # the numbers only, never what was said
        return None
    line["score"] = p.get("answers", .5) + .5 * p["natural"] - .4 * _tells(line["speak"]) - .5 * bool(FLAT.search(line["en"])) - .3 * (len(line["en"].split()) > most + 6)
    try:
        line["audio"] = voice.result()
    except Exception:
        log.exception("no voice, so the line is only text")
    return line

def thing(told: str, lang: str) -> dict | None:
    """One small thing out of what the reader remembered: {show, speak, en}. His friend is surprised by it. None if it is a sad one, because she makes jokes, or if nobody would know what is meant."""
    try:
        answer = written(P.thing(lang, lang_name(lang)), told, lang, {"thing": "2 to 5 words"}, {"sad": {"type": "string", "enum": ["yes", "no"], "description": "is this about death, illness, crying or being hurt?"}}, 200)
    except Exception as e:
        log.warning("she has nothing to be surprised by: %s", type(e).__name__); return None      # she has lines without it
    got = answer["thing"]
    if answer["sad"] == "yes" or not got or len(got["en"].split()) > 6 or re.search(r"\b(it|this|that|them|something|someone|things?)\b", got["en"], re.I):
        return None
    return {k: v[:1].upper() * (k == "show") + v[k == "show":] for k, v in ((k, v.strip(" .!?।")) for k, v in got.items())}

SAD = re.compile(r"\b(die[sd]?|dying|dead|death|kill\w*|sick\w*|ill|illness|disease|funeral|corpse|suicide|murder\w*|orphan\w*|widow\w*)\b", re.I)

def _note(read: str, names: list[str]) -> dict | None:
    """Who could phone after these pages, and with which open question: {who, moment, hook, mood, score}. Checked by Prism."""
    known = set(re.findall(r"\w+", f"{read} {' '.join(names)}".lower()))
    n = {k: " ".join(str(v).split()) for k, v in as_json(P.PHONE_NOTE, (f"People in this book: {', '.join(names[:12])}\n\n" if names else "") + read, dict.fromkeys(("who", "moment", "secret", "danger", "wish", "mood"), "")).items()}
    own = re.fullmatch(r"(?i)the \w+", n["who"]) or not re.search("[a-z]", read, re.I)
    if not 2 <= len(n["who"]) <= 24 or not own and not set(re.findall(r"\w+", n["who"].lower())) <= known or len(n["moment"]) > 160:
        return None                                       # a name that is not on the pages came from our example
    if SAD.search(n["moment"]) or not are_stated([n["moment"]], read)[0]:
        return None                                       # nobody phones a reader about a death to win a page
    asks = {k: P.PHONE_OPEN.format(hook=n[k]) for k in ("secret", "danger", "wish") if "?" in n[k] and len(n[k]) < 120 and not SAD.search(n[k])}
    still = judge({"pages": read}, asks | {"mine": P.PHONE_OWN.format(**n)}); mine = still.pop("mine")
    if mine < .25:                                        # a story told by "I" gets about .3, also when it is right
        return None
    hook = max(still, key=still.get, default="")
    good = hook and still[hook] >= .35      # measured on five books: questions with something invented in them score 0.3 or less, and mostly 0.2
    return {"who": n["who"], "moment": n["moment"], "hook": n[hook] if good else "", "mood": n["mood"], "score": round(1 + (still[hook] if good else 0), 2)}      # the strongest open question wins

def _caller(note: dict, read: str, cast: dict | None = None) -> dict:
    """The same note, with the voice for this person, and their name in Roman letters. cast: who has phoned from this book before, so that everybody keeps their voice."""
    if cast is not None and note["who"] in cast:
        return {**note, **cast[note["who"]]}
    role = client.decisions.create(model="sarvam-prism", state={"pages": read, "person": note["who"]}, questions={"v": {"type": "choice", "instructions": P.PHONE_VOICE, "criteria": P.PHONE_VOICES}}).answers["v"].choice
    roman = note["who"]
    if re.search(INDIC, roman):                           # the pages are Bengali or Tamil, and the reader may read Roman letters
        try:
            roman = client.text.transliterate(input=roman, source_language_code="auto", target_language_code="en-IN").transliterated_text
        except Exception:
            log.warning("the caller's name stays as the book writes it")
        english = re.match(r"[A-Z][a-z]+", note["moment"]); near = english and difflib.SequenceMatcher(None, english[0].lower(), roman.lower()).ratio() > .6
        roman = english[0] if near else roman[:1].upper() + roman[1:]      # "Hori", as the note writes it, and not "hoori", letter by letter
    if cast is not None:
        cast[note["who"]] = {"role": role, "roman": roman}
    return {**note, "role": role, "roman": roman}

def casting(read: str, names: list[str], cast: dict) -> dict | None:
    """For a book that somebody adds: who could phone after these pages, about what, and in whose voice. Nothing about the book is known before. None: it is worked out live."""
    note = _note(read, names)
    return note and note["hook"] and {k: v[:40] if k in ("mood", "roman") else v for k, v in _caller(note, read, cast).items() if k != "score"} or None

page_key = lambda read: hashlib.sha1("".join(read.split()).encode()).hexdigest()[:16]
HOOKS = json.loads((Path(__file__).parent / "hooks.json").read_text(encoding="utf-8")) if (Path(__file__).parent / "hooks.json").exists() else {}      # for the books on our shelf, made by voice/hooks.py

def phone(read: str, lang: str, names: list[str] = [], name: str = "Batter", kept: dict | None = None) -> dict | None:
    """Somebody from the story phones: {who, role, line}. None if nothing was good enough. It works for any book.
    A note about the pages first, with a question that they leave open. kept: one that was made when the book was added. The call is written from the note alone, so it can't tell what comes later in a book that 105B knows."""
    ours = [kept] if kept else HOOKS.get(page_key(read))
    note = random.choice(ours) if ours else best([together.submit(_note, read, names) for _ in range(tries())], 8)
    if not note:
        return None
    if not ours:
        note = _caller(note, read)
    role, facts = note["role"], {"WHAT HAS JUST HAPPENED TO YOU": note["moment"], "THE QUESTION YOU CAN'T STOP THINKING ABOUT": note["hook"], "YOU FEEL": note["mood"]}
    a = "a woman" if role in ("woman", "girl") else "a man"
    line = best([together.submit(says, P.PHONE.format(who=note["who"], a=a), P.PHONE_JOB.format(end=random.choice(P.PHONE_ENDS)), lang, role, facts, name=name, read=f"{note['who']} is on the phone and says I. {note['moment']} {note['hook']}", most=28, examples=[P.PHONE_EXAMPLE], must=r"^(?!.*\bpage \d).*\?.*\?") for _ in range(tries())], 8)      # it once waited "on page 23"
    return line and {"who": note["roman"] if lang in ("hi-IN", "en-IN") else note["who"], "role": role, "line": line}

def now(read: str, lang: str) -> dict | None:
    """Where the story stands, for the umpire: {lines, score}, one or two plain sentences from the end of what they read. None on a page where somebody is dying or crying, because he makes jokes."""
    got = written(P.now(lang, lang_name(lang)), "THE STORY STOPPED HERE\n" + read[-900:], lang, {"now_a": "at most 9 words", "now_b": "at most 9 words"},
                  {"sad": {"type": "string", "enum": ["yes", "no"], "description": "is somebody here dying, ill, crying or mourning?"}}, 600)
    lines = [got[k] for k in ("now_a", "now_b") if got[k] and len(got[k]["speak"].split()) <= 15 and not re.search(r"\b(text|story|page|book|author|narrator|reader)\b", got[k]["en"], re.I)]
    if got["sad"] == "yes" or not lines:
        return None
    p = judge({"page": read}, {f"stated{i}": P.CALL_STATED.format(call=l["en"]) for i, l in enumerate(lines)} | {f"natural{i}": natural(l, lang) for i, l in enumerate(lines)})
    good = sorted(((p[f"stated{i}"] + p[f"natural{i}"], l) for i, l in enumerate(lines) if p[f"stated{i}"] >= .5 and p[f"natural{i}"] >= .4), key=lambda x: -x[0])
    return {"lines": [l for _, l in good], "score": sum(n for n, _ in good)} if good else None


# ---------- Mayura: the twelfth man ----------
@lru_cache(maxsize=4000)
def translate(text: str, lang: str, mode: str = "modern-colloquial") -> str:
    r = client.text.translate(input=text[:1000], source_language_code="auto", target_language_code=lang, model="mayura:v1", mode=mode)
    return r.translated_text

@lru_cache(maxsize=4000)
def explain(words: str, sentence: str, lang: str = "en-IN") -> str:
    """What the words mean where they stand, in simple words of the reader's language. The words themselves again are no answer, so then it is asked once more."""
    own = lang_name(lang)
    for n in range(2):
        text = f"WORDS: {words}\nWHERE THEY STAND: {sentence}" + ("\nSay it with other words than these." if n else "")
        if lang == "en-IN":
            got = as_json(P.MEANING, text, {"meaning": "the meaning in simple English, at most 12 words"})["meaning"]
        else:
            got = as_lines(P.MEANING + P.MEANING_OWN.format(language=own), text, 2, temperature=.3, most=300, model="sarvam-105b")[1]
        got = got.strip().rstrip(".।")
        if got and not same_words(got, words) and (lang == "en-IN" or readable(got, lang)):
            return got
    raise ValueError("only the same words again, or the wrong letters")

def same_words(a: str, b: str) -> bool:
    a, b = (re.sub(r"[^\w\s]|।", "", x).casefold().strip() for x in (a, b))
    return a == b or len(b.split()) <= 3 and difflib.SequenceMatcher(None, a, b).ratio() > .8

def meaning(words: str, sentence: str, lang: str) -> str:
    """Mayura gives a single English word back as it is: melancholy was "Melancholy" in Hindi, Bengali, Punjabi and Malayalam. So 105B explains up to three words, and everything for an English reader. A longer piece is translated."""
    if not re.search(INDIC, words) and (lang == "en-IN" or len(words.split()) <= 3):
        try:
            return explain(words, sentence, lang)
        except Exception as e:
            logging.warning("explain: %s", e)
    got = translate(words, lang, "formal")                 # the colloquial one keeps the hard English words, and those are what they asked about
    return "" if same_words(got, words) else got           # with no text the page says "try again"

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

def tones(text: str, pace: float = 1.0) -> list[tuple[str, float, float]]:
    """How a line goes up and down: (sentence, pitch, speed) for each one. "!" is higher and a little faster, "?" goes up, "..." is low and slow. In one piece Bulbul reads all of it at nearly the same height. Who speaks slowly (a sad page, a poem) is never lifted far."""
    out = []
    for part in re.findall(r"[^.!?।…]*[.!?।…]+[\"'”’)]*\s*|[^.!?।…]+$", text) or [text]:
        if out and min(len(out[-1]), len(part)) < 14:      # "Six!" alone is too short for Bulbul to say well
            out[-1] += part
        else:
            out.append(part)
    how = lambda p: ((.05, 1) if pace < 1 else (.15, 1.04)) if p.endswith("!") else (.12, 1) if p.endswith("?") else (-.13, .94) if p.endswith(("...", "…")) else (0, 1)
    return [(p.strip(), *how(p.strip().rstrip("\"'”’)"))) for p in out]

def record(text: str, lang: str, voice: str, pace: float = 1.0) -> bytes:
    """Every sentence in its own tone, all asked for at the same time and joined. Bulbul sends it piece by piece here, and the file is half as big as from its other call."""
    def one(part):
        words, pitch, speed = part
        return b"".join(client.text_to_speech.convert_stream(text=words, language_code=lang, model="bulbul:v4-flash", speaker=voice, pace=round(pace * speed, 2), pitch=pitch, temperature=0.6,
                                                             output_audio_codec="mp3", output_audio_bitrate="64k", speech_sample_rate=24000))
    return b"".join(pieces.map(one, tones(text, pace)))

def quickly(*what) -> bytes:
    """Most voices are here in one second, but now and then a call hangs for ten while the next one is quick. So after two and a half a second one starts, and the first that is ready is played."""
    calls = [takes.submit(record, *what)]
    if not wait(calls, 2.5).done:
        calls.append(takes.submit(record, *what))
    for call in as_completed(calls):
        if not call.exception():
            return call.result()
    raise calls[0].exception()

def voice_for(lang: str, role: str) -> str:
    if re.search(r"_[a-z]{2}_", role):                    # voice/show.py names the voice itself. A voice speaks every language, and Saaras understands it as well as a native one
        return role
    return CALLERS.get(lang, {}).get(role) or LANGS[lang].get(role) or LANGS[lang].get(LIKE.get(role)) or LANGS[lang]["sports"]

def key(voice: str, text: str, pace: float = 1.0) -> str:
    return hashlib.sha1(f"{voice}|{pace:g}|{tones(text, pace)}".encode()).hexdigest()      # another tone is another recording

def speak(text: str, lang: str, role: str = "sports", pace: float = 0, free: bool = False) -> str:
    """role is one of the parts in LANGS. Returns base64 mp3. Every line is kept, so nothing is paid for twice. free: only what is recorded already."""
    voice, pace = voice_for(lang, role), pace or PACE.get(role, 1.0)
    written, text = text, aloud(text, lang); name = key(voice, text, pace) + ".mp3"
    for file in (RECORDED / name, CACHE / name, *([RECORDED / (key(voice, written, pace) + ".mp3")] if free or not READY else [])):      # without a key an older recording is better than silence
        if file.exists():
            return base64.b64encode(file.read_bytes()).decode()
    if free or not READY:
        raise LookupError("this line is not recorded, and nobody may record it now")
    day = time.strftime("%Y-%m-%d")
    if _spent["day"] != day:
        _spent.update(day=day, chars=0)
    if _spent["chars"] + len(text) > CHARS_A_DAY:
        raise RuntimeError("today's voice budget is used up")
    _spent["chars"] += len(text)
    audio = quickly(text, lang, voice, pace)
    CACHE.mkdir(exist_ok=True)
    (CACHE / name).write_bytes(audio)
    return base64.b64encode(audio).decode()


NATURAL = {"shubh_en_ads": 1.12, "nachiket_en_ads": 1.1, "ashwin_en_sports_energetic": 1.01, "roopa_en_conversational": 1.0, "ishita_en_social": 0.97, "nupur_en_kids": 1.05, "ritu_en_reels": 0.97, "aditi_en_stories": 0.99, "sarang_en_narration": 1.07, "sanchita_en_social": 0.97, "sunny_en_social": 0.94, "shalini_hi_social": 1.11, "ritu_hi_kids": 1.1, "simran_hi_social_energetic": 1.04, "advait_hi_character": 1.11, "roopa_hi_market": 0.98, "ritu_hi_social_lively": 1.05, "rehan_hi_social": 0.97, "manan_hi_conversational": 0.96, "mukul_hi_suspense": 1.03, "ritu_hi_reels": 0.97, "suhani_hi_social": 0.98, "kavya_hi_conversational": 0.93, "mohit_hi_conversational": 0.94, "vaibhav_hi_social": 0.9, "shubh_hi_stories_dramatic": 0.92, "ratan_hi_customer_expressive": 0.9}      # close to the speed that each voice has by itself: about 2.6 words a second in a real round, pauses included. Measured. We had them at 4 to 5 once, and everybody sounded out of breath. At 2.2 they drag
def perform(parts: list[tuple], lang: str, role: str) -> str:
    """One line of an argument: [(text, speed, height, loudness)], each said in one breath and with full expression. tones() cuts a line into sentences, and measured side by side that has the flattest melody of all (11 semitones, and 16 like this)."""
    parts = [(aloud(p[0], lang), *p[1:]) for p in parts]; voice = voice_for(lang, role); own = HOSTS[lang].get("speed", NATURAL).get(voice, 1); name = hashlib.sha1(f"play|{voice}|{own}|{parts}".encode()).hexdigest() + ".mp3"
    for file in (RECORDED / name, CACHE / name):
        if file.exists():
            return base64.b64encode(file.read_bytes()).decode()
    if not READY:
        raise LookupError("nobody may record it now")
    chars, day = sum(len(p[0]) for p in parts), time.strftime("%Y-%m-%d")
    if _spent["day"] != day:
        _spent.update(day=day, chars=0)
    if _spent["chars"] + chars > CHARS_A_DAY:
        raise RuntimeError("today's voice budget is used up")
    _spent["chars"] += chars
    def one(part):
        text, pace, pitch, loud = part
        return b"".join(client.text_to_speech.convert_stream(text=text, language_code=lang, model="bulbul:v4-flash", speaker=voice, pace=round(max(.6, min(1.9, pace * own)), 2), pitch=pitch, loudness=loud, temperature=.95, output_audio_codec="mp3", output_audio_bitrate="64k", speech_sample_rate=24000))
    def all_of_it(): return b"".join(pieces.map(one, parts))
    calls = [takes.submit(all_of_it)]
    if not wait(calls, 2).done:
        calls.append(takes.submit(all_of_it))
    for call in as_completed(calls):
        if not call.exception():
            CACHE.mkdir(exist_ok=True); (CACHE / name).write_bytes(call.result()); return base64.b64encode(call.result()).decode()
    raise calls[0].exception()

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
