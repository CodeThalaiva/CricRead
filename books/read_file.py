"""Any file into clean text: PDF, EPUB, text, scans and photos. OWNER: person 2.
read_file() gives the whole text. read_parts() gives it 20 pages at a time, so that the first over doesn't wait for the last page."""
import io, math, posixpath, re, unicodedata, zipfile
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from typing import Callable, Iterator
from urllib.parse import unquote
from xml.etree import ElementTree
from voice import sarvam

class CantRead(Exception):
    """This file can't become a book. The message is a sentence for the reader."""

LOCKED = "This PDF is locked. Save a copy without the password and try again."
SHORT = "There isn't enough to read in here. We need at least five leaves, about 1,000 words."
PROTECTED = "This book is protected by its shop, so we can't open it."
BROKEN = "We couldn't open this file. It may be damaged. Try another copy of the book."
KIND = "We can read PDFs, EPUBs, text files and photos. Save your book as one of those and try again."
LETTERS = "We can't make out the letters in this file. Try a PDF or photos of the pages."
NO_EYES = "We can't read scans or photos right now. Try a PDF, EPUB or text file with real text in it."
TEXTBOOK = "This looks like a textbook. The game works best with stories and essays."

PHOTOS = (".png", ".jpg", ".jpeg", ".webp")
AT_ONCE = 20                                              # Document AI takes 20 pages at a time
SCRIPTS = {"hi-IN": "\u0900-\u097f", "bn-IN": "\u0980-\u09ff", "pa-IN": "\u0a00-\u0a7f", "gu-IN": "\u0a80-\u0aff", "od-IN": "\u0b00-\u0b7f", "ta-IN": "\u0b80-\u0bff",
           "te-IN": "\u0c00-\u0c7f", "kn-IN": "\u0c80-\u0cff", "ml-IN": "\u0d00-\u0d7f", "mr-IN": "\u0900-\u097f"}
ENDS = re.compile(r"[.!?।॥…:][\"”’')\]]*$")


# ---------- which language is it really? ----------
def share(text: str, lang: str) -> float:
    """How much of the text is in this language's own script, from 0 to 1."""
    seen = re.findall(r"[^\W\d_]|[\u0900-\u0d7f]", text)
    return len(re.findall(f"[{SCRIPTS[lang]}]", text)) / len(seen) if seen else 0

def is_scrambled(text: str) -> bool:
    """Many Hindi PDFs give the right letters in the wrong order, like "हािमद" for "हामिद". No real word starts with a vowel sign or has two in a row."""
    words = [w for w in unicodedata.normalize("NFC", text).split() if re.search("[\u0900-\u0d7f]", w)]
    signs = lambda w: "".join("v" if unicodedata.category(c) in ("Mc", "Mn") and "VOWEL SIGN" in unicodedata.name(c, "") else "-" for c in w)
    return sum(s[0] == "v" or "vv" in s for s in map(signs, words)) > .02 * len(words)

def is_english(text: str) -> bool:
    words = re.findall(r"[a-z]+", text.lower())
    return bool(words) and sum(w in ("the", "and", "of", "to", "a", "in", "was", "is", "he", "she", "it") for w in words) > .1 * len(words)

def true_lang(text: str, chosen: str) -> str:
    """People forget to change the language box, so the letters decide when they clearly disagree with it."""
    if chosen in SCRIPTS and share(text, chosen) >= .6:
        return chosen
    return next((lang for lang in SCRIPTS if share(text, lang) >= .6), "en-IN" if is_english(text) else chosen)      # English last: a Hindi book may have one English page

def is_textbook(text: str) -> bool:
    words = text.split()
    return sum(bool(re.search(r"[\d=+×÷∑√<>|]", w)) for w in words) > .12 * len(words)


# ---------- cleaning ----------
def _title(line: str) -> str:
    """A running title looks the same on every page once its page number is gone. A sentence is never one."""
    return "" if len(line) > 80 or re.search(r"[.!?।”\"]$", line) else re.sub(r"[\W\d_]+", "", line.lower())

def clean(pages: list[str], titles: Counter, by_line: bool = True) -> str:
    """Drops page numbers and running titles, and joins the lines of one paragraph. titles remembers the running titles between calls.
    by_line is for PDFs and scans, where an empty line is often only the end of a printed page."""
    pages = [[" ".join(l.replace("\u00ad", "").split()) for l in re.sub("[\ufb00-\ufb04]", lambda m: {"\ufb00": "ff", "\ufb01": "fi", "\ufb02": "fl", "\ufb03": "ffi", "\ufb04": "ffl"}[m[0]], p.replace("\0", "")).splitlines()] for p in pages]
    if by_line:
        edge = lambda p: [i for i, l in enumerate(p) if l][:2] + [i for i, l in enumerate(p) if l][-2:]
        for p in pages:
            titles.update({_title(p[i]) for i in edge(p)} - {""})
        for p in pages:
            for i in edge(p):
                if titles[_title(p[i])] >= 3:
                    p[i] = ""
    lines = [l for p in pages for l in [*p, ""] if not re.fullmatch(r"\W*(?:page\s*)?\d{1,4}\W*(?:of\s*\d+)?", l, flags=re.I)]
    long = sorted(len(l) for l in lines if l)
    width = long[int(len(long) * .8)] if long else 0
    out, para = [], ""
    def close():
        nonlocal para
        if para: out.append(para)
        para = ""
    for l in lines:
        if not l:
            if not by_line or ENDS.search(para) or len(para) < width * .6:
                close()
            continue
        if ENDS.search(para) and l[0] in "“‘\"":
            close()                                       # somebody new starts to speak
        if re.search(r"[A-Za-z]-$", para) and l[0].islower():
            para = para[:-1] + l                          # a word that was split at the end of a line
        else:
            para = f"{para} {l}".strip()
        if len(l) > 200 or (len(l) < width * .8 and ENDS.search(l)):
            close()                                       # one long line is a whole paragraph, and a short last line ends one
    close()
    return "\n\n".join(out)

def join(a: str, b: str) -> str:
    """Two parts of a book. A paragraph may run over from one to the next."""
    return a + ("" if not a or not b else "\n\n" if ENDS.search(a) else " ") + b

def gutenberg(text: str) -> str:
    """Project Gutenberg puts long notes before and after the story."""
    text = re.sub(r"\A.*?\*\*\* ?START OF (?:THE|THIS) PROJECT GUTENBERG[^\n]*?\*\*\*", "", text, flags=re.S | re.I)
    return re.sub(r"\*\*\* ?END OF (?:THE|THIS) PROJECT GUTENBERG.*\Z", "", text, flags=re.S | re.I)

def plain(md: str) -> str:
    """Markdown without its signs. Tables and pictures go."""
    md = re.sub(r"!\[[^\]]*\]\([^)]*\)|^\s*\|.*$|^\s*(?:[-*_]\s*){3,}$|<[^>\n]+>", "", md, flags=re.M)
    return re.sub(r"^\s*(?:#{1,6}|>)\s+|\*\*|__|(?<!\w)[*_]|[*_](?!\w)", "", re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", md), flags=re.M)


# ---------- one function for each kind of file. Each yields (pages in the file, clean text) ----------
def _text(data: bytes) -> str:
    if data[:2] in (b"\xff\xfe", b"\xfe\xff"):
        return data.decode("utf-16", "replace")
    try:
        text = data.decode("utf-8-sig")
        if "\0" not in text:
            return text
    except UnicodeDecodeError:
        pass
    if data[:2000].count(0) > len(data[:2000]) / 5:      # almost any bytes "are" UTF-16, so ask for a sign of it first
        return data.decode("utf-16-le" if data[1:2000:2].count(0) > data[0:2000:2].count(0) else "utf-16-be", "replace")
    return data.decode("cp1252", "replace")

def _pages(text: str) -> int:
    return math.ceil(len(text.split()) / 250)             # these files have no pages, so count them as a printed book would

class _Html(HTMLParser):
    BLOCKS = {"p", "div", "h1", "h2", "h3", "h4", "h5", "h6", "li", "blockquote", "section", "tr", "hr", "br"}
    QUIET = {"head", "style", "script", "table", "svg", "nav"}
    def __init__(self):
        super().__init__(); self.out, self.quiet = [], 0
    def handle_starttag(self, tag, attrs):
        self.quiet += tag in self.QUIET
        if tag in self.BLOCKS: self.out.append("\n\n")
    def handle_startendtag(self, tag, attrs):
        if tag in self.BLOCKS: self.out.append("\n\n")
    def handle_endtag(self, tag):
        self.quiet = max(0, self.quiet - (tag in self.QUIET))
        if tag in self.BLOCKS: self.out.append("\n\n")
    def handle_data(self, data):
        if not self.quiet: self.out.append(re.sub(r"\s+", " ", data))

def _epub(data: bytes) -> str:
    try:
        z = zipfile.ZipFile(io.BytesIO(data))
        names = set(z.namelist())
        locks = z.read("META-INF/encryption.xml").decode("utf-8", "replace") if "META-INF/encryption.xml" in names else ""
        if "META-INF/rights.xml" in names or re.search(r"URI=\"[^\"]+\.x?html?\"", locks):      # some free books only lock their fonts, and that's fine
            raise CantRead(PROTECTED)
        opf = next(e.get("full-path") for e in ElementTree.fromstring(z.read("META-INF/container.xml")).iter() if e.tag.endswith("rootfile"))
        root = ElementTree.fromstring(z.read(opf))
        items = {e.get("id"): e for e in root.iter() if e.tag.endswith("}item")}
        chapters, size, printed = [], 0, False
        for ref in (e for e in root.iter() if e.tag.endswith("}itemref") and e.get("linear") != "no"):
            item = items.get(ref.get("idref"))
            if item is None or "nav" in (item.get("properties") or ""):
                continue
            name = posixpath.normpath(posixpath.join(posixpath.dirname(opf), unquote(item.get("href"))))
            if name not in names:
                continue
            size += z.getinfo(name).file_size
            if size > 50_000_000:                         # a tiny zip can hold gigabytes
                raise CantRead(BROKEN)
            page = _Html(); page.feed(z.read(name).decode("utf-8", "replace")); page.close()
            text = "".join(page.out)
            if ARCHIVE.search(text):                      # their own page about the scan, not the book
                printed = printed or "scanned" in text
                continue
            chapters.append(text)
    except (zipfile.BadZipFile, ElementTree.ParseError, KeyError, StopIteration, RuntimeError, NotImplementedError, zipfile.zlib.error) as e:
        raise CantRead(BROKEN) from e
    if printed:
        return _printed(chapters)
    chapters = [c for c in chapters if len(c.split()) >= 50]      # covers, title pages and dedications
    whole = sum(len(c.split()) for c in chapters)
    while len(chapters) > 1 and (_is_front(chapters[0]) or PREFACE.match(chapters[0].strip().split("\n")[0] + " ")) and len(chapters[0].split()) < whole * .1:
        chapters.pop(0)
    return "\n\n".join(chapters)

# ---------- what comes before the story ----------
ARCHIVE = re.compile(r"\A\W*This book (?:was produced in EPUB format|(?:is |was )?made available) by the\s+Internet Archive", re.I)
PREFACE = re.compile(r"\A\W*(?:preface|foreword|acknowledge?ments?|dedication|about the author|(?:translator|publisher|editor)['’]?s['’]? note|भूमिका|प्रस्तावना|आमुख|प्राक्कथन|दो शब्द|प्रकाशकीय"
                     r"|ভূমিকা|ਭੂਮਿਕਾ|પ્રસ્તાવના|ଭୂମିକା|முன்னுரை|ముందుమాట|ಮುನ್ನುಡಿ|ആമുഖം)(?=[\s:.–—-]|\Z)", re.I)
SIGNED = re.compile(r"[.!?।॥][\"”’')\]]*\s*[-–—]+\s*[^\W\d]\S*(?:\s+\S+){0,4}\s*\Z")      # "... in this book. - Asha Rao"
FOOT = re.compile(r"(?:\s+\S*[\d\[\]%]\S*)+(?:\s+\S{1,3})?\s*\Z")      # "Location 585 5%" under a photographed Kindle page, however badly it was read

def _is_front(page: str) -> bool:
    """A cover, a copyright page or a list of chapters. Nobody wants to bat on those."""
    return len(page.split()) < 50 or bool(re.search(r"\bISBN\b|all rights reserved|\A\W*(?:table of )?contents\b|\A\W*(?:विषय[- ]?सूची|अनुक्रम)", page, flags=re.I))

def _is_list(page: str) -> bool:
    """The numbered names of the chapters, also when the list runs over to the next page."""
    many = len(re.findall(r"(?<!\S)\d{1,2}\.\s", page))
    return many >= 4 and many > .08 * len(page.split())

def _start(pages: list[str]) -> list[str]:
    """Printed pages from where the story starts. A preface goes only when its writer has signed it, because otherwise we can't tell where it ends."""
    head, out, i = pages[:20], [], 0
    while i < len(head):
        signed = next((k for k in range(i, min(i + 10, len(head))) if SIGNED.search(head[k])), None) if not out and PREFACE.match(head[i]) else None
        if signed is not None:
            i = signed
        elif not _is_list(head[i]) and (out or not _is_front(head[i])):
            out.append(head[i])
        i += 1
    return out + pages[20:]

def _printed(pages: list[str]) -> str:
    """An EPUB made from photos of a book: every file is one printed page, and often one single paragraph."""
    feet = [m for m in map(FOOT.search, pages) if m and "%" in m[0]]
    if len(feet) > len(pages) / 2:
        pages = [p[:m.start()] if (m := FOOT.search(p)) and "%" in m[0] else p for p in pages]
    pages, titles, text = _start(pages), Counter(), ""
    clean(pages, titles)                                  # only to learn the running titles
    for p in pages:
        p = clean([p], titles)
        text = text[:-1] + p if re.search(r"[A-Za-z]-\Z", text) and p[:1].islower() else join(text, p)
    out = []
    for para in text.split("\n\n"):                       # the scan has lost its paragraphs, and nobody can read a wall
        part = []
        for w in para.split():
            part.append(w)
            if len(part) >= 60 and len(w) > 3 and ENDS.search(w):
                out.append(" ".join(part)); part = []
        if part and len(part) < 15 and len(para.split()) > 60:
            out[-1] += " " + " ".join(part)
        elif part:
            out.append(" ".join(part))
    return "\n\n".join(out)

def _scan(name: str, data: bytes, lang: str) -> list[str]:
    if not sarvam.READY:
        raise CantRead(NO_EYES)
    return [plain(t) for t in sarvam.scan(name, data, lang)]

def _pdf(name: str, data: bytes, lang: str, gently: Callable = lambda f: f) -> Iterator[tuple[int, str]]:
    from pypdf import PdfReader, PdfWriter
    from pypdf.errors import DependencyError
    try:
        pdf = PdfReader(io.BytesIO(data))
        if pdf.is_encrypted and not pdf.decrypt(""):      # many PDFs are locked with an empty password, and open anyway
            raise CantRead(LOCKED)
        many = len(pdf.pages)
    except CantRead:
        raise
    except (DependencyError, NotImplementedError) as e:
        raise CantRead(LOCKED) from e
    except Exception as e:                                # pypdf has many ways to say that a file is broken
        raise CantRead(BROKEN) from e
    def words(i):
        try:
            return pdf.pages[i].extract_text() or ""
        except Exception:                                 # one bad page must not stop the book
            return ""
    words = gently(words)
    look = range(0, many, max(1, many // 10))             # ten pages from all over the book show whether it has real text
    some = "\n".join(words(i) for i in look)
    scanned = len(some.split()) < 30 * len(look) or is_scrambled(some) or (lang in SCRIPTS and not is_english(some) and true_lang(some, lang) == lang and share(some, lang) < .6)      # many Hindi PDFs use old fonts, and the text comes out as nonsense
    titles, front = Counter(), many > 10
    for at in range(0, many, AT_ONCE):
        upto = range(at, min(at + AT_ONCE, many))
        if scanned:
            part, file = PdfWriter(), io.BytesIO()
            for i in upto:
                part.add_page(pdf.pages[i])
            part.write(file)
            pages = _scan(f"{name}-{at + 1}.pdf", file.getvalue(), lang)
        else:
            pages = [words(i) for i in upto]
        if front:                                         # only before the story starts, and never past the first 20 pages
            pages, front = _start(pages), False
        yield many, clean(pages, titles)

def read_parts(files: list[tuple[str, bytes]], lang: str, gently: Callable = lambda f: f) -> Iterator[tuple[int, str]]:
    """(pages in all the files, clean text of the next part), again and again. Photos come in the order they were chosen. gently wraps the job of reading one PDF page."""
    photos = [f for f in files if f[0].lower().endswith(PHOTOS)]
    before, titles = 0, Counter()
    for name, data in [f for f in files if f not in photos]:
        kind = name.lower().rsplit(".", 1)[-1]
        if kind == "pdf":
            many = 0
            for many, text in _pdf(name[:-4], data, lang, gently):
                yield before + many + len(photos), text
        elif kind in ("txt", "md", "epub"):
            text = gutenberg(_epub(data) if kind == "epub" else plain(_text(data)) if kind == "md" else _text(data))
            text, many = clean([text], Counter(), by_line=kind != "epub" and not re.search(r"\S\s*\n\s*\n\s*\S", text)), _pages(text)
            if text and lang in SCRIPTS and share(text, lang) < .6 and true_lang(text, lang) == lang:
                raise CantRead(LETTERS)
            yield before + many + len(photos), text
        else:
            raise CantRead(KIND)
        before += many
    with ThreadPoolExecutor(4) as pool:
        for at in range(0, len(photos), 8):
            got = pool.map(lambda f: "\n".join(_scan(f[0], f[1], lang)), photos[at:at + 8])
            yield before + len(photos), clean(list(got), titles)

def read_file(name: str, data: bytes, lang: str) -> tuple[str, int]:
    """The whole text of one file, and how many pages it had."""
    text, pages = "", 0
    for pages, part in read_parts([(name, data)], lang):
        text = join(text, part)
    if len(text.split()) < 900:
        raise CantRead(SHORT)
    return text, pages
