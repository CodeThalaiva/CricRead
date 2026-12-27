# Person 4, Home: what is left

**You show the game to the world.** Your two pages are built. Now you do three things that decide how we end: you find out what strangers do in the first five seconds, you tell people about it every day, and you film the video that every judge can watch.

Read [HANDOVER.md](../HANDOVER.md) first. How to save your work, and what to do when you're stuck, is still in [6-HOME.md](6-HOME.md). The look has changed since then: the main button is **green** now, and the colours are in [design-decisions.md](design-decisions.md).

## Done so far

- The home page: one green button, the overnight score for a returning reader, a shelf that works with two books or twelve, the commentator, the language and the sound.
- The end of the day: the wheel, the commentator's line, and today's numbers.
- Both fit a phone and a small laptop.

---

## 1. The first five seconds. 27th

Give your laptop to three people who don't know the project. Open the live link. Say nothing. Watch.

- Do they click **Play a Super Over** within five seconds?
- What do they read first? Where does the mouse stop?
- How long until the first cheer? The plan says under 90 seconds.
- Where do they get stuck, or stop?

Write down what they say, word by word, and post it in the group.

**Done when** three strangers have reached the first cheer without help. If they haven't, that's the first thing we fix.

## 2. The list of testers. 27th and 28th

Ten people by the evening of the 27th, thirty by the 28th. Everybody brings some, and you keep one shared list. Copy this into a Google Sheet:

| Tester (first name) | Phone or laptop | Language they spoke | First cheer after | Where they stopped | Their exact words | What we fixed |
|---|---|---|---|---|---|---|

Don't put this list into the repo. It's about real people.

When person 3 says the plain version is ready, send every second tester the link with `/?quiet` at the end. That's the same book without cricket. Then our results page can say something true: do people read more with cricket?

**Done when** thirty people have played, and each problem that two people had is fixed or has a name next to it.

## 3. One honest post a day

Tag **@SarvamAI** and **@SarvamForDevs**, and use **#SarvamYearEndHackathon**. Up to five posts a day count, but one good one is enough. Ideas that are all true:

- **27th:** ten seconds of screen: somebody tries to stop reading, and the third umpire argues with them in their own language.
- **27th:** seven books in six languages on one shelf, and the crowd that wakes up only between two pages.
- **28th:** what a stranger said when they played it. Ask them first.
- **28th:** how we made sure he is fair: 120 answers from people who remembered, half remembered or made it up, and nobody wrongly out.
- **29th:** the video, and the link.

No real players, teams, leagues or commentators, and nobody's famous lines. Post only numbers that we measured.

**Done when** there is a post on each day that's left.

## 4. The Results link. 28th, 15 minutes

The home page links to **Results**. Each new version of the site starts counting from zero, so a judge may open it and find it empty. Look at it on the live link on the 28th:

- Ten readers or more in both rows: keep the link, and take a picture of the page for the README before the last push.
- Fewer: take the link out of `home.js`.

**Done when** a judge can't click on something empty.

---

## Round 2, once the group has picked on the evening of the 27th

### 5. The presenter. Medium, together with person 1

At the end of the day somebody holds a microphone out to you and asks up to three short questions. The last one is always **"What do you think happens next?"** Your answer is kept in your own voice, and tomorrow morning you hear it again before you read on.

Person 1 makes the server side. You make the right half of `stumps.js`. Paste this:

```
Read CLAUDE.md, HANDOVER.md, docs/TASKS-4-HOME.md, docs/design-decisions.md, docs/1-HANDOVER.md and shared/API.md.
I am Person 4, and I am new to coding. Explain what you do in simple words.
Edit only app/screens/stumps.js.

The right half of the end-of-day page becomes the presenter: up to three spoken questions, and the last is always "What do you think happens next?"
First make five different pictures of it in our locked look, and let me pick one. Don't write code before that. docs/screens/08-stumps.png shows what is on the screen, but its colours are old.
Then build it with game.api and game.mic, the way app/screens/umpire.js does. The format is in shared/API.md, section 7, "presenter".
Today's numbers must stay on the page. "Good night" and "Bat on" are always visible, and data-home and data-more keep their names. Everything also works by typing, and without a key.
The recording of the last answer stays in the reader's browser and never goes to our disk. The toss promises that we keep no recordings, so say on the screen where this one is kept.
When it works, run python start.py test and python start.py look stumps, and look at the pictures yourself.
```

**Check it yourself:** play five pages, answer the three questions aloud, and press Good night. Then do it again without a microphone.

To hear the answer the next morning, `morning.js` needs a small change. It has no owner yet, so ask the group.

**Done when** somebody laughs at hearing their own guess the next morning.

### 6. A small one: take a book off the shelf

Readers can add a book, but they can't remove it. The code for removing is ready: `game.mybooks.remove(id)`. Only a small button is missing on their own books, and one question before it happens, because it can't be undone. Make a picture first.

---

## 7. The video. 28th, in the evening

90 seconds, the real site, real voices, no slides. This is a suggestion:

| Seconds | On the screen | What we hear |
|---|---|---|
| 0 to 10 | The home page, then the notebook: six, out, one new rule | One sentence about book cricket at the back of the class |
| 10 to 30 | One quiet page of *2:17*, then the turn | Silence. Then the crowd and the commentator |
| 30 to 50 | **B**, and an excuse in Hindi | You, and the umpire who says no |
| 50 to 65 | The same in Tamil | You, or a friend, and his answer in Tamil |
| 65 to 73 | A good reason | He lets you go, and the score is safe |
| 73 to 85 | The wicket ball, one stump after another | What you remember, in your own words |
| 85 to 90 | The name and the link | The crowd |

- Film the live link, not your laptop's own copy. Its results page counts our own tests.
- Use a good connection. On a slow one his answer comes late.
- Film each scene two or three times and keep the best one. He writes his lines new every time.
- Somebody who has never seen the game must understand the first ten seconds. Show it to one person before you upload it.

**Done when** the link to the video is in the README.

---

## Bring to the 28th

- [ ] Three strangers have been watched, and their words are in the group
- [ ] The list has ten testers
- [ ] There was a post on the 27th
- [ ] The Results link is worth clicking, or gone
- [ ] A Tamil speaker, or one for another language, is ready for the video
