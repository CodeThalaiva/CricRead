# How we designed and built a frontend together

*The complete story of the "NDR Rescue" website, as a handover for another project. Written on 26 December 2026 by the Claude that worked on it, from the real history: 47 commits, the user's messages, the drafts and the code. All times are Indian time. Quotes are shortened, translated from Hinglish where needed, and spelling is corrected.*

## 0. Read this first

**To the Claude in the other chat:** the user asked me for this text so that you can work with them the way we did, and avoid the mistakes I made.

1. **Learn the way of working, not the look.** The blue sky, the globe, the monuments and the truck belong to NDR Rescue. Your project needs an idea of its own.
2. **The user decides, you propose.** Nothing goes into the real pages before the user writes "approved".
3. **If an earlier message about design says something else, this text counts.**

**Do this now, and nothing more:**
- Save this text as `docs/design-playbook.md`.
- Put the rules from part 11 into `CLAUDE.md`.
- Answer the user in at most ten lines: how you will work with them, at which step of part 10 the project is, and what you need from them first.

**What is inside**

| Part | Content |
|---|---|
| 1 | The short version |
| 2 | Who did what: the user, Claude, the repositories, other AIs |
| 3 | The whole story, step by step |
| 4 | What we learned, and the mistakes |
| 5 | The finished design system, with exact values |
| 6 | Movement: the idea, the list, the timing, the technique |
| 7 | How the frontend code is organised |
| 8 | How drafts were made and shown |
| 9 | How everything was checked |
| 10 | The process for your project |
| 11 | Rules for `CLAUDE.md` |
| 12 | First questions for CricRead |
| 13 | Working code to copy |

---

## 1. The short version

| | At the start | At the end |
|---|---|---|
| Pages | 4 plain pages. Everything worked, nothing was designed | 9 designed pages for phone and laptop |
| Styles | 139 lines of CSS | 795 lines of CSS in three files |
| Built with | React, TypeScript, Vite | The same. Only fonts were added. No design library, no animation library |
| Time | | About ten hours on three days, with other work in between |

**What happened:** in the first hour we looked at more than 100 drafts, and even built two of them. None became the final look. Then the user gave three simple rules and two reference pictures, and 32 minutes later the design was approved. After that we built it for real, added one special moving moment, designed the pages for the team, and spent the last day making everything follow one standard.

**Five things decided the result:**
1. **Rules before styles.** "Simple, plain English, only pictures that explain something" helped more than 100 drafts.
2. **Reference pictures.** The user could show what they meant faster than they could describe it.
3. **One idea.** Every element belongs to the same small story: a parcel that comes back on its way.
4. **One decision at a time.** First the colour, then the boxes, then the background, then the special moment.
5. **The user chose, every time.** From numbered pictures, with short answers like "white to dark blue" or "merge 1 and 7".

---

## 2. Who did what

### 2.1 The user: direction, taste and every decision

The user did not write code and never gave a colour code. They said what felt right or wrong, sent pictures, asked the uncomfortable questions and chose. These contributions changed the design the most:

| What the user said or did | What it changed |
|---|---|
| "The landing page was crazy, but the UI inside didn't feel as mesmerising." | Start page and inner pages are always designed together |
| "Make it inclusive and not random. Make it feel like a product launch, and we are the design leads." | The search for styles ended. One idea, one system |
| Three rules: simple for the user and the admin to understand; no "AI slop text" but simple English "understood at first glance"; remove what is there "just for aesthetics", or make it meaningful | **The most important message of all.** The whole website was drawn again from it |
| "In the name of minimalism you removed all the colours. Take one colour palette." Then: "shades of blue" | One colour family, and orange only for problems |
| Reference picture 1: "I liked the white part of this photo a lot. Try that font and style." | White floating boxes, a lighter font, thin lines, round buttons |
| "Blue starts from dark and ends up very light, and vice versa." Then: "I choose white to dark blue." | The background of the whole site |
| Reference picture 2: "Take some inspiration and try making something crazy out of this." | The turning globe, our special moment |
| "Show me the animation of the delivery truck for scrolling." | The truck that drives when you scroll |
| "First I want to try that, then code it." | Preview first became a fixed rule |
| "The earlier 1x was better. There should be a button: only if they click it, they scroll until the circle is back at the start." | I had forced a longer scroll on everybody. The user turned it into a choice: "Drive across India" |
| "The name with the logo looks too vibe coded. Do something brands do to look cool and subtle." | A logo without an icon: the letter u is a U-turn |
| "Go through the entire website as a user would, make a list of changes and implement them." | 20 improvements in one round |
| "What if someone writes a small city no one has heard of?" and "What if there are 20 or 30 cities? This design fails." | Lists instead of tiles, towns that draw themselves, one picture for unknown places |
| "The old one is simpler. The new one is too crowded. I need a good balance of minimalism and elements." | The rule: an element stays only if it answers a question |
| "It is a bit too much zoomed in. It should be 75%." | One line of CSS now sets the size of the whole site |
| "Act like a professional designer before a public announcement": every button, what it does when you hover and click, header, footer, how visible each thing is | Five kinds of buttons, one header, one footer, one system for movement |
| "What is the use of this page?" and "That is a summary, it cannot be a title." | A title says what the page is for. What the numbers say stands under it |
| "I don't approve this design." "10 more options, professional, for a big MNC." "What's your top 3?" "Merge 1 and 7." | The final Orders page |

### 2.2 Claude: drafts, craft and proof

- Drew every draft, always with my own pick and the reason for it.
- Turned short remarks into rules, for example "orange means a problem and nothing else" and "gold is what you press and what went well".
- Had the idea of the globe when the user sent the second reference picture: its glowing curved horizon became the Earth.
- Drew every picture as code: the monuments, the truck, a town for any pincode. Nothing was downloaded.
- Wrote all texts in plain words, in four languages.
- Measured instead of trusting the eye: readability, speed, sideways scrolling, text size.
- Rebuilt the approved drafts as real pages with real data, and looked at every page on phone and laptop.

### 2.3 Repositories and tools

Most of them gave us **rules and ideas, not code**. That is worth knowing before you install a lot.

| Name | What it is | What we really used | In the final website |
|---|---|---|---|
| [Hallmark](https://github.com/Nutlope/hallmark) (MIT) | Design skill with 50 ready looks, rules and a checker | Its gallery for the first round, its rules, and its checker (24 problems became 2, both false alarms) | No look and no code. Its rules live on |
| [genjutsu](https://github.com/AThevon/genjutsu) (MIT) | Animation skill. `cast` animates one thing, `paint` designs a whole look | Its rule "one sentence before any code", "one moving moment per page", and its guides `motion-principles`, `css-native` and `tells` | No code. All our movement follows its rules |
| [unslop-anything](https://github.com/erkamyaman/unslop-anything) (MIT) | Reviewer that finds what looks AI-made | Its scanner, and its way of reviewing as three different people | No code |
| [Hairline](https://github.com/lucasmarkes/hairline) (MIT) | Line drawings that follow the pointer | One round of drafts | Only the idea: our four drawings lean towards the mouse, with our own code |
| Astryx (Meta's design system, MIT) | Components and layout rules | We read its rules for an inbox layout and for spacing | Nothing directly |
| [21st.dev](https://21st.dev) | Ready-made components | Only its public pages, for ideas | Nothing |
| Unsplash photos | Free photos | Backgrounds in the first drafts | Nothing. A photo did not fit a drawn world |
| Fontsource | Fonts as packages | Wix Madefor Display and Text, Newsreader, Anek Devanagari, Anek Tamil | **Yes, all five** |
| Playwright, axe, ffmpeg | Browser robot, accessibility check, film tool | Hundreds of pictures, short films, all measurements | Not part of the site |
| A private preview page | One link that I updated again and again | The user touched every draft on their own phone | Not part of the site |

**My advice:** use three skills, one job each: Hallmark before you build, genjutsu while you build, unslop-anything after you built. Keep the others for the day the user asks for something special.

### 2.4 Other AIs as critics

The user asked other AIs for a review. One of them got pictures of our finished pages and the question what a judge sees in ten seconds. It found true things I no longer saw, for example an empty half circle on a page that had no data yet. Other points were out of date or wrong. So every point was checked on the real page before anything was changed.

---

## 3. The whole story, step by step

### Step 1. Raw pages (23 December, 00:48)
Four pages in plain style: start, customer chat, orders, proof. The complete product worked behind them. **This order was right:** we never had to design something that did not exist yet.

### Step 2. Content first (00:59 to 01:02)
Before any style I improved what the pages say: orders that need a person on top, the agent's decisions next to the chat, simple words instead of code words, and one font family for English, Hindi and Tamil.

### Step 3. The search for a style (01:06 to 02:09)
The user sent an article about design skills and asked me to follow it.

1. **Looks for the start page:** 3, then 4 more, then 3 more, then all 50 looks of the Hallmark tool as a numbered gallery. The user picked number 6, "Dusk": a sunset photo with a dark glass panel. I built it.
2. **The inner pages looked flat** next to it. I showed 12 styles for them, all in one picture. The user had meant one picture per style: on a phone you cannot judge twelve at once.
3. **10 background photos.** The user was not convinced: the photo should match the theme and the project. I chose a bridge in Mumbai and built it.
4. **"I don't enjoy the structure."** So 3 completely new layouts, then 20 more. The user mixed three of them, and I drew 5 blends.
5. **Five more tools** from the user, and 6 more styles on one page with a switch.

**Result:** 116 drafts in about an hour, two styles built, both thrown away. **Lesson:** "give me more options" did not mean that the user wanted 100 options. It meant that something was missing: nobody had asked yet what this should feel like, and why.

### Step 4. One idea instead of many (02:11 to 02:26)
The user wanted it "not random", like a product launch. I stopped showing styles and wrote one sentence: *"The second knock: one box, one door, one day."* The whole page followed a single parcel, with one drawing style, one font and one colour code. When the user said that only the sunset photo was wrong, I understood why: everything else was drawn, so a photo broke the world. I drew the sky instead. Then I showed the entire website in pictures: 9 screens, each on laptop and phone.

This idea did not stay, but the method did: **one sentence, and everything follows it.**

### Step 5. The three rules (02:30 to 02:34)
The user looked at it and gave the three rules from part 2.1. I drew everything again:

| Before | After |
|---|---|
| "The second knock." | "Failed delivery? Fixed in one chat." |
| "Ask ten times. One van comes." | "One order, one delivery" |
| "Come on in." | "Team sign in" |

The house, the kite, the clouds, the changing sky and a knocking sound went out. Four diagrams stayed, because each one explains something. Every page got one question and one main button.

### Step 6. Colour (02:35 to 02:41)
I had thrown out the colours together with the decoration. The user saw it at once. I showed 6 palettes, all inspired by India. The user took none of them, but now knew what they wanted: "shades of blue". I added one rule: **orange means "failed" or "needs a person", and nothing else.** From then on, problems jumped out of the page by themselves. (Gold came later, in step 11.)

### Step 7. Boxes (02:41 to 02:52)
With the first reference picture we went to white floating panels. The font in it was already ours, I had only made it too heavy. Then came the longest detour: see-through boxes, 5 levels of thickness, complete glass, and at the end "Leave this, keep it white."

**That was not wasted.** The user had to see both extremes to be sure. And I measured each version: with full glass, 38 of 1,015 texts stood on a changing background. With a white layer behind the text it was 1.

### Step 8. Background (02:52 to 02:58)
Five blue gradients were not it. Then the user described the wish in one sentence: dark at one end, almost white at the other. Three versions of exactly that, and the choice was made: white to dark blue.

### Step 9. The special moment (02:58 to 03:02)
The second reference picture had an elegant serif headline with an italic line, a glowing curved horizon, fine grain, and the product rising from below. I did not copy it. I asked what the horizon could mean **for us**. The answer: it is the Earth. India's monuments stand on its curve, the world turns under our van, and every failed parcel it passes gets fixed. You can spin it with your finger.

The user: "This is what I wanted eventually. Design approved and finalised."

### Step 10. Built for real (03:13)
Eleven minutes later the approved design was the real website. The draft was not copied. It was rebuilt in React, with real data and with the live agent in the chat box.

**A design also tests the product.** Its main button, "Change the delivery time", was not allowed by our server in exactly the case it was drawn for. We found the gap only because the design was honest about what a person needs there.

### Step 11. Gold, truck, tour and logo (03:17 to 03:58)
- **Gold:** four golden pictures, then the whole website in three versions: golden horizon, golden touches, both. The user chose "only golden touches". The rule: gold is what you press and what went well.
- **The truck:** your scroll drives it. Down is forward, up is backward. When the globe leaves the screen, the truck continues on a small road at the top with four stops. Each stop is an orange parcel that turns gold. So it is decoration **and** shows how far you are.
- **The tour:** I made the scroll over the globe longer for everybody. The user preferred the old one and had the better idea: a button. Only who presses "Drive across India" gets the long ride through all seven cities, with a counter and a Skip button.
- **City lines:** each city should speak its own language. I tested the seven sentences with our real agent, and it did not understand three of them. The picture said "Booked", so it had to be true. We changed the sentences.
- **Logo:** a coloured square with an icon next to a plain name is what every template has. I drew five names where the letters do the work. The user chose the U-turn: a parcel on its way back turns round.

### Step 12. Walking through as a user (04:00 to 04:10)
I used the site as three people: a visitor, a customer and a team member, and wrote down every place where I got stuck. 20 improvements came out. Examples: there was no way to finish an order, some orders were hidden in the wrong list, STOP could be tapped by mistake, the same number appeared three times, and a broken link had no helpful page.

### Step 13. Pages for the team (23 December, 10:07 to 12:54)
1. **From questions, not from charts.** I walked through an admin's day: "What should I do first?", "Did the parcels really come?", "Who is right, the customer or the courier?" Each question became an element.
2. **5 layouts, then 10 designs** in which the picture is the analysis. The user asked which three or four fit together. I suggested four, and each one answers a different question.
3. **"Improve this part."** I drew 7 looks, of everything. The user had meant only the one part we were talking about. Then the important question came: "What if there are 20 or 30 cities?"
4. **Built to grow.** One row per city, the worst on top, the good ones folded away. I tested it with 312 cities. Each town now draws its own picture from its pincode: sea, hills, desert, river or plains, plus buildings. Unknown places get a pin with a parcel. No city is special any more.
5. **Too much.** I was so happy with the towns that I put them behind every page and above every order. The user: too crowded. The page "Today" went from nine boxes to one main picture.
6. **Locked.** Two films of about one minute, old and new start page. "The current design with the old landing page. Locked."

### Step 14. One standard (24 December, 14:34 to 17:17)
- **Size:** everything on a laptop became 75%. Afterwards 95 texts were too small, so small text got a minimum of 12 pixels.
- **Buttons, header, footer, login, movement:** from the user's designer brief. Details are in parts 5 and 6.
- **Language menu** inside the chat: it asks the open question again in the new language.
- **A bug from the user's phone:** when logged in, the header had one more row and pushed the menu into the headline. I had only looked at that page logged out.
- **Titles and summaries:** "Mornings hold. Evenings do not." is a finding, not a title. Now each title says what the view is for, mostly as a question. The finding stands below it and is worked out from the numbers by a fixed function. No AI, so the same numbers always give the same words.

### Step 15. The Orders page (24 December, 20:42 to 21:58)
The user wanted filter and sort "like standard professional websites". I added them and rebuilt the page **without showing a draft first**. Answer: "I don't approve." So we did it properly:
1. Four layouts, then ten, all drawn in one fixed standard: one table, text on the left, numbers on the right, one style for labels, orange only for late, gold only for the next step.
2. "What's your top 3?" I ranked them with reasons.
3. "Merge 1 and 7." Four key numbers on top, one table, the customer's last message in it, one button per order, and a click opens the order on its own page.

After it went live, the start page suddenly looked broken. The new styles used the same class names as a small example picture there. I had checked that page for errors, but had not looked at it.

### Step 16. The final check (25 December)
Every page on phone and laptop, the same number everywhere it appears, long names, and nothing that slides sideways.

---

## 4. What we learned

### Do this
1. **Ask for rules first, then for styles.** What should it feel like? What must it never be?
2. **Ask for two or three reference pictures on the first day,** and what exactly the user likes about each one.
3. **Show the start page and one inner page together** in every draft.
4. **Decide one thing at a time,** from big to small.
5. **Show the extremes.** People know what they want when they see too much and too little.
6. **Write the idea in one sentence** before you draw.
7. **Give every colour one meaning,** and never use it for anything else.
8. **Use the same real content in every draft,** so that only the design differs.
9. **Test with nothing, with little and with very much data** before the design is final.
10. **Preview, approve, build.** In this order, also for "small" pages.
11. **Look at every page after every change.** With your eyes, not only for errors.
12. **What a picture says must be true.** If it shows "Booked", the product must really do it.

### Don't do this (my mistakes)
| Mistake | What happened |
|---|---|
| More than 100 drafts before asking what they should feel like | An hour of work, two built styles thrown away |
| Used only parts of the article at first and did not say so | The user had to ask whether I had really followed it |
| Designed only the start page | The inner pages looked flat |
| Understood "simple" as "without colour" | The site lost its life |
| Made a long scroll for everybody | It felt stuck. A button was the answer |
| Made special pictures for 7 cities only | The design failed with city number 8 |
| Filled every free space | "Too crowded" |
| Showed "88%" for 7 of 8 parcels | It sounded exact and was not. Under 5 answers we now show the count |
| Rebuilt the Orders page without asking | "I don't approve" |
| Used the same class names on two pages | One page's new design broke the other page |
| Checked pages only logged out | The header ran into the headline for everybody who was logged in |
| Changed a style on the whole page in every frame | 26 frames per second on a slow phone instead of 60 |

---

## 5. The finished design system

*These are the values of NDR Rescue. Copy the **structure**, not the colours. A design system is finished when every line of such a list has an answer.*

### 5.1 Colours and their meaning

| Meaning | Value | Used for |
|---|---|---|
| Text | `#0b1f4b` | All text, dark navy instead of black |
| Quiet text | `#33446f` | Explanations |
| Main colour | `#1b4bd1` | Links, icons, the choice that is reached |
| Pale tones | `#e6eeff`, `#dbe6ff` | Areas, hover |
| Night | `#061653` | The end of the page, footer |
| **Gold** | `#ffc93c` | **What you press next, and what went well** |
| **Orange** | `#c94a12`, text `#a5360a`, pale `#fff0e6` | **Failed, or needs a person. Nothing else** |
| Boxes | `#fdfeff` on a sky from `#ffffff` to `#c3daff` | Content always sits on white |

The main colours stand once at the top of the stylesheet as variables. Some lighter tones are still written directly into our rules. Do that better: give every colour a name at the top.

### 5.2 Fonts and sizes

| | Font | Size |
|---|---|---|
| Headlines | Newsreader, a serif, weight 500, slightly tight | 36 to 56 px, grows with the screen |
| Section titles | the same | 31 to 46 px |
| Small titles | Wix Madefor Display, 500 | 19 px |
| Text | Wix Madefor Text, 400 | 17 px, line height 1.55 |
| Smallest text | the same | never under 12 px on the screen |
| Hindi, Tamil | Anek Devanagari, Anek Tamil | the same sizes |

Two font families do all the work: one with character for headlines, one that is easy to read for everything else.

### 5.3 Shapes and space
- Content is at most 1200 px wide. On big screens the margins grow, not the text.
- Boxes: white, corners 24 px, a very thin line and one soft shadow. Never a box inside a box.
- Buttons and input fields: completely round ends. On a phone nothing you press is under 44 px high.
- Changes for smaller screens at 900 px and 700 px.
- Work pages (Orders) are calmer: plain light background, smaller corners, more rows on the screen.

### 5.4 Five kinds of buttons

| Look | Meaning | When you touch it |
|---|---|---|
| Gold | The one thing to do next. Only one per view | Lifts 2 px, its arrow moves ahead |
| White with a ring | Anything else you can do | The ring turns blue |
| Navy | The choice that is on (tabs, languages) | Stays |
| Underlined text | Goes somewhere | The line gets stronger |
| "STOP", "Pause" | Stops something | Turns orange |

Every press pushes the button in a little. The keyboard gets a clear blue ring. What is not possible right now is flat and grey. While something loads, a small wheel turns in the button.

### 5.5 The same frame on every page
- **Header:** logo, five menu items, a search box when you are logged in, log in or log out, and for visitors the gold button "Try the chat". It stays on top while you scroll. A gold line shows where you are.
- **Footer:** three columns of links, log in, "Back to top", and a small road with the truck.
- **Start page, from top to bottom:** headline with one sentence and two buttons, the globe, how it works in four drawings, a look into the product, the live chat to try, the proof, what it saves, the end.
- **Every state is designed:** loading, empty ("Well done. Nobody is waiting for you."), error with a reason and a way out, paused, finished, logged out.

### 5.6 Words
- Simple English, short sentences. No slogans, no big words.
- A title says what the view is for, mostly as a question: "Does the promised parcel really come?"
- Under the title stands one line with what the numbers say right now.
- A button says what happens: "Change time", not "Submit".
- An error says what went wrong and what to do.

### 5.7 Numbers
- No invented numbers. The only exception is a sample view, and it carries a banner that says so.
- Fewer than 5 answers: show the count, not a percentage.
- The same number must be the same on every page.
- Put the worst case on top and fold the good ones away.

### 5.8 Pictures
- One drawing style everywhere, made from simple shapes in the colours of the site.
- A picture must work for the thousandth entry too. Ours are drawn by a rule from the pincode, and the same pincode always gives the same town.
- One planned picture for everything unknown, so that nothing ever looks broken.

---

## 6. Movement

### 6.1 The idea in one sentence
Before any code, genjutsu asks for one sentence. Ours was: **"Everything moves like a parcel on its way."** Things arrive from where they were sent, lines are drawn like a route, and the truck reacts to you. Whatever did not fit this sentence was left out. That is why it feels like one product.

### 6.2 What moves

| What | How | Time |
|---|---|---|
| **The globe** | Turns slowly by itself (1.2 degrees per second), faster when you scroll, and you can spin it with the finger. Each parcel the van passes changes from failed to booked | tied to you |
| **The truck** | Its wheels turn as far as you scroll. It leans a little and shows wind lines when it is fast, then calms down | tied to you |
| **The road on top** | The truck drives past four stops while you read down the page | tied to you |
| Change of page | The menu stays. The old content fades, the new one comes 18 px from below. The gold line glides to the new menu item | 130 ms out, 380 ms in |
| Boxes and rows | Arrive one after the other | 400 to 500 ms, 50 ms apart |
| Bars, dial, flow diagram | Are drawn from left to right when you reach them | 800 to 1200 ms |
| Four small drawings | Draw their own lines, then lean towards the mouse | 1 s, 300 ms apart |
| Numbers | Count up once | 800 ms |
| Chat bubble | Grows out of the side of the person who wrote it | 300 ms |
| "Booked" | The truck drives into the line | 1.2 s |
| Filter | Slides in from the side it lives on. On a phone from below | 320 ms |
| Wrong password | A short shake | 300 ms |
| Buttons | Lift, press, arrow ahead | 160 ms |

### 6.3 Rules
1. **One special moment per product.** Ours is the globe with the truck. Everything else is quiet.
2. **The more often you see it, the shorter it is.** Buttons 160 ms, pages about 400 ms, something you see once may take a second.
3. **Arrive slowly, leave quickly.** New things slow down at the end (`cubic-bezier(.2, .8, .2, 1)`), old things simply fade.
4. **Movement must say something:** where it came from, what changed, how far you are.
5. **The visitor stays in control.** The page never scrolls by itself. The long ride only starts after a tap and has a Skip button.
6. **"Reduce motion" means nothing moves,** and nothing is missing either. Everything is simply there.
7. **Without JavaScript the text is visible.** Never hide content and hope that a script shows it.

### 6.4 The technique
- **No library.** CSS animations and transitions, the browser's own page transitions (`@view-transition`), an `IntersectionObserver` that marks a box once when you reach it, and one `requestAnimationFrame` loop for the globe.
- Things move only through `transform`, `opacity`, `clip-path` and `stroke-dashoffset`. Never through width, height or position.
- The scroll listener is passive. It changes only the few elements that move, directly, not through React. React only hears about it when a new city is reached.
- The loop does no work while the globe is out of view, and the truck's loop ends by itself when it is calm.
- Use a library (GSAP, Three.js) only if the approved special moment is really impossible without it.

### 6.5 How we found that it was too slow
The first truck ran at 26 frames per second on a phone that was slowed down four times. The reason: it changed a style on the whole page in every frame, and it kept turning a globe nobody could see. After touching only the truck, and only while it moves, it ran at 60. **So measure on a slow phone before you show it.** The script is in part 13.

---

## 7. How the frontend code is organised

React 19, TypeScript and Vite. Pages are normal links, without a router library. That made the browser's own page transitions possible.

| File | Job |
|---|---|
| `style.css` | Colours and fonts as variables, small shared parts, then one block per page |
| `controls.css` | Everything you can press, in one place |
| `motion.css` | Everything that moves, in one place |
| `motion.tsx` | Marks boxes when they come into view, counts numbers up, leans drawings to the mouse |
| `Frame.tsx` | Header, footer and login, the same for every page |
| `parts.tsx` | Icons, logo, background |
| `Landing.tsx`, `Globe.tsx`, `Road.tsx`, `truck.ts` | The start page and its special moment |
| `art.ts`, `town.ts` | All drawings, as functions that return simple shapes |
| `summary.ts` | The sentence under each title. Numbers in, words out. Tested |
| One file per page | `Chat.tsx`, `Console.tsx`, `Cities.tsx`, `Results.tsx`, `Proof.tsx` |

**Four patterns that paid off:**
1. **One line scales the whole site.** The build turns every `px` into `rem`. Then `html { font-size: 75% }` makes everything smaller on laptops. When the user said "too big", it was one number, plus a minimum size for small text.
   ```ts
   // vite.config.ts: 16px becomes 1rem. Write PX in capitals where a size must stay.
   // Use it with: css: { postcss: { plugins: [pxToRem] } }
   const pxToRem = { postcssPlugin: 'px-to-rem', Declaration(d: { value: string }) { if (/\dpx/.test(d.value)) d.value = d.value.replace(/(\d*\.?\d+)px/g, (_, n) => `${+n / 16}rem`) } }
   ```
2. **Styles of a special page stay inside it.** All styles of the Orders page start with `.workspace`. This rule came after the accident in step 15.
3. **Drawings are functions.** `town("171001")` always returns the same picture of a hill town. No image files, sharp on every screen, and they take the colours of the site.
4. **A sample view with a lot of data.** One link shows the same pages with 312 cities and invented numbers, with a banner on top. It is good for design, for tests and for showing the product.

The complete code is public: [github.com/AnshDarji/dellivery-ndr-rescue](https://github.com/AnshDarji/dellivery-ndr-rescue), folder `frontend/src`.

---

## 8. How drafts were made and shown

1. **Drafts are separate little pages,** plain HTML and CSS in their own folder, a new folder for each round. The real website stays untouched.
2. **Real content.** Real sentences of the product, real names of things, real buttons. Never "Lorem ipsum".
3. **Pictures:** one per option, laptop (1440 px) and phone (390 px) side by side, with a big number. Plus **one overview** with all options in one picture.
4. **A page to touch.** For everything the user should feel, a private link that opens on their phone. Small choices such as five backgrounds sit on the same page, with a little bar at the bottom: 1 2 3 4 5. The code is in part 13.
5. **Movement as a film or to touch.** A film of 10 to 20 seconds, or old and new side by side.
6. **With each option:** what is good, what is weak. Then my own pick and why.
7. **After "approved":** build it properly in the real code. Do not paste the draft in.
8. **After building:** pictures of the real pages, because they always differ a little from the draft.

---

## 9. How everything was checked

| Check | How |
|---|---|
| Looks right | Pictures of **every** page at 390 and 1440 px after every change. I looked at each one |
| Other screens | 320, 1366 and 1920 px before a design is final |
| Slides sideways | Page width against screen width, by script |
| Readable | Each text against the real pixels behind it, by script. Needed: 4.5, for large text 3 |
| Big enough | No text under 12 px. On a phone nothing to press under 44 px |
| Fast | Frames per second on a phone that is slowed down four times. Goal: 60 |
| For everybody | Keyboard only, "reduce motion", and an automatic accessibility check (axe) |
| Data | Nothing, one entry, very many entries, very long names, other languages |
| Situations | Logged in and logged out, loading, error, no internet |
| Works | Every button pressed once on a test copy |
| True | The same number on all pages. What a picture claims, the product does |
| Honest look | At the end `/unslop-anything review`, and the question: what does a stranger understand in ten seconds? |

---

## 10. The process for your project

### 10.1 The loop: you propose, the user decides
Use it at every step marked LOOP.

1. The user says what they want, or sends a picture.
2. Show **3 numbered options:** one picture per option, plus one with all of them side by side. The same real content in each. They must be clearly different.
3. Under each: one line what is good, one line what is weak. Then your own pick and why.
4. **Stop and wait.** The real pages stay untouched.
5. Do what the answer means (table below).
6. Show the result as a preview for the phone. If it moves, as a page to touch or a film.
7. **"Approved":** build it. Then show pictures of all pages on phone and laptop.
8. **"Locked":** write into `docs/design-decisions.md` what was chosen, what was rejected and why. Never change a locked part without asking.

| The user writes | It means |
|---|---|
| "2" or "I liked 6" | Decided. Refine this one |
| "Merge 1 and 7" | Combine them. Say what you take from each |
| "More options" | The direction is wrong. Show new directions, not small changes. After two rounds without a choice, ask for a reference picture instead |
| "What's your top 3" | Give your honest ranking with reasons |
| "Only problem is X", "only change X" | Everything else is approved. Touch only X |
| "Improve this part" | Only this part, not the whole page |
| "First I want to try that" | A preview, not code |
| "What is the use of this?" | The page does not explain itself. Fix the title before you explain it in the chat |
| "I don't approve" | Take it back or replace it. Ask what bothers them. Don't defend it |
| "Continue" | Go on without new questions |
| "Locked" | Final |

**How to talk to the user:** short and simple English, often read on a phone. An example instead of a technical word. A small table when you compare. One question at the end, not three. Say plainly what does not work and what you have not checked.

### 10.2 The order

1. **Raw.** Everything works with plain pages. No design yet.
2. **Content.** For each page: who uses it, the one question it answers, its one main button. Remove the rest. The user approves the list.
3. **Rules and references.** Ask for three rules ("it must be...", "it must never be...") and for two or three pictures of websites the user loves, with what they like about each.
4. **One sentence.** The idea that everything follows. Offer three sentences. LOOP
5. **Look.** Use Hallmark. Each option shows the start page **and** one inner page. LOOP
6. **Basics, one at a time:** main colour, colour for problems, main button, fonts, boxes, background. LOOP for each
7. **The special moment.** One moving idea that only fits this project and shows what it does. Use genjutsu, and measure the speed. LOOP
8. **Build.** All pages, with the same header, footer, buttons and boxes.
9. **Walk through as three people:** somebody new, somebody in a hurry on a phone, and somebody who runs it. Show the list first, then fix what the user approves.
10. **Work pages and lists.** Test with nothing and with very many entries. LOOP
11. **One standard.** Go through every page: titles, buttons, distances, movement, words.
12. **Check** everything from part 9, then lock it.

---

## 11. Rules for `CLAUDE.md`

```text
## Design
- The user decides. Show 3 numbered options as pictures, give your pick, then stop. Build only after "approved".
- "Locked" parts are in docs/design-decisions.md. Never change them without asking.
- One idea in one sentence. Whatever does not fit it stays out.
- An element stays only if it answers a question. Nothing is shown twice.
- Each colour has one meaning. One gold-type button per view: the next step.
- Plain words. A title says what the view is for. What the numbers say goes under it.
- No invented numbers. A sample view always carries a banner.
- Movement: only transform and opacity, 160 ms for buttons, about 400 ms for pages, one special moment. With "reduce motion" nothing moves and nothing is missing.
- Colours, fonts and sizes are variables at the top of the stylesheet. Styles of a special page start with its own class.
- After every change look at pictures of EVERY page, phone and laptop, logged in and logged out.
- Skills: Hallmark before building, genjutsu for movement, unslop-anything at the end. The others only when the user asks.
- The way of working is in docs/design-playbook.md.
```

---

## 12. First questions for CricRead

*I only know the name and that it uses the user's voice through Sarvam. Everything here is a guess to start the talk. The user knows better.*

**Ask the user:**
1. Who plays it: a child, a parent, a class? On which phone?
2. What should somebody feel after one minute?
3. Three rules: it must be..., it must be..., it must never be...
4. Two or three pictures of games, apps or websites you love. What exactly do you like about each?

**For the one sentence:** in NDR Rescue every element belongs to the parcel. What is the one object of CricRead? The ball, the scoreboard, the page of a book?

**For the special moment:** ours is the second in which a failed parcel is fixed. Yours may be the second in which a word is read well and the ball flies.

**Design these situations early,** because a product with a voice lives in them: asking for the microphone, microphone not allowed, "I am listening", "I am thinking", "I did not hear you", a noisy room, no internet, and a very long wait. Listening and thinking must look clearly different, also without sound.

**Think about mistakes:** in a work tool, orange means "problem". For somebody who is learning to read, a loud red mistake can hurt. Ask the user how a mistake should feel.

**Think about cheap phones:** heavy 3D looks great on a laptop and stutters on them. Measure before you fall in love with it.

---

## 13. Working code to copy

*Tested on 26 December 2026: the movement kit with movement on, with "reduce motion" and without JavaScript; the check script on our live website and on a page with planted mistakes, which it found.*

### 13.1 The movement kit

It has no library and works with any framework. Put these lines into the `<head>`, before anything is shown:

```html
<script>matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.add('moves')</script>
<link rel="stylesheet" href="motion.css">
```

**motion.css**

```css
:root { --quick: .16s cubic-bezier(.2, .8, .2, 1); --land: cubic-bezier(.2, .8, .2, 1); }

/* From page to page the menu stays, only the middle changes. No library, it works with normal links. */
@view-transition { navigation: auto; }
header { view-transition-name: menu; }
main { view-transition-name: page; }
::view-transition-group(page) { animation: none; }
::view-transition-old(page) { animation: leave .13s ease-in both; }
::view-transition-new(page) { animation: arrive .38s var(--land) .06s both; }
@media (prefers-reduced-motion: reduce) { @view-transition { navigation: none; } }
@keyframes leave { to { opacity: 0; } }
@keyframes arrive { from { opacity: 0; transform: translateY(18px); } }

/* .moves is on <html> only for people who allow movement. Without it everything is simply there. Set it in the <head>, before anything is shown:
   <script>matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.add('moves')</script> */
.moves .box { animation: arrive .5s var(--land) both; }
.moves .box li { animation: arrive .4s var(--land) both; }
.moves .box li:nth-child(2) { animation-delay: .05s; } .moves .box li:nth-child(3) { animation-delay: .1s; } .moves .box li:nth-child(n+4) { animation-delay: .15s; }

/* Drawn when the box comes into view (data-seen). Every path needs pathLength="1". */
.draw path { stroke-dasharray: 1; }
.bar i { display: block; transform-origin: 0 50%; }
.moves .box:not([data-seen]) .draw path { stroke-dashoffset: 1; }
.moves .box:not([data-seen]) .bar i { transform: scaleX(.02); }
.moves .box[data-seen] .draw path { transition: stroke-dashoffset 1s ease-in-out; }
.moves .box[data-seen] .bar i { transition: transform .8s var(--land) .1s; }

/* Line drawings lean towards the mouse. */
.lean svg { transition: transform .25s ease-out; transform: perspective(500px) rotateY(calc(var(--x, 0) * 16deg)) rotateX(calc(var(--y, 0) * -16deg)); }

/* Everything you can press answers. */
button, .button { transition: background-color var(--quick), box-shadow var(--quick), transform var(--quick); }
.main:hover { transform: translateY(-2px); }
:is(button, .button):active { transform: scale(.97); }
:focus-visible { outline: 3px solid currentColor; outline-offset: 3px; }
```

**motion.js**

```js
export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Marks every .box once when it comes into view. The stylesheet then draws what is in it. */
export function watchBoxes(root = document.body) {
  if (still()) return
  const eye = new IntersectionObserver(all => all.forEach(b => { if (b.isIntersecting) { b.target.setAttribute('data-seen', ''); eye.unobserve(b.target) } }), { threshold: .12 })
  const look = () => root.querySelectorAll('.box:not([data-watched])').forEach(b => { b.setAttribute('data-watched', ''); eye.observe(b) })
  look(); new MutationObserver(look).observe(root, { childList: true, subtree: true })
}

/** Counts up to the first number in a text, "300 of 300", when it comes into view. */
export function countUp(el, text = el.textContent) {
  const found = text.match(/\d[\d,]*/); if (!found || still()) return
  const goal = Number(found[0].replaceAll(',', '')), eye = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return
    eye.disconnect(); const start = performance.now()
    requestAnimationFrame(function step(now) {
      const part = Math.min(1, (now - start) / 800), n = Math.round(goal * (1 - (1 - part) ** 3))
      el.textContent = part === 1 ? text : text.replace(found[0], n.toLocaleString('en-IN')); if (part < 1) requestAnimationFrame(step)
    })
  }); eye.observe(el)
}

/** Something the visitor drives by scrolling. `move` gets the pixels. It leans while it is fast (--lean, --rush) and calms down by itself. */
export function driven(el, move) {
  if (still()) return () => {}
  let speed = 0, frame = 0, before = scrollY
  function settle() {
    speed *= .9; const rush = Math.max(-1, Math.min(1, speed / 60)), calm = Math.abs(rush) < .04
    el.style.setProperty('--rush', calm ? '0' : Math.abs(rush).toFixed(2)); el.style.setProperty('--lean', calm ? '0deg' : `${(-4 * rush).toFixed(2)}deg`)
    frame = calm ? 0 : requestAnimationFrame(settle)
  }
  const scroll = () => { const moved = scrollY - before; before = scrollY; move(moved); speed += moved * .5; frame ||= requestAnimationFrame(settle) }
  addEventListener('scroll', scroll, { passive: true })
  return () => { removeEventListener('scroll', scroll); cancelAnimationFrame(frame) }
}

/** For .lean: call it on pointermove. */
export function leanToMouse(e) {
  if (still()) return
  for (const svg of e.currentTarget.querySelectorAll('svg')) {
    const r = svg.getBoundingClientRect(), far = d => Math.max(-1, Math.min(1, d / 320))
    svg.style.setProperty('--x', far(e.clientX - r.x - r.width / 2).toFixed(2)); svg.style.setProperty('--y', far(e.clientY - r.y - r.height / 2).toFixed(2))
  }
}
```

**How to use it**

```html
<header>...</header>                      <!-- stays while pages change -->
<main>
  <div class="box">                       <!-- arrives, and draws its content when you reach it -->
    <ul><li>...</li></ul>                 <!-- rows arrive one after the other -->
    <div class="draw"><svg viewBox="0 0 40 40"><path pathLength="1" d="M4 20h32"/></svg></div>
    <div class="bar"><i style="width:80%"></i></div>
    <b id="score">36 of 50</b>
  </div>
</main>
<script type="module">
  import { watchBoxes, countUp, driven } from './motion.js'
  watchBoxes()
  countUp(document.querySelector('#score'))
  // The special moment: something the visitor drives by scrolling.
  // In the stylesheet: #thing { transform: translateX(var(--at, 0px)) rotate(var(--lean, 0deg)) }
  let at = 0; const thing = document.querySelector('#thing')
  if (thing) driven(thing, pixels => thing.style.setProperty('--at', (at += pixels * .1) + 'px'))
</script>
```

### 13.2 The check script

Save it as `check.cjs`. In the cloud computer Playwright is already installed. The script writes its pictures into the folder `shots`.

```js
// Look at real pages like a user does. No package needed except Playwright.
// node check.cjs shots    http://localhost:5173 / /game /results     pictures on phone and laptop, and a list of problems
// node check.cjs contrast http://localhost:5173 / /game              is every text readable on what is really behind it?
// node check.cjs speed    http://localhost:5173 /                    frames per second on a slow phone (4 times slower)
// node check.cjs film     http://localhost:5173 /                    a short film while the page scrolls
const { chromium } = require('playwright'), fs = require('fs')
const [what, base, ...paths] = process.argv.slice(2), SIZES = { phone: { width: 390, height: 844 }, laptop: { width: 1440, height: 900 } }
const file = p => p.replace(/\W+/g, '-').replace(/^-|-$/g, '') || 'start'

/** Scroll through once, so that everything that appears on scroll has appeared. */
const wake = async page => { await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += innerHeight / 2) { scrollTo(0, y); await new Promise(ok => setTimeout(ok, 120)) } scrollTo(0, 0) }); await page.waitForTimeout(900) }

async function shots(browser) {
  for (const [name, viewport] of Object.entries(SIZES)) for (const path of paths) {
    const page = await browser.newPage({ viewport }), bad = []
    page.on('pageerror', e => bad.push('error in the code: ' + e.message)); page.on('response', r => r.status() >= 400 && bad.push(`${r.status()} ${r.url()}`))
    await page.goto(base + path, { waitUntil: 'networkidle' }).catch(e => bad.push(e.message.split('\n')[0])); await wake(page)
    bad.push(...await page.evaluate(() => {
      const out = [], say = document.body.innerText, wide = document.documentElement.scrollWidth - innerWidth
      if (wide > 1) out.push(`slides sideways by ${wide} px`)
      if (/undefined|NaN|\[object|Invalid Date/.test(say)) out.push('shows undefined, NaN or similar')
      for (const i of document.images) if (i.complete && !i.naturalWidth) out.push('picture missing: ' + i.src)
      const small = [...document.querySelectorAll('body *')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && !e.closest('svg') && e.checkVisibility() && e.innerText?.trim() && parseFloat(getComputedStyle(e).fontSize) < 12)
      if (small.length) out.push(`${small.length} texts under 12 px, first: "${small[0].innerText.slice(0, 40)}"`)
      return out
    }))
    await page.screenshot({ path: `shots/${name}-${file(path)}.png`, fullPage: true }); console.log(bad.length ? 'LOOK' : 'ok  ', name, path, bad.join(' | ')); await page.close()
  }
}
async function contrast(browser) {
  const eye = await browser.newPage()
  for (const [name, viewport] of Object.entries(SIZES)) for (const path of paths) {
    const page = await browser.newPage({ viewport, reducedMotion: 'reduce' }); await page.goto(base + path, { waitUntil: 'networkidle' }); await wake(page)
    const texts = await page.evaluate(() => { const out = [], walk = document.createTreeWalker(document.body, 4), range = document.createRange(); for (let n; n = walk.nextNode();) {  // 4: only texts
      const e = n.parentElement; if (!n.data.trim() || e.closest('svg, script, style, noscript') || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
      range.selectNodeContents(n); const s = getComputedStyle(e)
      for (const r of range.getClientRects()) if (r.width > 3 && r.height > 6) out.push({ text: n.data.trim().slice(0, 40), color: s.webkitTextFillColor, size: parseFloat(s.fontSize), bold: +s.fontWeight >= 600, x: r.x + scrollX, y: r.y + scrollY, w: r.width, h: r.height })
    } return out })
    await page.addStyleTag({ content: '*{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important}' })
    const picture = (await page.screenshot({ fullPage: true })).toString('base64')
    const weak = await eye.evaluate(async ({ picture, texts }) => {
      const img = new Image(); img.src = 'data:image/png;base64,' + picture; await img.decode()
      const c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0)
      const one = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d')
      const rgb = color => { one.clearRect(0, 0, 1, 1); one.fillStyle = color; one.fillRect(0, 0, 1, 1); return one.getImageData(0, 0, 1, 1).data }
      const light = ([r, g, b]) => [r, g, b].map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0)
      return texts.flatMap(t => {
        const x = Math.max(0, t.x | 0), y = Math.max(0, t.y | 0), w = Math.min(img.width - x, t.w | 0), h = Math.min(img.height - y, t.h | 0); if (w < 2 || h < 2) return []
        const ink = light(rgb(t.color)), d = g.getImageData(x, y, w, h).data, all = []
        for (let i = 0; i < d.length; i += 4 * Math.max(1, d.length / 4 / 400 | 0)) { const l = light([d[i], d[i + 1], d[i + 2]]); all.push((Math.max(ink, l) + .05) / (Math.min(ink, l) + .05)) }
        const worst = all.sort((a, b) => a - b)[all.length * .1 | 0], need = t.size >= 24 || t.size >= 18.66 && t.bold ? 3 : 4.5
        return worst < need ? [`${worst.toFixed(1)} instead of ${need}: "${t.text}"`] : [] })
    }, { picture, texts })
    console.log(weak.length ? 'LOOK' : 'ok  ', name, path, `${texts.length} texts, ${weak.length} hard to read`, weak.slice(0, 6).join(' | ')); await page.close()
  }
}
async function speed(browser) {
  for (const path of paths) {
    const page = await browser.newPage({ viewport: SIZES.phone }), slow = await page.context().newCDPSession(page); await page.goto(base + path, { waitUntil: 'networkidle' }); await slow.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    console.log(path, 'frames per second, 4 times slower and scrolling:', await page.evaluate(() => new Promise(ok => { let n = 0; const t = performance.now(), step = now => { n++; scrollBy(0, 6); now - t < 3000 ? requestAnimationFrame(step) : ok(Math.round(n / 3)) }; requestAnimationFrame(step) }))); await page.close()
  }
}
async function film(browser) {
  for (const [name, viewport] of Object.entries(SIZES)) for (const path of paths) {
    const context = await browser.newContext({ viewport, recordVideo: { dir: 'shots', size: viewport } }), page = await context.newPage(); await page.goto(base + path, { waitUntil: 'networkidle' }); await page.waitForTimeout(1200)
    await page.evaluate(async () => { const end = Math.min(document.body.scrollHeight - innerHeight, 4000); for (let y = 0; y < end; y += 9) { scrollTo(0, y); await new Promise(requestAnimationFrame) } }); await page.waitForTimeout(800)
    await context.close(); fs.renameSync(await page.video().path(), `shots/${name}-${file(path)}.webm`); console.log('film:', `shots/${name}-${file(path)}.webm`)
  }
}
(async () => { fs.mkdirSync('shots', { recursive: true }); const browser = await chromium.launch(); await { shots, contrast, speed, film }[what](browser); await browser.close() })()
```

### 13.3 A page with options to touch

For small choices such as colours or backgrounds. The user taps a number, and the whole page changes.

```html
<style>
  :root { --main: #ffc93c; } [data-look="2"] { --main: #7ee0a1; } [data-look="3"] { --main: #ff9d7a; }
  .pick { position: fixed; left: 50%; bottom: 12px; transform: translateX(-50%); display: flex; align-items: center; gap: 4px; padding: 6px 6px 6px 18px; border-radius: 99px; background: #111; color: #fff; }
  .pick button { min-width: 44px; min-height: 44px; border: 0; border-radius: 99px; background: none; color: #fff; font: inherit; } .pick [aria-pressed=true] { background: #fff; color: #111; }
</style>
<nav class="pick" aria-label="Only for choosing"><span>Look</span><button>1</button><button>2</button><button>3</button></nav>
<script>
  const pick = document.querySelector('.pick')
  const choose = n => { document.documentElement.dataset.look = n; for (const b of pick.querySelectorAll('button')) b.setAttribute('aria-pressed', b.textContent == n) }
  pick.onclick = e => e.target.closest('button') && choose(e.target.textContent)
  choose(1)
</script>
```

### 13.4 The list of decisions

Two real examples from our project:

```text
# docs/design-decisions.md
| Date   | What       | Options shown             | Chosen             | Why, in the user's words                                | Status |
|--------|------------|---------------------------|--------------------|---------------------------------------------------------|--------|
| 23 Dec | Background | 5 blue gradients, then 3  | White to dark blue | "starts from dark and ends up very light, and vice versa" | locked |
| 24 Dec | Orders     | 4 layouts, then 10, top 3 | 1 merged with 7    | "a professional design for a big MNC"                   | locked |
```

---

*End of the handover. The most important sentence in it: **the user chooses, and they choose best when they can see it.***
