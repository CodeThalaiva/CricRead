"""Accounts: an email or a username, a password, and a recovery code. We never send an email. Playing never needs an account.
With DATABASE_URL set, everything is kept in that Postgres. Without it, in the file accounts.db on this laptop.
If the database is down, only these calls fail. The game carries on."""
import base64, hashlib, hmac, json, logging, os, re, secrets, sqlite3, threading, time, unicodedata
from collections import defaultdict, deque
from contextlib import contextmanager
from pathlib import Path
from fastapi import APIRouter, HTTPException, Query, Request, Response
from pydantic import BaseModel

log = logging.getLogger("accounts")
router = APIRouter(prefix="/account")
FILE = Path(__file__).resolve().parent / "accounts.db"
COOKIE, DAYS = "season_ticket", 90
RESTING = "Accounts aren't answering right now. You can still play as guest."

# ---- the database

TABLES = (
    "CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, username TEXT NOT NULL, name_key TEXT NOT NULL UNIQUE, password TEXT NOT NULL, code TEXT NOT NULL, made DOUBLE PRECISION NOT NULL)",
    "CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), until DOUBLE PRECISION NOT NULL)",
    "CREATE TABLE IF NOT EXISTS saves (user_id TEXT PRIMARY KEY REFERENCES users(id), version INTEGER NOT NULL, data TEXT NOT NULL)",
    "CREATE TABLE IF NOT EXISTS books (user_id TEXT NOT NULL REFERENCES users(id), id TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY (user_id, id))",
    "CREATE TABLE IF NOT EXISTS leaders (user_id TEXT PRIMARY KEY REFERENCES users(id), name TEXT NOT NULL, runs INTEGER NOT NULL, books INTEGER NOT NULL, at DOUBLE PRECISION NOT NULL)",
    "CREATE TABLE IF NOT EXISTS log (visitor TEXT, variant TEXT, event TEXT, page INTEGER, at DOUBLE PRECISION)",      # how people play, for /results/. voice/routes.py fills it
)
made: set[str] = set()                                    # the databases that already have their tables

@contextmanager
def database():
    """Gives run(sql, *values), which returns the rows. Everything inside one `with` is saved together, or not at all."""
    where = os.environ.get("DATABASE_URL", ""); db = None
    try:
        # shortcut: a new connection each time. Use a pool if the database becomes the slow part.
        if where:
            import psycopg
            db = psycopg.connect(where, connect_timeout=8)
        else:
            db = sqlite3.connect(FILE, timeout=8)
        def run(sql, *values):
            answer = db.execute(sql.replace("?", "%s") if where else sql, values)
            return answer.fetchall() if answer.description else []
        if (where or str(FILE)) not in made:
            for table in TABLES:
                run(table)
            db.commit(); made.add(where or str(FILE))
        yield run
        db.commit()
    except HTTPException:
        raise
    except Exception:
        log.exception("the account database failed")
        raise HTTPException(503, RESTING)
    finally:
        if db:
            db.close()                                    # anything not committed is undone

# ---- passwords and codes. None of them is stored as it was typed

COST = dict(n=2**14, r=8, p=5)                            # 16 MB and a fraction of a second for each guess
turnstile = threading.Semaphore(4)                        # so that a crowd logging in can't use up the server's memory

def scramble(password: str, salt: bytes | None = None) -> str:
    salt = salt or secrets.token_bytes(16)
    with turnstile:
        made_of = hashlib.scrypt(unicodedata.normalize("NFKC", password).encode(), salt=salt, dklen=32, **COST)
    return f"{base64.b64encode(salt).decode()}${base64.b64encode(made_of).decode()}"

def matches(password: str, stored: str) -> bool:
    return hmac.compare_digest(scramble(password, base64.b64decode(stored.split("$")[0])), stored)

NOBODY = scramble(secrets.token_hex(16))                  # an unknown name takes as long as a wrong password
digest = lambda text: hashlib.sha256(text.encode()).hexdigest()      # enough for long random text, not for a password
LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"               # no I, L, O, 0 or 1, because people write the code on paper

def new_code() -> str:
    return "-".join("".join(secrets.choice(LETTERS) for _ in range(4)) for _ in range(4))

def code_digest(code: str) -> str:
    return digest("".join(c for c in code.upper() if c.isalnum()))

# ---- checks

class Ticket(BaseModel):
    username: str = ""; password: str = ""; code: str = ""; new: str = ""

def name_key(username: str) -> str:
    return unicodedata.normalize("NFKC", username).strip().casefold()      # Asha and asha are one person

def check_name(username: str) -> str:
    name = unicodedata.normalize("NFC", username).strip()
    if "@" in name:                                       # we check the shape only. No email is sent, so nobody has proved that it is theirs
        if len(name) > 200 or not re.fullmatch(r"[\w.+%-]+@[\w-]+(\.[\w-]+)+", name):
            raise HTTPException(400, "That email doesn't look right. Please check it.")
        return name
    # marks are the vowel signs of Indian scripts, so a name in Hindi or Tamil works too
    if not 3 <= len(name) <= 20 or not all(c in "_.-" or unicodedata.category(c)[0] in "LMN" for c in name):
        raise HTTPException(400, "A username is 3 to 20 letters or numbers, with no spaces.")
    return name

def check_password(password: str):
    if len(password) < 8:
        raise HTTPException(400, "A password needs at least 8 characters.")
    if len(password) > 200:
        raise HTTPException(400, "That password is too long.")

tries: dict[str, deque] = defaultdict(deque)
def limit(key: str, most: int, window: int = 600, count: bool = True):
    """At most so many in ten minutes. Kept in memory, so a restart clears it."""
    now, q = time.time(), tries[key]
    while q and now - q[0] > window:
        q.popleft()
    if len(q) >= most:
        raise HTTPException(429, "Too many tries. Wait ten minutes, then try again.")
    if count:
        q.append(now)
    if len(tries) > 20_000:
        tries.clear()

def address(request: Request) -> str:
    return request.headers.get("x-forwarded-for", request.client.host).split(",")[0].strip()

def slow_down(request: Request, name: str, count: bool):
    """Guesses at one account. The second limit holds even for someone who changes their address each time."""
    limit(f"{address(request)} {name}", 10, count=count); limit(f"name {name}", 60, count=count)

# ---- being logged in: a random ticket in a cookie that the page's own code can't read

def let_in(run, user_id: str, request: Request, response: Response):
    token, now = secrets.token_urlsafe(32), time.time()
    run("DELETE FROM sessions WHERE until < ?", now)
    run("INSERT INTO sessions VALUES (?,?,?)", digest(token), user_id, now + DAYS * 86400)
    https = "https" in (request.url.scheme, request.headers.get("x-forwarded-proto", "").split(",")[0].strip())
    response.set_cookie(COOKIE, token, max_age=DAYS * 86400, httponly=True, samesite="lax", secure=https, path="/")
    response.headers["Cache-Control"] = "no-store"

def who(run, request: Request) -> tuple[str, str] | None:
    """The id and username of whoever sent this, or None for a guest."""
    rows = run("SELECT u.id, u.username FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ? AND s.until > ?", digest(request.cookies.get(COOKIE, "")), time.time())
    return rows[0] if rows else None

def member(run, request: Request) -> str:
    user = who(run, request)
    if not user:
        raise HTTPException(401, "Please log in again.")
    return user[0]

# ---- the calls

@router.get("/me")
def me(request: Request):
    if COOKIE not in request.cookies:
        return {"username": None}                         # a guest never waits for the database
    with database() as run:
        user = who(run, request)
    return {"username": user[1] if user else None}

@router.post("/register")
def register(t: Ticket, request: Request, response: Response):
    name = check_name(t.username); check_password(t.password)
    limit(f"new {address(request)}", 40)                  # a whole hostel can share one address
    user_id, code, password = secrets.token_hex(16), new_code(), scramble(t.password)
    with database() as run:
        if not run("INSERT INTO users VALUES (?,?,?,?,?,?) ON CONFLICT (name_key) DO NOTHING RETURNING id", user_id, name, name_key(name), password, code_digest(code), time.time()):
            raise HTTPException(409, "There is already an account with that email. Log in instead." if "@" in name else "Someone already has that username. Try another one.")
        let_in(run, user_id, request, response)
    return {"username": name, "code": code}

@router.post("/login")
def login(t: Ticket, request: Request, response: Response):
    key = name_key(t.username)[:200]; slow_down(request, key, count=False)
    with database() as run:
        rows = run("SELECT id, username, password FROM users WHERE name_key = ?", key)
    if not matches(t.password[:200], rows[0][2] if rows else NOBODY) or not rows:
        slow_down(request, key, count=True)
        raise HTTPException(401, "That username and password don't match.")
    with database() as run:
        let_in(run, rows[0][0], request, response)
    return {"username": rows[0][1]}

@router.post("/recover")
def recover(t: Ticket, request: Request, response: Response):
    """The code sets a new password and logs out every other device. The old code stops working and a new one is given."""
    key = name_key(t.username)[:200]; slow_down(request, key, count=False); check_password(t.password)
    code, password = new_code(), scramble(t.password)
    with database() as run:
        rows = run("UPDATE users SET password = ?, code = ? WHERE name_key = ? AND code = ? RETURNING id, username", password, code_digest(code), key, code_digest(t.code[:60]))
        if not rows:
            slow_down(request, key, count=True)
            raise HTTPException(401, "That username and code don't match.")
        run("DELETE FROM sessions WHERE user_id = ?", rows[0][0])
        let_in(run, rows[0][0], request, response)
    return {"username": rows[0][1], "code": code}

def prove(run, request: Request, password: str) -> str:
    """The id of whoever is logged in, once they have typed their password again. A borrowed laptop is not enough."""
    user_id = member(run, request)
    key, stored = run("SELECT name_key, password FROM users WHERE id = ?", user_id)[0]
    slow_down(request, key, count=False)
    if not matches(password[:200], stored):
        slow_down(request, key, count=True)
        raise HTTPException(403, "That isn't your password.")
    return user_id

@router.post("/password")
def change_password(t: Ticket, request: Request):
    """Every other device is logged out. The recovery code stays the same."""
    check_password(t.new)
    with database() as run:
        user_id = prove(run, request, t.password)
        run("UPDATE users SET password = ? WHERE id = ?", scramble(t.new), user_id)
        run("DELETE FROM sessions WHERE user_id = ? AND token <> ?", user_id, digest(request.cookies[COOKIE]))
    return {"ok": True}

@router.post("/delete")
def delete(t: Ticket, request: Request, response: Response):
    """Everything, at once. Nothing is kept, and the username is free again."""
    with database() as run:
        user_id = prove(run, request, t.password)
        for table in ("books", "saves", "sessions", "leaders"):
            run(f"DELETE FROM {table} WHERE user_id = ?", user_id)
        run("DELETE FROM users WHERE id = ?", user_id)
    top_now.clear()
    response.delete_cookie(COOKIE, path="/")
    return {"username": None}

@router.post("/logout")
def logout(request: Request, response: Response):
    token = request.cookies.get(COOKIE)
    response.delete_cookie(COOKIE, path="/")
    if token:
        try:
            with database() as run:
                run("DELETE FROM sessions WHERE token = ?", digest(token))
        except HTTPException:
            pass                                          # the browser still forgets the ticket, so this computer is logged out
    return {"username": None}

# ---- what the account remembers: settings, innings and finished innings, as one piece of JSON from app/core/state.js

MOST = 1_000_000                                          # a finished book is about 1,000 characters
class Save(BaseModel):
    version: int; data: dict

@router.get("/save")
def load(request: Request, response: Response):
    response.headers["Cache-Control"] = "no-store"
    with database() as run:
        rows = run("SELECT version, data FROM saves WHERE user_id = ?", member(run, request))
    return {"version": rows[0][0], "data": json.loads(rows[0][1])} if rows else {"version": 0, "data": None}

@router.put("/save")
def save(s: Save, request: Request):
    """version is the one this device last saw. If another device has saved since, nothing changes here, and the app joins the two first."""
    data = json.dumps(s.data, ensure_ascii=False, separators=(",", ":"))
    if len(data) > MOST:
        raise HTTPException(413, "That is more than an account can hold.")
    with database() as run:
        user_id = member(run, request)
        if s.version == 0:
            rows = run("INSERT INTO saves VALUES (?,1,?) ON CONFLICT (user_id) DO NOTHING RETURNING version", user_id, data)
        else:
            rows = run("UPDATE saves SET version = version + 1, data = ? WHERE user_id = ? AND version = ? RETURNING version", data, user_id, s.version)
        if not rows:
            raise HTTPException(409, "Another device has saved since.")
        name, runs, books = lifetime(s.data)
        run("""INSERT INTO leaders VALUES (?,?,?,?,?) ON CONFLICT (user_id) DO UPDATE SET name = excluded.name, books = excluded.books,
               at = CASE WHEN leaders.runs = excluded.runs THEN leaders.at ELSE excluded.at END, runs = excluded.runs""", user_id, name, runs, books, time.time())
    top_now.clear()
    return {"version": rows[0][0]}

# ---- the leaderboard: every run an account has ever read. app/screens/leaders.js shows it

WORTH = {2: 2, 4: 4, 6: 6, 8: 1}                          # the same as runsFor() in app/core/rules.js
top_now: dict = {}                                        # the first lines, for a few seconds, so that a crowd of viewers is one question to the database

def lifetime(data: dict) -> tuple[str, int, int]:
    """The name from the toss, all their runs, and the books they have finished. It is counted again from every page, because the app could send any total. It can't prove that somebody has read."""
    dicts = lambda x: [v for v in x.values() if isinstance(v, dict)] if isinstance(x, dict) else []
    ended = dicts(data.get("finished")); going = [i for i in dicts(data.get("innings")) if not i.get("done") and not i.get("closed")]; runs = 0
    for inn in ended + going:
        seen = set()
        for shot in inn["shots"] if isinstance(inn.get("shots"), list) else []:
            page, no = (shot.get("page"), shot.get("no")) if isinstance(shot, dict) else (None, None)
            if type(page) is int and 0 < page < 100_000 and isinstance(no, int) and (page, no) not in seen and shot.get("runs") == WORTH.get(page % 10):
                seen.add((page, no)); runs += WORTH[page % 10]
    name = "".join(c for c in str(data.get("name") or "").split("@")[0] if c == " " or unicodedata.category(c)[0] in "LMN")      # never an email, also when they typed one at the toss
    return " ".join(name.split())[:16].strip() or "Reader", min(runs, 9_999_999), sum(bool(i.get("done")) for i in ended)

@router.get("/leaders")
def leaders(request: Request, response: Response, runs: int = Query(0, ge=0, le=9_999_999)):
    """The first eight, and where this reader is. runs: a guest's own, to see where they would be. No usernames and no ids."""
    limit(f"leaders {address(request)}", 3000); response.headers["Cache-Control"] = "no-store"
    fresh = time.time() - top_now.get("at", 0) < 4
    if fresh and not runs and COOKIE not in request.cookies:
        return {"top": [{**r, "you": False} for r in top_now["rows"]], "readers": top_now["readers"], "you": None}
    with database() as run:
        if not fresh:
            rows = run("SELECT user_id, name, runs, books FROM leaders WHERE runs > 0 ORDER BY runs DESC, at LIMIT 8")
            top_now.update(at=time.time(), rows=[{"key": digest(i)[:12], "name": n, "runs": r, "books": b, "rank": k + 1} for k, (i, n, r, b) in enumerate(rows)],
                           readers=run("SELECT COUNT(*) FROM leaders WHERE runs > 0")[0][0])
        rows, readers, user, you = top_now["rows"], top_now["readers"], who(run, request), None
        mine = user and run("SELECT name, runs, at FROM leaders WHERE user_id = ? AND runs > 0", user[0])
        if mine:
            name, runs, at = mine[0]
            ahead = "FROM leaders WHERE runs > ? OR (runs = ? AND at < ?)"      # with the same runs, whoever got there first is ahead
            following = run(f"SELECT name, runs {ahead} ORDER BY runs, at DESC LIMIT 1", runs, runs, at)
            you = {"on": True, "name": name, "runs": runs, "rank": run(f"SELECT COUNT(*) {ahead}", runs, runs, at)[0][0] + 1, "next": {"name": following[0][0], "more": following[0][1] - runs + 1} if following else None}
        elif not user and runs:
            you = {"on": False, "runs": runs, "rank": run("SELECT COUNT(*) FROM leaders WHERE runs >= ?", runs)[0][0] + 1, "next": None}
    key = digest(user[0])[:12] if user else ""
    return {"top": [{**r, "you": r["key"] == key} for r in rows], "readers": readers, "you": you}

# ---- the books they added. Each is one piece of JSON (shared/API.md, section 4), and only its owner can read it

BOOK, SHELF = 4_000_000, 20                               # 300 leaves in an Indian script are about 1.5 MB. The free database holds 500 MB

def book_id(id: str) -> str:
    if not re.fullmatch(r"my-[a-z0-9]{1,40}", id):
        raise HTTPException(400, "That isn't a book you added.")
    return id

@router.get("/books")
def books(request: Request, response: Response):
    response.headers["Cache-Control"] = "no-store"
    with database() as run:
        return {"ids": [row[0] for row in run("SELECT id FROM books WHERE user_id = ? ORDER BY id", member(run, request))]}

@router.get("/books/{id}")
def book(id: str, request: Request):
    with database() as run:
        rows = run("SELECT data FROM books WHERE user_id = ? AND id = ?", member(run, request), book_id(id))
    if not rows:
        raise HTTPException(404, "That book isn't in your account.")
    return Response(rows[0][0], media_type="application/json", headers={"Cache-Control": "no-store"})

@router.put("/books/{id}")
def keep_book(id: str, book: dict, request: Request):
    data = json.dumps({**book, "id": book_id(id)}, ensure_ascii=False, separators=(",", ":"))
    if len(data.encode()) > BOOK:
        raise HTTPException(413, "That book is too big for an account.")
    with database() as run:
        user_id = member(run, request)
        if run("SELECT COUNT(*) FROM books WHERE user_id = ? AND id <> ?", user_id, id)[0][0] >= SHELF:
            raise HTTPException(413, f"An account holds {SHELF} books.")
        run("INSERT INTO books VALUES (?,?,?) ON CONFLICT (user_id, id) DO UPDATE SET data = excluded.data", user_id, id, data)
    return {"ok": True}

@router.delete("/books/{id}")
def drop_book(id: str, request: Request):
    with database() as run:
        run("DELETE FROM books WHERE user_id = ? AND id = ?", member(run, request), book_id(id))
    return {"ok": True}
