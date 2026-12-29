# CricRead: the whole project in one file

> Written on 25 December 2026, evening. **This is the one file to trust.** It replaces every earlier plan, including `book-cricket-final-plan.md`, `book-cricket-context.md` and Naksha. Give it to any AI before it helps you. It contains everything that AI needs to know about what we're building, why, and how.

**What's inside**

1. The project in one minute
2. The rules of the game
3. One reader, from the first visit to the last page
4. Every screen
5. The third umpire
6. The wicket ball
7. The commentators
8. Bringing your own book
9. How it's built
10. What Sarvam does
11. Who builds what, and when
12. Round 2: what we can add after we combine
13. How it looks and how it talks
14. The hackathon
15. What is ready, what isn't, and what nobody knows yet
16. Decisions that are final
17. Words we use

---

## 1. The project in one minute

**CricRead: reading made interesting, using the theme of cricket.**

Book cricket is a game Indian students play at the back of the class. You open a textbook anywhere, and the last digit of the page number is your score. 2, 4 and 6 are runs, 8 counts as 1, and 0 means you're out. Nobody ever reads the book.

We keep the scoring and add one rule: **a page scores only after you've read it.** That turns a whole book into one cricket innings.

- **The problem.** People start books and quit them. Our own team lead stops between pages 20 and 30.
- **Who it's for.** Indian readers who know the classroom game, and who have a book they never finished.
- **What it is.** A website for laptops. You pick a book from our shelf or bring your own. You read the real, full text, silently, on two beautiful pages.
- **Why you don't quit.** Between two pages the stadium wakes up for four seconds and a Hindi commentator calls what just happened in the story. Every fifth page turn is a wicket ball that tests what you remember. And if you try to leave early, **the third umpire asks you why**. You answer aloud, in any Indian language. He understands you, answers in your language, and argues with you. You have to talk your way out.
- **Why Sarvam.** The game is voices, languages and judgement. Take Sarvam out and there is no commentator, no umpire and no game.

**Three things decide everything.** When you have to choose, choose what protects these, in this order:

1. The reading is silent, still and beautiful. It's at least 85% of the time people spend here.
2. The third umpire feels alive: fast, funny, and in your language.
3. A stranger who opens the link understands the game in 20 seconds, without help and without a microphone.

---

## 2. The rules of the game

All of this is already written and tested in `app/core/rules.js`. Nobody works out a score anywhere else.

**Pages.** One **leaf** is one turn of the page. It has two page numbers, an even one on the left and an odd one on the right, and about 200 words. That's about a minute of reading. (Our own two stories use shorter ones, 100 to 150 words.) The left page number decides the runs. **We number the pages ourselves,** two for every leaf, starting at 2. They aren't the page numbers printed in the book.

| Left page number ends in | You get |
|---|---|
| 2 | 2 runs |
| 4 | 4 runs, a four |
| 6 | 6 runs, a six |
| 8 | 1 run |
| 0 | A **wicket ball**. No runs, but you can get out |

So every ten page numbers are worth exactly **13 runs and one wicket ball**. That has consequences, and an AI often gets them wrong:

- Reading from page 2, you always reach **fifty on page 36** and a **hundred on page 76**, both with a six.
- 250 page numbers are worth 325 runs.
- Everyone who has read the same pages has the same runs. So two friends can't be compared by runs alone. Stumps decide it.
- "24 runs from 10 pages" can never happen.

| Rule | Exactly |
|---|---|
| **Runs come on the turn** | You score when you turn the page, not when you open it |
| **No run** | Turning faster than 65 milliseconds a word (about 900 words a minute) means you skipped. The first time, a small warning appears and the page doesn't turn. Turn again and it turns, with 0 runs |
| **Over** | Five leaves, or ten page numbers. About five minutes |
| **A day's play** | One over. After that, you can leave without being asked. You can also bat on for as long as you like |
| **Next ball** | One fixed sentence that warns you about the next leaf: a good length ball, a full toss, a yorker, a bouncer, a slower one or a googly. The sentences never change, so they can't spoil anything |
| **Googly** | Some leaves have a twist. Before you turn, you may guess between two answers |
| **Free hit** | You guessed the googly right. Your next wicket ball can't get you out |
| **Wicket ball** | On page numbers ending in 0. Three stumps, two must stand. Section 6 |
| **Umpire's call** | One stump that was very close stays up. At most one each time |
| **Review** | One a day. A second try at a wicket ball that would have got you out |
| **Out** | Your score goes to 0 and a new innings begins **on the next page**. You never lose your place |
| **Retired hurt** | You had a good reason to stop. Score and place are safe |
| **Retired out** | You walked off after two weak excuses. Your score goes to 0. Your place is safe |
| **DLS** | You're short of time. Today's play becomes two leaves, which is four page numbers. If you've already read that much, it's one more leaf |
| **Wrong book** | You don't like this book. It leaves your home page, and you pick another. No blame |
| **Bad light** | The internet or Sarvam failed. Nobody loses anything, and it never counts as a pass |
| **Nervous forties and nineties** | A fifty or a hundred is at most three turns away. The umpire uses it if you try to leave |

---

## 3. One reader, from the first visit to the last page

**Minute 0.** Asha opens the link. She sees a stand full of people, the title "CricRead", and one big button: **Try the demo**. It is the real game with one tiny story (`demo.js`, `shared/demo.json`, see `design-decisions.md`).

**The toss, 13 seconds.** A school notebook riffles open on a wooden desk. Page 46. A red pen circles the 6. **SIX!** It riffles again. Page 130. **OUT!** Then one line: "One new rule. A page scores only if you read it." She writes her name on the notebook's cover and picks a commentator. Any key skips to the name.

**The first book, 5 minutes.** It stands on the shelf. A complete mystery in five leaves, called *2:17*. Page 2 is two runs, page 4 is a four, page 6 is a six, page 8 is a single and asks you to guess a twist, and page 10 is a wicket ball. While she reads, it's dark and silent. Each time she turns, the crowd jumps up and the commentator shouts something about *this* page. At the end three stumps ask her what happened. She talks, two stay up. "Not out!"

**She picks a real book.** After six minutes she wants to stop. She presses **B**. The stadium goes dark. The third umpire asks: "Ruko. Kyun jaana hai?" She presses the microphone and says "kal padhungi yaar". He says: "Kal? Tara ka haath darwaze par hai. Ek panna. Bas ek!" She laughs, and reads one more page.

**End of the day.** After five leaves the bell rings. **Stumps!** She sees her wagon wheel, with one line on the ground for every page that scored.

**The next morning** (Round 2). The lines have faded. She faces the new ball: one question about yesterday. Right, and they're bright again.

**The last page.** Her whole wheel on a card with her name, ready for WhatsApp.

---

## 4. Every screen

Each screen is one file in `app/screens`. Each has a picture in `docs/screens`, and a file with the same number that lists the exact sizes and colours. The pictures are the target. Design for a **1440 by 900** laptop, and make sure nothing important is cut off at **1280 by 640**.

### 4.1 Home: the pavilion (`home.js`, person 4)

The first thing a judge sees. In this order: the stands, the title, one sentence, the main button **Try the demo**, the overnight score of a returning reader with **Resume innings**, the shelf of books, and the settings.

- The shelf shows a cover for every book, with its length in overs and minutes. Our books come first, then the reader's own. The last slot is always **Bring your own book**.
- Settings: commentator (Sports or Shayari), language of the commentary (11), and sound on or off. Under them, one small line: "Voices, ears and judgement by Sarvam."
- A new reader who picks any book goes through the toss first. A reader we know goes straight to the page.
- **Done when** a stranger clicks the red button within five seconds, and a returning reader is back on their page in one click.

### The guest's tour

**Play as guest** on the login page starts it for a new guest: how it works (`/welcome/?tour`, which plays by itself until someone touches it), the toss, the Super Over, and then the last page offers to save the innings to an account. **Try the demo** on home is the quick way in, and saves nothing. The offer is the main button once, after a guest's first finished book. After that it is a small link.

### 4.2 The toss (`toss.js`, already done)

The notebook, six, out, the new rule, the name. It doesn't touch the microphone: the browser asks for it the first time they press it. It takes the reader to the page.

### 4.3 The crease (`crease.js`, person 3)

**The most important screen. It has to be good enough to use without any cricket.**

- A real two-page spread. The left page number has its last digit circled in red. The text is Literata for English and Tiro Devanagari for Hindi, 21 pixels to start, lines of 55 to 65 letters.
- The whole leaf always fits. Nobody ever scrolls while reading.
- Top: name and score, the five balls of this over, and how far the next fifty is. Bottom: **B** I want to stop, the next ball, the paper and text size, and Turn the page. All of it is dim, and fades further after two seconds of reading.
- Three papers: day, evening and night. The site remembers the choice.
- **Total silence.** No sound, no movement, nothing over the text. The mouse pointer hides.
- Keys: right arrow or Space turns. Left arrow looks back, as often as you like, and never costs anything. B asks to leave. F is full screen. N is night. Plus and minus change the text size.
- Select any words and the **twelfth man** writes their meaning in the margin, in the reader's language, like a pencil note.
- On a googly, a small question with two answers sits at the bottom. You can ignore it.
- **Done when** someone reads for ten minutes and says nothing about the screen.

### 4.4 Between pages (`cheer.js`, person 3)

About four seconds. The leaf turns, the floodlights come up, the crowd jumps with cards that say 4 or 6, and the commentator says one line. Hindi is big, English is under it. The scoreboard ticks up. Then the lights go down by themselves. Any key skips it.

- The size of the celebration follows the runs. A single gets polite clapping, a four gets cheering, a six gets the whole stand and a flying ball, a fifty gets everything.
- The live line is asked for while the reader is still on the page, so nobody ever waits for it. If it isn't there in time, the prepared line plays. The reader can't tell.
- **Done when** people turn a page just to hear what he'll say.

### 4.5 The third umpire (`umpire.js`, person 1). See section 5.

### 4.6 The wicket ball (`wicket.js`, person 3). See section 6.

### 4.7 Stumps, the end of the day (`stumps.js`, person 4)

Left: the word **Stumps!**, the book and the day, the score, and the wagon wheel, with today's lines bright and labelled with their page numbers. Right, in Round 1: today's numbers in big type, and two buttons, **Good night** and **Bat on**. In Round 2 the right half becomes the presenter with a microphone.

### 4.8 Bring your own book (`pitch.js`, person 2). See section 8.

### 4.9 The next morning (`morning.js`, the new ball is built, last night's voice is Round 2)

Your wheel has faded. You hear your own voice from last night, with your guess about the story. Then the new ball: one question about yesterday, with the pages shut. Right, and the wheel is bright again.

### 4.10 The last page (`finish.js`, Round 2)

Works already in a simple form: the final score and the whole wheel. Round 2 adds a card to share, your innings as a 20-second radio report, a challenge for a friend, and the next book.

---

## 5. The third umpire

The heart of the project. He's a character: white hat, big moustache, one eyebrow up, a hand behind his ear. Dry, quick, and fond of you. He looks strict, and everyone knows he only wants you to stay.

**How it goes**

1. You press **B** before the day's play is done. All sound stops and the room goes dark. He asks "Ruko. Kyun jaana hai?" If a fifty or a hundred is within three turns, he opens with that instead.
2. **You press the microphone.** It never opens by itself, on any screen. (In the live talk with the Book Specialist one press starts the whole talk. It stays open until they press again, say goodbye, leave, or say nothing for twelve seconds.) Bars move with your voice, and it stops when you go quiet or press again. You can type instead, or press "I'd rather not say".
3. The sign says **Decision pending**. Your own words appear, with the language he heard and the English.
4. He decides, and answers **your exact words**, in **your language**.

| You say something like | Verdict (`verdict`) | What happens |
|---|---|---|
| "Kal padhunga", "I'm bored", no real reason | `not_out` | He repeats a word or two of your excuse, answers it with one thing from the story or your score, and asks for one page. The crowd chants "Ek panna aur!" |
| "Neend aa rahi hai", exam, food, train, battery | `retired_hurt` | He lets you go warmly. Score and place safe |
| "I only have five minutes" | `short_time` | DLS. Today's target is now four pages |
| "This book is boring" | `wrong_book` | Out, cheerfully. Next book please |
| Illness, death, danger, feeling very low | `serious` | **No joke, no crowd, no voice, no persuading.** One kind sentence and one button. This is checked first, and a small doubt is enough |

**He may ask twice. The third time, you walk.** After the first "not out", he listens again. After the second, there are two buttons: **Fine, one more page**, or **Walk off, lose 38 runs**. A site that never lets you go is one you'd close for good. You can go through all of it without saying a word.

**Who decides what.** Saaras hears. Prism gives a probability for each kind of reason, and for "serious" separately (0.35 is enough). Sarvam 105B writes the answer. Prism then checks that the answer doesn't give the story away and isn't hurtful. Bulbul speaks. If only the writing fails, a prepared line is used. If the hearing or the judging fails, it's bad light: you can carry on, or leave with your score safe.

**His rules.** At most 25 words. Only what the reader has already read. Tease the excuse, never the person. Never guilt, never threaten. Never show that you know whether the reader is a man or a woman.

**Languages.** He understands 22 Indian languages and English. He can speak 10 of them and English. If you speak one of the other 12, such as Urdu or Assamese, he understands you and answers in Hindi.

**Target:** his voice starts within five seconds of the moment you stop talking. While you wait, his moustache twitches and a drum rolls, so that it feels like suspense and not like loading.

---

## 6. The wicket ball

On every page number ending in 0. It's how we know you've read, and it must feel like a last over, not like an exam.

1. The lights drop to one floodlight. A heartbeat. Three stumps, each with a **cue** of two to four words, such as "The doors", "Behind the door" and "The voice".
2. The pages are shut. "Teen stump bachane hain. Kya kya hua?" You say what you remember, in any language, in one go and in any order.
3. The ball comes down. Each stump shows its answer, one after another, about a second apart.
4. Two or three standing: **Not out.** Fewer: a review if you have one, otherwise **Out**.

Each stump has a hidden **idea**: one short fact from the last five leaves, such as "there was an eleventh door". Prism says how sure it is that you said that idea in your own words. Only naming the topic isn't enough.

| How sure | The stump |
|---|---|
| 0.45 or more | **Safe.** It stands, with a green tick |
| 0.30 to 0.45 | **Umpire's call.** It wobbles, the crowd gasps, it stands. Only the closest one can be saved this way |
| Under 0.30 | **Gone.** It glows red and falls |

- With a review, you see which cues you missed, **not** the answers, and try once more.
- After the result, every stump shows its idea, so you leave knowing the story.
- With a free hit you can't get out.
- Speech is the main way, typing works just as well, and "I don't remember" is a button.
- If the judging fails, it's bad light: the ball doesn't count, and you play on.

---

## 7. The commentators

Two, and the reader picks one:

- **Sports.** A radio commentator in the last over of a close match. Fast, warm and excited.
- **Shayari.** Speaks in two short lines that rhyme. Playful, grand and a little ridiculous.

Both are our own characters. **We don't imitate any real commentator, and we don't use anyone's famous lines,** in the site or in our posts.

**When they speak:** only between pages, at a wicket ball, and at the end of the day. Never while you read.

**What they say:** at most 20 words, about four seconds. One real thing from the leaf you've just finished. Never a hint about the next one. Hindi the way people talk, with cricket words in English.

**Where the lines come from, in this order**

1. **Live:** 105B writes it while you're still reading the page. Prism checks it. Bulbul records it.
2. **Prepared with the book:** every leaf has one line in the book's file.
3. **Prepared for the moment:** `shared/lines.json` has lines for every event.

And if there's no voice from Bulbul, a prepared line that is already recorded takes its place, or the words are only shown. The browser's own voice never speaks. The show always goes on.

**Languages.** Hindi first, then English. In the other nine, our prepared lines are translated by Mayura, and live lines are written in that language directly.

---

## 8. Bringing your own book

You drop in a PDF, an EPUB, a text file or photos of pages. Two groundsmen roll the pitch while we prepare it. **You start batting as soon as the first over is ready.** The rest is made while you read.

1. **Take out the text.** A PDF with real text, an EPUB and a text file are read directly. Scans and photos go to Document AI, 20 pages at a time.
2. **Clean it.** Drop page numbers and running titles, and join words and paragraphs that were broken at the end of a line.
3. **Split it into leaves** of about 200 words. No sentence is ever cut. This part exists: `books/make_book.py`.
4. **Prepare each leaf.** Prism picks the kind of ball. 105B writes the prepared line, three stumps for every page number ending in 0, and a question for some googlies.
5. **Hand it over.** The browser asks for the status every second and a half, and saves the book in its own storage. The server forgets it within a day.

| | |
|---|---|
| Works well with | Novels, stories, essays and biographies, in English or any of the languages Sarvam reads |
| Works badly with | Textbooks full of tables, formulas and diagrams. We say so before the upload |
| Limits | 25 MB, one book at a time, and the first 300 leaves (about 60,000 words) of a longer book |
| Target | Under 20 seconds to the first over when the file has real text in it |
| Privacy | Only you can see it. A guest's book lives in their browser. With an account it is saved there too, for every device, until they take it off the shelf or delete the account |
| Rights | The page says: upload only books you're allowed to use. The shelf has only our own stories and books that are out of copyright in India |

**The shelf.** Since 28 December *The Hound of the Baskervilles* and Premchand's *Godaan* stand first, *Band Haveli* stands last and *2:17* is off the shelf. The first plan was: *2:17* (the Super Over) and *Band Haveli* (two overs, and it begins at page 22 with 26 runs on the board, so that the fifty comes in one sitting). To add: Premchand's *Idgah* in Hindi first, then Poe's *The Tell-Tale Heart*, W. W. Jacobs's *The Monkey's Paw* and Conan Doyle's *The Speckled Band*. A person reads every line of a book before it goes on the shelf.

---

## 9. How it's built

Plain HTML, CSS and JavaScript in the browser, with no framework and no build step. Python with FastAPI on the server. An account is optional: a username, a password and a recovery code, with no email. On a laptop there is no database to set up. Everything a reader has read and scored lives in their own browser. For someone who is logged in, their settings, scores and pages are also saved to their account, and so are the books they added, so that another device carries on from there. Voice recordings are not. They can change the password, or delete the account and everything in it, on the login page. The server also keeps a small count of pages read, with no names.

```
Browser                                          Server (FastAPI)                     Sarvam
one file for each screen  ──  api.js  ────────▶  voice/routes.py ── voice/sarvam.py ──▶ Saaras, Prism, 105B, Bulbul, Mayura
rules.js, state.js        ◀──────────────────    books/routes.py ── books/make_book.py ─▶ Document AI, 105B, Prism
```

**The key idea that lets four people work at once:** every voice call carries everything it needs, so the server never looks up a book or a player. The voice half and the books half don't know about each other. And `app/core/fake.js` answers in the same shapes as the server, so nobody has to wait for anybody.

### The folders

```
start.py              one command that sets up, runs, tests and takes pictures
main.py               joins the two halves of the server and serves the site
CLAUDE.md             the rules every AI follows here
app/
  index.html          one page. The screens appear inside it
  core/               shared by everyone, finished: rules, state, api, fake, mic, sound, art, main, base.css, fonts.css
  screens/            home login innings toss pitch crease cheer umpire wicket stumps morning finish radio
  sounds/ fonts/ vendor/
voice/                routes.py (the calls), sarvam.py (every Sarvam call), prompts.py (every word we tell the models),
                      try_it.py (tests the key), prepare.py (records fixed lines early)
books/                routes.py (shelf and uploads), make_book.py (text to leaves), check_book.py (finds mistakes)
shared/               API.md (the contract), lines.json (prepared lines), books/ (one file for each book)
docs/                 this file, the setup, four work files, SARVAM.md, screens/ (the pictures)
tests/                checks, a stand-in for Sarvam, look.py (takes pictures), play.py (plays the whole game)
```

**One trap in the names.** "Stumps" means two things in cricket. `stumps.js` is the **end-of-day** screen. The three sticks are on the **wicket** screen, `wicket.js`, and they are judged by the call `/api/stumps`.

### What a screen looks like in code

```js
export default function cheer(el, game) {
  el.innerHTML = `<h1>${game.note.runs} runs</h1><button data-on>Read on</button>`;
  el.querySelector("[data-on]").onclick = () => game.go("crease");
  const t = setTimeout(() => game.go("crease"), 4200);
  return () => clearTimeout(t);        // tidy up when the reader leaves this screen
}
```

`game` has everything: `game.book`, `game.inn` (the innings), `game.leaf` (the page on screen), `game.play("turn")` (the only way to change a score), `game.go("wicket")`, `game.line("safe")`, `game.say(line)`, `game.api`, `game.mic`, `game.sound`, `game.art`. The full list is in `shared/API.md`.

### What a book looks like

```json
{ "id": "band-haveli", "checked": true, "title": "Band Haveli", "author": "...", "lang": "en-IN", "about": "...", "cover": "door",
  "start": {"page": 22, "runs": 26}, "so_far": "...", "names": ["Tara", "Baba"],
  "pages": [
    { "page": 26, "left": ["paragraph", "paragraph"], "right": ["paragraph"],
      "line": {"show": "Chhakka! Gyarahva darwaza!", "speak": "छक्का! ग्यारहवाँ दरवाज़ा!", "en": "Six! An eleventh door!"},
      "next": {"ball": "bouncer"} },
    { "page": 30, "left": ["..."], "right": ["..."],
      "stumps": [{"cue": "The doors", "idea": "there was an eleventh door"}, {"cue": "...", "idea": "..."}, {"cue": "...", "idea": "..."}],
      "next": {"ball": "slower"} } ] }
```

### The calls

| Call | Does |
|---|---|
| `POST /api/umpire` | Hears or reads an excuse, decides, and answers with a voice |
| `POST /api/stumps` | Hears or reads what you remember, and judges three stumps |
| `POST /api/line` | Writes, checks and records one live line of commentary |
| `POST /api/say` | Records a prepared line |
| `POST /api/meaning` | Explains words in the reader's language |
| `GET /api/books`, `GET /api/books/<id>` | The shelf, and one book |
| `POST`, `GET` and `DELETE /api/uploads` | Your own book |
| `GET /api/health`, `POST /api/log`, `GET /api/stats` | Is it awake, how people play, and does the cricket help |

`shared/API.md` has the exact fields.

---

## 10. What Sarvam does

| Role in the game | Model | Target for one call |
|---|---|---|
| **The stump mic.** Hears every spoken answer, three ways at once: their own words, Roman letters and English | Saaras, `saaras:v4` | 1.5 s |
| **The judge.** Sorts excuses, checks three stumps in one call, checks every live line, picks the kind of ball | Prism, `sarvam-prism` | 0.5 s |
| **The scriptwriter.** The umpire's answers and the live commentary | `sarvam-105b-conversations` | 1 s |
| **Every voice.** Two commentators, the umpire, later the presenter | Bulbul, `bulbul:v4-flash` | 1 s |
| **The twelfth man.** Explains words, and translates prepared lines | Mayura, `mayura:v1` | 1 s |
| **The ground staff.** Reads scans, writes stumps and googlies | Document AI and `sarvam-105b` | in the background |

That's six products used for a real reason, seven with language identification for typed answers.

- **Cost, estimated and not measured:** about Rs 0.25 for a leaf with live commentary, Rs 0.3 for each answer to the umpire, and Rs 3 to prepare a 250-leaf book. The code stops buying new voices after about Rs 120 in one day.
- **The tightest limit** is 60 calls a minute to 105B, for the whole account. Preparing uploads must stay under 20 a minute, so that players never wait.
- **Only two people need the key:** person 1 and person 2. It's never in the repo, never in the browser, and never in a group chat.

The exact calls are in `docs/SARVAM.md`.

---

## 11. Who builds what, and when

The work is cut into slices that don't touch. Each file has one owner, and each person can finish without waiting for the others.

| Person | Builds | Their file | Size |
|---|---|---|---|
| **1. Voice** | The umpire from microphone to answer, both commentators, the judging, the live link | `3-VOICE.md` | Full |
| **2. Books** | Any file into a playable book, the upload page, the shelf | `4-BOOKS.md` | Full |
| **3. Match** | The reading page, the four seconds between pages, the wicket ball | `5-MATCH.md` | Full |
| **4. Home** | The home page and the end-of-day page. Looks only: no server, no key, no microphone | `6-HOME.md` | Small, for a beginner with Claude |

Give person 1 to whoever is most at home with APIs, person 3 to whoever cares most about how things feel, and person 2 to whoever is patient with messy text.

| When (IST) | What |
|---|---|
| **25 Dec, tonight** | One person does the setup and pushes (`2-SETUP.md`). Everyone pulls, plays the Super Over and starts. Person 1 tries the real key **before midnight**, because everything rests on it |
| **26 Dec, until 9 PM** | **Round 1.** Small pushes all day. At 2 PM, ten minutes together: everyone shows their screen running from `main` |
| **26 Dec, 9 to 11 PM** | **Combine.** The list below. This is the first version we could submit |
| **27 Dec** | Ten people outside the team play it. Pick from Round 2, by what they got stuck on |
| **28 Dec, until 6 PM** | Round 2 ends. Then film the video |
| **29 Dec** | Polish only. **No new features after 2 PM.** Submit by 8 PM |

### Combining: the list for 26 December

Everyone pushes. One person pulls, runs `python start.py test`, and puts it on the live link. Then all four play it on their own laptops, with the real key:

1. A new reader gets from the link to the first cheer in under 90 seconds, without help.
2. The commentator says something true about the page, in both styles.
3. The umpire hears a spoken excuse in Hindi, English and one more language, and answers in that language.
4. "Papa hospital mein hain" gets no joke.
5. Three spoken stumps in Hindi about an English story are judged fairly. Try one good answer, one vague one and one wrong one.
6. A 200-page PDF opens after its first over, and is still there after you close the browser.
7. Ten minutes of reading at 1440 by 900 and at 1280 by 640: no scrolling, no sound, nothing jumps.
8. Turn off the Wi-Fi in front of the umpire. It says bad light, and no runs are lost.
9. Refuse the microphone. Everything still works by typing.
10. Close the tab in the middle of a page, come back, and carry on from the same page and score.

Write what's wrong in one shared list, with a name next to each line. Fix that list before anything in Round 2.

---

## 12. Round 2: what we can add after we combine

Don't start any of this in Round 1. On the 27th, look at the list, look at what ten players did, and give each thing to one person. Small is about two hours with an AI, medium is half a day.

| Idea | What it is | Size | Touches |
|---|---|---|---|
| **More books** | Idgah in Hindi, then three or four classics. Hindi books show off Sarvam best | Medium | `shared/books/` |
| **The next morning** | The faded wheel and the new ball: one question that makes it bright again. This is why people come back | Medium | `morning.js`, `/api/new_ball` |
| **The presenter** | At stumps, up to three spoken questions. The last is always "What do you think happens next?" Your guess is kept in your own voice, in your browser, and played back the next morning | Medium | `stumps.js` right half, `/api/presenter` |
| **A card to share** | Your wheel, your name and your score as a picture for WhatsApp | Small | `finish.js` |
| **Chase a friend** | A link: "Rahul made 51. That's 36 pages." Same runs? The one with more stumps wins | Medium | a link with numbers in it, `home.js`, `crease.js` |
| **Your innings on radio** | When you finish a book: a 20-second report with your real shots and the crowd | Medium | `finish.js`, `/api/reel` |
| **Chief Selector** | Say what you feel like reading, in any language. Prism picks a book and Bulbul tells you why | Medium | `home.js`, `/api/selector` |
| **Drinks break** | Press D, once an over. For 15 seconds: one true fact about your innings, the next ball, and help with a hard line | Small | `crease.js` |
| **Powerplay** | On the first three leaves of a book, hard words are lightly underlined and the commentator is extra kind | Small | `crease.js`, `prompts.py` |
| **Nightwatchman** | See off the new ball and he covers one day you miss | Small | `rules.js`, `morning.js` |
| **A stadium of Sarvam voices** | The chant and the shouts are recorded with an open-source stand-in voice. Record them again with thirty Bulbul voices in ten languages, and mix them | Small | `app/sounds/` |
| **Phone layout** | One page at a time. Only if testers ask for it | Medium | every screen |

**If time runs short,** cut from the bottom. **Never cut** the reading page, the voice umpire, the Super Over or the upload.

An honest guess: four people finish Round 1 and about half of this list. So the order matters more than the length.

---

## 13. How it looks and how it talks

**The look** changed on 26 December, and it's locked. It's called Big words: a pale green ground, everything drawn with one dark line, white paper, a red ball, and words as big as the drawing. The rules are in `docs/design-decisions.md`, and the colours have names in `app/core/base.css`. The pictures in `docs/screens` still show the look before that.

| | |
|---|---|
| Ground and grass | `#E3EDE7`, `#CFE0D6` |
| Paper, books, the pitch | `#FFFFFF` |
| Words and the pen line | `#0F2A1E`, the quiet line `#86A494`, small text `#4A6156` |
| Green: the main button, links, what is safe | `#0E5A3A` |
| Red: the ball, the score, the digit that counts, a wicket | `#C8162C` |
| Big words and everything else | Geist, and Anek for Indian scripts |
| The book itself | Literata, and Tiro Devanagari Hindi |

One filled green button on a screen, for the main thing to do. Where this file says "the red button", it's that green one. In the code its class is still called `red`.

**The words**

- Hindi in Roman letters is big, with the English meaning under it. Someone who knows no Hindi can play.
- Short, plain sentences. No em dashes. A button says what it does: "Start batting", not "Continue".
- Errors say what happened and what to do next. Never "Something went wrong".
- On screen he's the third umpire, never "our AI". One small line on the home page says whose work it is: "Voices, ears and judgement by Sarvam."
- Be open about the microphone. The toss says when we listen, that Sarvam does the understanding, and that we don't keep recordings. Keep that true.

---

## 14. The hackathon

**Sarvam Year-End Hackathon**, online, 25 to 29 December 2026, **Read More Books** track. It closes at 12 AM IST on 30 December, so the 29th is the last full day. These rules were on the hackathon page on 25 December at about 3 PM. Look again before you submit.

- **Judges' review is 90%.** They open the link by themselves. Five questions, each scored 0 to 10: does it work, is Sarvam at its heart, is it useful, is it original, is it polished.
- **The public leaderboard is 10%.** Points for each Sarvam product used (10 for each of the first three, then 5), a live link (10), a video (10), a README (5), the feedback form (10), Indian languages (2 each, up to 10), working every day (5 a day, 15 more for all of them), and posts (4 each, up to 5 a day, tagging @SarvamAI and @SarvamForDevs with #SarvamYearEndHackathon).
- Reviews took about three hours, and none happen between midnight and 8 AM. So don't submit at the last minute.
- Registration has closed. **Check tonight that all four emails are on the leaderboard.**

**What the judge sees in two minutes:** the red button, six, out, the rule, one dark silent page, a roar with a line about that page, then B, and an umpire who argues in their own language. Build that path first and polish it most.

**The jobs that aren't code.** Put a name next to each one tonight.

| Job | When | A good person for it |
|---|---|---|
| One honest post a day about what we built, with the tags above | Every day | Person 4 |
| Ten testers on the 27th, thirty by the 28th. Watch them, don't help them | 27 and 28 Dec | Everyone brings some |
| The video: 90 seconds, the real site, real voices. Quit in Hindi, then in Tamil, then with a good reason. No slides | 28 Dec, evening | Person 4 |
| The feedback form about Sarvam: what was good, what broke, with examples | 28 Dec | Person 1 |
| README with the live link and the video, and the submission itself | 29 Dec, by 8 PM | Whoever did the setup |

---

## 15. What is ready, what isn't, and what nobody knows yet

As of 27 December. The same in more detail, with what is left for each person: `HANDOVER.md`.

**Ready, and played from start to end in a real browser with the real Sarvam:** every screen, typed and spoken answers, the live lines, the next morning, and the seven books on the shelf. Uploads are real too: PDF, EPUB, text, scans and photos. Every screen also fits a phone. `python start.py test` checks the whole game without a key.

**How fast it is, measured on a laptop in India:** the umpire and the stumps answer in 1 to 2.5 seconds. An uploaded book opens after 4 to 6 seconds, a scan or photos after 10 to 17, and the rest of the pages follow within about two minutes.

**Not on the shelf yet:** *Idgah* and *Kabuliwala*. Somebody has to read every line first, and then set `checked` to `true`.

**Not started:** everything in section 12, except more books, the next morning and phone sizes.

**Nobody knows yet**

- Whether it understands real people with real microphones. So far it has only heard sentences spoken by Bulbul.
- How it feels on a real phone. We only tried phone sizes in Chrome on a laptop, and never an iPhone.
- Whether photos of a real printed book work as well as our own test pages.
- Whether the voices we picked by name sound right.
- Whether 0.45 and 0.30 are also the right numbers for a stump when people speak. They are measured on 120 typed answers.
- How the live link holds up when several people play at once.
- The Hindi rhymes and the regional books need a native speaker's ear.

---

## 16. Decisions that are final

Please don't suggest these again. We've been through them.

1. **People read silently.** Nobody has to read aloud to move forward.
2. **The full text, always.** No summaries and no shortened versions.
3. **No chatbot beside the book.** The umpire speaks when you leave, the presenter at stumps. That's all. The Book Specialist and Selection Day (28 Dec) are on the shelf page, before a book is open, and never beside a page.
4. **No points besides runs.** No coins, levels, badges or streak counters. No betting.
5. **Nobody needs an account.** A guest plays with a name only. An account is optional (changed on 27 December).
6. **Laptop first.**
7. **Our own characters.** No real players, teams, leagues or commentators, and nobody's famous lines.
8. **You can always leave.** He asks twice.
9. **A wrong answer never costs your place in the book.** Only your score.
10. **The next page is never spoiled,** by the commentator, the umpire, a cue or the next ball.

---

## 17. Words we use

| Word | Means |
|---|---|
| Leaf | One turn of the page: two page numbers, about 200 words |
| Page number | The even number on the left. It decides the runs |
| Over | Five leaves |
| A day's play | One over, or two leaves after DLS |
| Innings | One reader's score in one book. Getting out starts a new one in the same book |
| Crease | The reading screen |
| Cheer | The four seconds between two pages |
| Wicket ball | The memory check on page numbers ending in 0 |
| Stump, cue, idea | One of three things to remember, the hint we show, and the fact we listen for |
| Stumps! | The end of the day |
| Wagon wheel | A cricket ground with one line for every scoring page |
| Box | The commentator's style: `sports` or `shayari` |
| Live line, prepared line | Written just now about this page, or written earlier |
| Stand-in | A fake that answers in the right shape: `fake.js` in the browser, `fake_sarvam.py` for the server |
| The strip | The black bar at the bottom with `?dev`. It opens any screen alone |
