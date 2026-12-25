"""The books half against the free stand-in."""
import json, re
import pytest
from helpers import book, calls, fake, web
from books import check_book, make_book, routes
from voice import sarvam

@pytest.mark.parametrize("name", ["band-haveli", "super-over"])
def test_every_shelf_book_is_clean(name):
    assert check_book.problems(book(name)) == []

def test_mistakes_are_caught():
    def broken(f): b = book("band-haveli"); f(b); return check_book.problems(b)
    for f in (lambda b: b["pages"][4]["stumps"].pop(), lambda b: b["pages"][0].pop("line"), lambda b: b["pages"][1].update(page=25), lambda b: b["pages"][3]["next"].update(right=5),
              lambda b: b.update(checked=False), lambda b: b["pages"][0]["next"].update(ball="beamer"), lambda b: b["pages"][0].update(right=[]), lambda b: b["pages"][0].update(left=["x " * 500])):
        assert broken(f)

def test_shelf():
    r = web.get("/api/books").json()
    assert [b["id"] for b in r[:2]] == ["super-over", "band-haveli"] and r[0]["overs"] == 1 and r[1]["overs"] == 2 and all(b["minutes"] >= 1 and b["about"] for b in r[:2])
    assert web.get("/api/books/super-over").json()["pages"][0]["page"] == 2 and web.get("/api/books/nope").status_code == 404

def test_upload_has_the_promised_shape(monkeypatch):
    now = [1000.0]; monkeypatch.setattr(routes.time, "time", lambda: now[0])
    job = web.post("/api/uploads", files={"files": ("My story.txt", b"Once.", "text/plain")}, data={"title": "", "lang": "en-IN"}).json()["id"]
    assert job.startswith("my-")
    r = web.get(f"/api/uploads/{job}").json(); assert r["status"] == "reading" and r["book"] is None and r["leaves_ready"] == 0
    now[0] += 5; r = web.get(f"/api/uploads/{job}").json(); assert r["status"] == "preparing" and len(r["book"]["pages"]) == r["leaves_ready"] >= 5 and r["book"]["id"] == job and r["book"]["title"] == "My story"
    now[0] += 60; assert web.get(f"/api/uploads/{job}").json()["status"] == "ready"
    web.delete(f"/api/uploads/{job}"); assert web.get(f"/api/uploads/{job}").status_code == 404

def test_no_sentence_is_ever_cut():
    text = "\n\n".join(f"Para {i} begins here. " + "The lamp burned low and nobody spoke for a while. " * 9 + "“Is it you?” she said. वह चुप रहा।" for i in range(30))
    ls = make_book.leaves(text)
    assert " ".join(make_book.words_of(l) for l in ls).split() == text.split()
    assert all(l["left"] and l["right"] and re.search(r"[.!?।][\"”’')]*$", l["left"][-1]) and re.search(r"[.!?।][\"”’')]*$", l["right"][-1]) for l in ls)
    assert all(110 <= len(make_book.words_of(l).split()) <= 260 for l in ls)

STORY = "\n\n".join(("There was a twist that day. " if i % 7 == 3 else "") + f"Hori walked on. Hori saw the river number {i}. " + "The road was long and dry and the sun would not move at all. " * 14 for i in range(12))

def test_text_becomes_a_playable_book():
    b = make_book.build(STORY, "Test Book", "Nobody", "en-IN"); b["checked"] = True
    assert check_book.problems(b) == [] and [p["page"] for p in b["pages"]][:5] == [2, 4, 6, 8, 10] and len(b["pages"][4]["stumps"]) == 3 and "Hori" in b["names"]
    g = [p["next"] for p in b["pages"] if p.get("next", {}).get("ask")]
    assert g and all(q["options"][q["right"]] == "right thing" for q in g)

def test_the_first_over_is_ready_before_the_rest_is_made():
    pages = make_book.make_pages(make_book.leaves(STORY)); first = [next(pages) for _ in range(5)]
    assert [p["page"] for p in first] == [2, 4, 6, 8, 10] and first[4]["stumps"] and len(calls("chat")) <= 6

def test_scanned_book(tmp_path, monkeypatch):
    monkeypatch.setattr(sarvam.time, "sleep", lambda s: None); f = tmp_path / "p.jpg"; f.write_bytes(b"x")
    assert make_book.read(str(f), "hi-IN") == "First.\n\nSecond.\n\nThird." and calls("parse")[0][1:] == ("hi-IN", "md")
    from pypdf import PdfWriter
    w, f2 = PdfWriter(), tmp_path / "scan.pdf"; [w.add_blank_page(300, 400) for _ in range(45)]; w.write(str(f2)); fake.CALLS.clear()
    assert make_book.read(str(f2), "hi-IN").startswith("First.") and len(calls("parse")) == 3          # 20, 20 and 5 pages
    fake.S["status"] = ["running", "failed"]
    with pytest.raises(RuntimeError): make_book.read(str(f), "hi-IN")
