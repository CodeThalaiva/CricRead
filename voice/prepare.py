"""Records every line that never changes, so that it plays at once and is paid for only once.   python start.py -m voice.prepare
Run it after you change lines.json, a book's lines or a voice, and after a book is marked checked. It records only what is new. Then push the folder voice/recorded.
Lines with a name or a score in them, such as "{n}, {r} not out", can't be recorded early. They are made while people play."""
import base64, json, sys
from concurrent.futures import ThreadPoolExecutor
from dotenv import load_dotenv
load_dotenv()
from voice import routes, sarvam

LONG = 128_000                                            # bytes, eight seconds. The game cuts a line off after nine

def wanted() -> dict[str, tuple[str, str, str]]:
    """{file name: (voice, language, words)} for Hindi and English."""
    out = {}
    def add(line, roles):
        for lang, text in (("hi-IN", line["speak"]), ("en-IN", line["en"])):
            for role in roles:
                if "{" not in text:
                    voice = sarvam.voice_for(lang, role); out[sarvam.key(voice, text)] = (voice, lang, text)
    for name, boxes in routes.SAY.items():
        for box, lines in boxes.items():
            for line in lines:
                # a line written only for Sports is also used when the reader picked Shayari
                add(line, ["umpire"] if name in routes.UMPIRE else ["woman"] if name == "call" else ["presenter"] if name in routes.PRESENTER else ["sports", "shayari"] if box == "sports" and "shayari" not in boxes else [box])
    add({"speak": "फिर से बोलिए?", "en": "Say that again? Or type it."}, ["umpire"])      # from umpire.js, when he heard nothing
    for file in (sarvam.ROOT / "shared/books").glob("*.json"):
        book = json.loads(file.read_text(encoding="utf-8"))
        for page in book["pages"] if book.get("checked") else []:      # the shelf shows only checked books
            if page.get("line"):
                add(page["line"], ["sports", "shayari"])
    demo = json.loads((sarvam.ROOT / "shared/demo.json").read_text(encoding="utf-8"))      # the demo speaks English only
    for role, line in [("sports", p["line"]) for p in demo["pages"] if p.get("line")] + [("presenter", demo["ask"]), ("umpire", demo["last"])]:
        voice = sarvam.voice_for("en-IN", role); out[sarvam.key(voice, line["en"])] = (voice, "en-IN", line["en"])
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
        (voice, lang, text), takes = todo[k], []
        for _ in range(3):                                # now and then an answer never comes, or the voice drags
            try:
                takes.append(base64.b64decode(sarvam.record(text, lang, voice)))
                if len(takes[-1]) < LONG:
                    break
            except Exception as e:
                print(f"  {type(e).__name__}, trying again: {text[:70]}", flush=True)
        if takes:
            (folder / f"{k}.mp3").write_bytes(min(takes, key=len))
            print(f"  {voice}: {text[:70]}", flush=True)
        return bool(takes)
    with ThreadPoolExecutor(3) as pool:                   # three at a time stays under Sarvam's 150 a minute
        lost = list(pool.map(make, todo)).count(False)
    print(f"{lost} lines didn't work. Run this again, it records only what is missing." if lost else "Done. Now push the folder voice/recorded.")

if __name__ == "__main__":
    main()
