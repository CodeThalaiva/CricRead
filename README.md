# CricRead

**Reading made interesting, using the theme of cricket.** A reading website for people who start books and never finish them.

In the classroom game, you open a book anywhere and the last digit of the page number is your score. Nobody ever reads the book. Here, a page scores only after you've read it. A Hindi commentator calls every page, three stumps test what you remember, and if you try to quit, the third umpire asks you why, in any Indian language, and argues with you.

Built for the Sarvam Year-End Hackathon, in the Read More Books track.

- **Play it:** https://book-cricket-164m.onrender.com
- **Watch it:** _video link goes here_

![Between two pages, the stadium wakes up](docs/cheer.png)

## Run it on your laptop

You need Python 3.11 or newer, and Chrome or Edge.

```
git clone https://github.com/CodeThalaiva/CricRead.git
cd CricRead
python start.py
```

It sets itself up the first time, and opens the game. Without a Sarvam key it still runs, with a simple stand-in for the umpire and the voices that are already recorded. To hear everything, paste your key into `.env` and start again.

## What Sarvam does here

Take Sarvam out, and there is no commentator, no umpire and no game.

| In the game | Sarvam |
|---|---|
| Nine voices: a caller or a poet, a friend next to him, the umpire, the presenter and the people of the show | Bulbul v4 Flash |
| What they say, written live about the page you've just read | Sarvam 105B Conversations |
| Hearing your excuse in 22 Indian languages and English | Saaras v4 |
| Judging your excuse, and which stumps are still standing | Prism |
| The twelfth man, who explains a hard line in your language | Mayura |
| Turning your own book into pages, stumps and twists | Document AI, Sarvam 105B, Prism |

Every call is in [`voice/sarvam.py`](voice/sarvam.py), one function for each job.

## Check it

`python start.py test` runs the checks, then plays the whole game in a real browser. It needs no key and costs nothing.

## Find your way around

| Folder | What's inside |
|---|---|
| `app` | The website. One file for each screen |
| `voice` | The umpire, the commentators and every Sarvam call |
| `books` | Turns a file into a book you can play |
| `shared` | The books, the prepared lines, and [the contract](shared/API.md) between the browser and the server |
| `docs` | [The whole project in one file](docs/1-HANDOVER.md), the setup, who does what, and a picture of every screen |

## Credits

*The Hound of the Baskervilles* comes from Project Gutenberg, and the text of *Godaan* from the Internet Archive. Both are out of copyright in India. The stories *Band Haveli* and *2:17*, the drawings and the characters are our own. The commentators are not based on any real person.

Fonts: Geist, Literata, Anek, Mukta, Teko, the Tiro family, Noto Serif Malayalam, Atkinson Hyperlegible, Caveat and Baloo 2, under the SIL Open Font License (`app/fonts/LICENSE.txt`). Page turns: GSAP, under its standard licence. Every voice is Sarvam's, and the crowd too: 33 Bulbul voices in 11 languages.
