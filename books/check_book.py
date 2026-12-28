"""Finds mistakes in a book file before a reader does.   python start.py -m books.check_book band-haveli"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BALLS = json.loads((ROOT / "shared/lines.json").read_text(encoding="utf-8"))["balls"]
HINDI = re.compile(r"[\u0900-\u097F]")
MOST = 2000       # letters on both sides together. The reading page fills both to the last line, and with more than this the letters get too small.

def problems(b: dict) -> list[str]:
    out = [f"{k} is missing" for k in ("id", "title", "author", "lang", "start", "pages") if not b.get(k)]
    if out:
        return out
    if not b.get("checked"):
        out.append('nobody has read this yet: read every line, fix it, then set "checked" to true')
    if len(b.get("names", [])) > 50 or any(len(n) > 64 for n in b.get("names", [])):
        out.append("names: Saaras takes at most 50, of up to 64 letters each")
    numbers = [p["page"] for p in b["pages"]]
    if b["start"]["page"] != numbers[0]:
        out.append("start.page must be the first page")
    for i, p in enumerate(b["pages"]):
        n, say = p["page"], lambda m: out.append(f"page {p['page']}: {m}")
        if n % 2 or (i and n != numbers[i - 1] + 2):
            say("page numbers must be even and go up by two")
        for side in ("left", "right"):
            if not p.get(side) or not all(t.strip() for t in p[side]):
                say(f"the {side} page is empty")
        if sum(len(t) for t in p.get("left", []) + p.get("right", [])) > MOST:
            say(f"more than {MOST} letters on two pages")
        words = sum(len(t.split()) for t in p.get("left", []) + p.get("right", []))
        if not 40 <= words <= 400:
            say(f"{words} words, aim for 200 to 350")
        if n % 10 == 0:
            s = p.get("stumps", [])
            if len(s) != 3:
                say("a page ending in 0 needs exactly three stumps")
            for x in s:
                if not 1 <= len(x["cue"].split()) <= 5:
                    say(f'cue "{x["cue"]}" should be two to four words')
                if len(x["idea"].split()) < 4 or x["idea"].endswith("."):
                    say(f'idea "{x["idea"]}" should be a short fact with no full stop')
                if x["idea"].lower() in x["cue"].lower() or x["cue"].lower() == x["idea"].lower():
                    say("a cue gives its own answer away")
        else:
            l = p.get("line", {})
            if not all(l.get(k) for k in ("show", "speak", "en")):
                say("the prepared line needs show, speak and en")
            else:
                if not HINDI.search(l["speak"]): say("speak must be in Hindi script")
                if HINDI.search(l["show"]): say("show must be in Roman letters")
                if len(l["speak"]) > 260: say("the line is too long to say between pages")
                r = l.get("reply")                         # what his friend answers. Not every line has one
                if r and (not all(r.get(k) for k in ("show", "speak", "en")) or not HINDI.search(r["speak"]) or HINDI.search(r["show"])):
                    say("the reply needs show in Roman letters, speak in Hindi script, and en")
        q = p.get("next")
        if q and i == len(numbers) - 1: say("the last page has no next ball")
        if q and q["ball"] not in BALLS: say(f'unknown ball "{q["ball"]}"')
        if q and q.get("ask") and (len(q.get("options", [])) != 2 or q.get("right") not in (0, 1) or q["options"][0] == q["options"][1]):
            say("a googly question needs two different options and which one is right")
    return out

if __name__ == "__main__":
    bad = 0
    for name in sys.argv[1:] or [f.stem for f in sorted((ROOT / "shared/books").glob("*.json"))]:
        found = problems(json.loads((ROOT / "shared/books" / f"{name}.json").read_text(encoding="utf-8")))
        print(f"{name}: {'clean' if not found else str(len(found)) + ' to fix'}", *("  - " + f for f in found), sep="\n")
        bad += len(found)
    sys.exit(bool(bad))
