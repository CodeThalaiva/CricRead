"""Turns text into pages you can bat on. OWNER: person 2. Only use books you have the right to use.

   python start.py -m books.make_book idgah.txt --title "Idgah" --author "Munshi Premchand" --lang hi-IN --leaves 25

One leaf is two page numbers, about 200 words, about one minute of reading. Five leaves are one over."""
import argparse, json, logging, random, re, sys
from collections import Counter
from concurrent.futures import ThreadPoolExecutor, wait as futures_wait
from pathlib import Path
from typing import Callable, Iterator
from dotenv import load_dotenv
load_dotenv()
from books import read_file
from voice import sarvam

log = logging.getLogger("books")
RUNS = {2: 2, 4: 4, 6: 6, 8: 1}
CAST_WAIT = 3, 25                                         # seconds more than the rest of a page takes: in the first over, where somebody waits, and after it. Without a caller, the call is worked out live
BALL_WAIT = 4                                             # seconds. Prism takes half a second, but now and then it hangs, and a plain ball is better than a reader who waits

def sentences(para: str) -> list[str]:
    out = []
    for s in re.findall(r".+?(?:[.!?।॥…]+[\"”’')]*(?=\s|$)|$)", para, flags=re.S):
        if not s.strip():
            continue
        if out and re.search(r"(?:^|[\s“‘(])(?:Mr|Mrs|Ms|Dr|Prof|St|Capt|Col|Rev|[A-Z]|डॉ|पं|श्री)\.$", out[-1]):
            out[-1] += " " + s.strip()                    # "Mr." doesn't end a sentence
        else:
            out.append(s.strip())
    return [piece for s in out for piece in shorter(s)]

def shorter(s: str, most: int = 150) -> list[str]:
    """Some scans and poems have no full stops at all. A "sentence" that would fill a whole leaf is cut at a comma, or else between two words."""
    words = s.split()
    if len(words) <= most:
        return [s]
    at = next((i for i in range(most, most // 2, -1) if words[i - 1][-1] in ",;:—–"), most)
    return [" ".join(words[:at]), *shorter(" ".join(words[at:]), most)]

def leaf_size(text: str) -> int:
    """How many words fit a leaf at 1280 by 640 without scrolling. Measured on real stories: English, Hindi, Bengali, Tamil and Telugu.
    shortcut: Gujarati, Punjabi and Odia follow Bengali, Kannada and Malayalam follow Tamil, measure them when there is a book"""
    words, most = text.split(), lambda script: len(re.findall(f"[{script}]", text)) > len(text) * .4
    room = 650 if most("\u0b80-\u0d7f") else 950 if most("\u0980-\u0b7f") else 1350 if most("\u0900-\u097f") else 1100
    return max(50, min(200, int(room / (len(" ".join(words)) / max(1, len(words)) + 1))))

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
    if len(out) > 1 and sum(len(p) for p in out[-1]) == 1:      # one sentence can't fill two pages
        out[-2:] = [out[-2] + out[-1]]
    return out

def leaves(text: str, size: int = 200) -> list[dict]:
    """[{left: [paragraph...], right: [paragraph...]}...]. No sentence is ever cut."""
    paras = [sentences(" ".join(p.split())) for p in re.split(r"\n\s*\n", text.replace("\r", ""))]
    out = []
    for leaf in split([p for p in paras if p], size):
        total, seen, left, right, on = sum(len(s.split()) for p in leaf for s in p), 0, [], [], False
        for para in leaf:                                 # the left page takes sentences until it holds half of the words
            a = []
            while para and seen < total / 2:
                seen += len(para[0].split()); a.append(para[0]); para = para[1:]
            if a: left.append(" ".join(a))
            if para:
                on = on or bool(a); right.append(" ".join(para))
        if not right:                                     # one very long sentence. It runs over to the right page, as it does in print
            words = left[-1].split()
            at = max(1, len(words) - total // 2)
            at = next((k for k in range(at, min(len(words), at + 20)) if words[k - 1][-1] in ",;:—–"), at)
            left[-1], right = " ".join(words[:at]), [" ".join(words[at:])] if words[at:] else []
        out.append({"left": left, "right": right, **({"on": ["right"]} if on else {})})      # the right page starts in the middle of a paragraph
    return out

def words_of(leaf: dict) -> str:
    return "\n\n".join(leaf["left"] + leaf["right"])

STUMPS = """A reader has just finished these pages of a book, and will be asked what they remember. First retell the pages in four short sentences: what happened to whom, and what changed. If it isn't a story, say what the writer claims.
Then pick from that the three things nobody would forget: something that was done, found, lost, said or decided, and that matters for what follows. Take one from the beginning, one from the middle and one from the end, in that order. Never take a description, a habit or a small detail.
For each one give:
- a quote: 5 to 12 words in a row, copied exactly from these pages in their own language, which prove the idea.
- an idea: the plain fact that this quote states, in 5 to 12 words. One fact only, so never join two with "and" or "but". Say who did it, by name, and write names with a capital letter. Say only what has really happened, not what is about to. Such as "there was an eleventh door"
- a cue: two to four words that point to the moment, for a reader who has forgotten it. They must know which moment you mean, but not what happened. So never use the important words of the idea in the cue. Such as "The doors", "Behind the door", "The old phone"
Check who did what before you answer. The three ideas must be about three different things.
Write everything in English, even if the pages are in another language. Never add anything that is not on the pages."""

GOOGLY = """The first passage is the page a reader has just finished. The second is the next page, which has a twist.
Write one short question about what will happen, which the reader could guess at after the first passage. Give the right answer, taken from the second passage, and one wrong answer that seems more likely. Each answer is one to four words.
The question must not hint that there is a twist. Write in English."""

def twice(job: Callable, good: Callable = bool, tries: int = 2):
    """One failed answer must not stop a book. Tries again, then gives None, and the caller has something prepared."""
    for _ in range(tries):
        try:
            got = job()
            if good(got):
                return got
        except Exception:
            log.exception("a call failed while preparing a book")

def is_there(quote: str, text: str) -> bool:
    """Four words in a row are enough. A model may change a comma or an ending."""
    plain = lambda s: re.findall(r"[a-z0-9\u0900-\u0963\u0966-\u0d7f]+", s.lower())      # not the full stop of Hindi
    q, t = plain(quote), " " + " ".join(plain(text)) + " "
    return len(q) >= 4 and any(" " + " ".join(q[i:i + 4]) + " " in t for i in range(len(q) - 3))

telling = lambda s: {w[:5] for w in re.findall(r"[a-z]{4,}", s.lower())}      # river and rivers are the same word

def good_stump(cue: str, idea: str, quote: str, text: str) -> bool:
    """It is really on these pages, and the cue doesn't say its own answer."""
    both = telling(cue) & telling(idea)
    return 1 <= len(cue.split()) <= 5 and len(cue) <= 60 and len(idea.split()) >= 4 and len(idea) <= 200 and len(both) < 2 and both != telling(idea) and is_there(quote, text)

def stumps_for(text: str, call: Callable = lambda job, *a: job(*a)) -> list[dict] | None:
    """The three things the umpire will ask about. What was good in one try is kept, and only the rest is looked for again."""
    fields, got = {"story": "the pages in four short sentences"} | {f"{k}{j}": f"{k} number {j}" for j in (1, 2, 3) for k in ("quote", "idea", "cue")}, {}
    same = lambda a, b: len(telling(a) & telling(b)) * 2 > len(telling(a) | telling(b))
    for _ in range(5):
        a = twice(lambda: call(sarvam.as_json, STUMPS, text, fields), tries=1)
        new = {j: {"cue": a[f"cue{j}"].strip(), "idea": a[f"idea{j}"].strip().rstrip(".")} for j in (1, 2, 3) if j not in got and good_stump(a[f"cue{j}"].strip(), a[f"idea{j}"].strip(), a[f"quote{j}"], text)} if a else {}
        if new:
            true = twice(lambda: sarvam.are_stated([s["idea"] for s in new.values()], text), tries=1) or [True] * len(new)      # the quote is really there, so a judge who doesn't answer stops nothing
            for (j, s), ok in zip(new.items(), true):
                if ok and all(s["cue"].lower() != o["cue"].lower() and not same(s["idea"], o["idea"]) for o in got.values()):
                    got[j] = s
        if len(got) == 3:
            return [got[j] for j in (1, 2, 3)]

casts = ThreadPoolExecutor(8)

def make_page(parts: list[dict], i: int, last: bool, ball: str, ask: bool, pace: Callable, names: list[str] = [], cast: dict | None = None) -> dict:
    n, text = 2 * (i + 1), words_of(parts[i])
    page = {"page": n, **parts[i]}
    def call(job, *a, **k):
        pace()
        return job(*a, **k)
    # who phones when they want to leave after this page. It reads three leaves, so after the first over every second leaf is enough
    phone = casts.submit(lambda: call(sarvam.casting, "\n\n".join(words_of(p) for p in parts[max(0, i - 2):i + 1])[-6000:], names, {} if cast is None else cast)) if sarvam.READY and (i < 5 or i % 2) else None
    if n % 10 == 0:
        stumps = sarvam.READY and stumps_for("\n\n".join(words_of(p) for p in parts[max(0, i - 4):i + 1]), call)
        if stumps:                                        # without stumps the game calls bad light on this page
            page["stumps"] = stumps
    else:
        r = RUNS[n % 10]
        line = sarvam.READY and twice(lambda: call(sarvam.commentary, text, r), tries=3)      # about one in five is refused, so three tries
        if line:                                          # without it, he only shouts the shot. A line about any page would be the same words again and again
            page["line"] = line
    if not last:
        page["next"] = {"ball": ball}
        a = ask and twice(lambda: call(sarvam.as_json, GOOGLY, f"FIRST PASSAGE\n{text}\n\nSECOND PASSAGE\n{words_of(parts[i + 1])}",
                                       {"question": "the question", "right": "the right answer", "wrong": "the wrong answer"}),
                          lambda a: all(a.values()) and a["right"].strip().lower() != a["wrong"].strip().lower())
        if a:
            right = random.randrange(2)
            options = [a["wrong"], a["wrong"]]
            options[right] = a["right"]
            page["next"].update(ask=a["question"], options=options, right=right)
    try:
        found = phone and phone.result(CAST_WAIT[i > 4])
    except Exception as e:                                # also when it takes too long
        log.info("no caller for this page: %s", type(e).__name__); found = None
    if found:
        page["call"] = found
    return page

def make_pages(parts: list[dict], first: int = 0, there: Callable[[int], bool] | None = None, pace: Callable = lambda: None, names: Callable[[], list[str]] = lambda: []) -> Iterator[dict]:
    """Yields finished pages in order. The first over is made all at once, because somebody is waiting for it. After that, one at a time.
    there(i) says if leaf i exists, and may wait until it has been read. pace() waits for a turn to call 105B, once the first over is done."""
    there, last_ask, i, cast = there or (lambda i: i < len(parts)), -9, first, {}      # cast: the voice of everybody who has phoned from this book
    with ThreadPoolExecutor(10) as pool:                   # five leaves at once, and room for five balls that hang
        while there(i):
            group = [k for k in range(i, 5 if i == 0 else i + 1) if there(k)]
            more = [there(k + 1) for k in group]
            asked = [pool.submit(lambda k: sarvam.READY and there(k + 1) and twice(lambda: sarvam.ball(words_of(parts[k + 1]))) or "length", k) for k in group]
            done, _ = futures_wait(asked, timeout=BALL_WAIT)
            balls = [a.result() if a in done else "length" for a in asked]
            jobs = []
            for k, m, ball in zip(group, more, balls):
                ask = m and ball == "googly" and k - last_ask >= 4
                last_ask = k if ask else last_ask
                jobs.append(pool.submit(make_page, parts, k, not m, ball, ask, pace if i else lambda: None, names(), cast))
            for job in jobs:
                yield job.result()
            i += len(group)

NAMES = """List the names of the people and places in this text, the most important first, 25 at most.
Write each name once, exactly as it is spelled in the text, in the same script. Put a comma between them and write nothing else. Leave it empty if there are none."""

def names_in(text: str, lang: str = "en-IN") -> list[str]:
    """Names help Saaras hear them. English has capital letters. For the other languages 105B finds them."""
    if lang != "en-IN":
        a = sarvam.READY and twice(lambda: sarvam.as_json(NAMES, text[:20000], {"names": "the names, with commas between them"}), lambda a: True)
        return [n for n in dict.fromkeys(n.strip() for n in a["names"].split(",")) if 1 < len(n) <= 64 and n in text][:50] if a else []
    found, small = Counter(re.findall(r"\b[A-Z][a-z]{2,}\b", text)), set(re.findall(r"\b[a-z]{3,}\b", text))
    inside = set(re.findall(r"[a-z,;] ([A-Z][a-z]{2,})\b", text))      # any word has a capital at the start of a sentence, but only a name has one in the middle
    titled = set(re.findall(r"\b(?:Mr|Mrs|Ms|Miss|Dr)\.? ([A-Z][a-z]{2,})\b", text))      # Mr. White is a name, even in a book with white snow
    return [w for w, n in found.most_common() if n >= 3 and w not in ("Mrs", "Miss") and (w in titled or w in inside and w.lower() not in small)][:50]

def build(text: str, title: str, author: str, lang: str, limit: int = 0) -> dict:
    parts = leaves(text, leaf_size(text))[:limit or None]
    pages = []
    for page in make_pages(parts):
        pages.append(page)
        print(f"  page {page['page']}: {page['line']['show'] if 'line' in page else 'wicket ball' if 'stumps' in page else 'NO STUMPS, write them by hand'}", file=sys.stderr)
    return {"id": re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-") or "book", "checked": False, "title": title, "author": author, "lang": lang,
            "about": "", "cover": "plain", "start": {"page": 2, "runs": 0}, "so_far": "", "names": names_in(" ".join(words_of(p) for p in parts), lang), "pages": pages}

if __name__ == "__main__":
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("file"); a.add_argument("--title", required=True); a.add_argument("--author", required=True)
    a.add_argument("--lang", default="en-IN"); a.add_argument("--leaves", type=int, default=25, help="how many leaves to import, 0 for all")
    a = a.parse_args()
    book = build(read_file.read_file(Path(a.file).name, Path(a.file).read_bytes(), a.lang)[0], a.title, a.author, a.lang, a.leaves)
    out = sarvam.ROOT / "shared/books" / f"{book['id']}.json"
    out.write_text(json.dumps(book, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"Saved {out.relative_to(sarvam.ROOT)}. Now run: python start.py -m books.check_book {book['id']}")
