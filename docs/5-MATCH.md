# Person 3: Match

> **This was the plan for 25 and 26 December, and it's built.** What is left for you is in [TASKS-3-MATCH.md](TASKS-3-MATCH.md). The files you own and the traps below still count.

**You make the part people spend their time in.** The reading page, the four seconds between two pages, and the wicket ball. If reading here isn't a pleasure, nothing else matters. If turning a page isn't a thrill, nobody turns the next one. About 11 hours with an AI.

Read sections 2, 4.3, 4.4, 6, 7 and 13 of `docs/1-HANDOVER.md` first.

| You own | You never edit |
|---|---|
| `app/screens/crease.js`, `cheer.js` and `wicket.js` | Everything else. If you need a change, ask its owner. Things that all screens share, such as `app/core/sound.js`, need a yes from the group |

You don't need the Sarvam key. The stand-in answers in the same shapes. When you want to hear the real thing, use the live link.

## Start your AI with this

```
Read CLAUDE.md, then docs/1-HANDOVER.md, docs/5-MATCH.md and shared/API.md.
I am Person 3. Edit only the files that docs/5-MATCH.md says I own.
Work through the steps in docs/5-MATCH.md in order, one at a time. Start with step 1.
Before each step, tell me in three lines what you will do. After each step, run python start.py test, take pictures with python start.py look crease cheer wicket, compare them with docs/screens yourself, and tell me what to try by hand.
On the reading page, nothing may move, make a sound or cover the text.
```

## What already works

- **Crease:** shows the real pages, always fitted to the window, turns with the right arrow or Space, warns once if you go too fast, takes a googly guess, B asks to leave.
- **Cheer:** the right number, score and prepared line, a jumping crowd with cards, one sound, and back to the page after four seconds.
- **Wicket:** you type what you remember. Safe, umpire's call, review, out, free hit and bad light all follow the rules.
- **Rules, sounds, microphone, drawings:** finished, in `app/core`. `game.play()` does all the scoring.

Open one screen alone with `/?dev#crease`, `/?dev#cheer` or `/?dev#wicket`.

---

## Step 1. A page you'd choose to read on. 2 hours

Make `crease.js` look like `docs/screens/03-crease.png`. The exact sizes are in `03-crease.html`.

1. **One text size for a whole book.** `fit()` makes each leaf fit, but the size can change from page to page on a small laptop, and that's annoying. Find the fullest leaf of the book once, and use the size that fits it for all of them. If the book has short pages, like *2:17*, the size may grow, up to 26 pixels.
2. **Three papers** as small round buttons, and a small and a large A. The colours are ready in `PAPER`. Save the choice with `game.save()`.
3. **Keys:** F full screen, N night, plus and minus for the size. Left arrow looks back at finished pages, as often as they like, for free. Show clearly that it's an old page, and let any forward key bring them back.
4. **It gets out of the way.** After two seconds without a movement, the bars at the top and bottom fade to a third, and the mouse pointer hides (`cursor: none`). They come back when the mouse moves.

**Done when** you've read all of *Band Haveli* on your own laptop, and forgot that you were testing.

## Step 2. "That was quick." 30 minutes

The warning now replaces the next-ball line. Make it a small yellow line at the bottom that appears once, says "That was quick. Read it, or turn again for no run.", and goes away when they stay on the page for five seconds. It never covers the text.

## Step 3. The turn. 1.5 hours

1. Pressing the key turns a real leaf: about a third of a second, in 3D, from right to left, with the next leaf already under it. `app/screens/toss.js` has a working example of a leaf in 3D. `await game.gsap()` gives you the animation library.
2. As it lands, the floodlights come up and the cheer begins. Bat first, then the crowd.
3. Going back, the lights go down slowly, the sound fades by itself, and the text is simply there.
4. People who ask their system for less motion get a plain fade. The check is `matchMedia("(prefers-reduced-motion: reduce)").matches`.

## Step 4. The commentator talks about this page. 1 hour

Ask for the live line while they're still reading, so nobody waits. This recipe has been tried and works:

```js
// crease.js, when the page opens
const run = rules.runsFor(page);
const soon = run ? game.api.line({ ...game.ctx(), hit: run, runs: game.inn.runs + run, read: rules.textOf(leaf) }).catch(() => null) : null;
// and hand it over:  game.go("cheer", { ...what, line: leaf.line, soon });

// cheer.js: wait half a second for it at most, then use the line that came with the page
const live = note.fast || note.mark || !note.soon ? null
  : await Promise.race([note.soon, new Promise(r => setTimeout(r, 500))]);
if (live) put(live);
game.say(live || line, put);
```

Without a key, the call fails at once and the prepared line plays. That's right.

Only ask for a line once for each page, and not when they're looking back. Each one costs about 20 paise.

## Step 5. Every shot feels different. 2 hours

Make `cheer.js` look like `docs/screens/04-cheer.png`.

| | What they see and hear |
|---|---|
| 1 | Polite clapping. A few people nod. Three seconds |
| 2 | Clapping, some arms up |
| 4 | The front rows jump, cards with a 4, the ball runs along the grass to the rope |
| 6 | Everyone jumps, cards with a 6, the ball flies out over the stand, the picture shakes once |
| 50 and 100 | Everything: the big number, drums (`dhol`), confetti in the colours of the shirts, six seconds |
| No run | Silence. The commentator says it was played without looking |
| Googly guessed right | "Free hit!" in yellow |

- The old score ticks up to the new one with a `key` sound.
- `art.crowd({ card, wild, seed })` draws the stand. `wild` goes from 0 to 1.
- Any key skips it. The person who has seen it a hundred times must never be held up.

**Done when** someone watching over your shoulder can tell a four from a six with their eyes closed.

## Step 6. The wicket ball. 3 hours

Make `wicket.js` look like `docs/screens/06-wicket.png` and `07-umpires-call.png`. Read section 6 of the handover again first.

1. **The hush.** All sound stops. One floodlight. A heartbeat. The three cues.
2. **He asks, then the microphone opens by itself.** Not earlier, or it hears him. Use `game.mic.listen({ onLevel })` the way `docs/3-VOICE.md`, step 5, does, and pass the recording as the second argument of `game.api.stumps(ctx, audio)`. Typing and "I don't remember" stay.
3. **Their words appear**, with the language and the English.
4. **The ball rolls in.** Then the stumps answer one after another, 0.9 seconds apart. To draw them one by one, call `art.stumps(["safe", "", ""])`, then `["safe", "call", ""]`, then all three. If there's an umpire's call, keep it for last.
5. Animate the classes in the drawing: `.stump.gone` falls and glows red with a `crash`, `.stump.call` wobbles three times while the crowd gasps (`groan`), `.bail.off` flies away, `.stump.safe` just stands there.
6. **The big word:** Not out! Umpire's call! Out! Then the labels with what each stump was about.
7. **After a review** they see which cues they missed, never the answers.
8. **Out** is a pity, not a punishment: "Score gaya, panna nahi." One button: Start a new innings here.

**Done when** people hold their breath at the third stump.

## Step 7. The twelfth man. 1 hour, if you're on time

If you aren't, do step 8 first and leave this for the 27th.

They select a word or a line on the page. A small button "What does this mean?" appears next to it, not over it. The answer comes in the margin at the bottom of that page, in the reader's language and in blue pencil, as in the picture of the crease:

```js
const { text } = await game.api.meaning({ ...game.ctx(), read: selected });
```

At most 300 letters. If it fails, say "The twelfth man didn't hear you. Try again." The note goes away when the page turns.

## Step 8. Ten minutes of silence. 1 hour, at the end

Read for ten real minutes, at 1440 by 900 and at 1280 by 640. Fix everything that moved, blinked, scrolled, made a sound or made you look away. Then let someone else do it, and watch them without helping.

---

## Before 9 PM on the 26th

- [ ] Nothing scrolls, jumps or makes a sound while reading, at both sizes
- [ ] The three papers and the text size are remembered
- [ ] The live line plays on the live link, in both styles, and nobody waits for it
- [ ] 1, 2, 4, 6 and fifty all feel different
- [ ] The wicket ball works by voice, by typing and with "I don't remember"
- [ ] Review, free hit, umpire's call, out and bad light have all been seen on screen
- [ ] The page turn is smooth on the slowest laptop in the team

## Traps

- **The automatic play-through uses your screens.** It presses the right arrow and B, the buttons `data-on` and `data-again`, and types into `#memory` and presses Enter. Keep those names, and keep the box to type in visible from the start.
- **Put everything that runs into the tidy-up function** at the end of each screen: timers, listeners, animations. Otherwise a cheer from the last page fires while someone is reading.
- `game.go("crease")` already fades out every sound.
- Never work out runs yourself. `game.play("turn")` tells you what happened.
- The crowd is 125 people with moving arms. If a laptop struggles, use fewer rows before you use fewer people jumping.

## If you finish early

Take **Drinks break** or **Powerplay** from section 12 of the handover. Both live in `crease.js`.
