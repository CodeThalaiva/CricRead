"""Accounts: what is stored, who gets in, and what happens when the database is down."""
import sqlite3
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
import accounts

app = FastAPI(); app.include_router(accounts.router, prefix="/api")
PASSWORD = "chauka chhakka"

@pytest.fixture(autouse=True)
def empty(tmp_path, monkeypatch):
    monkeypatch.delenv("DATABASE_URL", raising=False); monkeypatch.setattr(accounts, "FILE", tmp_path / "accounts.db"); accounts.tries.clear()

device = lambda **more: TestClient(app, **more)
def call(web, what, **data): return web.post("/api/account/" + what, json=data)
def me(web): return web.get("/api/account/me").json()["username"]
def join(web, username="Asha"):
    r = call(web, "register", username=username, password=PASSWORD); assert r.status_code == 200, r.text
    return r.json()["code"]

def test_one_account_on_two_devices():
    laptop, phone = device(), device()
    join(laptop); assert me(laptop) == "Asha" and me(phone) is None
    assert call(phone, "login", username=" asha ", password=PASSWORD).json() == {"username": "Asha"} and me(phone) == "Asha"
    call(phone, "logout"); assert me(phone) is None and me(laptop) == "Asha"

def test_logging_out_kills_the_ticket_itself():
    web = device(); join(web); old = web.cookies[accounts.COOKIE]; call(web, "logout")
    assert me(device(cookies={accounts.COOKIE: old})) is None

def test_nothing_is_stored_as_it_was_typed():
    web = device(); code = join(web); token = web.cookies[accounts.COOKIE]
    with sqlite3.connect(accounts.FILE) as db:
        kept = str(db.execute("SELECT * FROM users").fetchall() + db.execute("SELECT * FROM sessions").fetchall())
    assert "Asha" in kept
    for secret in (PASSWORD, code, code.replace("-", ""), token):
        assert secret not in kept

def test_the_cookie_is_out_of_reach_and_https_only_on_the_internet():
    r = call(device(), "register", username="Asha", password=PASSWORD); c = r.headers["set-cookie"].lower()
    assert "httponly" in c and "samesite=lax" in c and "secure" not in c and r.headers["cache-control"] == "no-store"
    r = device().post("/api/account/login", json={"username": "Asha", "password": PASSWORD}, headers={"x-forwarded-proto": "https"})
    assert "secure" in r.headers["set-cookie"].lower()

@pytest.mark.parametrize("name", ["ab", "a" * 21, "two words", "<b>asha</b>", ""])
def test_a_bad_username(name):
    assert call(device(), "register", username=name, password=PASSWORD).status_code == 400

@pytest.mark.parametrize("name", ["आशा_7", "தமிழ்", "o.k-42"])
def test_usernames_in_indian_scripts(name):
    web = device(); join(web, name); assert me(web) == name

def test_a_username_is_taken_whatever_its_capitals():
    join(device()); r = call(device(), "register", username="ASHA", password=PASSWORD)
    assert r.status_code == 409 and "set-cookie" not in r.headers

def test_a_short_password():
    assert call(device(), "register", username="Asha", password="1234567").status_code == 400

def test_a_wrong_password_and_an_unknown_name_sound_the_same():
    join(device()); wrong = call(device(), "login", username="Asha", password="not this one"); nobody = call(device(), "login", username="Nobody", password=PASSWORD)
    assert wrong.status_code == nobody.status_code == 401 and wrong.json() == nobody.json()

def test_guessing_is_stopped_even_from_new_addresses():
    join(device()); web = device()
    assert [call(web, "login", username="Asha", password="guess").status_code for _ in range(11)] == [401] * 10 + [429]
    assert call(web, "login", username="Asha", password=PASSWORD).status_code == 429
    elsewhere = {"x-forwarded-for": "9.9.9.9"}
    assert web.post("/api/account/login", json={"username": "Asha", "password": PASSWORD}, headers=elsewhere).status_code == 200
    accounts.tries["name asha"].extend([accounts.time.time()] * 60)
    assert web.post("/api/account/login", json={"username": "Asha", "password": "x"}, headers={"x-forwarded-for": "8.8.8.8"}).status_code == 429

def test_the_recovery_code_works_once_and_logs_out_everyone_else():
    laptop, phone = device(), device(); code = join(laptop)
    assert call(phone, "recover", username="Asha", code="AAAA-BBBB-CCCC-DDDD", password="a new password").status_code == 401
    r = call(phone, "recover", username="asha", code=code.lower().replace("-", " "), password="a new password")
    assert r.status_code == 200 and r.json()["code"] != code and me(phone) == "Asha" and me(laptop) is None
    assert call(device(), "recover", username="Asha", code=code, password="another one here").status_code == 401
    assert call(device(), "login", username="Asha", password=PASSWORD).status_code == 401
    assert call(device(), "login", username="Asha", password="a new password").status_code == 200

def test_an_old_ticket_runs_out(monkeypatch):
    web = device(); join(web); now = accounts.time.time()
    monkeypatch.setattr(accounts.time, "time", lambda: now + 91 * 86400); assert me(web) is None

def test_when_the_database_is_down_a_guest_notices_nothing(tmp_path, monkeypatch):
    web = device(); join(web); monkeypatch.setattr(accounts, "FILE", tmp_path / "no such folder" / "accounts.db")
    assert me(device()) is None
    r = call(device(), "login", username="Asha", password=PASSWORD); assert r.status_code == 503 and r.json()["detail"] == accounts.RESTING
    assert call(web, "logout").status_code == 200 and accounts.COOKIE not in web.cookies

def keep(web, version, data): return web.put("/api/account/save", json={"version": version, "data": data})
def kept(web): return web.get("/api/account/save").json()

def test_what_one_device_saves_the_other_finds():
    laptop, phone = device(), device(); join(laptop); call(phone, "login", username="Asha", password=PASSWORD)
    assert kept(phone) == {"version": 0, "data": None}
    assert keep(laptop, 0, {"name": "आशा", "runs": 48}).json() == {"version": 1} and kept(phone) == {"version": 1, "data": {"name": "आशा", "runs": 48}}

def test_a_device_that_is_behind_overwrites_nothing():
    laptop, phone = device(), device(); join(laptop); call(phone, "login", username="Asha", password=PASSWORD)
    assert keep(laptop, 0, {"runs": 1}).status_code == 200 and keep(phone, 0, {"runs": 9}).status_code == 409
    assert keep(laptop, 1, {"runs": 2}).json() == {"version": 2} and keep(phone, 1, {"runs": 9}).status_code == 409 and kept(phone)["data"] == {"runs": 2}

def test_nobody_reads_or_writes_another_account():
    asha, ravi = device(), device(); join(asha); join(ravi, "Ravi"); keep(asha, 0, {"runs": 48})
    assert kept(ravi) == {"version": 0, "data": None}
    for guest in (device(), device(cookies={accounts.COOKIE: "made up"})):
        assert guest.get("/api/account/save").status_code == 401 and keep(guest, 0, {}).status_code == 401

def test_a_save_has_a_limit():
    web = device(); join(web); assert keep(web, 0, {"x": "a" * accounts.MOST}).status_code == 413 and kept(web)["version"] == 0

# ---------- a new password, and deleting the account ----------
def rows(table):
    with sqlite3.connect(accounts.FILE) as db:
        return db.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]

def test_a_new_password_logs_out_the_others_and_keeps_the_code():
    laptop, phone = device(), device(); code = join(laptop); call(phone, "login", username="Asha", password=PASSWORD)
    assert call(laptop, "password", password="not this one", new="a new password").status_code == 403 and me(phone) == "Asha"
    assert call(laptop, "password", password=PASSWORD, new="short").status_code == 400
    assert call(laptop, "password", password=PASSWORD, new="a new password").status_code == 200 and me(laptop) == "Asha" and me(phone) is None
    assert call(phone, "login", username="Asha", password=PASSWORD).status_code == 401 and call(phone, "login", username="Asha", password="a new password").status_code == 200
    assert call(device(), "recover", username="Asha", code=code, password="yet another one").status_code == 200

def test_deleting_an_account_leaves_nothing_and_touches_nobody_else():
    laptop, phone, ravi = device(), device(), device(); code = join(laptop); call(phone, "login", username="Asha", password=PASSWORD); join(ravi, "Ravi")
    for web in (laptop, ravi):
        keep(web, 0, {"runs": 48}); add(web, "my-1")
    assert call(laptop, "delete", password="not this one").status_code == 403 and me(laptop) == "Asha" and rows("books") == 2
    assert call(laptop, "delete", password=PASSWORD).status_code == 200 and accounts.COOKIE not in laptop.cookies and me(phone) is None
    assert [rows(t) for t in ("users", "sessions", "saves", "books")] == [1, 1, 1, 1] and me(ravi) == "Ravi" and kept(ravi)["data"] == {"runs": 48} and shelf(ravi) == ["my-1"]
    assert call(device(), "login", username="Asha", password=PASSWORD).status_code == 401 and call(device(), "recover", username="Asha", code=code, password="a new password").status_code == 401
    again = device(); join(again); assert kept(again) == {"version": 0, "data": None} and shelf(again) == []

def test_a_guest_can_change_or_delete_nothing_and_guessing_is_stopped():
    assert call(device(), "delete", password=PASSWORD).status_code == call(device(), "password", password=PASSWORD, new=PASSWORD).status_code == 401
    web = device(); join(web); assert [call(web, "delete", password="guess").status_code for _ in range(11)] == [403] * 10 + [429] and call(web, "delete", password=PASSWORD).status_code == 429 and me(web) == "Asha"

# ---------- the books they added ----------
def add(web, id, **more): return web.put("/api/account/books/" + id, json={"id": id, "title": "मेरी डायरी", "pages": [], **more})
def shelf(web): return web.get("/api/account/books").json()["ids"]

def test_an_added_book_is_on_every_device_until_it_is_dropped():
    laptop, phone = device(), device(); join(laptop); call(phone, "login", username="Asha", password=PASSWORD); assert shelf(phone) == []
    assert add(laptop, "my-1").status_code == add(laptop, "my-1", author="Asha").status_code == 200 and shelf(phone) == ["my-1"]
    r = phone.get("/api/account/books/my-1"); assert r.json() == {"id": "my-1", "title": "मेरी डायरी", "pages": [], "author": "Asha"} and r.headers["cache-control"] == "no-store"
    assert phone.delete("/api/account/books/my-1").status_code == 200 and shelf(laptop) == [] and laptop.get("/api/account/books/my-1").status_code == 404

def test_nobody_reaches_another_readers_book():
    asha, ravi, guest = device(), device(), device(); join(asha); join(ravi, "Ravi"); add(asha, "my-1")
    assert ravi.get("/api/account/books/my-1").status_code == 404 and shelf(ravi) == []; ravi.delete("/api/account/books/my-1"); add(ravi, "my-1", title="Ravi's")
    assert asha.get("/api/account/books/my-1").json()["title"] == "मेरी डायरी"
    assert [guest.get("/api/account/books").status_code, guest.get("/api/account/books/my-1").status_code, add(guest, "my-1").status_code, guest.delete("/api/account/books/my-1").status_code] == [401] * 4

def test_a_shelf_has_limits(monkeypatch):
    web = device(); join(web); monkeypatch.setattr(accounts, "SHELF", 2); monkeypatch.setattr(accounts, "BOOK", 200)
    assert add(web, "my-1", x="अ" * 100).status_code == 413 and add(web, "band-haveli").status_code == 400      # 300 bytes, though only 100 letters
    assert add(web, "my-1").status_code == add(web, "my-2").status_code == 200 and add(web, "my-3").status_code == 413 and add(web, "my-2").status_code == 200 and shelf(web) == ["my-1", "my-2"]

def test_an_email_is_a_username_too():
    laptop = device(); join(laptop, "Asha.Rao+books@example.co.in"); assert me(laptop) == "Asha.Rao+books@example.co.in"
    phone = device(); assert call(phone, "login", username=" asha.rao+books@example.co.in", password=PASSWORD).status_code == 200
    assert call(device(), "register", username="ASHA.RAO+BOOKS@example.co.in", password=PASSWORD).status_code == 409

@pytest.mark.parametrize("email", ["asha@", "@example.com", "asha@example", "a sha@example.com", "a@b@example.com", "<b>@example.com", "a" * 250 + "@example.com"])
def test_a_bad_email(email):
    assert call(device(), "register", username=email, password=PASSWORD).status_code == 400

# ---------- the leaderboard ----------
def innings(*pages, no=1, **more): return {"shots": [{"page": p, "runs": accounts.WORTH.get(p % 10, 0), "no": no, "day": "2026-12-28"} for p in pages], "done": False, "closed": False, **more}
def bat(web, name, *pages, version=0, **data): return web.put("/api/account/save", json={"version": version, "data": {"name": name, "innings": {"b": innings(*pages)}, **data}})
def board(web, **q): return web.get("/api/account/leaders", params=q).json()

def test_the_leaderboard_ranks_every_run_they_ever_read():
    accounts.top_now.clear(); asha, ravi, late, guest = device(), device(), device(), device()
    join(asha, "asha.rao@example.com"); join(ravi, "Ravi"); join(late, "Late"); assert board(guest) == {"top": [], "readers": 0, "you": None}
    bat(asha, "Asha", 2, 4, 6); bat(ravi, "रवि", 2, finished={"x": {**innings(2, 4, 6, 8, 10), "done": True}}); bat(late, "Late", 6, 4, 2)
    b = board(asha); assert [(r["name"], r["runs"], r["books"], r["rank"], r["you"]) for r in b["top"]] == [("रवि", 15, 1, 1, False), ("Asha", 12, 0, 2, True), ("Late", 12, 0, 3, False)], "with the same runs, the first one there is ahead"
    assert b["readers"] == 3 and b["you"] == {"on": True, "name": "Asha", "runs": 12, "rank": 2, "next": {"name": "रवि", "more": 4}} and board(ravi)["you"]["next"] is None
    bat(asha, "Asha", 2, 4, 6, 8, 12, 14, version=1); assert board(late)["you"]["rank"] == 3 and board(guest)["top"][0]["name"] == "Asha", "it is there at once"
    assert board(guest, runs=12)["you"] == {"on": False, "runs": 12, "rank": 4, "next": None} and not any(r["you"] for r in board(guest)["top"])
    assert "example.com" not in str(b) and "asha.rao" not in str(b), "nobody sees an email"
    call(asha, "delete", password=PASSWORD); assert [r["name"] for r in board(guest)["top"]] == ["रवि", "Late"]

def test_the_ninth_reader_still_sees_their_own_place():
    accounts.top_now.clear(); webs = [device() for _ in range(10)]
    for i, web in enumerate(webs): join(web, f"reader{i}"); bat(web, f"R{i}", *[2 + 10 * k for k in range(10 - i)])
    b = board(webs[9]); assert len(b["top"]) == 8 and b["you"]["rank"] == 10 and b["you"]["next"] == {"name": "R8", "more": 3}

@pytest.mark.parametrize("data, want", [
    ({"innings": {"b": {"shots": [{"page": 6, "runs": 600, "no": 1}, {"page": 7, "runs": 6, "no": 1}, {"page": 4, "runs": 4, "no": 1}, {"page": 4, "runs": 4, "no": 1}]}}}, 4),      # too many runs, an odd page, the same page twice
    ({"innings": {"b": {"shots": [{"page": 4, "runs": 4, "no": 1}, {"page": 10, "runs": 0, "no": 1, "out": True}, {"page": 4, "runs": 4, "no": 2}], "runs": 9999}}}, 8),      # out, and a new innings: what they read still counts
    ({"innings": {"b": {**innings(2, 4), "done": True, "id": "x"}}, "finished": {"x": innings(2, 4, done=True)}}, 6),      # the same innings is in both places
    ({"innings": [1], "finished": {"x": "y", "z": {"shots": "no"}, "w": {"shots": [None, 3, {"page": "4", "runs": 4}, {"page": True, "runs": None, "no": 1}]}}}, 0)])
def test_runs_are_counted_from_the_pages(data, want): assert accounts.lifetime(data)[1] == want

@pytest.mark.parametrize("name, shown", [("asha@example.com", "asha"), ("  Asha   Rao ", "Asha Rao"), ("<b>x</b>", "bxb"), ("", "Reader"), (None, "Reader"), ("तारा", "तारा"), ("A" * 40, "A" * 16)])
def test_the_name_on_the_board(name, shown): assert accounts.lifetime({"name": name})[0] == shown
