"""Finds the hooks for the phone call in every book on our shelf, once, and keeps them in voice/hooks.json. OWNER: person 1.
    python start.py -m voice.hooks godaan     only this book, and only the pages that have none yet. Without a name it is every book
Then READ the file: nothing in it may tell what comes later. A page without a hook, and every uploaded book, is worked out live.
It spends Sarvam credits, six notes for every page, and only for the first ten leaves of a book. Look at the balance first: with none left, the umpire on the public site stops too."""
import json, sys, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from threading import Lock
from voice import sarvam

ROOT = Path(__file__).resolve().parent.parent
FILE, FIRST = ROOT / "voice/hooks.json", 10

def pages_before(book: dict, i: int) -> str:
    """What the reader has finished when they are on leaf i. The same as story() in app/screens/umpire.js."""
    return "\n\n".join(" ".join(p["left"] + p["right"]) for p in book["pages"][max(0, i - 3):i])[-6000:]

def find(book: dict, i: int) -> list[dict]:
    """The two strongest hooks out of six tries for one page."""
    read, found = pages_before(book, i), {}
    for _ in range(6):
        time.sleep(3)                                     # with four books at once about 25 calls a minute, because the players need the others
        try:
            note = sarvam._note(read, book.get("names", []))
            if note and note["hook"]:
                key = " ".join(note["hook"].lower().split()[:2])      # another first word is mostly another question
                found[key] = max(found.get(key, note), note, key=lambda n: n["score"])
        except Exception as e:
            print("  failed:", type(e).__name__)
    two = [n for n in sorted(found.values(), key=lambda n: -n["score"]) if n["score"] >= 1.4][:2]
    return [{"at": f"{book['id']} {i}", **{k: v for k, v in sarvam._caller(n, read).items() if k != "score"}} for n in two]

def main():
    kept, one_at_a_time = json.loads(FILE.read_text(encoding="utf-8")) if FILE.exists() else {}, Lock()
    def through(path: Path):
        book = json.loads(path.read_text(encoding="utf-8"))
        for i in range(1, min(len(book["pages"]), FIRST + 1)):
            key = sarvam.page_key(pages_before(book, i)); good = [] if key in kept else find(book, i)
            for g in good:
                print(book["id"], i, "|", g["roman"], "|", g["moment"], "|", g["hook"], flush=True)
            if good:
                with one_at_a_time:
                    kept[key] = good; FILE.write_text(json.dumps(dict(sorted(kept.items(), key=lambda x: (x[1][0]["at"].split()[0], int(x[1][0]["at"].split()[1])))), ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(through, [p for p in sorted((ROOT / "shared/books").glob("*.json")) if p.stem in sys.argv[1:] or not sys.argv[1:]]))

if __name__ == "__main__":
    main()
