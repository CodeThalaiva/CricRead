# Design decisions

**28 December: the new look, "a stadium of books", chosen by Ansh.** Pitch green and ball red, thick letters with a hard layer below, buttons that go down, and another place in the stadium behind each screen. Colours and buttons: `app/core/base.css`. The layout of each screen: `app/core/stadium.css`. What lies behind it: `app/core/place.js`. There is no night and no morning any more (Ansh, 28 December): stopping saves the page, coming back opens it, and the presenter's questions are a button for whoever wants them. After the umpire has decided, and before the book opens again, somebody from the story phones (app/screens/call.js, locked by Ansh on 28 December): every time and in every book, whatever they press after he has decided, from finished pages only, never after a serious reason (Ansh, 28 December, late: "mandatory for all the books"). Hanging up always lets them go. Since 28 December, evening, the phone has the shape of an iPhone, with its side buttons and the black pill, drawn flat in black with one light line. It buzzes while it rings. Inside are the colours of the game, a speech bubble for what the caller says, and no outlines or hard layers (Ansh: "make it look like an iphone", "keep the game theme", "a bit lesser gamish, make the lining black"). On a real phone the call fills their own screen. The first screen of the landing page (Ansh, 28 December): the red book leans on the grass in front of one row of books, big words on the left. The book opens into the stadium: that opening is locked. The reading page is locked as it is: the book with its dark red cover on the dark wooden desk. Where the older notes below say something else about looks, this wins.

"Locked" is final. Never change it without asking. How we work: `docs/design-playbook.md`.

| Date | What | Options shown | Chosen | Why, in the user's words | Status |
|---|---|---|---|---|---|
| 26 Dec | Umpire screen | 3: big screen, one floodlight, his notebook | One floodlight | "B" | approved before the playbook |
| 26 Dec | Content: one question and one main button per screen | 1 list | The list below | "Yes" | approved |
| 26 Dec | Three rules | none | See below | "Always show me a picture. Innovative, not slop. Always your top 5." | approved |
| 26 Dec | The look of the whole website | Ten scroll ideas, five pen styles, six page ideas | Big words, drawn with one pen | "lets lock this theme and design throughout" | **locked** |
| 27 Dec | Umpire screen, in the locked look (until 28 Dec) | Five: sound line, big screen, ball tracking, in the book, the door | The door. The big words are plain English and say what is happening | "5 the door", "make it clear and simpler" | **locked**, replaces the floodlight |
| 27 Dec | The book on the reading page | Five: lamp-lit desk, morning window, on the ground, inside the page, late-night lamp | The dark desk of the late-night lamp for all three papers: white by day, cream in the evening, lamplight at night | "it should look real", "the background which was in 5 should be there for day and evening as well, because it should be identical throughout" | approved |
| 27 Dec | The menu | Five: the ball marks your page, the scoreboard, full page, page tabs, the boundary rope | The scoreboard: a dark board, and the page you are on is the white tile. At the bottom on a phone, and never while reading | "Picture 2" | approved |
| 28 Dec | Umpire screen, "The score" | Three: the book, one question, the score | The score. Left: the runs, how far the next fifty is, fifty marks. Right: one question and one white box to speak or type in | "i like the 3rd one", and the team agreed | approved, replaces the door |
| 28 Dec | Language of the umpire screen | Hinglish, same as the book, or one of 11 | All three, in a chip with a globe. Hinglish until they pick. Sarvam translates the words live, so a new line is there in every language. Only this screen for now | "keep dynamic translation not static", "dont do changes to the whole website as of now" | approved |
| 28 Dec | Credit for Sarvam | Three: a live label, a signature, a list of products | The live label, only while Sarvam is really listening, thinking or speaking, and the small signature. Never on the reading page | "A + B" | approved |
| 28 Dec | A voice you can see, and credit for Sarvam everywhere | One | A badge with bars that follow the real sound, in Sarvam's orange and indigo, "Speaking" or "Listening", and "Powered by Sarvam" under it. On every screen that speaks or listens, only while it does. On the reading page only during the call after a page turn | "every page where we are listening or where we are speaking, make an animation of voice, and right below that powered by Sarvam" | asked for, waiting for a look at the pictures. Replaces "only on the umpire screen" |
| 28 Dec | Leaderboard: every run an account has ever read | Five styles, then two dramatic ones: podium night, giant screen | The giant screen: the stadium at night, floodlights, the leader in gold, the reader in red, flip tiles | "make it more dramatic, it shouldnt be simple", "i liked this" | approved |
| 28 Dec | Who gets in | None, a rule | Somebody new sees only the landing page. Any button leads to the login page, and after logging in, signing up or continuing as guest they get what they had pressed. Changed on 29 Dec: having played here before opens nothing. A guest chooses again in every new visit, and their books and runs are still there. `isIn()` in `app/core/state.js` | "for a user who just came nothing should be accessible except landing page" | asked for |
| 28 Dec | Selection Day | Polite cards, books as mascots | The books are characters who quarrel about who gets read. Sarvam invents each one from its pages, and its cartoon is put together from parts, so added books compete too. The reader chooses who may come. Two rounds, a super over, one review | "let the books convince me", "the engine dynamic for the arguments, humour, cartoon generation" | asked for |
| 28 Dec | The Book Specialist | None, asked for | A live talk on the shelf page: green waves listen, orange and purple waves speak, "Powered by Sarvam". It is on the shelf and never beside a page, so the reading stays silent | "a voice agent with whom I can talk live regarding books" | asked for |
| 29 Dec | The Book Specialist, after twenty test readers | None, a review | He says that he is an AI made with Sarvam. He greets, makes a small sound while he thinks, and answers in one or two sentences with the title. The books he names stand beside him. A yes takes the book, sad readers get no jokes, and a fight takes about 80 seconds instead of 125 | "do an end-to-end review of it completely as a user" | asked for |
| 29 Dec | The argument of the books | One script for all, every book as its own agent, gaps between ready lines, a scene from a plan | A scene from a plan: the engine decides who tells which true moment and who finds the catch, Sarvam 105B writes it in English several times, Prism picks the best version of each line, and it is said again in the reader's language. The host says why somebody goes, the question belongs to the argument, and each answer shows the faces it helps | "their lines might make a fun sound, but they're not as accurate", "make the question also like that the user understands what's going on" | asked for |
| 29 Dec | How the books sound | Sentence by sentence as before, one breath, directed pieces | One breath at full expression in the mood of the moment (melody 16 semitones instead of 11), every voice at its own measured speed, and people who can't wait speak into each other | "very artificial... stress on the word... they interrupt each other" | asked for |
| 29 Dec | Talk, on the shelf page | A box with a picture, plain text | Plain text and one small button | "only the talk button should be a button" | asked for |
| 29 Dec | How fast the books speak | As they were (4 to 5 words a second), relaxed | Relaxed: about 2.6 words a second, which is close to the speed each voice has by itself. Measured on a whole recorded round, because on single sentences we had first made them too slow. A third to three quarters of a second between two people, only one of them cuts in per round, and shorter lines instead of faster ones. A woman's voice says "rahi hoon" | "it feels as if they're in a hurry. Let them take their time" | asked for |
| 29 Dec | The other ways to a book, on the shelf page | Text and one button, three buttons of one family | Three buttons of one family (Talk to the Specialist, Let the books fight, Add your own book). Each ends in an i, and that opens a picture, three steps and one button | "these three buttons designed nicely together with the i button" | asked for |
| 29 Dec | In which language they talk | Hindi and English only, a setting, asked when they press Talk | Asked when they press Talk, and after that it follows what they say, in all 11 languages of Bulbul. "Can you switch to Gujarati?" turns the Specialist and the books at any moment, and the books start again with the line that was not understood. Own letters, with English below. Each language has five voices or more on the stage: its own first, then neighbours, because a voice speaks every language and Saaras understands it as well as a native one | "Do this for all the languages and keep rest everything same" | asked for |
| 29 Dec | How the Book Specialist listens | 0.85 seconds of quiet ended every sentence | They may stop to think: the answer is asked for at the first pause and thrown away if they go on. They can talk into his sentence, and he stops (on an iPhone they tap). A question gets its answer first, about the book they are talking about | "sometimes it starts speaking in the middle of it" | asked for |
| 29 Dec | How a title is said | As it is written, spelled for the voice | Every title has a spelling for the voice in each language (`voice/titles.json`), and the screen keeps the usual one. For an added book Sarvam writes it once, when the book is cast. "Band Haveli" was read like a music band | "you're saying band Haveli instead of Band Haveli" | asked for |

## The three rules

1. Always a picture first. Code only after it is approved.
2. Innovative, like the work of a proper UI/UX designer. Never slop.
3. Always the top 5 designs to choose from.

## One question, one main button

| Screen | Its question | Its main button |
|---|---|---|
| Home | What do I play? | Play a Super Over |
| Toss | What are the rules? | Start |
| Upload | Can I use my own book? | Roll the pitch |
| Reading | What happens next? | Turn the page |
| Cheer | What did I score? | Read on |
| Umpire | Why are you leaving? | One more page |
| Wicket ball | What do you remember? | That's what I remember |
| End of the day | How did I do? | Good night |

## The locked look: Big words

On every screen since phase 1. The colours, type and buttons are in `app/core/base.css`, and every drawing is in `app/core/art.js`. Use those before you make your own. The pictures in `docs/screens` show the old look.

- **One pen.** Everything is drawn: one dark line (ink), one quiet line (dim), white faces. A solid is a rounded outline with one crease inside it.
- **Two strong colours, each with one job.** Green is the main button and links. Red is the ball, and what counts right now: the score, the digit, a wicket, the closed book. Every page has some of both, so that it never turns all green.
- **The words are as big as the drawing.** Left side, large, short. One sentence under them at most.
- **One filled green button per view.** The others are an outline.
- **Reading stays silent and still.** The look never moves anything on the reading page.

| Name | Colour | For |
|---|---|---|
| ground | `#E3EDE7` | the page |
| field | `#CFE0D6` | the grass |
| face | `#FFFFFF` | books, paper, the pitch |
| ink | `#0F2A1E` | words and the pen line |
| dim | `#86A494` | the quiet line |
| soft | `#4A6156` | small text |
| green | `#0E5A3A` | the main button, links, what is safe |
| red | `#C8162C` | the ball, the score, the digit that counts, a wicket |

| Piece | How |
|---|---|
| Big words | `class="big"`: at most one per screen, and it says what is happening |
| The main button | `class="btn red"`. It is green. The name stayed because the automatic test presses it |
| Another button | `class="btn"`, an outline. A small way out is `class="link"` |
| A field to type in | `class="box"` |
| The empty space at the sides | `var(--side)` |
| A drawing | One pen drawing on a page, and only where the page would look empty: `art.bookpitch()` on home, `art.horizon()` as the last line, `art.pages()` for an upload, and one sign on every book cover (`SIGNS` in `art.js`) |
| The reading page | It is a book: a page as wide as a real one, straight edges on both sides (not for long-worded scripts), both pages filled to the last line as one text that runs on from left to right, last lines level, a book face for every script, a title and a big first letter on the first page, the time in the lower corners, and a corner to turn. It lies on a dark wooden desk under a lamp, in a red leather cover with white stitches and a ribbon. The pages bend into a deep fold, and their edges at both sides show how far they are. The desk and the cover never change. Day, evening and night change only the paper, and the words are dark on all three. `docs/screens/16-reading.jpg` shows it, `app/core/book.js` draws it. A phone joins both pages into one long one that scrolls, with small margins and slim bars, so that it shows as much as it can, and under the text it says in plain words what the page is worth and what comes next. The question has a page of its own. Everything that helps with reading waits behind Aa |
| A phone | The main button fills its row. A rule for a low laptop must also say `min-width`, or it hits phones too: their window is only about 660 high |

Type (changed again 27 December, the user picked number 17 of seventeen, in thickness D of six): Funnel Display for everything, 450 thick in big words, titles and scores, 400 and 600 in small text and buttons. Anek for Indian scripts, Literata for the pages of a book. The name of the website is CricRead, in one word.

## The match ticket (locked, 27 December)

A finished book becomes one picture to send to friends: a white ticket on red, with the name, the book, the score and the overs. `docs/screens/12-ticket.png` shows it, `app/core/ticket.js` draws it in the reader's browser. A book of more than three overs shows its fours, sixes and wicket balls instead. A phone shares it, a laptop saves it.

## The presenter and the radio (locked, 27 December)

**The unwritten page** (`docs/screens/14-presenter.png`, `app/screens/stumps.js`): after the day's play, up to three questions about today's pages. The guess about tomorrow is written in red on the next page, which is still empty, and comes back the next morning. Good night is always there.

**The record** (`docs/screens/13-radio.png`, `app/screens/radio.js`): the innings as a record, one line for every scoring page, white for what plays now. A list shows all five parts of the show. Below stand only facts that were counted, and nothing unkind.

## The demo (new on 28 December)

The demo is the real game now: the same book, umpire, phone, memory test and ticket as everywhere, in a frame, with the tiny story of `shared/demo.json`. Before it stands one page, "Play one over.", and under the game one line with the next thing to try (Ansh: "simulate the demo right as the game, make it exactly the same and minimalise the introduction page"). So a change to the game changes the demo too. What follows is how it was before.

`docs/screens/15-demo.png`, `app/screens/demo.js`, story in `shared/demo.json`. It took the place of "Play a Super Over" on the home page. The full story 2:17 stays on the shelf.

One short story, two days, about six minutes, 13 runs. A map with ten stops, one warm-up question, and before every stop a card with two answers: What is this? What do you do? A strip below says what to do now, how long it still takes, and has Map and Skip. It covers nothing. A stop opened from the map ends on the map again.

Most of it is the real website in a frame, with a sample book. Nothing is saved, counted or uploaded. Three things are only like this in the demo: the umpire has a face, the last ball asks one question (one thing remembered is enough, and nobody stays out), and the next day comes at once.
