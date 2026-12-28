"""Records every line that never changes, so that it plays at once and is paid for only once.   python start.py -m voice.prepare
Run it after you change lines.json, a book's lines or a voice, and after a book is marked checked. It records only what is new. Then push the folder voice/recorded.
Saaras listens to every new recording and writes down what it hears. When that is not our line, the line is recorded again, three times at most, and the clearest one stays.
Lines with a name or a score in them, such as "{n}, {r} not out", can't be recorded early. They are made while people play."""
import json, re, sys, time
from concurrent.futures import ThreadPoolExecutor
from difflib import SequenceMatcher
from dotenv import load_dotenv
load_dotenv()
from voice import routes, sarvam

LONG = 80_000                                             # bytes, ten seconds. No prepared line is that long, so it dragged
CLEAR = .72                                               # how much of a line Saaras must hear. People spell Hindi in Roman letters in many ways, so 1 never comes
NUMBERS = {"en-IN": {"1": "one", "2": "two", "3": "three", "4": "four", "6": "six", "50": "fifty", "100": "hundred"}, "hi-IN": {"1": "ek", "2": "do", "3": "teen", "4": "chaar", "6": "chhe", "50": "pachaas", "100": "sau"}}      # Saaras writes "4" when he shouts "Four!"
roman: dict[str, str] = {}                                # {a line in Hindi script: the same in Roman letters}

def letters(text: str) -> str:
    """Only the sounds, so that "yeh raha" and "ye rahaa" are the same."""
    for a, b in (("chh", "ch"), ("ph", "f"), ("w", "v"), ("z", "j"), ("ee", "i"), ("oo", "u"), ("x", "ks"), ("sh", "s"), ("q", "k")):
        text = text.lower().replace(a, b)
    return re.sub(r"(.)\1+", r"\1", re.sub(r"[^a-z0-9]|(?<=[aeiou])h(?![aeiou])", "", text))

def clear(audio: bytes, text: str, lang: str) -> float:
    """How much of the line Saaras hears in the recording, 0 to 1."""
    said = sarvam._hear(audio, "audio/mpeg", "translit" if lang == "hi-IN" else "transcribe", []).transcript or ""
    said = re.sub(r"\d+", lambda n: NUMBERS.get(lang, {}).get(n[0], n[0]), said)
    return SequenceMatcher(None, letters(roman.get(text, text)), letters(said)).ratio()

def wanted() -> dict[str, tuple[str, str, str, float]]:
    """{file name: (voice, language, words, pace)} for Hindi and English."""
    out = {}
    def add(line, roles, langs=("hi-IN", "en-IN")):
        for lang in langs:
            text = line["en"] if lang == "en-IN" else line["speak"]
            for role in roles:
                if "{" not in text:
                    roman[line["speak"]] = line["show"]
                    voice, pace = sarvam.voice_for(lang, role), sarvam.PACE.get(role, 1.0); out[sarvam.key(voice, text, pace)] = (voice, lang, text, pace)
    for name, boxes in routes.SAY.items():
        for box, lines in boxes.items():
            for line in lines if name not in routes.SILENT else []:
                # a line written only for Sports is also used when the reader picked Shayari
                add(line, dict.fromkeys(routes.role_of(name, b) for b in (("sports", "shayari") if "shayari" not in boxes else (box,))))
    for file in (sarvam.ROOT / "shared/books").glob("*.json"):
        book = json.loads(file.read_text(encoding="utf-8"))
        for page in book["pages"][:10 if len(book["pages"]) > 40 else None] if book.get("checked") else []:      # the shelf shows only checked books. After two overs of a long novel the voice is made while they play
            if page.get("line"):
                add(page["line"], ["sports", "shayari"])
                if page["line"].get("reply"):
                    add(page["line"]["reply"], ["friend"])
    demo = json.loads((sarvam.ROOT / "shared/demo.json").read_text(encoding="utf-8"))      # the demo speaks English only
    for role, line in [("sports", p["line"]) for p in demo["pages"] if p.get("line")] + [("friend", p["line"]["reply"]) for p in demo["pages"] if p.get("line", {}).get("reply")] + [("presenter", demo["ask"]), ("umpire", demo["last"])]:
        add(line, [role], ["en-IN"])
    return out

def main():
    if not sarvam.READY:
        return print("Put your Sarvam key in the .env file first.")
    if sarvam._base and "--yes" not in sys.argv:
        return print("SARVAM_BASE is on in .env, so this would record the stand-in's beeps. Put a # in front of it first.")
    want, folder = wanted(), sarvam.RECORDED
    folder.mkdir(exist_ok=True)
    for old in folder.glob("*.mp3"):
        if old.stem not in want:
            old.unlink()
    todo = {k: v for k, v in want.items() if not (folder / f"{k}.mp3").exists()}
    letters = sum(len(v[2]) for v in todo.values())
    print(f"{len(want)} lines never change. {len(todo)} are new: {letters} letters, about Rs {letters * 2 / 1000:.0f}.")
    if todo and "--yes" not in sys.argv:
        input("Press Enter to record them, or Ctrl+C to stop. ")
    def make(k: str) -> bool:
        (voice, lang, text, pace), takes = todo[k], []
        for _ in range(3):                                # now and then an answer never comes, the voice drags, or a word is lost
            try:
                audio = sarvam.record(text, lang, voice, pace); takes.append((len(audio) < LONG and clear(audio, text, lang), audio))
                if takes[-1][0] >= CLEAR:
                    break
            except Exception as e:
                print(f"  {type(e).__name__}, trying again: {text[:70]}", flush=True)
                if "TooMany" in type(e).__name__:         # asking again at once would use up the next minute as well
                    time.sleep(20)
        if takes:
            sure, audio = max(takes, key=lambda t: t[0]); (folder / f"{k}.mp3").write_bytes(audio)
            print(f"  {voice}: {text[:70]}" + ("" if sure >= CLEAR else f"   LISTEN TO THIS ONE: {k}.mp3, only {sure:.0%} was heard"), flush=True)
        return bool(takes)
    with ThreadPoolExecutor(2) as pool:                   # every sentence is its own call, and each line is also listened to, so two at a time stays under Sarvam's 150 a minute
        lost = list(pool.map(make, todo)).count(False)
    print(f"{lost} lines didn't work. Run this again, it records only what is missing." if lost else "Done. Now push the folder voice/recorded.")

if __name__ == "__main__":
    main()
