# Setup

**Part A is for one person, once, tonight.** It takes about 40 minutes. **Part B is for everyone else**, and takes 10. Written for Windows. On a Mac, everything is the same except where it says so.

You can do this yourself, or give this file to Claude Code in the project folder and say: "Do Part A with me, one step at a time. Stop whenever I have to click or sign in somewhere."

---

## Part A: one person sets it up

### 1. Get the tools (skip what you have)

| Tool | Where | Watch out |
|---|---|---|
| Python 3.11 or newer | python.org | On the first page of the installer, tick **Add python.exe to PATH** |
| Git | git-scm.com | The normal answers are fine |
| Chrome | You probably have it. Edge works too | |
| Claude Code, or VS Code | Whatever you like to write code in | |

Check in a new terminal:

```
python --version
git --version
```

### 2. Unzip the starter

Unzip `book-cricket-starter.zip` and put the folder `book-cricket` somewhere short, such as `C:\code\book-cricket`. **Not on the Desktop or in Documents**, because OneDrive copies those to the cloud and slows everything down.

### 3. Start it

Open a terminal in that folder and run:

```
python start.py
```

The first time, it makes a private Python for the project and installs what it needs. That takes a minute or two. Then the game opens in your browser, with a black strip at the bottom that opens any screen.

**Now play the Super Over from start to end.** It takes three minutes, and it's the fastest way to understand the project. The umpire is a simple stand-in until somebody adds the key.

### 4. Check it

Stop the game with Ctrl+C. Then:

```
python start.py test
```

It runs about 50 checks, then plays the whole game in a real browser by itself. The last line should be **The whole game works.**

### 5. Put it on GitHub

1. On github.com, make a new repository called `book-cricket`. Choose **Public**, because the judges look at the code. **Don't** add a README, a licence or a .gitignore there.
2. In the terminal, in the project folder, run these one at a time, with your own GitHub name in the address:

```
git init -b main
git add .
git status
```

3. **Read the list. If `.env` is in it, stop.** It must not be there. It's ignored on purpose, because the Sarvam key goes into it.

```
git commit -m "The starter: the whole game in a plain form"
git remote add origin https://github.com/YOUR-NAME/book-cricket.git
git push -u origin main
git push origin main:live
```

The first push opens a browser window, where you sign in to GitHub. If Git asks who you are, run these two and commit again:

```
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

There are now two branches. `main` is where everyone works. `live` is what the internet will see, and only person 1 moves it forward.

4. Open the **Actions** tab on GitHub. After a few minutes there should be a green tick. From now on this check runs by itself after every push.

### 6. Invite the others

On GitHub: **Settings, Collaborators, Add people.** Add the other three. Each one gets an email and has to accept it.

### 7. Give the key to two people only

The Sarvam key goes to **person 1 and person 2**, in a private message. Not in the group, not in a document, not in the repo. Persons 3 and 4 don't need it.

Each of them opens the file `.env` in the project folder, puts the key after `SARVAM_API_KEY=`, saves, and starts the game again.

### 8. Tell the team

Fill in the gaps and send this:

> The project is ready: https://github.com/YOUR-NAME/book-cricket
> Accept the invitation in your email first. Then open docs/2-SETUP.md and do Part B, it takes 10 minutes.
> Person 1, voice: ____ (docs/3-VOICE.md)
> Person 2, books: ____ (docs/4-BOOKS.md)
> Person 3, match: ____ (docs/5-MATCH.md)
> Person 4, home: ____ (docs/6-HOME.md)
> Edit only the files your page says you own. Push small and often. We show each other our screens tomorrow at 2 PM and combine at 9 PM.
> Everyone: check that your email is on the hackathon leaderboard page tonight.

---

## Part B: everyone else

1. Get the tools from step 1 above.
2. Accept the GitHub invitation in your email.
3. In a terminal, go to the place where you keep code, such as `C:\code`, and run:

```
git clone https://github.com/YOUR-NAME/book-cricket.git
cd book-cricket
python start.py
```

4. Play the Super Over once, from start to end.
5. Open your own work file in `docs`, and start your AI:

**With Claude Code** (best, because it can read the project, run it and look at the screens): open a terminal in the project folder, type `claude`, and paste the starting message from your work file.

**With the Claude app or website:** start a new chat and attach `docs/1-HANDOVER.md`, your work file, `shared/API.md`, and the files you own. Paste the starting message, and add: "I don't have Claude Code. Give me whole files, and tell me where to save each one." Attach the newest version of a file each time you start a new chat.

---

## Part C: how we work together

**Several times a day**, whenever something small works:

```
python start.py test
git add app/screens/home.js
git commit -m "Home: the shelf"
git pull --rebase
git push
```

In `git add`, name **your own** files. If the pull brought in something new, run the test once more before you push.

**Four rules**

1. **Edit only files you own.** Then two people can never break each other's work, and there is nothing to merge. The list is in `CLAUDE.md`.
2. **Never push something that fails the test.** If the check on GitHub turns red, whoever pushed last fixes it before doing anything else.
3. **To change something shared** (`app/core`, `shared/API.md`, `shared/lines.json`), write in the group first, wait for a yes, and push that change alone.
4. **Never use `--force`,** and never let your AI use it.

---

## When something goes wrong

| What you see | What to do |
|---|---|
| `python` is not recognised, or the Microsoft Store opens | Use `py start.py`. If that fails too, install Python again and tick **Add python.exe to PATH** |
| It says you need Python 3.11 or newer | Install a newer one, delete the folder `.venv`, and run `python start.py` again |
| The install stops or hangs | College Wi-Fi often blocks it. Use your phone's hotspot |
| Port 8000 is already in use | An older copy is still running. Close its window. Or use another port: `$env:PORT=8001` in PowerShell, `set PORT=8001` in Command Prompt, `export PORT=8001` on a Mac, then start again |
| The page looks old after you changed a file | Ctrl+Shift+R |
| There is no sound | Click anywhere on the page once. Browsers don't allow sound before that |
| The strip says "stand-in, no key" though you added the key | Save `.env`, stop the game and start it again. The file must be called `.env`, not `.env.txt` |
| "The server isn't answering" | The terminal with `python start.py` must stay open. Read its last lines |
| A screen says it has a mistake in it | The message shows the file and the line. Paste it to your AI |
| The microphone doesn't work | It needs `http://127.0.0.1:8000` or a real https address. Click the icon next to the address and allow it |
| `git pull` says you have unstaged changes | Commit your work first, then pull |
| `git pull` says there is a conflict | Two people changed the same file. Run `git rebase --abort`, and talk to the other person before you do anything else |
| **The key was pushed or posted by accident** | Go to dashboard.sarvam.ai **now**, delete that key and make a new one. Removing it from the file isn't enough, because Git remembers it |

---

## What you just got

- The whole game, playable from the first click to the last page, in a plain form.
- The rules, the saving, the server, two stories, the sounds and all the drawings, finished.
- A picture of how every screen should look, in `docs/screens`.
- Tests that play the game by themselves, so four people can change it at once without fear.

What's left is making each part excellent. That's what the four work files are for.
