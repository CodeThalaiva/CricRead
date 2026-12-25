"""Records every line that never changes, so that it plays at once and is paid for only once.   python start.py -m voice.prepare
Run it after you change lines.json, a book's lines or a voice. It records only what is new. Then push the folder voice/recorded.
Lines with a name or a score in them, such as "{n}, {r} not out", can't be recorded early. They are made while people play."""
import base64, json, sys
from dotenv import load_dotenv
load_dotenv()
from voice import routes, sarvam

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
                add(line, ["umpire"] if name in routes.UMPIRE else ["sports", "shayari"] if box == "sports" and "shayari" not in boxes else [box])
    add({"speak": "फिर से बोलिए?", "en": "Say that again? Or type it."}, ["umpire"])      # from umpire.js, when he heard nothing
    for file in (sarvam.ROOT / "shared/books").glob("*.json"):
        for page in json.loads(file.read_text(encoding="utf-8"))["pages"]:
            if page.get("line"):
                add(page["line"], ["sports", "shayari"])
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
    for i, (k, (voice, lang, text)) in enumerate(todo.items(), 1):
        (folder / f"{k}.mp3").write_bytes(base64.b64decode(sarvam.record(text, lang, voice)))
        print(f"  {i}/{len(todo)} {voice}: {text[:70]}")
    print("Done. Now push the folder voice/recorded.")

if __name__ == "__main__":
    main()
