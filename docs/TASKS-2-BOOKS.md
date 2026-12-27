# Person 2, Books: what is left

**You make sure every word is worth reading.** Your part is built: any file becomes a playable book. What's left needs people who read, and one new thing at the end: a card that readers send to their friends.

Read [HANDOVER.md](../HANDOVER.md) first. Your files, your formats and your traps are still in [4-BOOKS.md](4-BOOKS.md).

## Done so far

- PDF, EPUB, text, scans and photos all become books. Locked, empty, too big and shop-protected files get a kind sentence.
- A PDF of 284 pages opened after 11 seconds, and more leaves kept arriving while reading. The plan allowed 20.
- An uploaded book is still on the shelf when the reader comes back.
- Seven books are on the shelf, in six languages. *Idgah* and *Kabuliwala* are made, and wait for a reader.
- The wait shows the roller, the first over card by card, and what has really happened.

## Start your AI with this

```
Read CLAUDE.md, then HANDOVER.md, docs/TASKS-2-BOOKS.md, docs/4-BOOKS.md and shared/API.md.
I am Person 2. Edit only the files I own.
Work through docs/TASKS-2-BOOKS.md in order, one task at a time. Start with task 1.
Before each task, tell me in three lines what you will do, and which parts I must do by hand.
After each task, run python start.py test, look at the pictures yourself, and tell me what to check.
Never mark a book as checked. Only a person who has read it may do that.
```

---

## 1. Two strangers finish *2:17*. 27th

Every judge plays this story, so it's the most important text we have.

1. Read `shared/books/super-over.json` aloud, every line. Does each commentary line fit its page? Is the twist fair, and fun to get wrong? Are the three stumps what you'd really remember?
2. Give it to two people who don't know the story. Say nothing. Afterwards ask what happened, and what they'd like to know next.
3. Fix the words, then run `python start.py -m books.check_book super-over`. If you changed a commentary line, person 1 has to record it again.

**Done when** both finish it without help and want to know what happens next.

## 2. *Idgah* on the shelf. 27th

The plan wanted a Hindi classic, and this is it. It has 22 leaves, four wicket balls and three twist questions. A person has to read every line first.

1. Read it inside the game, the way others will. Start the game, press F12, open **Console**, and paste:

   ```
   game.open("idgah").then(() => game.go("crease"))
   ```

2. For every leaf, check: is the Hindi typed correctly? Does the commentary line fit this page, and give nothing away? At a wicket ball, would you remember these three things? Does a cue ever contain its own answer?
3. Fix what's wrong in `shared/books/idgah.json`, and run `python start.py -m books.check_book idgah`.
4. Only then write `"checked": true` in that file.
5. Ask person 1 to run `python start.py -m voice.prepare`. It records 72 new lines for about Rs 9.

**Done when** somebody who loves this story has played it and has no complaints. If you know a Bangla reader, do the same with `kabuliwala`: 17 leaves, 56 lines, about Rs 9.

## 3. A native reader for each regional book. 27th and 28th

These five are already on the shelf. As far as we have written down, no native speaker has checked them.

| Book | Language | Leaves | Wicket balls |
|---|---|---|---|
| *Devdas* | Bangla | 12 | 2 |
| *Indulekha* | Malayalam | 13 | 2 |
| *Kanyasulkam* | Telugu | 9 | 1 |
| *Ponniyin Selvan* | Tamil | 23 | 4 |
| *Shyamchi Aai* | Marathi | 13 | 2 |

Ask each one the same questions as for *Idgah*, and to answer one wicket ball aloud in that language. If nobody can read a book by the 28th, set its `checked` to `false`. A wrong classic is worse than a missing one.

**Done when** each book on the shelf has a name next to it in our group: who read it, and when.

## 4. Real files on the live link. 27th

Our own test files work. Now take files that strangers would bring:

| File | This should happen |
|---|---|
| A novel as a PDF, about 200 pages | The first over within a minute |
| An EPUB | The same |
| A Hindi PDF | Clean Hindi text. Old fonts are the trap |
| Three photos of a printed page, taken with a phone in normal light | Readable text, in the right order |
| A scan | The first over opens, the rest follows |
| A PDF with a password | "This PDF is locked..." |
| A textbook | A warning, and then they may go on anyway |

**Done when** all seven work on the live link. If a file fails, add a small one of the same kind to `tests/test_books.py`. Keep real books out of the repo.

## 5. Would you let a judge upload anything? 28th

Upload a thriller, an essay and something in Hindi. Read two overs of each. Are the stumps things you'd remember? Does a cue give its answer away? Does a line tell something that comes later? Tune `STUMPS` and `GOOGLY` in `books/make_book.py`.

**Done when** the answer is yes.

---

## Round 2, once the group has picked on the evening of the 27th

### 6. A card to share. Small

The card is already on the last page, with the name, the score and the wheel. What's missing is the button. For this, `app/screens/finish.js` is yours.

1. Make pictures of it first and let the group pick one. The look is in [design-decisions.md](design-decisions.md). "Pick the next book" stays the only filled button.
2. The card as a picture for WhatsApp: name, score, wheel, the book's title, and the address of our site.
3. On a phone, open the phone's own share menu with `navigator.share`. On a laptop, save a PNG.
4. Nothing goes to our server. The picture is made in the browser.

Two hints. Fonts don't load inside an SVG picture, so draw the words on the canvas yourself and only the wheel as a picture. And a name can be long: try one with 24 letters.

**Done when** the card arrives in WhatsApp from a real phone, and you'd be happy to post it.

### 7. If there is still time: your innings on radio. Medium

When a book is finished, a report of 20 seconds with the reader's real shots and the crowd. The format is in [shared/API.md](../shared/API.md), section 7, as `reel`. Person 1 owns the server side.

---

## Bring to the 28th

- [ ] *2:17* has been finished by two strangers
- [ ] *Idgah* is on the shelf, read by a person
- [ ] Every regional book has a reader's name, or is off the shelf
- [ ] Seven kinds of files work on the live link
- [ ] The card arrives in WhatsApp
- [ ] You have brought at least three outside players
