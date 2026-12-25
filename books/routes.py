"""The books half of the server. shared/API.md is the contract. OWNER: person 2.
The shelf works. Uploads are a STAND-IN: any file "becomes" Band Haveli, a few leaves every second, so the screens can be built now.
Your job is to make uploads real without changing what these calls return."""
import json, math, re, time, uuid
from pathlib import Path
from fastapi import APIRouter, File, Form, HTTPException, UploadFile

router = APIRouter()
SHELF = Path(__file__).resolve().parent.parent / "shared/books"
FIRST = ["super-over", "band-haveli"]                     # the order on the shelf. Books not named here come after.

def load(book_id: str) -> dict:
    file = SHELF / f"{re.sub(r'[^a-z0-9-]', '', book_id)}.json"
    if not file.exists():
        raise HTTPException(404, "No such book")
    return json.loads(file.read_text(encoding="utf-8"))

def card(b: dict) -> dict:
    """What the shelf shows about a book."""
    words = sum(len(t.split()) for p in b["pages"] for t in p["left"] + p["right"])
    return {**{k: b.get(k, "") for k in ("id", "title", "author", "lang", "about", "cover")},
            "leaves": len(b["pages"]), "overs": math.ceil(len(b["pages"]) / 5), "minutes": math.ceil(words / 200 + len(b["pages"]) / 10)}      # 200 words a minute, and a few seconds of stadium after each leaf

@router.get("/books")
def shelf():
    """Only books a person has read and marked checked."""
    books = [b for b in (load(f.stem) for f in SHELF.glob("*.json")) if b.get("checked")]
    return [card(b) for b in sorted(books, key=lambda b: (FIRST.index(b["id"]) if b["id"] in FIRST else 99, b["title"]))]

@router.get("/books/{book_id}")
def one(book_id: str):
    return load(book_id)


# ---------- your own book: STAND-IN, to be replaced by person 2 ----------
jobs: dict[str, dict] = {}

@router.post("/uploads")
def upload(files: list[UploadFile] = File(), title: str = Form(""), lang: str = Form("en-IN")):
    job = "my-" + uuid.uuid4().hex[:12]
    jobs[job] = {"title": title.strip()[:80] or Path(files[0].filename or "My book").stem[:80], "lang": lang, "at": time.time()}
    return {"id": job}

@router.get("/uploads/{job}")
def progress(job: str):
    if job not in jobs:
        raise HTTPException(404, "That book is not on the server any more. Please add it again.")
    j, b = jobs[job], load("band-haveli")
    done = min(len(b["pages"]), int((time.time() - j["at"]) * 1.2))
    status = "reading" if done == 0 else "ready" if done == len(b["pages"]) else "preparing"
    b.update(id=job, title=j["title"], author="", cover="plain", pages=b["pages"][:done], more=done < len(b["pages"]))
    return {"id": job, "status": status, "note": "", "pages_found": 212, "leaves_ready": done, "leaves_total": 8, "book": b if done else None}

@router.delete("/uploads/{job}")
def forget(job: str):
    jobs.pop(job, None)
    return {"ok": True}
