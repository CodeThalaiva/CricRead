# Book Cricket: what we have, and what is left

Written on 27 December 2026, in the morning, for the four of us. Read this page first, then only your own list.

| You are | Your list |
|---|---|
| Person 1, Voice | [docs/TASKS-1-VOICE.md](docs/TASKS-1-VOICE.md) |
| Person 2, Books | [docs/TASKS-2-BOOKS.md](docs/TASKS-2-BOOKS.md) |
| Person 3, Match | [docs/TASKS-3-MATCH.md](docs/TASKS-3-MATCH.md) |
| Person 4, Home | [docs/TASKS-4-HOME.md](docs/TASKS-4-HOME.md) |

The first plan is still [docs/1-HANDOVER.md](docs/1-HANDOVER.md): the idea, the rules of the game and every screen. This page only says how much of it is done.

---

## In one minute

- **Round 1 is built.** You can play the whole game, from the home page to the last page, with the real Sarvam.
- **Round 2 has twelve ideas.** Three are built: more books, the next morning, and phone sizes. Nine are not started.
- **What we miss most is people, not code.** As far as we have written down, nobody outside the team has played it, and nobody has spoken to the umpire through a real microphone. Our tests used sentences spoken by a computer voice.
- **We submit on 29 December by 8 PM.** No new features after 2 PM that day.

`main` and `live` hold the same game. `main` only has newer documents.

---

## What works now

| Part | What a reader can do |
|---|---|
| **Home** | Start the Super Over with one button, pick one of seven books, go back to a half-read book, choose Sports or Shayari, one of 11 languages, and sound on or off |
| **How it works** (`/welcome/`) | Scroll through the idea before playing. This wasn't in the plan |
| **Toss** | Learn the rules from a notebook, write a name, allow the microphone |
| **Reading page** | Read silently on two pages. Three papers, text size, full screen, looking back, and the twelfth man for a hard line |
| **Between pages** | Hear a commentator talk about the page they've just read. A single, a four, a six, a fifty and a hundred all look and sound different |
| **Third umpire** | Say why they want to stop, by voice or typing. He understands 22 Indian languages and English, and answers in 11. He asks twice, then lets them go. For a serious reason there is no joke and no persuading |
| **Wicket ball** | Say what they remember. Safe, umpire's call, review, free hit, out and bad light all work |
| **End of the day** | See the wheel and today's numbers |
| **Next morning** | Answer one question about yesterday to make the wheel bright again |
| **Last page** | See the final score and the whole wheel on a card |
| **Own book** | Bring a PDF, an EPUB, a text file, a scan or photos, and start after the first over |
| **Phone** | Play every screen upright on a phone |

**On the shelf:** *The Hound of the Baskervilles* (Sherlock Holmes, chapters 1 to 5), *Godaan* in Hindi (Premchand, chapters 1 to 3), *Band Haveli*, and the openings of *Devdas* (Bangla), *Indulekha* (Malayalam), *Kanyasulkam* (Telugu), *Ponniyin Selvan* (Tamil) and *Shyamchi Aai* (Marathi). *2:17* left the shelf on 28 December. Its file stays, for readers who had started it and for the tests. The commentary and the questions of the two new books were read and corrected by Claude, not by a person yet. **Waiting for a reader:** *Idgah* (Hindi) and *Kabuliwala* (Bangla).

---

## The plan's ten checks for a first version

These are the ten points from section 11 of the plan.

| | The plan said | Now |
|---|---|---|
| 1 | A new reader gets from the link to the first cheer in under 90 seconds, without help | **Not known.** Nobody has been watched doing it |
| 2 | The commentator says something true about the page, in both styles | Works. 35 of 42 pages got a live line at the first try. The others get a second try, and then the line that came with the book |
| 3 | The umpire hears an excuse in Hindi, English and one more language | Works with a computer voice, in Hindi and Tamil. **Not tried with a person** |
| 4 | "Papa hospital mein hain" gets no joke | Works. All 9 serious excuses on our list of 42 are caught |
| 5 | Three stumps in Hindi about an English story are judged fairly | Works for typed answers: 120 of them, nobody wrongly out, nobody wrongly let off. **Not tried with a person speaking** |
| 6 | A 200-page PDF opens after its first over, and is still there later | Works. A PDF of 284 pages opened after 11 seconds |
| 7 | Ten minutes of reading at both laptop sizes: no scrolling, no sound, nothing jumps | All 83 leaves of the seven books fit at 1440 by 900 and at 1280 by 640. **Nobody has sat and read for ten minutes** |
| 8 | Wi-Fi off in front of the umpire: bad light, no runs lost | Works |
| 9 | Microphone refused: everything works by typing | Works |
| 10 | Close the tab, come back, carry on from the same page and score | Works |

---

## What is left of Round 2

| Idea | Size | Now |
|---|---|---|
| More books | Medium | Built. *Idgah*, our Hindi classic, still waits for somebody to read every line |
| The next morning | Medium | Built, without last night's guess in the reader's own voice. That comes with the presenter |
| Phone layout | Medium | Built. Never tried on a real phone |
| The presenter | Medium | Not started. The voices are chosen and the format is agreed |
| A card to share | Small | The card is on the last page. The button to save or send it is missing |
| Chase a friend | Medium | Not started |
| Your innings on radio | Medium | Not started |
| Chief Selector | Medium | Not started |
| Drinks break | Small | Not started |
| Powerplay | Small | Not started |
| Nightwatchman | Small | Not started |
| A stadium of Sarvam voices | Small | Not started. The crowd still speaks with an open-source voice |

Small is about two hours with an AI, and medium is half a day.

**A suggestion.** Decide together on the evening of the 27th, after you have seen people play. The plan says to pick by what they got stuck on.

| Pick | Who | Why |
|---|---|---|
| A stadium of Sarvam voices | Person 1 | The crowd is the only voice in the game that isn't Sarvam's |
| A card to share | Person 2 | Most of it is there, and every card brings a new reader |
| The presenter | Person 4 makes the screen, person 1 the server | It is first in the plan, and it gives the next morning its missing half |
| Chase a friend | Person 3 | It brings two readers together |

Leave the other five until these four are finished.

---

## Small gaps we found

| Gap | Who |
|---|---|
| The README has no live link and no video | 1 |
| `/?quiet` should be the same book without cricket, but it still shows the score and the five balls, and whoever wants to stop still meets the umpire. So our results page can't compare fairly yet | 3 |
| Every new version empties the results page, and the home page links to it. A judge may find it empty | 4 |
| On a phone you can't look back a page, and a phone held sideways is cramped | 3 |
| You can't remove your own book from the shelf | 4 |

---

## What nobody knows yet

- Whether he understands real people with real microphones, in a room with noise.
- How it feels on a real phone. We only tried phone sizes on a laptop.
- Whether photos of a real printed book work as well as our own test pages.
- Whether the voices sound right to people who speak the language.
- How the live site holds up when several people play and one of them uploads a big book. The free plan is small.
- Whether the live site runs the newest version. We pushed it, but we haven't seen the site itself.

---

## What we measured

On a laptop in India, on 27 December, with the real Sarvam.

| | Now | The plan |
|---|---|---|
| The umpire or the stumps answer | 1 to 3 seconds | 5 seconds |
| A PDF, an EPUB or a text file opens | 4 to 11 seconds | 20 seconds |
| A scan or photos open | 10 to 17 seconds | |
| The rest of a long book is prepared | about 14 leaves a minute, while they read | 20 calls a minute at most |
| Fixed lines that are already recorded | 863 | |
| Automatic checks | 102, and one whole game in a real browser. GitHub runs them after every push | |

A Super Over costs about Rs 1. That is an estimate.

---

## The days that are left

| When | What | Who |
|---|---|---|
| **27 Dec, morning** | Check the live link and keep it awake. All four play on it, with a real voice | 1 first, then all |
| **27 Dec, day** | Ten people outside the team play. Watch them, don't help them. Write down their words | All, person 4 keeps the list |
| **27 Dec, evening** | Fix what they got stuck on. Then pick from Round 2 together | All |
| **28 Dec, until 6 PM** | Round 2 ends. Thirty players in all. The feedback form about Sarvam | All, the form is person 1's |
| **28 Dec, evening** | The video, 90 seconds, on the live site | 4 |
| **29 Dec, until 2 PM** | Polish only | All |
| **29 Dec, 2 PM** | The last push to `live`. No new features after this | 1 |
| **29 Dec, by 8 PM** | README with the live link and the video, then submit. Reviews took about three hours, and none happen between midnight and 8 AM | 1 |
| **Every day** | One honest post with the tags | 4 |

Also check, all four of you: is your email on the leaderboard?

---

## Rules that keep us safe

1. **Edit only your own files.** The list is in [CLAUDE.md](CLAUDE.md). For anything shared, write in the group first.
2. **Run `python start.py test` before every push.** If the check on GitHub turns red, the last one who pushed fixes it first.
3. **Only person 1 pushes to `live`,** and only what is on `main`. Every push there restarts the site, and the voices recorded while people played are gone.
4. **Don't run the scripts that call Sarvam while people are playing.** The account has 60 calls a minute for everybody.
5. **The Sarvam key stays in `.env` and in Render.** Never in the repo, a chat or a picture.
6. **Never use `--force`.**
7. **New screens need a picture first.** The look is locked: [docs/design-decisions.md](docs/design-decisions.md). The pictures in `docs/screens` show the old look, so use them for what is on a screen, not for the colours.
8. **On the 29th, bring this page up to date or delete it.** The judges can read the repo.
