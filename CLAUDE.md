# Instructions for any AI working in this repo

Four people build this at the same time, each with their own AI. Your job is to help one of them without getting in the way of the other three.

## Before you write anything

1. Read `docs/1-HANDOVER.md`. It is the whole project: what it is, the rules, every screen, the formats, the plan. If another file disagrees with it, the handover wins. If the code disagrees with it, say so.
2. Find out which person you're helping. If they haven't said, ask. Then read their file and work through its steps in order.
3. Read `shared/API.md` before you call the server or change a format, and `docs/SARVAM.md` before you touch a Sarvam call.

| Person | Their file | They own, and only they edit |
|---|---|---|
| 1, Voice | `docs/3-VOICE.md` | `voice/`, `app/screens/umpire.js`, `tests/test_voice.py`, `render.yaml` |
| 2, Books | `docs/4-BOOKS.md` | `books/`, `shared/books/`, `app/screens/pitch.js`, `tests/test_books.py` |
| 3, Match | `docs/5-MATCH.md` | `app/screens/crease.js`, `cheer.js`, `wicket.js` |
| 4, Home | `docs/6-HOME.md` | `app/screens/home.js`, `stumps.js` |
| All four, only after telling the others | | `app/core/`, `shared/API.md`, `shared/lines.json`, `main.py`, `docs/`, everything else |

**Never edit a file that someone else owns.** If you need a change there, write the exact message the person should send to the owner, and carry on with something else.

## Commands

```
python start.py                      start the game and open it
python start.py test                 every check, then the whole game in a real browser
python start.py look crease          a picture of that screen in shots/, at two sizes. LOOK AT IT.
python start.py look umpire --type "kal padhunga"
python start.py -m voice.try_it      every Sarvam call once, with the real key
```

Useful addresses: `/?dev` shows a strip that opens any screen alone, with a sample innings. `/?fake` uses the stand-in even when there is a key. `/?fake&dev#wicket` opens one screen. `/rules.html` checks the rules in a browser.

## How the code works

- Plain JavaScript, HTML and CSS in `app/`, with no framework and no build step. Save the file and refresh. Python with FastAPI in `voice/` and `books/`.
- A screen is one file: `export default function name(el, game) { el.innerHTML = ...; return () => { stop timers, listeners and the mic } }`. It gets the `game` object, described in `shared/API.md`, section 6.
- Screens never touch the score. They call `game.play(...)`. They never call `fetch`. They call `game.api`. They never make their own sound or microphone code. They use `game.sound` and `game.mic`.
- Colours, fonts and shared pieces are in `app/core/base.css`. Drawings are in `app/core/art.js`. Use those before you make your own.
- What each screen should look like: `docs/screens/*.png`. The exact sizes and colours behind each picture: the `.html` file with the same number.
- Put anything a reader, a book or a model wrote through `art.esc()` before it goes into HTML.
- Keep the `data-...` names on buttons and boxes, such as `data-turn`, `data-on` and `data-again`. The automatic play-through presses them.

## Rules that matter more than any feature

1. **Reading is silent and still.** On the crease nothing moves, nothing makes a sound, and nothing covers the text.
2. **A failure is bad light.** If Sarvam or the internet fails, nobody loses runs and nobody gets a free pass.
3. **Everything works without a microphone and without a key.** Judges may have neither.
4. **Only what they've read.** Commentary, the umpire and the stumps may use finished pages only. Never the next page.
5. **Tease the excuse, never the person.** If someone mentions illness, death or feeling very low, there is no joke, no crowd and no persuading.
6. **You can always leave.** He asks twice. The third time, you walk.
7. **The key stays on the server.** Never in `app/`, never in the repo, never printed.
8. **Our own characters only.** No real players, teams, commentators or famous catchphrases.

## When you finish a step

1. Run `python start.py test`. Fix what's red.
2. Take a picture, look at it, and compare it with the one in `docs/screens`. Check 1440x900 and 1280x640.
3. Tell the person in a few lines what now works, what you did not test, and what they should try by hand. Never say something works if you haven't run it.
4. Then commit only their files with a short message, `git pull --rebase`, run the test again if anything came in, and push to `main`.

## Style

- Small, plain code. No new library, folder or layer unless the step can't be done without it.
- Words on screen: short, plain English or Hindi in Roman letters, no em dashes, sentence case. A button says what it does.
- Build the steps in the order they're written. Don't start a Round 2 idea during Round 1.

---

# Rules for working on CricRead

## Talking to me
- Use short, simple English with examples. I am often on my phone.
- Go one step at a time.
- Tell me plainly what does not work.
- Save tokens. No helper agents unless I ask.

## Code
- Test before you push.
- For a bug, write the test first, then fix it.

## Design
- The user decides. Before any frontend code, show pictures: always my top 5, numbered, with your pick. Then stop. Write code only after "approved".
- It must be innovative and look like the work of a real UI/UX designer. Never slop.
- Don't ask what the playbook already answers. Go on to the next step and show pictures.
- "Locked" parts are in docs/design-decisions.md. Never change them without asking.
- One idea in one sentence. Whatever does not fit it stays out.
- An element stays only if it answers a question. Nothing is shown twice.
- Each colour has one meaning. One gold-type button per view: the next step.
- Plain words. A title says what the view is for. What the numbers say goes under it.
- No invented numbers. A sample view always carries a banner.
- Movement: only transform and opacity, 160 ms for buttons, about 400 ms for pages, one special moment. With "reduce motion" nothing moves and nothing is missing.
- Colours, fonts and sizes are variables at the top of the stylesheet. Styles of a special page start with its own class.
- After every change look at pictures of EVERY page, phone and laptop, logged in and logged out.
- Skills: Hallmark before building, genjutsu for movement, unslop-anything at the end. The others only when the user asks.
- The way of working is in docs/design-playbook.md.

## The installed tools
Use them by yourself whenever one fits the job. One tool for each job, never two for the same one. Tell me in a line which one you used and what it found. The team's rules above win over any tool's advice: no new library, no new framework.
- Before changing shared code: Graphify, to see what depends on it.
- A bug: mattpocock diagnosing-bugs. A new feature: tdd.
- Design work: only the three skills named under Design.
- Before a push to live: ponytail-review.
- Skip a tool when it would cost more than it finds.

## GitHub
- GitHub is the permanent copy. Push every finished piece to `main` once the tests pass.
- Never force-push.
- Every commit is by AnshDarji, as author and committer. No Claude name, co-author line, session link or signature in it.
- Never put keys, passwords or `.env` into GitHub or the chat.

## My laptop folder
- Path: `C:\Users\ANSH DARJI\Documents\Projects\Sarvam_Read_Cricket`
- Use it only for things that exist only there.
- Ask me before you change anything in it.
