<div align="center">

# CricRead

**Reading made interesting, with the rules of book cricket.**

[![Checks](https://github.com/CodeThalaiva/CricRead/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/CodeThalaiva/CricRead/actions/workflows/test.yml)
![Python 3.11+](https://img.shields.io/badge/Python-3.11%2B-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![Plain JavaScript](https://img.shields.io/badge/JavaScript-no%20framework-F7DF1E?logo=javascript&logoColor=black)
![Powered by Sarvam AI](https://img.shields.io/badge/Powered%20by-Sarvam%20AI-E0263E)

**[Play it now](https://book-cricket-164m.onrender.com)** · [Try it in three minutes](#try-it-in-three-minutes) · [What Sarvam does](#powered-by-sarvam-ai) · [Run it yourself](#run-it-yourself)

<img src="docs/readme/home.jpg" alt="The CricRead bookshelf, with eight books in seven languages" width="860">

</div>

## About

In the classroom game of book cricket, you open a book anywhere, and the last digit of the page number is your score. Nobody ever reads the book.

CricRead turns that around: **a page scores only after you've read it.** It's for people who start books and never finish them, and who promise themselves every January that this year will be different.

- A commentator talks about the page you've just finished.
- Three stumps test what you remember.
- If you try to quit, the third umpire asks why, in the language you speak, and argues with you.

We built it for the Sarvam Year-End Hackathon, in the Read More Books track.

## Try it in three minutes

Open the [live site](https://book-cricket-164m.onrender.com) and choose **Continue as guest**. You don't need an account or a microphone: everything can be typed.

1. **Take the demo.** Six short page turns: runs, a guess, a memory test, and a commentator who remembers what you read.
2. **Try to quit.** In the demo, press **I want to stop** and give the umpire an excuse in your own language. Then try a serious one, and see what he does.
3. **Let the books fight for you.** Say what you're in the mood for, and five books argue about which one you should take home. Press **Interrupt them** and say: *"Can you switch to Gujarati?"*
4. **Add your own book.** A PDF, or a photo of a page. You can start after the first over.

![Five books as cartoon characters argue on a cricket ground. One speaks Gujarati, with English below it](docs/readme/fight.jpg)

## What's new about it

- **The page number is the score.** Runs can't be bought or tapped for. A page that you skip gives nothing.
- **Quitting is a conversation.** Other apps send a notification after you've left. Here somebody asks why before you go, and lets you go kindly when the reason is good.
- **The book speaks for itself.** The commentator, the memory test, the phone call and the argument are all made from the pages of that one book, also when it's one you've just added.

## Powered by Sarvam AI

Without Sarvam, there would be no commentator, no umpire and no game.

| Sarvam model | What it does in the game |
|---|---|
| **Bulbul v4 Flash** | Every voice: commentators, umpire, characters from the story, the arguing books, and the crowd. Each voice has its own measured speed, and each line its own mood |
| **Sarvam 105B** and **105B-Conversations** | Live commentary, the umpire's replies, the phone calls, the memory questions, the Specialist, and the whole argument between the books |
| **Saaras v4** | Hears excuses, memories and questions in 22 Indian languages and English |
| **Prism** | The judge: sorts excuses, notices when a reason is serious, checks each memory by its meaning, and picks the best of several versions of a line |
| **Mayura** | Explains a hard line in the reader's language |
| **Document AI** | Turns scans and photos of pages into text you can play |
| **Transliteration** and **Language identification** | Hindi in Roman letters, and which language a typed answer is in |

### How the models work together

Nothing is a single call. This is one round of the books' argument:

```mermaid
flowchart LR
    A["Reader speaks"] --> B["Saaras<br/>what, and in which language"]
    B --> C["Our plan<br/>who tells which true moment"]
    C --> D["105B<br/>several versions in English"]
    D --> E["Prism<br/>best version of each line"]
    E --> F["105B<br/>said again in their language"]
    F --> G["Prism<br/>does it still mean the same?"]
    G --> H["Bulbul<br/>one voice for each book"]
```

- **Nobody waits.** The next lines are written while the reader is still on the page, or while the books are still talking.
- **Lines are checked before they are spoken.** What the commentator tells is compared with the pages it comes from, and in the argument a line that says something else than its English is thrown away.
- **No spoilers.** Only pages that the reader has finished are sent.

Every call to Sarvam is in one file: [`voice/sarvam.py`](voice/sarvam.py).

## How it works

You read two facing pages at a time. The number on the left page decides the ball:

| Left page ends in | What happens |
|---|---|
| **2**, **4** or **6** | You score 2, 4 or 6 runs |
| **8** | You score a single |
| **0** | Wicket ball: the book shuts, and you say what you remember |

Five balls make an over. On a wicket ball, remember two of the three things and you're not out. Skipping through pages scores nothing.

| Reading | Wicket ball | Third umpire |
|---|---|---|
| ![An open book on a dark desk, with the score above it](docs/readme/reading.jpg) | ![Three stumps, each with something to remember](docs/readme/wicket.jpg) | ![The umpire asks why the reader wants to stop](docs/readme/umpire.jpg) |

### On the shelf

| Book | Author | Language |
|---|---|---|
| *The Hound of the Baskervilles* | Arthur Conan Doyle | English |
| *Godaan* | Munshi Premchand | Hindi |
| *Devdas* | Sarat Chandra Chattopadhyay | Bengali |
| *Indulekha* | O. Chandu Menon | Malayalam |
| *Kanyasulkam* | Gurajada Apparao | Telugu |
| *Ponniyin Selvan* | Kalki Krishnamurthy | Tamil |
| *Shyamchi Aai* | Sane Guruji | Marathi |
| *Band Haveli* | An original story by our team | English |

The longer classics are here as their opening chapters.

## Features

**While you read**

- **Silence.** Nothing moves and nothing makes a sound. The stadium wakes up only between pages.
- **Live commentary** about the page you've just finished, as sports commentary or as shayari, in 11 languages.
- **Memory tests that judge meaning.** Speak or type in your own words, in any of 22 Indian languages or English. You see what was heard before you send it.

**When you want to stop**

- **A third umpire who listens.** He asks why, argues with a weak excuse, and lets you go with a good one.
- **A phone call from the story.** A character rings before you leave.
- **A New Year resolution that calls you back.** One over a day, about five minutes, in your own calendar.

**When you don't know what to read**

- **A Book Specialist you can talk to**, in 11 languages. Pause, interrupt or switch the language, and the Specialist follows.
- **Books that argue.** Each one is a character with its own voice, and makes its case with true moments from its own pages.
- **Your own books.** A PDF, EPUB, text file, scan or photos. You can start once the first over is ready.

An account is optional. If the internet or an AI call fails, it's called bad light, and nobody loses runs.

## Architecture

```mermaid
flowchart LR
    subgraph Browser
        A["Screens<br/>app/screens"] --> B["Rules, sound and microphone<br/>app/core"]
    end
    subgraph Server["FastAPI server"]
        C["voice/<br/>umpire, commentators,<br/>Specialist and arguing books"]
        D["books/<br/>turns files into playable books"]
        E["accounts.py<br/>logins and leaderboard"]
    end
    B -->|"/api"| C
    B -->|"/api"| D
    B -->|"/api"| E
    C --> F["Sarvam AI"]
    D --> F
    E --> G[("Postgres or SQLite")]
```

| Part | Technology |
|---|---|
| Website | Plain JavaScript, HTML and CSS, with GSAP for some animations. No framework and no build step |
| Server | Python and FastAPI |
| Accounts | Postgres on the live site, SQLite on a laptop |
| Checks | pytest and Playwright, run by GitHub Actions on every push |
| Hosting | Render |

**Built-in safeguards**

- The Sarvam key stays on the server and never reaches the browser.
- The commentators and the memory tests use only pages the reader has finished, so there are no spoilers.
- Buttons and messages that Sarvam translates are put back into English and compared before anybody sees them.
- When Sarvam is busy, the server waits a second and asks again.
- Passwords are stored only as salted scrypt hashes.
- **Safety first.** Grief and illness get kind words and no joke. If someone says they want to die or hurt themselves, the game stops. They see [Tele-MANAS](https://pib.gov.in/PressReleasePage.aspx?PRID=1866498), India's free helpline, with one button to call. Prism decides this from the meaning, in any language, wherever a reader can talk to the game.

## Run it yourself

You need [Python 3.11 or newer](https://www.python.org/downloads/), and Chrome or Edge.

```bash
git clone https://github.com/CodeThalaiva/CricRead.git
cd CricRead
python start.py
```

The first run installs everything, then the game opens at `http://127.0.0.1:8000`.

**You don't need a key to try it.** Without one, a simple stand-in answers in place of Sarvam, and you hear only the voices that are already recorded. For the full game, put your key in the `.env` file that the first run creates, then start again.

<details>
<summary><b>Settings and commands</b></summary>

| Setting in `.env` | Needed? | What it does |
|---|---|---|
| `SARVAM_API_KEY` | For live voices and answers | Your key from the [Sarvam dashboard](https://dashboard.sarvam.ai) |
| `VOICE_CHARS_A_DAY` | No | How many characters Bulbul may speak in a day, so that nobody can empty the account. 150,000 if you don't set it |
| `DATABASE_URL` | No | A Postgres database for accounts. Without it, they're kept in a local SQLite file |

Never commit `.env`. Git already ignores it.

### Useful commands

| Command | What it does |
|---|---|
| `python start.py` | Starts the game and opens it |
| `python start.py test` | Runs every check, then plays the whole game in a real browser. It needs no key and costs nothing |
| `python start.py look crease` | Saves pictures of a screen in `shots/` |

While the game runs, `/?dev` adds a strip that opens any screen, and `/?fake` uses the stand-in even if you have a key.

</details>

<details>
<summary><b>Project structure</b></summary>

```text
app/       The website, with one file for each screen
voice/     The umpire, the commentators, the arguing books and every Sarvam call
books/     Turns a file into a book you can play
shared/    The books, the prepared lines and the API contract
tests/     The checks, and a full automatic play-through
docs/      The design, the setup and the plans
main.py    The server
start.py   One command to set up, run and test
```

</details>

<details>
<summary><b>Contributing</b></summary>

1. Read [`CLAUDE.md`](CLAUDE.md) for the rules of the project and who looks after which files.
2. Run `python start.py test` before you push.
3. Work goes to `main`. The `live` branch is what the website runs.

</details>

**Read more:** [the whole project](docs/1-HANDOVER.md) · [setup](docs/2-SETUP.md) · [API contract](shared/API.md) · [how we use Sarvam](docs/SARVAM.md) · [design decisions](docs/design-decisions.md) · [where it stands today](HANDOVER.md)

## Credits

- **Books:** *The Hound of the Baskervilles* comes from Project Gutenberg, and the text of *Godaan* from the Internet Archive. All the authors of the classics on the shelf died more than 60 years ago, so their books are out of copyright in India. *Band Haveli*, the drawings and the characters are our own.
- **Voices:** every voice, and the crowd too, is made with Sarvam. No commentator is based on a real person.
- **Fonts:** Geist, Literata, Anek, Mukta, Teko, the Tiro family, Noto Serif Malayalam, Atkinson Hyperlegible, Caveat and Baloo 2, under the [SIL Open Font License](app/fonts/LICENSE.txt).
- **Animation:** GSAP, under its standard licence.
