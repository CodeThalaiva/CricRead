"""The landing page at /welcome/. Its own files are all there, and its buttons lead into the real game."""
import re
from pathlib import Path
from fastapi.testclient import TestClient
from main import app

HERE = Path(__file__).resolve().parent.parent / "app/welcome"
web = TestClient(app)

def test_every_file_it_names_exists():
    page = web.get("/welcome/")
    assert page.status_code == 200
    names = re.findall(r'(?:src|href)="([\w.-]+\.(?:js|css))"', page.text) + re.findall(r"url\(([^)#]+)\)", (HERE / "welcome.css").read_text(encoding="utf-8"))
    for file in HERE.glob("*.js"):
        names += re.findall(r"from '\./([\w.-]+)'", file.read_text(encoding="utf-8"))
    assert len(names) > 10
    for name in names:
        assert web.get(f"/welcome/{name}").status_code == 200, name

def test_the_buttons_open_screens_that_exist():
    screens = set(re.findall(r'href="/#(\w+)"', (HERE / "index.html").read_text(encoding="utf-8")))
    assert screens == {"home", "pitch"}
    for name in screens:
        assert (HERE.parent / f"screens/{name}.js").exists()

def test_the_shelf_never_names_a_book_the_server_does_not_have():
    named = re.search(r"const NAME = \{(.+?)\}", (HERE / "welcome.js").read_text(encoding="utf-8")).group(1)
    for book in re.findall(r"'?([a-z-]+)'?: '", named):
        assert (HERE.parent.parent / f"shared/books/{book}.json").exists(), book
