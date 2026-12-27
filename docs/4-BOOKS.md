# Person 2: Books

> **This was the plan for 25 and 26 December, and it's built.** What is left for you is in [TASKS-2-BOOKS.md](TASKS-2-BOOKS.md). The files you own and the traps below still count.

**You make any book playable.** A reader drops in a PDF, an EPUB, a text file or photos, and a minute later the same game starts from that book. You also look after the shelf: the stories a stranger meets first. About 10 hours with an AI.

Read sections 2, 6 and 8 of `docs/1-HANDOVER.md` first.

| You own | You never edit |
|---|---|
| `books/`, `shared/books/`, `app/screens/pitch.js`, `tests/test_books.py` | Everything else. If you need a change, ask its owner |

You use four functions from person 1's `voice/sarvam.py`: `ball()`, `as_json()`, `write()` and `scan()`. Call them, don't change them.

## Start your AI with this

```
Read CLAUDE.md, then docs/1-HANDOVER.md, docs/4-BOOKS.md, shared/API.md and docs/SARVAM.md.
I am Person 2. Edit only the files that docs/4-BOOKS.md says I own.
Work through the steps in docs/4-BOOKS.md in order, one at a time. Start with step 1.
Before each step, tell me in three lines what you will do. After each step, run python start.py test, look at the pictures yourself, and tell me what to check by hand.
Never change what the calls in books/routes.py return. Three other people build on those shapes.
```

## What already works

- `books/make_book.py`: text into leaves of about 200 words without ever cutting a sentence, then the ball, the prepared line, three stumps on every tenth page number, and a question for some googlies. `make_pages()` hands over one finished leaf at a time, so a reader can start early.
- `books/check_book.py`: finds mistakes in a book file.
- `books/routes.py`: the shelf. **Uploads are real since the 26th:** the first over opens after a few seconds, and the rest follows while they read.
- `app/screens/pitch.js`: a plain page that uploads, waits and starts the game. `game.follow()` collects the book and saves it in the browser, even after they start batting.
- Two stories: `super-over.json` (called *2:17*) and `band-haveli.json`.

---

## Step 1. Read our two stories. Tonight, 45 minutes

Every judge plays *2:17*, so this is the most important text we have.

1. Play it as if you had never seen it. Then open `shared/books/super-over.json` and read every line aloud.
2. Check: does each commentary line fit its page? Is the googly question fair, and fun to get wrong? Are the three stumps the things you'd really remember? Can you say each idea in your own words?
3. Fix the words. Then `python start.py -m books.check_book super-over`. Do the same for `band-haveli`.

**Done when** two people who don't know the story finish it and want to know what happens next.

## Step 2. Any file into clean text. 2.5 hours

Make `books/read_file.py` with one function: `read_file(name, data, lang)`, which returns the text and the number of pages. First collect eight test files: a novel as a PDF with real text, an EPUB, a Hindi PDF, a scan, three phone photos of one page each, a text file, a PDF with a password, and a textbook. Keep them out of the repo.

| File | How |
|---|---|
| `.txt`, `.md` | Try UTF-8, then UTF-16, then cp1252 |
| `.epub` | It's a zip. `META-INF/container.xml` names the .opf file, its `spine` gives the order of the chapters, and each chapter is HTML. Python's own `zipfile`, `xml.etree` and `html.parser` are enough. Skip parts with fewer than 50 words |
| `.pdf` with real text | `pypdf`, as in `make_book.read()` |
| `.pdf` that is a scan | `sarvam.scan()`, 20 pages at a time, already in `make_book.read()` |
| Photos | `sarvam.scan()` for each one, in the order they were chosen |

**The Hindi trap.** Many Hindi PDFs use old fonts, and the text comes out as nonsense such as "Ēेमचंद". For an Indian language, count the letters: if fewer than 60% are in that language's script, treat the file as a scan.

**Then clean it:** join words that were split with a hyphen at the end of a line. Join lines that belong to one paragraph, but keep real paragraphs apart. Drop lines that are only a number, and lines that repeat on many pages, because those are running titles.

**When a file can't be used, say so kindly.** Raise one error type of your own, with a sentence for the reader:

| Problem | What we say |
|---|---|
| A password | "This PDF is locked. Save a copy without the password and try again." |
| Less than about 1,000 words | "There isn't enough to read in here. We need at least five leaves, about 1,000 words." |
| Too big | "That's more than 25 MB. Try a smaller file, or one part of the book." |
| A book you bought, with copy protection | "This book is protected by its shop, so we can't open it." |
| Mostly numbers, formulas and tables | "This looks like a textbook. The game works best with stories and essays." Then let them go on anyway |

**Done when** all eight files give clean text or a kind sentence, with a check for each kind in `tests/test_books.py`.

## Step 3. Real uploads. 2.5 hours

Replace the stand-in in `books/routes.py`. **Keep the shapes exactly as they are** in `shared/API.md`, section 2.

1. `POST /api/uploads` saves the files in a temporary folder, starts a background thread, and answers with the id at once.
2. The thread reads the text (`reading`), cuts it into leaves, and then prepares them one by one with `make_pages()` (`preparing`). Add each finished leaf to the job, so the status always shows the book so far, with `"more": true` until the last one.
3. **The first five leaves as fast as you can.** Read the first 20 pages of the file, prepare the first over from those, and only then read the rest. The live server is about ten times slower than your laptop.
4. **After the first over, no more than 20 calls a minute to 105B,** because the account has 60 for everybody, and people are playing.
5. One leaf that fails must not stop the book. Try it once more. Then use the line for its runs from `lines.json` and the ball `length`. If the stumps can't be made, leave them out: the game treats that page as bad light.
6. At most 300 leaves, 25 MB, three books being prepared at the same time, and one per visitor. If it's busy, the `note` says so.
7. Delete the files as soon as the text is out, and the job when the browser has collected it or after a day.
8. If our side fails, the `note` says: "Our side failed, not your file. Please try again in a minute."

**Done when** a real 200-page PDF opens after its first over in under 20 seconds on your laptop, you can read on while the rest arrives, and it's still on the shelf after you close the browser.

## Step 4. The page where you wait. 2 hours

Make `app/screens/pitch.js` look like `docs/screens/09-pitch.png`. The exact sizes are in `docs/screens/09-pitch.html`.

1. **Before:** a big place to drop files, or click to choose. Name of the book, filled in from the file name. Its language. The sentence about books you're allowed to use.
2. **While it's being prepared:** two groundsmen push the roller. `art.roller(done)` draws them, with `done` from 0 to 1. Move them smoothly between two answers, and turn `[data-wheel]`. Next to it, what has really happened so far: "Found 212 pages. That's 54 overs, or five minutes a day for eight weeks."
3. **The first over:** five cards that appear one by one as leaves arrive, with 2, 4, 6, 1 and W, and the kind of ball.
4. **"Your first over is ready", and a red button: Start batting.** They don't have to wait for the rest.
5. **When it fails:** the sentence from the `note`, and the form is back, still filled in.

**Done when** waiting for your own book is fun to watch, and nobody asks "is it stuck?"

## Step 5. Is the result any good? 1 hour

1. Upload three very different books: a thriller, an essay and something in Hindi. Read two overs of each.
2. Are the stumps things you'd remember? Does a cue ever give its answer away? Does a line tell you something that comes later?
3. Tune `STUMPS` and `GOOGLY` in `make_book.py`. Names help Saaras hear them, but `names_in()` only finds names in English text. For other languages, ask 105B for them with `as_json()`.

**Done when** you'd let a judge upload anything.

## Step 6. The first book in Hindi. 1.5 hours

A Hindi classic on the shelf shows what Sarvam is for. Start with Premchand's *Idgah*.

1. Find the original Hindi text, from *Mansarovar*, part 1. Take only the story, not a website's notes or a modern retelling.
2. `python start.py -m books.make_book idgah.txt --title "Idgah" --author "Munshi Premchand" --lang hi-IN --leaves 0`
3. **Read every line of the result yourself.** Fix the commentary, the stumps and the balls. Set `about` and `"cover": "tongs"`.
4. `python start.py -m books.check_book idgah`, then set `"checked": true`. Add `"idgah"` to `FIRST` in `books/routes.py`.

**Done when** someone who loves this story has played it and has no complaints.

---

## Before 9 PM on the 26th

- [ ] *2:17* has been read by two people outside the team
- [ ] A PDF, an EPUB, a text file, a scan and a photo all work on the live link
- [ ] The first over of a normal PDF is ready in under 20 seconds on a laptop, and under a minute on the live link
- [ ] A locked file and an empty file get a kind sentence
- [ ] The wait looks like the picture
- [ ] *Idgah* is on the shelf

## Traps

- **The automatic play-through uses your page.** It fills in the file and `name="title"`, presses the red button inside `data-form`, and waits for `data-start`. Keep those names.
- **Render's free plan is small:** a tenth of a processor and 512 MB of memory. Read files piece by piece, and prepare at most three books at once.
- **Document AI is a queue.** A scan of 200 pages can take minutes. Send the first 20 pages first, and let people start on those.
- **Hindi sentences end with `।`.** `sentences()` knows this. Your cleaning must not remove it.
- **Books from Project Gutenberg** have long texts before and after the story. Cut both.
- Never put a book on the shelf that is still in copyright, or one that nobody has read to the end.

## If you finish early

More books, one at a time, each read by a person: *The Tell-Tale Heart* (cover `heart`), *The Monkey's Paw* (`paw`) and *The Speckled Band* (`snake`). Their covers are already drawn. All three are free on gutenberg.org.
