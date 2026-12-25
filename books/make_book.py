"""Turns text into pages you can bat on. OWNER: person 2. Only use books you have the right to use.

   python start.py -m books.make_book idgah.txt --title "Idgah" --author "Munshi Premchand" --lang hi-IN --leaves 25

One leaf is two page numbers, about 200 words, about one minute of reading. Five leaves are one over."""
import argparse, io, json, random, re, sys
from pathlib import Path
from typing import Iterator
from dotenv import load_dotenv
load_dotenv()
from voice import prompts, sarvam

SAY = json.loads((sarvam.ROOT / "shared/lines.json").read_text(encoding="utf-8"))["say"]
RUNS = {2: 2, 4: 4, 6: 6, 8: 1}

def read(path: str, lang: str) -> str:
    """The words of a file. PERSON 2: add .epub and photos here, and a kind message for a file we can't read."""
    p = Path(path)
    if p.suffix.lower() in (".txt", ".md"):
        return p.read_text(encoding="utf-8")
    if p.suffix.lower() == ".pdf":
        from pypdf import PdfReader, PdfWriter
        pdf = PdfReader(p)
        pages = [pg.extract_text() or "" for pg in pdf.pages]
        if sum(len(t.split()) for t in pages) > 30 * len(pages):
            return "\n\n".join(pages)
        found = []                                        # a scan: pictures of pages, with no text inside
        for at in range(0, len(pdf.pages), 20):           # Document AI takes 20 pages at a time
            part, data = PdfWriter(), io.BytesIO()
            for pg in pdf.pages[at:at + 20]:
                part.add_page(pg)
            part.write(data)
            found += sarvam.scan(f"{p.stem}-{at + 1}.pdf", data.getvalue(), lang)
        return "\n\n".join(found)
    return "\n\n".join(sarvam.scan(p.name, p.read_bytes(), lang))

def sentences(para: str) -> list[str]:
    return [s.strip() for s in re.findall(r".+?(?:[.!?।…]+[\"”’')]*(?=\s|$)|$)", para, flags=re.S) if s.strip()]

def split(paras: list[list[str]], size: int, least: float = .6, most: float = 1.15) -> list[list[list[str]]]:
    """Groups whole sentences into pieces of about `size` words. A long paragraph may run on, exactly as it does in print."""
    out, piece, count = [], [], 0
    for para in paras:
        part = []
        for s in para:
            n = len(s.split())
            if count >= size * least and count + n > size * most:
                if part:
                    piece.append(part)
                out.append(piece)
                piece, part, count = [], [], 0
            part.append(s)
            count += n
        if part:
            piece.append(part)
    if piece and out and count < size * .2:
        out[-1] += piece
    elif piece:
        out.append(piece)
    return out

def leaves(text: str, size: int = 200) -> list[dict]:
    """[{left: [paragraph...], right: [paragraph...]}...]. No sentence is ever cut."""
    paras = [sentences(" ".join(p.split())) for p in re.split(r"\n\s*\n", text.replace("\r", ""))]
    out = []
    for leaf in split([p for p in paras if p], size):
        total, seen, left, right = sum(len(s.split()) for p in leaf for s in p), 0, [], []
        for para in leaf:                                 # the left page takes sentences until it holds half of the words
            a = []
            while para and seen < total / 2:
                seen += len(para[0].split()); a.append(para[0]); para = para[1:]
            if a: left.append(" ".join(a))
            if para: right.append(" ".join(para))
        out.append({"left": left, "right": right})
    return out

def words_of(leaf: dict) -> str:
    return "\n\n".join(leaf["left"] + leaf["right"])

STUMPS = """From these pages of a book, pick the three things a reader would most need to remember to follow the story. Take them from the beginning, the middle and the end, in order.
For each one give:
- a cue: two to four words that name the topic without giving the answer away, such as "The doors"
- an idea: one short plain fact that is stated on these pages, starting in lower case and with no full stop, such as "there was an eleventh door"
Write everything in English, even if the pages are in another language. Never add anything that is not on the pages."""

GOOGLY = """The first passage is the page a reader has just finished. The second is the next page, which has a twist.
Write one short question about what will happen, which the reader could guess at after the first passage. Give the right answer, taken from the second passage, and one wrong answer that seems more likely. Each answer is one to four words.
The question must not hint that there is a twist. Write in English."""

def make_pages(parts: list[dict], first: int = 0) -> Iterator[dict]:
    """Yields finished pages one by one, so the first over can be played while the rest is still being made."""
    last_ask = -9
    for i in range(first, len(parts)):
        n, text = 2 * (i + 1), words_of(parts[i])
        page = {"page": n, **parts[i]}
        if n % 10 == 0:
            a = sarvam.as_json(STUMPS, "\n\n".join(words_of(p) for p in parts[i - 4:i + 1]),
                               {f"{k}{j}": f"{k} number {j}" for j in (1, 2, 3) for k in ("cue", "idea")})
            page["stumps"] = [{"cue": a[f"cue{j}"].strip(), "idea": a[f"idea{j}"].strip().rstrip(".")} for j in (1, 2, 3)]
        else:
            r = RUNS[n % 10]
            page["line"] = sarvam.write(prompts.LINE, "hi-IN", style=prompts.STYLE["sports"], name="Batter", page=n, hit=prompts.HIT[r], runs="not known", read=text) \
                or dict(SAY[f"r{r}"]["sports"][0])
        if i + 1 < len(parts):
            after = words_of(parts[i + 1])
            page["next"] = {"ball": sarvam.ball(after)}
            if page["next"]["ball"] == "googly" and i - last_ask >= 4:
                a = sarvam.as_json(GOOGLY, f"FIRST PASSAGE\n{text}\n\nSECOND PASSAGE\n{after}",
                                   {"question": "the question", "right": "the right answer", "wrong": "the wrong answer"})
                right = random.randrange(2)
                options = [a["wrong"], a["wrong"]]
                options[right] = a["right"]
                page["next"].update(ask=a["question"], options=options, right=right)
                last_ask = i
        yield page

def names_in(text: str) -> list[str]:
    """Names help Saaras hear them. PERSON 2: this only finds names in English text. Hindi books need 105B."""
    found = re.findall(r"\b[A-Z][a-z]{2,}\b", text)
    return sorted({w for w in found if found.count(w) >= 3}, key=found.count, reverse=True)[:50]

def build(text: str, title: str, author: str, lang: str, limit: int = 0, size: int = 200) -> dict:
    parts = leaves(text, size)[:limit or None]
    pages = []
    for page in make_pages(parts):
        pages.append(page)
        print(f"  page {page['page']}: {'wicket ball' if page.get('stumps') else page['line']['show']}", file=sys.stderr)
    return {"id": re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-") or "book", "checked": False, "title": title, "author": author, "lang": lang,
            "about": "", "cover": "plain", "start": {"page": 2, "runs": 0}, "so_far": "", "names": names_in(" ".join(words_of(p) for p in parts)), "pages": pages}

if __name__ == "__main__":
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("file"); a.add_argument("--title", required=True); a.add_argument("--author", required=True)
    a.add_argument("--lang", default="en-IN"); a.add_argument("--leaves", type=int, default=25, help="how many leaves to import, 0 for all")
    a = a.parse_args()
    book = build(read(a.file, a.lang), a.title, a.author, a.lang, a.leaves)
    out = sarvam.ROOT / "shared/books" / f"{book['id']}.json"
    out.write_text(json.dumps(book, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"Saved {out.relative_to(sarvam.ROOT)}. Now run: python start.py -m books.check_book {book['id']}")
