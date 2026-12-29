# The contract

Everything the browser and the server say to each other, and the shape of every shared file. Four people build against this at the same time. **To change something here, tell the other three first, then change this file and the code in the same commit.** Adding a new field that others can ignore is always fine.

`app/core/api.js` is the only file in the browser that calls the server, and it already has a function for every call below. With no Sarvam key, or with `?fake` in the address, `app/core/fake.js` answers in the same shapes.

## 1. Calls that go to Sarvam

All are `POST /api/<name>` with a form. The form has one field, `data`, which is JSON, and sometimes `audio`, a recording of up to 15 seconds. `game.ctx()` fills in most of `data` for you.

### What `data` can hold

| Field | Type | What it is |
|---|---|---|
| `name` | text | What the commentator calls the reader. The server keeps letters and spaces, 16 at most |
| `runs` | number | The score |
| `page` | number | The left page number of the leaf they're on |
| `lang` | text | The commentary language, such as `hi-IN`. One of the 11 in `/api/health` |
| `box` | text | The commentator: `sports` or `shayari` |
| `read` | text | **Only text the reader has finished.** The model may use nothing else |
| `names` | list | Names from the book, so that Saaras spells them right |
| `text` | text | A typed answer, 300 letters at most. Send this or `audio` |

### The calls

| Call | In the browser | Also send | Comes back |
|---|---|---|---|
| `line` | `api.line(ctx)` | `hit`: 1, 2, 4 or 6. `read`: the leaf it is about. `before`: what they said last, 300 letters at most, so that they don't say it again (`game.aired`) | `show`, `speak`, `en`, `lang`, `audio`, `mood`, and `reply`: what his friend answers, a line of its own with its own voice, or null |
| `live` | `api.moment(ctx)`, usually through `game.live(key, more)` | A line for one moment that nobody has heard before. `key`: `why`, `wicket` (with `cues`, the three stumps), `start`, `morning`, `safe` and `held` (with `text`, what they remembered), `stumps_day` and `finish` (with `today` and `read`), `reel_open` or `reel_close`. `title`: the book | `show`, `speak`, `en`, `lang`, `audio`. With `why` also `now`: one more sentence about the page. Send it to `umpire` |
| `say` | `api.say(ctx)`, usually through `game.say(line)` | `line`: `{show, speak, en}`, and its `key` from lines.json if it has one. The key decides whose voice it is. `free: true`: only a voice that is recorded already, so it costs nothing and needs no key | `show`, `speak`, `en`, `lang`, `audio` |
| `hear` | `api.hear(ctx, audio)` | `names`. Only writes down the recording, so that the reader can check it before sending. Nothing is judged or kept | `heard`, `heard_en`, `lang`, `lang_name` |
| `umpire` | `api.umpire(ctx, audio)` | `text` or `audio`. If the text came from `hear` and was not changed, also `said_en` and `said_lang` from it. `round`: 1 or 2. `before`: what they said in round 1. `keep`: true when they picked `lang` on his page themselves. Then he answers in it, and otherwise in the language they used. `near`: `{mark, turns, runs}` or null. `now`: from `live`, if it was there. `read`: `game.finished()` | see below |
| `stumps` | `api.stumps(ctx, audio)` | `stumps`: three of `{cue, idea}` | see below |
| `call` | `api.call(ctx)` | `read`: the last three finished pages, never the next one. Sarvam looks for a question that they raise and don't answer, in any book. Somebody from the story phones, before the book opens again after the umpire. `caller`: the `call` of the last leaf that has one, if the book was added. A 503 means: use a prepared line, `call` in lines.json | `who`, `line` |
| `presenter` | `api.presenter(ctx, audio)` | The talk after the day's play. `round`: 0 for his first question, then 1, 2 and 3 with what they answered. `read`: today's finished pages, the last 6,000 letters. `text` or `audio` from round 1 on | `heard`, `heard_en`, `lang`, `lang_name`, `verdict` and `line`: his next question, or good night after round 3. The third question is always "What do you think happens next?" When `verdict` is `serious` there is no `line`: show `presenter_serious` and nothing else |
| `meaning` | `api.meaning(ctx)` | `read`: the words to explain, 1,000 letters at most. For an English book and an English reader also `explain: true` and `text`, the words around them | `text` |

- `show` is what we print (Hindi in Roman letters), `speak` is what the voice reads (Hindi in its own script), `en` is the English meaning.
- `audio` is an MP3 in base64. It can be missing. Then the line is only shown, and `sound.say(line)` waits as long as somebody needs to read it. The browser's own voice never speaks: one robot spoils the whole stadium.
- `line`, `live` and `call` answer `{"none": "why"}` when what Sarvam wrote wasn't good enough. `api.js` turns that into a rejected promise. Then use the line that came with the page, or a prepared one. `game.either(...)` does that by itself.

**`umpire` returns**

```json
{ "heard": "kal padhunga, yaar", "heard_en": "I'll read tomorrow, man", "lang": "hi-IN", "lang_name": "Hindi",
  "verdict": "not_out", "sure": 0.93,
  "line": { "show": "Kal? Tara ka haath darwaze par hai. Ek panna. Bas ek!", "speak": "...", "en": "...", "lang": "hi-IN", "audio": "..." } }
```

`verdict` is `not_out`, `retired_hurt`, `short_time`, `wrong_book` or `serious`. After `serious` there is also `help`: true when they may want to die or to hurt themselves. Then the page shows a helpline (`core/care.js`), and never "you can go". The Specialist, the presenter, `rank` and `heard` of the show send the same two. With `retired_hurt` the line can also have `bye`: a few words for the button that closes the book, such as "Off to study". `line` is missing when the live line failed, and **always** missing with `serious`. Then use `game.line(...)`.

**`stumps` returns** `heard`, `heard_en`, `lang`, `lang_name`, and `stumps`: the same three, in the same order, each with `p` (how sure the judge is, 0 to 1) and `call`: `safe`, `call` (umpire's call) or `gone`.

### When it goes wrong

Any error code, or no answer in time, means **bad light**. It is never a pass and never a wicket. Nobody loses anything.

| Code | Meaning |
|---|---|
| 422 | Something was missing, or nothing was heard. The reason is in `detail` |
| 429 | More than 300 calls in ten minutes from one address |
| 500 | Sarvam failed |

## 2. Calls about books

| Call | In the browser | Comes back |
|---|---|---|
| `GET /api/books` | `api.books()` | The shelf: a list of `{id, title, author, lang, about, cover, leaves, overs, minutes}` |
| `GET /api/books/<id>` | `api.book(id)` | One whole book, as in section 4. For ids that start with `my-`, `api.book` reads the browser's own store instead |
| `POST /api/uploads` | `api.upload(files, title, lang)` | `{id}`. The id starts with `my-`. `visitor` is optional: the browser's own number, so that people who share one address don't wait for each other |
| `GET /api/uploads/<id>` | `api.uploadStatus(id, have)`, usually through `game.follow(id, tell)` | The status, below. With `?have=12`, `book.pages` leaves out the first 12. 404 when the server no longer has it |
| `DELETE /api/uploads/<id>` | `api.forgetUpload(id)` | `{ok}`. `game.follow` calls it when the book has arrived |

**Upload status**

```json
{ "id": "my-3f2a91c07b1e", "status": "preparing", "note": "", "pages_found": 212, "leaves_ready": 7, "leaves_total": 270, "book": { } }
```

- `status` is `reading` (taking out the text), `preparing` (making leaves), `ready` or `failed`.
- `note` is a sentence for the reader. When `status` is `failed`, it says what went wrong and what to do.
- `pages_found` is how many pages the file had. `leaves_total` is 0 until we know.
- `book` is the book so far, or null. It has `"more": true` until the last leaf has been made. A reader can start as soon as five leaves are ready.

## 3. Other calls

| Call | What it does |
|---|---|
| `GET /api/health` | `{ok, speaks, hears}`. `ok` is true when there is a key. `speaks` is the 11 commentary languages, `hears` is the 23 the umpire understands. Render and our keep-awake ping use this address |
| `POST /api/log` | `api.log(event, page)`. `event` is `page` (finished one), `ask` (tried to quit) or `leave`. No names, no text |
| `POST /api/new_ball` | `api.newBall(ctx, audio)`, the next morning. Same form as `stumps`. Send `stumps`: one `{cue, idea}` from `game.rules.newBall(inn, book)`, and `text` or `audio`. Comes back: `heard`, `heard_en`, `lang`, `lang_name`, `held` (true or false) |
| `GET /api/words?lang=ta-IN` | `{words}`: every line of `shared/words.json` in this language. Sarvam 105B translates a line when somebody first needs it, and again when its English has changed. So to add a line, write it there in English (`en`), and if you like in Hinglish (`hinglish`) and with a `note` for the translator. A line that could not be translated is left out, and the page shows the English. Only the umpire's page uses it so far, through `app/core/words.js` |
| `GET /api/stats` | Shown at `/results/`. Pages read per person with the cricket and without it (`?quiet`), and how many people read on after trying to quit |

**Accounts.** Nobody needs one to play. `api.user` is the username, or null for a guest. Screens never call these: they use `game.account`, from `app/core/account.js`. These calls take JSON, not a form. The login is a cookie that the page can't read. In `accounts.py`, tested in `tests/test_accounts.py`.

| Call | What it does |
|---|---|
| `POST /api/account/register` | Send `{username, password}`. Comes back: `{username, code}`. `code` is the recovery code, and it is shown only this once |
| `POST /api/account/login` | Send `{username, password}`. Comes back: `{username}` |
| `POST /api/account/recover` | Send `{username, code, password}` with the new password. Comes back: `{username, code}` with a new code. Every other device is logged out |
| `POST /api/account/logout` | `{username: null}` |
| `POST /api/account/password` | Send `{password, new}`. Comes back: `{ok}`. Every other device is logged out, and the recovery code stays the same |
| `POST /api/account/delete` | Send `{password}`. Deletes the account, its save, its books and its logins for good. Comes back: `{username: null}` |
| `GET /api/account/me` | `{username}`, null for a guest |
| `GET /api/account/save` | `{version, data}`. `data` is the whole `game.state`, or null when nothing has been saved |
| `PUT /api/account/save` | Send `{version, data}` with the version you last saw. Comes back: `{version}`. 409 means another device has saved since: get it, join the two, send again |
| `GET /api/account/leaders?runs=26` | `api.leaders(runs)`, the leaderboard. `{top, readers, you}`. `top`: the first eight, `{key, name, runs, books, rank, you}`. The name is the one from the toss, and never an email or a username. `you`: `{on, name, runs, rank, next: {name, more}}`, or null. For a guest who sends their own `runs`, `on` is false and `rank` is where they would be. The server counts the runs again from every page in the save |
| `GET /api/account/books` | `{ids}`: the books this reader added |
| `GET`, `PUT` and `DELETE /api/account/books/<id>` | One of them: the whole book, as in section 4. `PUT` takes 4 MB at most, and 20 books for each account |

When it goes wrong, `detail` is a sentence for the reader: 400 (a name or password we can't take), 401 (they don't match, or the login has run out), 403 (the password they typed again is wrong), 409 (the name is taken), 413 (more than an account can hold), 429 (too many tries) or 503 (the database is down, and the game carries on). Accounts are kept in the Postgres at `DATABASE_URL`, or in the file `accounts.db` on a laptop.

**How saving works.** The copy in the browser always comes first, so reading never waits. About a second after `game.save()`, `account.js` sends it to the account. What another device saved comes in only on the home and login pages, or when the reader comes back to an open tab. If two devices both changed the same innings, the one that has gone further wins, and finished innings are always added together. Logging out deletes the account's copy from the browser. A book they added goes to the account once it is complete, and each of their other devices fetches it. Voice guesses, and a book that is too big or still arriving, are on one device only, so logging out warns first and then deletes them. `game.state.gone` lists the books they took off the shelf, so that no other device brings one back.

What a guest played moves into a new account, or joins an account they already have, when they leave the box ticked. Where the two differ, the account's own settings win, and the innings that has gone further. `game.go("login", { save: true })` opens the page that way.

`game.state.finished` holds every innings that has ended, by its id: the innings itself with `book, title, author, leaves` and `at`. `save()` fills it, so no screen has to. To remove a reader's own book, call `game.forget(id)`.

## 4. A book: `shared/books/<id>.json`

```json
{ "id": "band-haveli", "checked": true, "title": "Band Haveli", "author": "...", "lang": "en-IN",
  "about": "One line for the shelf", "cover": "door",
  "start": { "page": 22, "runs": 26 }, "so_far": "What happened before the first page, or empty",
  "names": ["Tara", "Baba"],
  "pages": [ { "page": 22, "left": ["paragraph", "paragraph"], "right": ["paragraph"],
      "line": { "show": "...", "speak": "...", "en": "...", "reply": { "show": "...", "speak": "...", "en": "..." } },
      "next": { "ball": "googly", "ask": "Who is behind the door?", "options": ["Her father", "Nobody"], "right": 1 } } ] }
```

| Field | Rule |
|---|---|
| `id` | The same as the file name: small letters, numbers and hyphens |
| `checked` | `true` only after a person has read every line. The shelf shows only checked books |
| `cover` | A drawing in `COVERS` in `app/core/art.js`: `door`, `phone`, `tongs`, `heart`, `paw`, `snake` or `plain` |
| `start` | The first page number and the runs already on the board. Most books start at page 2 with 0 |
| `names` | Up to 50 |
| `pages[]` | One leaf each: `page` is the left page number, always even and going up by two. `left` and `right` are lists of paragraphs, together up to 2,000 letters, and about the same amount on every leaf. On a laptop the reading page treats both as one text and fills them to the last line, so only the end of a leaf has to be the end of a sentence |
| `on` | The sides that start in the middle of a paragraph: `["left", "right"]`, one of them, or missing |
| `line` | The prepared commentary for this leaf: what happened, without the shout. `reply`, what his friend says to that, is not on every leaf. Not on pages ending in 0, and missing in an uploaded book when Sarvam had no good one |
| `stumps` | Only on pages ending in 0. Exactly three `{cue, idea}` about the last five leaves. The cue must not give the idea away |
| `next.ball` | `length`, `full_toss`, `yorker`, `bouncer`, `slower` or `googly`. Not on the last leaf |
| `next.ask` | On some googlies: one question, two `options`, and `right` (0 or 1) |
| `call` | On most leaves of an added book: who phones when the reader wants to leave after it. `{who, roman, role, moment, hook, mood}`, decided by Sarvam from this leaf and the two before it. `hook` is a question that they leave open. The sentence itself is written live |
| `more` | Only on an uploaded book that is still being prepared |
| `new_ball` | Not used. The answers are on the last page of the book, so the morning asks about a finished stump instead |

Check every book with `python start.py -m books.check_book <id>`.

## 5. Prepared lines: `shared/lines.json`

`balls` has the warning for each kind of ball. `say` has a list of lines for each moment, for `sports` and sometimes for `shayari`. Each line is `{show, speak, en}` and may have holes: `{n}` name, `{r}` runs, `{p}` page, `{mark}` fifty or hundred, `{turns}` page turns to it. You may reword a line or add more. Never rename a key. Every list needs a few lines without a hole: those are recorded, so they are there at once when Sarvam is slow or there is no key.

- The caller: `c1 c2 c4 c6 c50 c100` are his short calls while the leaf turns. `over over_out` open the talk after five pages. `r1 r2 r4 r6 fifty hundred milestone fast wicket again pardon safe call out review free_hit bad_light held missed start chant`
- His friend: `near waah bravo friend_safe friend_call friend_free_hit friend_review friend_out friend_held friend_missed`
- The umpire: `hold why why_near not_out_1 not_out_2 retired_hurt short_time wrong_book walk`
- The phone: `call`, when nobody from the story can phone (app/screens/call.js)
- The others: `toss_six toss_out rule` (the toss), `presenter_first presenter_second presenter_next presenter_bye` (the presenter), `morning`, `stumps_day finish reel_open reel_close` (the host of the night)
- Never spoken: `serious presenter_serious`

Who that is in each language is in `LANGS` in `voice/sarvam.py`, and which key belongs to whom is in `WHOSE` in `voice/routes.py`.

## 6. The `game` object, which every screen gets

| | |
|---|---|
| `game.go("cheer", note)` | Moves to another screen. The next screen finds `note` in `game.note`. The browser's Back then returns to the screen before. With `{ instead: true }` in the note it skips the one they are leaving |
| The menu | `core/menu.js` puts it into the `<header>` of every main page by itself. A screen needs no menu, logo or "Back to the shelf" of its own |
| `game.play("turn", {fast})` | **The only way to change a score.** Returns `what` happened. Others: `game.play("guess", page, 0 or 1)`, `game.play("wicket", calls)`, `game.play("useReview")`, `game.play("badLight")`, `game.play("leave", how)`, `game.play("shortDay")` |
| `game.open(id)` | Opens a book and its innings. Then `game.go("crease")` |
| `game.book`, `game.inn`, `game.leaf` | The open book, this reader's innings, and the leaf on screen |
| `game.state` | `name, lang, box, paper, size, mute`. After changing one, call `game.save()` |
| `game.ctx()` | The fields every Sarvam call needs |
| `game.finished()` | The text of the last leaf they have finished |
| `game.line(key, more, sure)` | A prepared line, filled in. All of them are heard before one comes again. `sure`: only one that is recorded already |
| `game.live(key, more)` | Asks Sarvam for a new line for this moment. A promise of it, or of null. Ask early |
| `game.either(soon, ms, key, more)` | The live line if it is there in time, or else a prepared one that is recorded already |
| `game.ready(line)` | Gets the voice now, so that it can start at once later |
| `game.say(line, put, seat)` | Speaks it. `put(line)` runs if the words changed because of the language. `seat`: 0 is the caller, .3 is his friend, a little to the right |
| `game.follow(id, tell)` | Collects an uploaded book until it's complete |
| `game.sound.play("roar")` | `bat page key roar cheer clap groan chant thud crash heart dhol bell` |
| `game.sound.ground(0.3)` | The far away murmur of a full ground, under the voices, until the next hush. Only between pages |
| `game.sound.hush(0.5)` | Fades everything out. The router does this by itself before the crease |
| `game.mic.listen({onLevel})` | Records until they stop talking, and returns the audio. Call it only when they press the microphone, never by itself. Throws if there is no microphone |
| `game.mic.open({onStart, onPause, onResume, onNobody})` | Only for the live talk with the Book Specialist. The microphone stays open, so that they can stop to think and go on, and interrupt him. `core/ear.js` decides what is a word, a pause or a noise |
| `game.rules.near(inn, book)` | `{mark, turns, runs, left, at}` when a fifty or hundred is within three turns, or null |
| `game.art` | Every drawing: `crowd chantCrowd umpire presenter paper wheel stumps roller cover mic bars arrow dots radio sun ball wave`, and `art.esc(text)` for anything a reader or a file typed |
| `game.gsap()` | Loads the animation library |

What `game.play` returns:

| Call | `what` |
|---|---|
| `turn` | `{kind: "runs", page, runs, fast, score, mark, guess, last, dayDone}`, or `{kind: "wicket_ball", page}`, which means ask the stumps first. `mark` is 50 or 100 when they just reached it, or 0. `guess` is `right`, `wrong` or empty |
| `wicket` | `{kind, page, calls, standing, close, score, last, dayDone}`. `kind` is `safe`, `free_hit`, `review` (they may try once more) or `out` (also `lost`, the runs they had) |
| `badLight` | `{kind: "bad_light", score, last, dayDone}` |

## 7. Selection Day and the Book Specialist

`voice/show.py` casts the books and is the Book Specialist, and `voice/debate.py` writes the argument. Neither knows any book by name. `api.show(what, data, audio)` sends all of these to `POST /api/show/<what>`. The server keeps nothing about a show, so the app sends what it needs every time. They also answer without a key, from the cards, and then `live` is false.

A **book** is `{id, title, author, lang, about, pages, minutes, text}`. `text`: the first pages, about half of a short book so that nobody tells the end, and only for an added one. A **card** is who that book is and what it knows: `{id, title, pages, kind, habit, voice, look, pitch, good, weak, tales: [{en, score}], lines: {boast, jab, exit, win}, seal}`. `tales`: its true moments, checked against its pages. `weak`: what an honest friend would warn about. `seal`: our mark. The app sends cards back as they came (only `look` may change), and a card without its seal is refused with 409, because what stands on it is spoken with our key. `plain: true` means nobody could read it yet. The words in `look` are the names of the drawings in `app/core/cartoon.js`.

| `what` | Send | Comes back |
|---|---|---|
| `cast` | `books`: one | its card. Made once, then kept |
| `rank` | `books` (60 at most), `wish`, `most` | `ids`: who comes on the stage. The last one doesn't fit the wish, on purpose |
| `intro` | `cards` | `line`: what the host says at once, while the first round is being written |
| `act` | `stage` (`open`, `middle`, `final`, `end`), `cards`, `out` (just thrown out), `wish`, `answer` (all they have answered), `said` (what the reader shouted), `before`, `used` (tales that were told), `win`, `lang`, `fewer` (1: it is only written in case they answer like this) | `lines`: `[{id, show, en, lang, voice, mood, cuts, tale}]`, `live`. `id` can be `host`. `cuts`: they can't wait, and speak into the end of the line before |
| `ask` | `cards`, `wish`, `before`, `lang` | `{sum, q, a, b, each also _en, for: {a: [ids], b: [ids]}, voice}`. `for`: whom each answer helps. The app asks while the books are still talking |
| `leave` | `cards`, `said` (all they have said so far, in English), `stay`, `side` (the ids that their answer helps) | `ids`: who goes home |
| `heard` | `said` or audio, `names` (who is on the stage), `lang`, `asked_in` | `{heard, heard_en, lang, asked_in, only}`: what they have called out or answered, and the language in which it goes on. `only`: they want nothing but another language |
| `again` | `tickets` (the `voice` of each line, or of the question), `cards`, `out`, `lang` | `lines`, or `ask`: the same ones in another language. Only what was written here is remembered (404 otherwise: ask for a new round) |
| `prove` | `cards`: one, `number`, `lang` | `line`: one true thing about the book, said by the book |
| `talk` | `books`, `said` or audio, `before`, `lang`, `asked_in`, `decide`, `keep` (don't change the language) | `heard`, `heard_en`, `lang`, `asked_in`, `verdict`, `next` (`talk`, `choose`, `pick`, `fight`, `bye`), `book`, `books` (everybody he named), `line`. When `verdict` is `serious` there is no line and no show |
| `GET /api/show/hello?lang=` | | in any of the 11 languages: `hello`, `hmm` (three little sounds for while he thinks), `turn` ("Sure! Gujarati from now on."), `who`, `skip`, and `wishes`: four things to tap |
| `GET /api/show/voice/{voice}` | | `{audio}`, or null. Only a line that was written here has one, so nobody can use our key to read out their own text |

**Languages.** Everything works in all 11: the reader chooses one, and after that it follows what they say. `lang` of the answer is the language of the next line. `asked_in`: they asked in English for Gujarati, so English doesn't pull it back; send it along with every call. A round is always written in English first and then said in their language, and a line that doesn't say the same as its English is never spoken. The host's fixed lines, the voices, their speed and how people talk there are in `voice/hosts.json`.

`python start.py -m voice.show` casts new books of our own shelf into `voice/cast.json`. Read the file afterwards.

The innings on radio needs no call of its own: `game.say` speaks `reel_open`, the lines of the best three pages, and `reel_close`.
