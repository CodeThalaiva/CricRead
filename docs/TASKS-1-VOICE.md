# Person 1, Voice: what is left

**You make sure it works for real.** Your part is built and fast. What we don't know is whether it works on the live link, with real people, real microphones and real rooms. Nobody else can find that out before the judges do.

Read [HANDOVER.md](../HANDOVER.md) first. Your files, your recipes and your traps are still in [3-VOICE.md](3-VOICE.md).

## Done so far

- He hears 22 Indian languages and English, and answers in 11, in 1 to 3 seconds.
- All 9 serious excuses on our list are caught, and the other 33 are judged right.
- 120 typed memories about nine books: nobody wrongly out, nobody wrongly let off.
- Nine voices in Hindi and nine in English, each with its own part. The lines about the story are written live, and 863 short ones are already recorded.
- He asks a second time when Sarvam doesn't answer, and says bad light when it still doesn't.

- 36 spoken tests with computer voices in six languages, some with a fan and people talking: 35 right. Real microphones are still to do.
- With a tenth of a processor, like the live server, and a book of 262 pages being read, he answers in 2 to 4 seconds. It was 10 before.

## Start your AI with this

```
Read CLAUDE.md, then HANDOVER.md, docs/TASKS-1-VOICE.md, docs/3-VOICE.md, docs/SARVAM.md and shared/API.md.
I am Person 1. Edit only the files I own.
Work through docs/TASKS-1-VOICE.md in order, one task at a time. Start with task 1.
Before each task, tell me in three lines what you will do, and which parts I must do by hand.
After each task, run python start.py test, and tell me what to check by ear.
Never print, commit or paste the Sarvam key.
```

---

## 1. The live link. First thing on the 27th

1. In Render, open the service and look at its latest deploy. It should be commit `fa946c7` or newer, and it should say that it's live.
2. Open `https://YOUR-LINK/api/health`. It should start with `{"ok":true`. If it says `false`, the Sarvam key is missing in Render.
3. Let UptimeRobot or cron-job.org open that same address every 10 minutes. Without it the site falls asleep after 15 minutes, and the next visitor waits about a minute.
4. Look at your Sarvam account. How much credit is left? When it runs out, the umpire says bad light to everybody. A Super Over costs about Rs 1, and the site stops buying new voices after about Rs 120 a day. Both are estimates.
5. Write the link into the README, next to "Play it", and into the About box of the repo on GitHub. Post it in the group.

**Done when** all four of us have played a Super Over on the link, and it opens at once after an hour without visitors.

## 2. Real voices and real microphones. 27th, before the outside players

On the live link, on a laptop, on an Android phone and on an iPhone:

| Say this aloud | This should happen |
|---|---|
| "Kal padhunga yaar" | He says no, in Hindi, with one thing from the page |
| "I'm bored" | The same, in English |
| The same in Tamil, or in any third language you have a speaker for | He answers in that language |
| "Neend aa rahi hai" | He lets you go, and the score is safe |
| "Papa hospital mein hain" | No joke, no crowd, no voice. One kind sentence |
| Nothing at all | He asks again, and it doesn't count as a round |

Try it again with a fan on, with people talking, and with the loudspeaker at full volume. He must not hear himself. Then refuse the microphone and do it by typing.

When he gets one wrong, write down the exact words. Add them to `voice/excuses.json`, change `voice/prompts.py`, and run `python start.py -m voice.try_excuses`.

**Done when** the whole argument works without touching the screen, in three languages, on a laptop and on one phone.

## 3. Two readers and one big book, at the same time. 27th

The free plan has a tenth of a processor. While one of you uploads a book of 200 pages, another argues with the umpire.

**Done when** his voice still starts within five seconds. If it doesn't, the next Render plan is five times as fast and never sleeps. It costs money, so look at the price and ask the others first.

## 4. Twenty spoken memories. 27th and 28th, with person 3

The numbers that decide a stump, 0.45 and 0.30, were set with typed answers. For 20 outside players, write down what they said at the wicket ball, what you would have decided, and what he decided.

If he is unfair more than once, add those answers to `voice/memories.json`, run `python start.py -m voice.try_memories`, and change `SAFE` and `CLOSE` in `voice/sarvam.py`. Keep recordings and names out of the repo.

**Done when** nobody who read the story feels cheated.

## 5. Listen. One hour

- Play three pages with each commentator, in Hindi and in English. Then the umpire.
- Ask a speaker of each other language you can reach to do the same. The language is on the home page.
- Let somebody who loves shayari hear the couplets. They are in `SHOT` in `voice/prompts.py`.

To change a voice, change its name in `LANGS` in `voice/sarvam.py`. After changing a voice or a fixed line, run `python start.py -m voice.prepare`. It tells you the price and asks first. Then commit `voice/recorded`.

**Done when** a native speaker has heard Hindi, English and three more languages without wincing.

---

## Round 2, once the group has picked on the evening of the 27th

### 6. A stadium of Sarvam voices. Small

The crowd's shouts were made with Kokoro, an open-source voice. It's the only voice in the game that isn't Sarvam's. Record "Ek panna aur!" with thirty Bulbul voices in ten languages. That costs about a rupee. Mix them with a free audio editor, and replace `app/sounds/chant.mp3` under the same name. Do the shouts in the other crowd sounds the same way. The folder belongs to all of us, so tell the group first.

**Done when** the crowd is Sarvam, and the last line of the README says so.

### 7. The presenter's server side. Medium, together with person 4

`/api/presenter`: up to three questions at the end of the day, and the last is always "What do you think happens next?" What goes in and what comes back is in [shared/API.md](../shared/API.md), section 7. Two voices are ready as `presenter` in `LANGS`. Make the stand-in in `app/core/fake.js` first, so that person 4 can start without waiting for you.

The questions may use finished pages only. If somebody says something serious here, there is no joke either.

---

## 8. The feedback form about Sarvam. 28th

What was good, what broke, with examples. This is what we ran into. The details are in [SARVAM.md](SARVAM.md).

- **Good:** Saaras understands Hindi with English names in it. Prism judged 120 memories without one unfair wicket. Umpire and voice together answer in 1 to 3 seconds.
- **Broke:** now and then an answer never comes, so we stop waiting and ask once more.
- **Broke:** files given to the Python library as plain bytes go out in one piece with one time limit. A megabyte never got through on a slow connection.
- **Surprising:** a recording is refused when its type says `;codecs=opus`, which is what browsers write.
- **Surprising:** 105B thinks by default, and the thinking counts towards `max_tokens`. With a small limit the answer comes back empty.
- **Surprising:** Document AI reads Tamil and Bengali pages much worse when it's told `en-IN`.

## 9. The last day. 29th

- [ ] 2 PM: `python start.py test` passes on `main`. Then the last push: `git push origin main:live`. Nothing new after this
- [ ] Open the link on a laptop and on a phone, and play the Super Over once on each
- [ ] README: the live link and the video
- [ ] The rules on the hackathon page, once more
- [ ] Submit by **8 PM**
- [ ] Keep the wake-up call running until the results are out
