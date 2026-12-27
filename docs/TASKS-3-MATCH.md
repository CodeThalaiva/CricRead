# Person 3, Match: what is left

**You make sure people want to turn the next page.** Your three screens are built. We measured that everything fits and nothing jumps. What we don't know is how it feels to read for ten minutes, on a phone, on a slow laptop, or with the voice of a real person at the wicket.

Read [HANDOVER.md](../HANDOVER.md) first. Your files, your keys and your traps are still in [5-MATCH.md](5-MATCH.md).

## Done so far

- All 83 leaves of the seven books fit at 1440 by 900 and at 1280 by 640, in one text size for each book, without scrolling.
- Three papers, text size, full screen, night, looking back, a pointer that hides, and bars that fade.
- The page turns in a third of a second. A single, a four, a six and a fifty all feel different.
- The wicket ball works by voice, by typing and with "I don't remember", with review, free hit, umpire's call and bad light.
- The twelfth man explains a hard line in the margin.
- On a phone the two pages stand under each other, and a finger scrolls them.

## Start your AI with this

```
Read CLAUDE.md, then HANDOVER.md, docs/TASKS-3-MATCH.md, docs/5-MATCH.md, docs/design-decisions.md and shared/API.md.
I am Person 3. Edit only the files I own.
Work through docs/TASKS-3-MATCH.md in order, one task at a time. Start with task 1.
Before each task, tell me in three lines what you will do, and which parts I must do by hand.
After each task, run python start.py test, take pictures with python start.py look crease cheer wicket, look at them yourself, and tell me what to try.
On the reading page, nothing may move, make a sound or cover the text.
```

---

## 1. Ten minutes of silence. 27th, one hour

1. Read *Ponniyin Selvan* or *Band Haveli* for ten real minutes at 1440 by 900. Then again at 1280 by 640.
2. Write down everything that made you look away: something that moved, a sound, a word that broke badly, a bar that came back.
3. Fix it. Then let someone else read for ten minutes, and watch them without helping.

**Done when** they say nothing about the screen.

## 2. A phone in your hand. 27th

Use the live link, on an iPhone and on an Android phone. We only ever tried phone sizes on a laptop.

- Is the text easy to read at arm's length? Can your thumb reach "Turn the page"?
- Does the phone's own bar at the bottom ever cover a button?
- Do you hear the crowd and the commentator? Try an iPhone with its silent switch on, too.
- Type a memory. Does the keyboard hide what you type?
- Hold the phone sideways. We know that this is cramped.
- Look back a page. **This doesn't work on a phone yet,** because only the left arrow key does it.

Fix what you find in your three files, and write the rest to its owner. A new button to look back needs a picture first, and it must not cover the text.

**Done when** a whole over is a pleasure on both phones, and you can look back a page with your thumb.

## 3. Twenty spoken wicket balls. 27th and 28th, with person 1

Stand next to the outside players when they face the wicket ball. For each one, write down: what they said, what each stump did, and whether that was fair. Look at their face at the third stump.

- Do they understand what to do without being told?
- Does the microphone stop too early when they think?
- After an "Out!", do they start again or close the tab?

Give the unfair ones to person 1. The rest is yours.

**Done when** people hold their breath at the third stump, and nobody who read it feels cheated.

## 4. Make the plain version plain. 27th. Small

Our results page asks: do people read more with cricket? For that, half of the readers get `/?quiet`, the same book without cricket. But that version still shows the score, the five balls, "24 more for your fifty" and "Next ball: a yorker", and **B** still leads to the umpire. So today we'd compare cricket with cricket.

When `game.quiet` is true, `crease.js` should hide all four, print the page number without the red digit and the ball under it, and let **B** go straight to the home page. The toss, the home page and the last page talk about cricket as well. They aren't yours, so ask the group what plain readers should see there.

Then person 4 can send the plain link to every second tester.

**Done when** somebody who gets the plain link can't tell that the game exists.

## 5. The slowest laptop in the team. 28th

Play one over on it. The turn, the crowd and the falling stump must stay smooth. If they don't, use fewer rows of people before fewer people jumping.

**Done when** nobody can tell from the animation which laptop it is.

---

## Round 2, once the group has picked on the evening of the 27th

### 6. Chase a friend. Medium

A link that says: "Rahul made 51. That's 36 pages." Whoever opens it reads the same book against that score. With the same runs, the one with more stumps wins.

- Everything is in the link: the book, the name, the runs, the pages and the stumps. No server and no account.
- **A stranger writes that link.** Put the name through `art.esc()`, and accept only whole numbers in a sensible range.
- Everybody who has read the same pages has the same runs. So the chase is about how far you get, and the stumps decide.
- It works only for books on our shelf. An uploaded book never leaves its reader's browser.
- The button that makes the link sits at the end of the day or on the last page. Those files belong to persons 4 and 2, and the home page belongs to person 4. Send them the exact change.

Make pictures first and let the group pick one.

**Done when** two of us have played against each other over WhatsApp.

### If the group would rather have something small

**Drinks break** and **Powerplay** are both small and live in `crease.js`. They are described in section 12 of the plan.

---

## Bring to the 28th

- [ ] Somebody has read for ten minutes and said nothing about the screen
- [ ] A whole over on an iPhone and on an Android phone
- [ ] Twenty spoken wicket balls, written down
- [ ] `/?quiet` shows no cricket on the reading page, and **B** goes home
- [ ] It's smooth on the slowest laptop
- [ ] You have brought at least three outside players
