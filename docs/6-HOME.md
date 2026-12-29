# Person 4: Home

> **This was the plan for 25 and 26 December, and it's built.** What is left for you is in [TASKS-4-HOME.md](TASKS-4-HOME.md). The files you own and the traps below still count.

**You make the first thing everyone sees.** The home page, and the page at the end of the day. When a judge opens our link, your page decides whether they click.

It's the smallest part, about three hours, and you can do all of it by talking to Claude. **No server, no key, no microphone.** All the data and all the drawings are ready. You only decide how it looks. You can't break anybody else's work.

| You own | You never edit |
|---|---|
| `app/screens/home.js` and `app/screens/stumps.js` | Everything else |

---

## Before you start (once, 10 minutes)

1. Do **Part B** in `docs/2-SETUP.md`. At the end, the game runs on your laptop.
2. Play the Super Over from start to end.
3. Open these two pictures and look at them for a minute: `docs/screens/01-home.png` and `docs/screens/08-stumps.png`. **That's what you're going to build.**
4. Open the folder in VS Code. In the terminal at the bottom, type `python start.py`. Keep that terminal open while you work. For anything else, open a second terminal with the plus button.

**Try one thing first.** Open `app/screens/home.js`, change "Three minutes. One short mystery." to anything you like, save, and refresh the browser. You've just changed the site. Change it back.

---

## Step 1. The top of the home page (45 minutes)

Start Claude in the project folder and paste this:

```
Read CLAUDE.md, docs/1-HANDOVER.md, docs/6-HOME.md and shared/API.md.
I am Person 4, and I am new to coding. Explain what you do in simple words.
Edit only app/screens/home.js.

Make the TOP of the home page look like docs/screens/01-home.png: the stand full of people, the white title bar, the sentence, the red button, and the overnight box on the right.
The exact sizes and colours are in docs/screens/01-home.html. Use the drawings in app/core/art.js and the colours in app/core/base.css.
Change only the part of the file marked "how it looks". Leave the part marked "how it works" alone, and keep every data-... name.
The overnight box appears only for someone who is in the middle of a book. For a new visitor, the sentence and the red button take the whole width, and they should look just as good.

When you are done, run: python start.py look home
Look at the pictures yourself, compare them with docs/screens/01-home.png, and fix the differences before you show me.
```

**Check it yourself**

- Refresh `http://127.0.0.1:8000`. Does it look like the picture?
- Press **Play a Super Over**. Does the game start?
- Read two pages, press B, say you're sleepy (type "neend aa rahi hai"), and go home. Is your score in the overnight box? Does **Resume innings** bring you back to the same page?

Then save your work: go to "Saving your work" below.

## Step 2. The shelf (45 minutes)

```
Now the shelf, in the same file. Make it look like docs/screens/01-home.png.

Each book is a cover with its length above it, such as "2 overs, 7 minutes". art.cover(b, tall) draws the cover. Give the books slightly different heights with tall, from 172 to 200, so they look like real books. They stand on a brown shelf.
A Hindi book says so, such as "5 overs, in Hindi". A reader's own books (b.mine is true) come last and say "Yours".
The last place on the shelf is always "Bring your own book", with a dashed yellow border.
When the mouse is over a book, it lifts up a little, and a small line shows what the book is about (b.about). It must also work with the Tab key.
Leave out the button "Tell the Chief Selector". It comes later.
It has to look good with 2 books, with 7 books and with 12 books. Test all three with made-up books, then remove the made-up ones.

Then run python start.py look home, look at the pictures, and fix what is different.
```

**Check it yourself:** click every book. Each one should open. Click **Add your own book**. Click every small **i** beside the three buttons: it explains that way to a book, and its red button opens it. The words are in `WAYS`, at the top of `home.js`.

## Step 3. The row at the bottom, and small laptops (30 minutes)

```
Now the row at the bottom of the home page: Sports or Shayari, the language, the sound, and the sentence "Reading is silent. The crowd speaks only between pages."
Under it, one small line: "Voices, ears and judgement by Sarvam."
Make it look like docs/screens/01-home.png. The chosen commentator must be easy to see.

Then look at the whole page at 1280 by 640. The title, the red button and the top of the shelf must be visible without scrolling. Make the stand smaller on small windows if you need to.
Check that every text is easy to read, and that you can reach everything with the Tab key.
Run python start.py test and fix anything that is red.
```

**Check it yourself:** choose Shayari, close the browser, and open the site again. Is it still Shayari?

## Step 4. The end of the day (45 minutes)

```
Now edit only app/screens/stumps.js.

Make the LEFT half look like docs/screens/08-stumps.png: the word "Stumps!", the book and the day, the score, the big wagon wheel and the line under it.
The wheel is art.wheel(rules.wheel(inn)). The exact sizes are in docs/screens/08-stumps.html.

The RIGHT half is different from the picture for now. No presenter and no microphone. Instead, on white:
- a big headline: the commentator's line (line.show) with the English (line.en) under it
- three big numbers with a word under each: pages read today, runs today, and wicket balls survived today
- if they were out today: "Out today, back tomorrow. Your page is safe."
- the red button "Good night" and the button "Bat on"
Keep the names data-home and data-more.

Then run python start.py look stumps, look at the pictures, and fix what is different.
```

**Check it yourself:** open `http://127.0.0.1:8000/?dev#stumps`. Then play five turns of *Band Haveli*, and see your own numbers.

## Step 5. Show it to three people (15 minutes)

Give your laptop to three people who don't know the project. Say nothing. Watch.

- Do they click the red button within five seconds?
- What do they read first? What do they ask?

Write down what they say, word by word, and post it in the group. That's worth more than any other feature.

---

## Saving your work

Do this after every step, in the second terminal:

```
python start.py test
```

If the last line is **The whole game works**, continue:

```
git add app/screens/home.js app/screens/stumps.js
git commit -m "Home: the top of the page"
git pull --rebase
git push
```

If it doesn't say that, copy everything it printed and paste it to Claude with: "The test failed. Fix it in my files only."

## When you're stuck

| What happens | What to do |
|---|---|
| The page is black with an error on it | Copy the error and paste it to Claude: "I see this. Fix it." |
| Claude changed a file that isn't yours | `git restore THE-FILE`, and tell Claude: "Only home.js and stumps.js are mine" |
| Everything looks broken and you want to go back | `git restore app/screens/home.js` brings back the last version you committed |
| Nothing changes when you refresh | Did you save? Then press Ctrl+Shift+R |
| Git says something you don't understand | Don't guess. Send a photo to the group |

## Before 9 PM on the 26th

- [ ] The home page looks like the picture, for a new visitor and for someone in the middle of a book
- [ ] It looks right with two books and with twelve
- [ ] At 1280 by 640, the red button is visible without scrolling
- [ ] The end of the day shows the wheel and real numbers
- [ ] Three people outside the team have used it, and their words are in the group

## If you finish early, and want more

These are nice, small, and still only yours. One at a time:

1. **The wheel draws itself.** Today's lines grow from the middle one after another, with a soft click for each. (`game.sound.play("key")`)
2. **The stand is alive.** Every few seconds somebody in the crowd on the home page waves.
3. **A card to share.** On the end-of-day page, a button that saves the wheel, the name and the score as a picture for WhatsApp. Ask in the group first, because this one belongs to Round 2.

You're also the best person to film the video on the 28th, because you'll know how it looks to someone new.
