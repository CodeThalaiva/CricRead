"""The books half against the free stand-in."""
import io, json, re, time, zipfile
import pytest
from helpers import ROOT, book, calls, fake, web
from books import check_book, make_book, read_file, routes
from voice import sarvam

@pytest.mark.parametrize("name", ["band-haveli", "super-over", "hound-of-the-baskervilles", "godaan"])
def test_every_shelf_book_is_clean(name):
    assert check_book.problems(book(name)) == []

def test_mistakes_are_caught():
    def broken(f): b = book("band-haveli"); f(b); return check_book.problems(b)
    for f in (lambda b: b["pages"][4]["stumps"].pop(), lambda b: b["pages"][0].pop("line"), lambda b: b["pages"][1].update(page=25), lambda b: b["pages"][2]["next"].update(right=5),
              lambda b: b.update(checked=False), lambda b: b["pages"][0]["next"].update(ball="beamer"), lambda b: b["pages"][0].update(right=[]), lambda b: b["pages"][0].update(left=["x " * 500])):
        assert broken(f)

def test_shelf():
    r = web.get("/api/books").json()
    assert [b["id"] for b in r[:2]] == ["hound-of-the-baskervilles", "godaan"] and r[-1]["id"] == "band-haveli" and r[-1]["overs"] == 2 and all(b["minutes"] >= 1 and b["about"] for b in r) and "super-over" not in [b["id"] for b in r]
    assert web.get("/api/books/super-over").json()["pages"][0]["page"] == 2 and web.get("/api/books/nope").status_code == 404

def test_no_sentence_is_ever_cut():
    text = "\n\n".join(f"Para {i} begins here. " + "The lamp burned low and nobody spoke for a while. " * 9 + "“Is it you?” she said. वह चुप रहा।" for i in range(30))
    ls = make_book.leaves(text)
    assert " ".join(make_book.words_of(l) for l in ls).split() == text.split()
    assert all(l["left"] and l["right"] and re.search(r"[.!?।][\"”’')]*$", l["left"][-1]) and re.search(r"[.!?।][\"”’')]*$", l["right"][-1]) for l in ls)
    assert all(110 <= len(make_book.words_of(l).split()) <= 260 for l in ls)

STORY = "\n\n".join(("There was a twist that day. " if i % 7 == 3 else "") + f"Hori walked on, and Hori saw the river number {i}. " + "The road was long and dry and the sun would not move at all. " * 14 for i in range(12))

def test_text_becomes_a_playable_book():
    b = make_book.build(STORY, "Test Book", "Nobody", "en-IN"); b["checked"] = True
    assert check_book.problems(b) == [] and [p["page"] for p in b["pages"]][:5] == [2, 4, 6, 8, 10] and len(b["pages"][4]["stumps"]) == 3 and "Hori" in b["names"]
    g = [p["next"] for p in b["pages"] if p.get("next", {}).get("ask")]
    assert g and all(q["options"][q["right"]] == "right thing" for q in g)

def test_the_first_over_is_ready_before_the_rest_is_made():
    pages = make_book.make_pages(make_book.leaves(STORY)); first = [next(pages) for _ in range(5)]
    assert [p["page"] for p in first] == [2, 4, 6, 8, 10] and first[4]["stumps"] and len(calls("chat")) <= 11

    assert len(list(pages)) == len(make_book.leaves(STORY)) - 5

def test_a_failed_call_never_stops_a_book(monkeypatch):
    fake.S["down"] = True; monkeypatch.setattr(make_book, "twice", lambda job, good=bool, tries=2: None)          # what twice gives after two failures
    pages = list(make_book.make_pages(make_book.leaves(STORY)))
    assert not any("line" in p for p in pages) and "stumps" not in pages[4] and {p["next"]["ball"] for p in pages[:-1]} == {"length"}

def test_hindi_lines_have_no_letters_from_the_book():
    fake.S["say"] = {"call_hi": "अरे श্শুর! क्या पन्ना था!"}
    assert all("শ" not in p.get("line", {}).get("speak", "") for p in make_book.make_pages(make_book.leaves(STORY)[:3]))

def test_a_ball_that_never_comes_does_not_hold_up_the_first_over(monkeypatch):
    slow = time.time() + 3
    monkeypatch.setattr(make_book, "BALL_WAIT", .2); monkeypatch.setattr(sarvam, "ball", lambda text: time.sleep(max(0, slow - time.time())) or "yorker")
    pages = make_book.make_pages(make_book.leaves(STORY)); first = next(pages); assert time.time() < slow and first["next"]["ball"] == "length"

def test_twice():
    seen = []
    def job(): seen.append(1); raise RuntimeError("no")
    assert make_book.twice(job) is None and len(seen) == 2 and make_book.twice(lambda: 5) == 5

def test_a_cue_that_gives_the_answer_away_is_refused():
    text = "At last he came to the river, and it was wide. वह चुप रहा, और घर चला गया।"; good = lambda cue="The end", idea="there was a wide river", quote="he came to the river": make_book.good_stump(cue, idea, quote, text)
    assert good() and good("The rivers") and not good("River there wide") and not good("The open mouth", "Ahab saw the open mouth of the whale")
    assert good(quote="और घर चला गया") and good(quote="He came, to the river!") and not good(quote="he fell into the river") and not good(quote="the river"), "a fact that is not on these pages"

def test_good_stumps_of_every_try_are_kept(monkeypatch):
    text = "Tara found a small key. The dog ran into the well. Her father came home at night."
    one = dict(cue1="In the drawer", idea1="Tara found a small key", quote1="Tara found a small key", cue2="Into the well", idea2="the dog ran into the well", quote2="The dog ran into the well", cue3="In the drawer", idea3="her father came home", quote3="father came home at night")
    tries = [one, {**one, "cue2": "The accident"}, {**one, "cue3": "That night"}]; monkeypatch.setattr(sarvam, "as_json", lambda *a: tries.pop(0)); monkeypatch.setattr(sarvam, "are_stated", lambda ideas, text: [True] * len(ideas))
    assert [s["cue"] for s in make_book.stumps_for(text)] == ["In the drawer", "The accident", "That night"] and tries == []
    monkeypatch.setattr(sarvam, "as_json", lambda *a: one); assert make_book.stumps_for(text) is None
    monkeypatch.setattr(sarvam, "as_json", lambda *a: {**one, "cue2": "The accident", "cue3": "That night"}); monkeypatch.setattr(sarvam, "are_stated", lambda ideas, text: ["dog" not in i for i in ideas]); assert make_book.stumps_for(text) is None, "a fact the judge does not believe"

def test_leaves_in_hard_text():
    assert make_book.sentences("Mr. Holmes sat down. Dr. J. Watson stood.") == ["Mr. Holmes sat down.", "Dr. J. Watson stood."]
    ls = make_book.leaves("word " * 3000); assert all(len(make_book.words_of(l).split()) <= 330 and l["left"] and l["right"] for l in ls)       # a scan with no full stops
    assert make_book.leaf_size("வந்துகொண்டிருந்தார்கள் அவர்களுடைய " * 50) < 60 and 150 < make_book.leaf_size("The lamp burned low and she waited for him by the door. " * 50) <= 200
    assert make_book.names_in("Exactly. Then Hori ran. Exactly. Then Hori sat. Exactly so, said Hori.") == ["Hori"] and make_book.names_in("The white snow. Mrs. White ran. Mrs. White sat. Mrs. White slept.") == ["White"] and make_book.names_in("होरी", "hi-IN") == []


# ---------- any file into clean text ----------
def epub(chapters, extra={}):
    f = io.BytesIO()
    with zipfile.ZipFile(f, "w") as z:
        z.writestr("META-INF/container.xml", '<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/book.opf"/></rootfiles></container>')
        z.writestr("OEBPS/book.opf", '<package xmlns="http://www.idpf.org/2007/opf"><manifest>' + "".join(f'<item id="c{i}" href="c%20{i}.xhtml"/>' for i in range(len(chapters))) + "</manifest><spine>" + "".join(f'<itemref idref="c{i}"/>' for i in reversed(range(len(chapters)))) + "</spine></package>")
        for i, c in enumerate(chapters): z.writestr(f"OEBPS/c {i}.xhtml", f"<html><head><title>No</title></head><body>{c}</body></html>")
        for k, v in extra.items(): z.writestr(k, v)
    return f.getvalue()

def pdf(pages, password=""):
    """A real PDF with real text, made by hand so that the tests need no other library."""
    from pypdf import PdfReader, PdfWriter
    objects = ["<< /Type /Catalog /Pages 2 0 R >>", f"<< /Type /Pages /Count {len(pages)} /Kids [{' '.join(f'{4 + 2 * i} 0 R' for i in range(len(pages)))}] >>", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"]
    for i, lines in enumerate(pages):
        s = "BT /F1 11 Tf 14 TL 60 740 Td " + " ".join(f"({l}) Tj T*" for l in lines) + " ET"
        objects += [f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents {5 + 2 * i} 0 R >>", f"<< /Length {len(s)} >>\nstream\n{s}\nendstream"]
    out, at = "%PDF-1.4\n", []
    for n, o in enumerate(objects, 1): at.append(len(out)); out += f"{n} 0 obj\n{o}\nendobj\n"
    data = (out + f"xref\n0 {len(objects) + 1}\n0000000000 65535 f \n" + "".join(f"{x:010} 00000 n \n" for x in at) + f"trailer << /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{len(out)}\n%%EOF").encode()
    if not password: return data
    w, f = PdfWriter(), io.BytesIO(); [w.add_page(p) for p in PdfReader(io.BytesIO(data)).pages]; w.encrypt(password, algorithm="RC4-128"); w.write(f); return f.getvalue()

BODY = ["The lamp burned low and nobody in the house spoke for a very long while, be-", "cause the rain had come back and the road to the village was under the water", "again, as it was every year.", "Tara counted the doors once more and wrote the number down on the wall beside", "the others."]
NOVEL = [["THE LONG HOUSE", *BODY * 4, str(n)] for n in range(1, 26)]
PROSE = "The lamp burned low and she waited for him by the door. " * 120

def test_text_files():
    for data in (PROSE.encode(), PROSE.encode("utf-16"), (PROSE + "café").encode("cp1252"), PROSE.encode("utf-16-le")):
        text, pages = read_file.read_file("a.txt", data, "en-IN"); assert text.startswith("The lamp burned low") and pages == 6
    text, _ = read_file.read_file("a.txt", f"*** START OF THE PROJECT GUTENBERG EBOOK X ***\n\n{PROSE}\n\n*** END OF THE PROJECT GUTENBERG EBOOK X ***\n\nLicense".encode(), "en-IN"); assert "GUTENBERG" not in text and "License" not in text
    assert "वह गया।" in read_file.read_file("a.txt", ("वह गया। " * 500).encode(), "hi-IN")[0]

def test_epub():
    text, _ = read_file.read_file("a.epub", epub([f"<p>Second. {PROSE}</p><script>bad()</script>", f"<h1>One</h1><p>First. {PROSE}</p><p>Then <i>he</i> left.</p>", "<p>Cover</p>"]), "en-IN")
    assert text.index("First.") < text.index("Second.") and "Cover" not in text and "bad()" not in text and "\n\nThen he left." in text

def test_a_scanned_epub_starts_at_the_story():
    """The Internet Archive makes one file for each printed page, with its own notice first and a Kindle's footer under every page."""
    say = lambda n, k=30: " ".join(f"राजा ने वन में {n} दिन तक शेर की राह देखी।" for _ in range(k))
    pages = ["पंचतन्त्र राजपाल", "भूमिका " + say("दो") + " यह पुस्तक", "सबके लिए है। " + say("तीन") + " -आशा राव", "एक नगर था। " + say("चार") + " वह राजा से", "1. मित्र 2. ढोल 3. अक्ल 4. बन्दर 5. गधा", "सूची 6. कौवा 7. साँप 8. मेढक 9. ऊँट", "बोला और चला गया। " + say("पाँच"), "अन्त में सब घर आ गए।", "फिर नई कथा। " + say("छह")]
    notice = "<p>This book was produced in EPUB format by the Internet Archive.</p><p>The book pages were scanned and converted to EPUB format automatically. " + PROSE + "</p>"
    text, _ = read_file.read_file("a.epub", epub([*reversed([notice, *(f"<p>{p} [.०८थांंणा {n}4 {n} %</p>" for n, p in enumerate(pages, 1))])]), "en-IN")
    assert text.startswith("एक नगर था।") and "वह राजा से बोला और चला गया।" in text and "अन्त में सब घर आ गए।" in text      # a sentence runs over the page, and a short page counts
    assert not re.search(r"Archive|ढोल|कौवा|आशा राव|[%\[०-९0-9]", text) and max(len(p.split()) for p in text.split("\n\n")) < 90
    assert read_file.true_lang(PROSE[:600] + text, "en-IN") == "hi-IN" and read_file.true_lang(PROSE, "hi-IN") == "en-IN"

def test_a_preface_goes_only_when_we_know_where_it_ends():
    note = "<h1>Preface</h1><p>" + "I thank my friends for this book. " * 12 + "</p>"
    text, _ = read_file.read_file("a.epub", epub([f"<h1>One</h1><p>Prefaces are dull, she said. {PROSE}</p>", note, "<p>Copyright. All rights reserved. " + "No part may be copied. " * 12 + "</p>"]), "en-IN")
    assert text.startswith("One") and "Prefaces are dull" in text and "I thank" not in text and "reserved" not in text
    kept = ["Preface " + PROSE[:600], "The story. " + PROSE[:600]]; assert read_file._start(kept) == kept and read_file._start([kept[0] + " left. - Asha Rao", kept[1]]) == kept[1:]

def test_pdf_with_real_text():
    text, pages = read_file.read_file("a.pdf", pdf(NOVEL), "en-IN")
    assert pages == 25 and "because the rain" in text and "LONG HOUSE" not in text and not re.search(r"\d", text) and "again, as it was every year.\n\nTara counted" in text

def test_kind_sentences():
    def why(name, data, lang="en-IN"):
        with pytest.raises(read_file.CantRead) as e: read_file.read_file(name, data, lang)
        return str(e.value)
    assert why("a.pdf", pdf(NOVEL[:3], "secret")) == read_file.LOCKED and why("a.txt", b"Once.") == why("a.txt", b"") == read_file.SHORT
    assert why("a.pdf", b"not a pdf") == why("a.epub", b"not a zip") == read_file.BROKEN and why("a.docx", b"x") == read_file.KIND
    assert why("a.epub", epub([PROSE], {"META-INF/encryption.xml": '<CipherReference URI="OEBPS/c%200.xhtml"/>'})) == read_file.PROTECTED
    assert read_file.read_file("a.epub", epub([PROSE], {"META-INF/encryption.xml": '<CipherReference URI="OEBPS/a.otf"/>'}), "en-IN")          # only its fonts are locked
    assert why("a.txt", ("izsepan dh dgkuh " * 500).encode(), "hi-IN") == read_file.LETTERS

def test_hindi_pdfs_that_come_out_wrong_are_read_as_pictures():
    assert read_file.is_scrambled("सबसे  ादा प्रसन्न ह  हािमद। वह गरीब-सूरत लड़का, िजसका बाप") and not read_file.is_scrambled("सबसे ज्यादा प्रसन्न हैं हामिद। वह गरीब-सूरत लड़का, जिसका बाप गया।")
    assert not read_file.is_scrambled("கொண்டு வந்தான். తీసుకొని వచ్చాడు. ಕೊಂಡು ಬಂದನು. കൊണ്ടു വന്നു. কোথায় গেলো")
    assert read_file.true_lang(PROSE, "hi-IN") == "en-IN" and read_file.true_lang("वह चुप रहा।", "en-IN") == "hi-IN" and read_file.true_lang("वह चुप रहा।", "mr-IN") == "mr-IN"

def test_scans_and_photos(monkeypatch):
    monkeypatch.setattr(sarvam.time, "sleep", lambda s: None)
    from pypdf import PdfWriter
    w, f = PdfWriter(), io.BytesIO(); [w.add_blank_page(300, 400) for _ in range(45)]; w.write(f)
    got = list(read_file.read_parts([("scan.pdf", f.getvalue())], "hi-IN")); assert len(got) == len(calls("parse")) == 3 and got[0][0] == 45 and calls("parse")[0][1:] == ("hi-IN", "md")          # 20, 20 and 5 pages
    monkeypatch.setattr(sarvam, "scan", lambda name, data, lang: [f"# Page {name}\n\n**It** was {name}. ![x](y)"])
    (pages, text), = read_file.read_parts([(f"{n}.jpg", b"x") for n in "cab"], "en-IN"); assert pages == 3 and [m for m in re.findall(r"It was (\w)", text)] == list("cab") and "#" not in text and "![" not in text
    monkeypatch.setattr(sarvam, "READY", False)
    with pytest.raises(read_file.CantRead): list(read_file.read_parts([("a.jpg", b"x")], "en-IN"))


# ---------- a reader's own book ----------
@pytest.fixture
def ground(monkeypatch):
    routes.jobs.clear(); monkeypatch.setattr(routes, "GAP", 0); yield; routes.jobs.clear()

def add(data, name="My story.txt", title="", lang="en-IN", who="1.1.1.1", visitor=""):
    return web.post("/api/uploads", files={"files": (name, data)}, data={"title": title, "lang": lang, "visitor": visitor}, headers={"x-forwarded-for": who}).json()["id"]

def wait(job, until=("ready", "failed")):
    seen = []
    for _ in range(400):
        r = web.get(f"/api/uploads/{job}").json(); seen.append(r)
        if r["status"] in (*until, "failed"): return r, seen
        time.sleep(.03)
    raise AssertionError(f"still {r['status']}")

def test_a_real_upload(ground):
    job = add(pdf(NOVEL), "The long house.pdf"); assert job.startswith("my-")
    r, seen = wait(job); b = r["book"]
    assert set(r) == {"id", "status", "note", "pages_found", "leaves_ready", "leaves_total", "book"} and r["status"] == "ready" and r["pages_found"] == 25 and r["leaves_ready"] == r["leaves_total"] == len(b["pages"]) > 10
    assert b["id"] == job and b["title"] == "The long house" and b["more"] is False and [m for m in check_book.problems({**b, "author": "x", "checked": True}) if "words, aim" not in m] == []
    whole = " ".join(make_book.words_of(p) for p in b["pages"]).split(); assert whole == read_file.read_file("a.pdf", pdf(NOVEL), "en-IN")[0].split()          # nothing is lost or said twice between the first over and the rest
    assert all(s["book"]["more"] for s in seen if s["book"] and s["status"] == "preparing")
    web.delete(f"/api/uploads/{job}"); assert web.get(f"/api/uploads/{job}").status_code == 404

def test_the_first_over_does_not_wait_for_the_rest(ground, monkeypatch):
    hold = routes.threading.Event(); monkeypatch.setattr(routes, "pace", lambda: hold.wait(5))
    job = add(pdf(NOVEL)); r, _ = wait(job, ("preparing",))
    for _ in range(200):
        r = web.get(f"/api/uploads/{job}").json()
        if r["leaves_ready"] >= 5: break
        time.sleep(.02)
    assert r["leaves_ready"] == 5 and r["status"] == "preparing" and r["book"]["more"] and r["book"]["pages"][4]["stumps"]
    part = web.get(f"/api/uploads/{job}?have=4").json(); assert part["book"]["pages"] == r["book"]["pages"][4:] and {**part, "book": 0} == {**r, "book": 0}          # what the browser has is not sent again
    note = lambda **k: routes.jobs[add((PROSE * 2).encode(), **k)]["note"]
    assert note() == "" and note() == routes.YOURS          # two for each reader, in case the first was the wrong file
    assert note(visitor="anna") == note(visitor="ben") == "" and note(visitor="carla") == routes.BUSY          # all of them share one address
    hold.set(); assert wait(job)[0]["status"] == "ready"

def test_the_rest_of_a_big_pdf_is_read_slowly(monkeypatch):
    """Our server has a tenth of a processor. Reading a novel must not take it away from somebody who is talking to the umpire."""
    slept = []; monkeypatch.setattr(routes.time, "sleep", slept.append); clock = iter(range(0, 1000)); monkeypatch.setattr(routes.time, "monotonic", lambda: next(clock)); j = {}
    read = routes.gently(j, lambda i: f"page {i}"); assert [read(1), read(2)] == ["page 1", "page 2"] and slept == [], "the first over is read as fast as it can"
    j["batting"] = True; assert read(3) == "page 3" and slept == [3], "a page took a second, so four are left for the others, and never more than three"

def test_only_twenty_calls_a_minute(monkeypatch):
    slept = []; monkeypatch.setattr(routes, "next_turn", 0.0); monkeypatch.setattr(routes.time, "sleep", slept.append); monkeypatch.setattr(routes.time, "monotonic", lambda: 100.0)
    for _ in range(4): routes.pace()
    assert slept == [0, 3, 6, 9]

def test_uploads_that_fail(ground, monkeypatch):
    assert wait(add(b"Once."))[0]["note"] == read_file.SHORT and wait(add(b"x", "a.docx"))[0]["note"] == read_file.KIND
    monkeypatch.setattr(routes, "MOST_BYTES", 10); assert wait(add(PROSE.encode()))[0]["note"] == routes.TOO_BIG; monkeypatch.undo()
    def broken(*a): raise RuntimeError("Document AI is down")
    monkeypatch.setattr(read_file, "read_parts", broken); r = wait(add(PROSE.encode()))[0]; assert r["status"] == "failed" and r["note"] == routes.OURS and r["book"] is None

def test_when_the_rest_cannot_be_read_the_book_ends_early(ground, monkeypatch):
    def half(files, lang, gently): yield 200, "\n\n".join([PROSE] * 2); raise RuntimeError("Document AI is down")
    monkeypatch.setattr(read_file, "read_parts", half); r = wait(add(b"x"))[0]; assert r["status"] == "ready" and r["note"] == routes.PART and r["leaves_ready"] == r["leaves_total"] >= 8 and not r["book"]["more"]

def test_when_our_side_breaks_after_the_first_over_the_book_ends_early(ground, monkeypatch):
    real = make_book.make_pages
    def breaks(*a, **k):
        for n, page in enumerate(real(*a, **k), 1):
            yield page
            if n == 7: raise RuntimeError("something new")
    monkeypatch.setattr(make_book, "make_pages", breaks); r = wait(add(pdf(NOVEL)))[0]
    assert r["status"] == "ready" and r["note"] == routes.PART and r["leaves_ready"] == r["leaves_total"] == 7 and not r["book"]["more"] and "next" not in r["book"]["pages"][-1]

def test_a_textbook_may_go_on_and_the_language_box_can_be_wrong(ground):
    r = wait(add(("The sum of 24 + 36 = 60 and the value of x = 12 is given. " * 100).encode()))[0]; assert r["status"] == "ready" and r["note"] == read_file.TEXTBOOK
    assert wait(add(("वह घर गया और चुप रहा। " * 300).encode()))[0]["book"]["lang"] == "hi-IN"

def test_without_a_key_it_is_still_a_playable_book(ground, monkeypatch):
    monkeypatch.setattr(sarvam, "READY", False); fake.CALLS.clear(); r = wait(add(PROSE.encode()))[0]
    assert r["status"] == "ready" and "line" not in r["book"]["pages"][0] and fake.CALLS == []

def test_every_page_of_a_book_is_about_equally_full():
    """The letters are as big as the fullest pages allow, so one full pair of pages makes all the others look empty. Counted in lines, because talk is full of short ones."""
    for f in (ROOT / "shared/books").glob("*.json"):
        b = book(f.stem); wide = {"en": 44, "hi": 46, "bn": 48, "mr": 45, "ta": 36, "ml": 33, "te": 34}[b["lang"][:2]]
        full = [sum(-(-len(t) // wide) for t in p["left"] + p["right"]) for p in b["pages"]][1:-1]      # the first one shares its page with the title, and the last one ends where the story ends
        assert min(full) >= .7 * max(full), (f.stem, full)
        said = [p["line"]["en"].split("! ", 1)[-1] for p in b["pages"] if p.get("line")]; assert len(said) == len(set(said)), f"{f.stem}: he says the same thing twice"
