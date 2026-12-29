"""Our own words, in every language, translated by Sarvam 105B when somebody first needs them. OWNER: person 1.
Write a new line in shared/words.json, in English, and it is there in all the languages: only that line is translated, because the others are remembered.
hinglish in that file is optional: without it, 105B writes that too. note tells the translator what the line is for.
careful is for the kind words after a serious reason: they are read back before anybody sees them, and if the meaning is not surely the same, the page shows our English."""
import json, logging, re, threading, time
from collections import defaultdict
from voice import sarvam

log = logging.getLogger("words")
FILE = sarvam.ROOT / "shared/words.json"
SCRIPT = {"hi-IN": "\u0900-\u097f", "mr-IN": "\u0900-\u097f", "bn-IN": "\u0980-\u09ff", "pa-IN": "\u0a00-\u0a7f", "gu-IN": "\u0a80-\u0aff", "od-IN": "\u0b00-\u0b7f",
          "ta-IN": "\u0b80-\u0bff", "te-IN": "\u0c00-\u0c7f", "kn-IN": "\u0c80-\u0cff", "ml-IN": "\u0d00-\u0d7f"}
known: dict[str, dict] = {}                              # language: {key: [what it was made from, the translation]}
locks: dict[str, threading.Lock] = defaultdict(threading.Lock)      # ten readers who pick Tamil at once wait for one translation
resting: dict[str, float] = {}                            # when a line failed, so that a bad minute doesn't cost a call for every reader
TASK = """You translate the words of a reading website with a cricket theme into {name}. A friendly cricket umpire talks to a reader who wants to stop reading.
Write natural, warm, everyday {name}, the way a good app in {name} says it, {letters}. Use the polite form everywhere, also in commands: जाइए in Hindi, যান in Bengali. Never show whether the reader is a man or a woman.
Short, because these are headings and buttons. Say the meaning, never word for word. note says what a line is for: don't translate the note.
Keep holes such as {{n}}, {{mark}}, {{p}}, {{lang}} exactly as they are. Words such as run, score, umpire, over and page may stay as people say them. No long dashes."""
holes = lambda text: sorted(re.findall(r"{\w+}", text))

def is_good(got: str, en: str, lang: str) -> bool:
    if not got or holes(got) != holes(en) or "\u2014" in got or len(got) > 3 * len(en) + 30:
        return False
    plain = re.sub(r"{\w+}|Hinglish", "", got)
    return not re.search("[\u0900-\u0dff]", plain) if lang == "hinglish" else bool(re.search(f"[{SCRIPT[lang]}]", plain)) and not re.search(f"[^{SCRIPT[lang]}\u0964\u0965\\W\\d_a-zA-Z]", plain)

def _ask(lang: str, some: dict) -> dict:
    """A few lines at once. A second time for those that came back wrong."""
    name = "Hinglish" if lang == "hinglish" else sarvam.LANGS[lang]["name"]
    task = TASK.format(name=name, letters="in Roman letters, the way people type Hindi" if lang == "hinglish" else f"in {name} letters and no others")
    good = {}
    for _ in range(2):
        left = {k: v for k, v in some.items() if k not in good}
        if not left:
            break
        try:
            got = sarvam.as_json(task, json.dumps({k: {"english": v["en"], "note": v.get("note", "")} for k, v in left.items()}, ensure_ascii=False), {k: f"{v['en']} (in {name})" for k, v in left.items()})
            fine = {k: got[k].strip() for k in left if is_good(got.get(k, "").strip(), left[k]["en"], lang)}
            if fine and lang != "hinglish" and not sarvam.still_says([left[k]["en"] for k in fine], list(fine.values()), lang):
                log.warning("words in %s: nonsense, once more", lang); continue
            good |= {k: words for k, words in fine.items() if not left[k].get("careful") or sarvam.lets_them_go(words)}
        except Exception as e:
            log.warning("words in %s: %s", lang, repr(e)[:200])
    return good

def translated(lang: str) -> dict:
    """{key: words}. What Sarvam could not translate now is left out, and the page shows the English."""
    ours = json.loads(FILE.read_text(encoding="utf-8"))
    if lang == "en-IN":
        return {k: v["en"] for k, v in ours.items()}
    done = {k: v["hinglish"] for k, v in ours.items() if lang == "hinglish" and v.get("hinglish")}
    made_from = {k: json.dumps([v["en"], v.get("note", "")], ensure_ascii=False) for k, v in ours.items() if k not in done}
    file = sarvam.CACHE / f"words-{lang}.json"
    with locks[lang]:
        if lang not in known:
            known[lang] = {}
            for place in (file, sarvam.RECORDED / file.name):      # Render forgets what it made at every start. Those in recorded/ came from Sarvam too, with python -m voice.words, and count only while the English is the same
                try: known[lang] = {k: v for k, v in json.loads(place.read_text(encoding="utf-8")).items() if v[0] == made_from.get(k)} | known[lang]
                except (OSError, ValueError): pass
        mine = known[lang]
        new = [k for k, source in made_from.items() if mine.get(k, [""])[0] != source and time.time() - resting.get(lang + source, 0) > 60]
        if new:
            parts = [{k: ours[k] for k in new[i:i + 8]} for i in range(0, len(new), 8)]
            got = {k: words for part in sarvam.together.map(lambda some: _ask(lang, some), parts) for k, words in part.items()}
            mine.update({k: [made_from[k], words] for k, words in got.items()})
            resting.update({lang + made_from[k]: time.time() for k in new if k not in got})
            try:
                file.parent.mkdir(exist_ok=True); file.write_text(json.dumps(mine, ensure_ascii=False), encoding="utf-8")
            except OSError:
                log.warning("could not keep the words in %s", lang)
        return done | {k: mine[k][1] for k, source in made_from.items() if mine.get(k, [""])[0] == source}

if __name__ == "__main__":                                 # python -m voice.words   translates what is new in shared/words.json and keeps it in the repo, so that a server that has just started has it at once
    for lang in sarvam.LANGS:
        if lang != "en-IN":
            translated(lang); mine = known[lang]; time.sleep(12)      # Sarvam takes 60 calls a minute, and readers need some of them
            (sarvam.RECORDED / f"words-{lang}.json").write_text(json.dumps(mine, ensure_ascii=False, indent=0, sort_keys=True), encoding="utf-8"); print(lang, len(mine))
