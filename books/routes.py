"""The books half of the server. shared/API.md is the contract. OWNER: person 2.
The shelf, and a reader's own book: it's read and prepared in the background, and the browser asks every few seconds how far it is.
Nothing a reader uploads is written to our disk. The file is dropped as soon as its text is out, and the book when the browser has it, or after a day."""
import json, logging, math, re, threading, time, uuid
from functools import lru_cache
from pathlib import Path
from typing import Callable
from fastapi import APIRouter, File, Form, HTTPException, Request, Response, UploadFile
from fastapi.responses import FileResponse
from books import make_book, read_file
from books.read_file import CantRead

log = logging.getLogger("books")
router = APIRouter()
SHELF = Path(__file__).resolve().parent.parent / "shared/books"
FIRST, LAST = ["hound-of-the-baskervilles", "godaan"], ["band-haveli"]      # the order on the shelf. All other books stand between them.
OFF = {"super-over"}                                      # not on the shelf any more, but whoever is reading it can finish it, and the tests play it

def card(b: dict) -> dict:
    """What the shelf shows about a book."""
    words = sum(len(t.split()) for p in b["pages"] for t in p["left"] + p["right"])
    return {**{k: b.get(k, "") for k in ("id", "title", "author", "lang", "about", "cover")},
            "leaves": len(b["pages"]), "overs": math.ceil(len(b["pages"]) / 5), "minutes": math.ceil(words / 200 + len(b["pages"]) / 10)}      # 200 words a minute, and a few seconds of stadium after each leaf

@lru_cache(maxsize=100)
def card_of(file: Path, changed: float) -> dict | None:
    """A whole novel is a megabyte, too much to read again for every visitor. None: nobody has checked this book."""
    b = json.loads(file.read_text(encoding="utf-8"))
    return card(b) if b.get("checked") else None

@router.get("/books")
def shelf():
    """Only books a person has read and marked checked."""
    books = [c for c in (card_of(f, f.stat().st_mtime) for f in SHELF.glob("*.json") if f.stem not in OFF) if c]
    return sorted(books, key=lambda b: (FIRST.index(b["id"]) if b["id"] in FIRST else 100 if b["id"] in LAST else 99, b["title"]))

@router.get("/books/{book_id}")
def one(book_id: str):
    file = SHELF / f"{re.sub(r'[^a-z0-9-]', '', book_id)}.json"
    if not file.exists():
        raise HTTPException(404, "No such book")
    return FileResponse(file, media_type="application/json")      # sent as it is, because reading and writing a whole novel again takes seconds on the live server


# ---------- your own book ----------
MOST_BYTES, MOST_LEAVES, MOST_BOOKS, MOST_EACH, A_DAY = 25_000_000, 300, 4, 2, 86_400      # two for each reader, in case the first was the wrong file
GAP = 3.0                                                 # seconds between two calls to 105B after the first over: 20 a minute for all books together, because players need the other 40
TOO_BIG = "That's more than 25 MB. Try a smaller file, or one part of the book."
BUSY = "The ground staff are busy with other books. Please try again in a few minutes."
YOURS = "Two of your books are still being prepared. Please add this one in a few minutes."
OURS = "Our side failed, not your file. Please try again in a minute."
PART = "We could only read the first part of this file, so the book ends early."

jobs: dict[str, dict] = {}
adding, turn, writing, next_turn = threading.Lock(), threading.Lock(), threading.Lock(), 0.0

def pace():
    """Waits for this book's turn to call 105B."""
    global next_turn
    with turn:
        now = time.monotonic()
        wait, next_turn = max(0, next_turn - now), max(now, next_turn) + GAP
    time.sleep(wait)

def gently(j: dict, read: Callable) -> Callable:
    """Reading a page of a PDF is the heaviest thing we do, and the live server has a tenth of a processor. Once this reader is batting, most of the time belongs to everybody else."""
    def slowly(i):
        began = time.monotonic(); text = read(i)
        if j.get("batting"):
            time.sleep(min(3, 4 * (time.monotonic() - began)))
        return text
    return slowly

def show(j: dict, **new):
    """Changes a job, and writes its answer once, because a whole book is a lot to write again for every question."""
    with writing:                                         # two threads work on one book
        j.update(new)
        j["answer"] = answer(j)

def answer(j: dict, have: int = 0) -> str:
    """have: how many leaves the browser has already. They are left out."""
    j = dict(j)                                           # as it is now. The other thread may change it while this is being written
    book = {"id": j["id"], "checked": False, "title": j["title"], "author": "", "lang": j["lang"], "about": "", "cover": "plain", "start": {"page": 2, "runs": 0},
            "so_far": "", "names": j["names"], "pages": j["pages"][have:], "more": j["status"] != "ready"} if j["pages"] else None
    return json.dumps({"id": j["id"], "status": j["status"], "note": j["note"], "pages_found": j["found"], "leaves_ready": len(j["pages"]), "leaves_total": j["total"], "book": book}, ensure_ascii=False)

def prepare(j: dict, files: list[tuple[str, bytes]]):
    """Runs in its own thread. It reads enough for the first over, makes that, and then reads on while it makes the rest."""
    try:
        source, text, size, parts, read_all = read_file.read_parts([*files], j["lang"], lambda read: gently(j, read)), "", 0, [], threading.Event()
        files.clear()                                     # read_parts has the only copy now, and drops it at the end
        def read_on() -> bool:
            nonlocal text, size
            got = next(source, None)
            if got:
                j["found"], text = got[0], read_file.join(text, got[1])
                size = size or (make_book.leaf_size(text) if len(text.split()) > 300 else 0)
                parts[:] = make_book.leaves(text, size or 200)
            if not got or len(parts) > MOST_LEAVES + 2:
                parts[:] = parts[:MOST_LEAVES]
                j["total"] = len(parts)
                read_all.set()
            return not read_all.is_set()
        while len(parts) < 8 and read_on():               # the last two leaves can still change when more text comes
            pass
        if len(parts) < 5:
            raise CantRead(read_file.SHORT)
        lang = read_file.true_lang(text, j["lang"])
        show(j, status="preparing", lang=lang, note=read_file.TEXTBOOK if read_file.is_textbook(text) else "")

        def read_rest():
            try:
                while read_on() and j["id"] in jobs:
                    pass
            except Exception:                             # they may already be batting, so finish the book with what we have
                log.exception("could not read the rest of a book")
                show(j, note=PART, total=len(parts))
            read_all.set()
            show(j)                                       # now they can see how long the book is
        if not read_all.is_set():
            j["rest"] = read_rest
        def there(i: int) -> bool:
            while not read_all.is_set() and i >= len(parts) - 2:
                time.sleep(.1)
            return i < len(parts) and j["id"] in jobs
        words = lambda a, b: "\n\n".join(make_book.words_of(p) for p in parts[a:b])
        names = make_book.names_in(words(0, 5), lang)
        for page in make_book.make_pages(parts, there=there, pace=pace, names=lambda: names):
            done = len(j["pages"]) + 1
            if done == 5:
                j["batting"] = True
            if done == 5 and "rest" in j:                 # only now, so that nothing slows the first over down
                threading.Thread(target=j.pop("rest"), daemon=True).start()
            if done % 25 == 6:                            # new people turn up later in the book
                if lang != "en-IN":
                    pace()
                names = list(dict.fromkeys(names + make_book.names_in(words(done - 1, done + 24), lang)))[:50]
            show(j, pages=[*j["pages"], page], names=names)
        show(j, status="ready", total=len(j["pages"]))
    except CantRead as e:
        show(j, status="failed", note=str(e))
    except Exception:
        log.exception("could not prepare a book")
        if len(j["pages"]) < 5:
            return show(j, status="failed", note=OURS)
        last = {k: v for k, v in j["pages"][-1].items() if k != "next"}      # they may already be batting, so the book ends here
        show(j, status="ready", note=PART, total=len(j["pages"]), pages=[*j["pages"][:-1], last])

@router.post("/uploads")
def upload(request: Request, files: list[UploadFile] = File(), title: str = Form(""), lang: str = Form("en-IN"), visitor: str = Form("")):
    now, visitor = time.time(), visitor[:20] or request.headers.get("x-forwarded-for", request.client.host).split(",")[0].strip()      # a whole hostel can share one address, so the browser's own number comes first
    first = Path(files[0].filename or "My book")
    j = {"id": "my-" + uuid.uuid4().hex[:12], "title": title.strip()[:80] or first.stem[:80], "lang": lang if lang in ("en-IN", *read_file.SCRIPTS) else "en-IN",
         "at": now, "visitor": visitor, "status": "reading", "note": "", "found": 0, "total": 0, "names": [], "pages": []}
    with adding:
        for old in [k for k, v in jobs.items() if now - v["at"] > A_DAY]:
            jobs.pop(old, None)
        busy = [v for v in jobs.values() if v["status"] in ("reading", "preparing")]
        no = TOO_BIG if sum(f.size or 0 for f in files) > MOST_BYTES else YOURS if sum(v["visitor"] == visitor for v in busy) >= MOST_EACH else BUSY if len(busy) >= MOST_BOOKS else ""
        show(j, status="failed" if no else "reading", note=no)
        jobs[j["id"]] = j
    if not no:
        threading.Thread(target=prepare, args=(j, [(Path(f.filename or "book").name, f.file.read()) for f in files]), daemon=True).start()
    return {"id": j["id"]}

@router.get("/uploads/{job}")
def progress(job: str, have: int = 0):
    """have: how many leaves the browser has already. The whole book every few seconds is a lot for a phone."""
    j = jobs.get(job)
    if not j:
        raise HTTPException(404, "That book is not on the server any more. Please add it again.")
    return Response(answer(j, have) if have > 0 else j["answer"], media_type="application/json")

@router.delete("/uploads/{job}")
def forget(job: str):
    jobs.pop(job, None)                                   # its thread sees this and stops
    return {"ok": True}
