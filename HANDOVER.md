# CricRead: where it stands

29 December 2026, the last day of the hackathon. The idea, the rules and every screen are in [docs/1-HANDOVER.md](docs/1-HANDOVER.md). The first version of this page, from 27 December, is in the history of the repo.

## What works

| Part | What a reader can do |
|---|---|
| **Landing page** | Scroll through the idea, then take the demo or start reading |
| **Demo** | Play six page turns of a tiny story with everything in it, in about two and a half minutes |
| **Shelf** | Eight books in seven languages, and their own books beside them |
| **Book Specialist** | Say or type a mood in 11 languages, and get one book with a reason |
| **The books' argument** | Five books quarrel in the reader's language. Every answer sends somebody home. The language can change in the middle of it |
| **Reading** | Two pages, in silence. Three papers, text size, a reading guide, and help with a hard line |
| **Commentary** | A short call after each page, and after five pages the best one told again, in 11 languages |
| **Third umpire** | Say why they want to stop, in any of 22 Indian languages or English. A serious reason gets no joke |
| **When it is serious** | Grief and illness get kind words and no joke. Somebody who wants to die or to hurt themselves sees a free helpline and a button to call it |
| **Memory test** | Three stumps on every tenth page, judged by meaning, with one review a day |
| **Own book** | A PDF, EPUB, text file, scan or photos |
| **Resolution** | One over a day in their own calendar, until the end of 2027 |
| **Account** | Optional. It keeps the innings, the books and a place on the leaderboard |

Everything also works without a microphone, and in a plain form without a Sarvam key.

## How we check it

About 390 automatic checks and one whole game in a real browser run after every push. They use a stand-in for Sarvam, so they cost nothing.

With the real Sarvam, on 29 December: the demo from start to end at a laptop size and at a phone size, the umpire in Hindi and Tamil, a serious reason, a memory test, a Hindi PDF as an own book, and the argument in Hindi, Gujarati and Tamil. Spoken sentences came from a computer voice and not from a person in a noisy room.

## What we know is not perfect

- Lines in Punjabi, Odia and Malayalam need the ear of somebody who speaks them. Most languages have only a few voices of their own, so some books borrow a neighbour's voice.
- A Hindi PDF of 15 pages took 27 seconds until its first over was ready. Long scans take longer.
- The longer classics on the shelf are their opening chapters, not the whole book.
- The site runs on a small free server. A few people can play at once, not a few hundred.

## What we would build next

1. Chase a friend's score in the same book.
2. Whole classics instead of opening chapters.
3. A classroom board: one book, thirty readers.
