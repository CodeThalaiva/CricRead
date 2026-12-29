"""Starts the website: joins the voice half and the books half, and serves the app.   python start.py
Nobody should need to edit this file."""
import mimetypes
from pathlib import Path
from dotenv import load_dotenv
load_dotenv()                                             # must run before voice/sarvam.py reads the key

from fastapi import FastAPI, Request
from fastapi.staticfiles import StaticFiles
from accounts import router as accounts
from books.routes import router as books
from voice.routes import router as voice

# Some Windows laptops call .js files plain text, and then the browser refuses to run them.
for kind, ending in (("text/javascript", ".js"), ("text/css", ".css"), ("image/svg+xml", ".svg"), ("font/woff2", ".woff2"), ("application/json", ".json")):
    mimetypes.add_type(kind, ending)

ROOT = Path(__file__).resolve().parent
app = FastAPI(title="CricRead", description="The server of CricRead. The contract is shared/API.md.")
app.include_router(voice, prefix="/api")
app.include_router(books, prefix="/api")
app.include_router(accounts, prefix="/api")

@app.middleware("http")
async def always_fresh(request: Request, call_next):
    """The browser checks for a newer file every time, so a saved change shows on the next refresh."""
    answer = await call_next(request)
    answer.headers.setdefault("Cache-Control", "no-cache")
    answer.headers.update({"X-Content-Type-Options": "nosniff", "X-Frame-Options": "SAMEORIGIN", "Referrer-Policy": "strict-origin-when-cross-origin"})      # the demo is a frame of our own
    return answer

app.mount("/shared", StaticFiles(directory=ROOT / "shared"))
app.mount("/", StaticFiles(directory=ROOT / "app", html=True))
