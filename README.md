<div align="center">

# CricRead

**Reading made interesting, with the rules of book cricket.**

[![Checks](https://github.com/CodeThalaiva/CricRead/actions/workflows/test.yml/badge.svg?branch=main)](https://github.com/CodeThalaiva/CricRead/actions/workflows/test.yml)
![Python 3.11+](https://img.shields.io/badge/Python-3.11%2B-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![Plain JavaScript](https://img.shields.io/badge/JavaScript-no%20framework-F7DF1E?logo=javascript&logoColor=black)
![Powered by Sarvam AI](https://img.shields.io/badge/Powered%20by-Sarvam%20AI-E0263E)

**[Play it now](https://book-cricket-164m.onrender.com)** · [How it works](#how-it-works) · [Run it yourself](#run-it-yourself) · [Architecture](#architecture)

<img src="docs/readme/home.jpg" alt="The CricRead bookshelf, with eight books in seven languages" width="860">

</div>

## About

In the classroom game of book cricket, you open a book anywhere, and the last digit of the page number is your score. Nobody ever reads the book.

CricRead turns that around: **a page scores only after you've read it.** It's for people who start books and never finish them.

- A commentator talks about the page you've just finished.
- Three stumps test what you remember.
- If you try to quit, the third umpire asks why, in the language you speak, and argues with you.

We built it for the Sarvam Year-End Hackathon, in the Read More Books track.

> **To try it:** open the [live site](https://book-cricket-164m.onrender.com) and choose **Continue as guest**. You don't need an account or a microphone. If nobody has visited for a while, the first page can take about a minute to load.

## Features

- **Silent reading.** Nothing moves and nothing makes a sound while you read. The stadium wakes up only between pages.
- **Live commentary.** Lines are written about the page you've just read, as sports commentary or as shayari, in 11 languages.
- **A third umpire who listens.** He understands 22 Indian languages and English, spoken or typed. If your reason is serious, there's no joke and no persuading.
- **Memory tests that judge meaning.** Answer in your own words and in any of those languages, whatever language the book is in.
- **Your own books.** Add a PDF, EPUB, text file, scan or photos. You can start once the first over is ready.
- **Help choosing a book.** Talk to the Book Specialist, or let the books argue about which one you should read.
- **Accounts are optional.** Log in to keep your innings and join the leaderboard, or play as a guest.
- **It keeps working when things fail.** If the internet or an AI call fails, it's called bad light, and nobody loses runs.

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
| *Devdas* | Sarat Chandra Chattopadhyay | Bangla |
| *Indulekha* | O. Chandu Menon | Malayalam |
| *Kanyasulkam* | Gurajada Apparao | Telugu |
| *Ponniyin Selvan* | Kalki Krishnamurthy | Tamil |
| *Shyamchi Aai* | Sane Guruji | Marathi |
| *Band Haveli* | An original story by our team | English |

The longer classics are here as their opening chapters.

## Powered by Sarvam AI

Without Sarvam, there would be no commentator, no umpire and no game.

| In the game | Sarvam model |
|---|---|
| Voices of the commentators, the umpire and the characters | Bulbul v4 Flash |
| Live commentary, and the umpire's replies | Sarvam 105B |
| Understanding speech in 22 Indian languages and English | Saaras v4 |
| Judging excuses and memory answers | Prism |
| Explaining a hard line in the reader's language | Mayura |
| Reading scanned books and photos | Document AI |

Every call to Sarvam is in one file: [`voice/sarvam.py`](voice/sarvam.py).

## Architecture

```mermaid
flowchart LR
    subgraph Browser
        A["Screens<br/>app/screens"] --> B["Rules, sound and microphone<br/>app/core"]
    end
    subgraph Server["FastAPI server"]
        C["voice/<br/>umpire and commentators"]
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
- Passwords are stored only as salted scrypt hashes.

## Run it yourself

You need [Python 3.11 or newer](https://www.python.org/downloads/), and Chrome or Edge.

```bash
git clone https://github.com/CodeThalaiva/CricRead.git
cd CricRead
python start.py
```

The first run installs everything, then the game opens at `http://127.0.0.1:8000`.

**You don't need a key to try it.** Without one, a simple stand-in answers in place of Sarvam, and you hear only the voices that are already recorded. For the full game, put your key in the `.env` file that the first run creates, then start again.

| Setting in `.env` | Needed? | What it does |
|---|---|---|
| `SARVAM_API_KEY` | For live voices and answers | Your key from the [Sarvam dashboard](https://dashboard.sarvam.ai) |
| `DATABASE_URL` | No | A Postgres database for accounts. Without it, they're kept in a local SQLite file |

Never commit `.env`. Git already ignores it.

### Useful commands

| Command | What it does |
|---|---|
| `python start.py` | Starts the game and opens it |
| `python start.py test` | Runs every check, then plays the whole game in a real browser. It needs no key and costs nothing |
| `python start.py look crease` | Saves pictures of a screen in `shots/` |

While the game runs, `/?dev` adds a strip that opens any screen, and `/?fake` uses the stand-in even if you have a key.

## Project structure

```text
app/       The website, with one file for each screen
voice/     The umpire, the commentators and every Sarvam call
books/     Turns a file into a book you can play
shared/    The books, the prepared lines and the API contract
tests/     The checks, and a full automatic play-through
docs/      The design, the setup and the plans
main.py    The server
start.py   One command to set up, run and test
```

**Read more:** [the whole project](docs/1-HANDOVER.md) · [setup](docs/2-SETUP.md) · [API contract](shared/API.md) · [how we use Sarvam](docs/SARVAM.md) · [design decisions](docs/design-decisions.md)

## Contributing

1. Read [`CLAUDE.md`](CLAUDE.md) for the rules of the project and who looks after which files.
2. Run `python start.py test` before you push.
3. Work goes to `main`. The `live` branch is what the website runs.

## Team

| | Looks after |
|---|---|
| [Ansh Darji](https://github.com/AnshDarji) | Voice: the umpire and the Sarvam calls |
| [Saharsh Srivastava](https://github.com/codeforhim) | Books: the shelf and adding your own book |
| [Swastik Gupta](https://github.com/Swastik-Gupta30) | Match: reading, scoring and the wicket ball |
| [Meet](https://github.com/Meeeettttt) | Home: the first screens and the end of the day |

## Credits

- **Books:** *The Hound of the Baskervilles* comes from Project Gutenberg, and the text of *Godaan* from the Internet Archive. Both are out of copyright in India. *Band Haveli*, the drawings and the characters are our own.
- **Voices:** every voice, and the crowd too, is made with Sarvam. No commentator is based on a real person.
- **Fonts:** Geist, Literata, Anek, Mukta, Teko, the Tiro family, Noto Serif Malayalam, Atkinson Hyperlegible, Caveat and Baloo 2, under the [SIL Open Font License](app/fonts/LICENSE.txt).
- **Animation:** GSAP, under its standard licence.
