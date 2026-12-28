/* THE CREASE: where people read. OWNER: person 3. Picture: docs/screens/03-crease.png. Tasks: docs/5-MATCH.md
   WORKS NOW: one text size for the whole book, three papers, looking back, full screen, bars that fade while you read, one small warning for a page turned too fast, a leaf that turns in 3D while the runs fly to their place in the over, a strip below the book after five pages, where the commentator speaks, the twelfth man, and on a phone both pages under each other. Turns, scores, and asks for the stumps on a page ending in 0.
   IT IS A BOOK: a page as wide as a real one, straight edges on both sides, a first page with its title, page edges that show how far they are, and a corner to turn. It lies on a dark desk under a lamp, the same by day, in the evening and at night. core/book.js draws all of that.
   TO READ BETTER, all behind Aa: paper, text size, three kinds of letters, the space between lines, and a guide for one line at a time. The screen stays awake, and a phone keeps the place on the page.
   PLAIN: with /?quiet it is the same page without any cricket, so that we can compare. Nothing on it may give the game away: no score, balls, stumps, umpire or "run".
   Nothing here may move, make a sound or cover the text while someone is reading. */
import { drawBook, loaded, ready } from "../core/book.js";
const PAPER = {                                  // only the paper and the ink change. edge2 is the thin lines, and dot is how the button for it looks
  day: { paper: "#FDFBF4", ink: "#13241C", soft: "#485A50", edge2: "#A9B8AD", pen: "#0E5A3A", hot: "#C8162C", dot: "#FDFBF4" },
  evening: { paper: "#F7EAD0", ink: "#2C1F0C", soft: "#544219", edge2: "#B39A6B", pen: "#7A3E0C", hot: "#B3142A", dot: "#EBCF95" },
  night: { paper: "#F0E0C0", ink: "#241606", soft: "#3D290B", edge2: "#A18352", pen: "#6B3208", hot: "#A3101F", dot: "radial-gradient(#F0DDB4 22%,#2A1F1A 62%)" },
};
const FACE = { book: ["Book letters", "var(--book)"], plain: ["Plain letters", 'Geist,Anek,"Nirmala UI",sans-serif'], clear: ["Extra clear letters", "Atkinson,Geist,sans-serif"] };
const AIR = { snug: [1.4, 1.38, 4], normal: [1.5, 1.52, 6], airy: [1.8, 1.8, 8.5] };      // the least height of a line on a laptop, its height on a phone, and how far apart the lines are in its drawing
const PHONE = 16, TINY = 10;                    // on a phone: the size it starts with, and the smallest
const BIG = 26, SMALL = 13, STEP = 2, EASY = 17, ROOMY = 25;          // text sizes: the biggest, the smallest, how much one press changes, the size from which the lines may come closer so that nothing scrolls, and the size a book starts with
const css = `
.crease{--room:#0D0A0C;--say:#F0DBB0;--hush:#CDB68C;--edge:#B79F78;position:relative;height:100vh;overflow:hidden;display:flex;flex-direction:column;background:var(--room);color:var(--hush);font-size:17px;line-height:1.4}
.crease .bed{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.crease header,.crease main,.crease footer{position:relative;z-index:1}.crease :focus-visible{outline-color:var(--say)}.crease article :focus-visible,.crease .card :focus-visible{outline-color:var(--on-paper)}.crease kbd{border-color:var(--edge)}
.crease.bare :is(article,.card,.leaf section){background:var(--paper)}
.crease.still{cursor:none}.crease.still *{cursor:none!important}
.crease header,.crease footer{flex:none;display:flex;align-items:center;justify-content:space-between;gap:28px;padding:0 var(--side);transition:opacity .5s}
.crease.still header,.crease.still footer:not(:has(.note)){opacity:.33}.crease footer>*{transition:opacity .5s}.crease.still footer:has(.note)>:not(.middle){opacity:.33}
.crease header{height:70px;padding-top:6px}.crease header h1,.crease header>span{flex:1 1 0;min-width:0}.crease header>span{text-align:right}
.crease header h1{margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:450 20px/1.2 var(--title);letter-spacing:-.02em;color:var(--say)}
.crease footer .voice-at{position:absolute;z-index:2;left:50%;top:50%;transform:translate(-50%,-50%)}.crease .pause .voice-at{order:1;min-width:226px}.crease .pause .go{order:2}.crease footer{height:90px;padding-bottom:16px}
.crease .quick{position:absolute;left:0;right:0;bottom:2px;margin:0;text-align:center;font-size:15px;line-height:17px;color:var(--say);font-weight:600;opacity:0;visibility:hidden;transition:opacity .6s,visibility .6s}.crease .quick.on{opacity:1;visibility:visible;transition:none}
.crease button:not(.btn){border:0;background:none;padding:0;color:var(--say);display:flex;align-items:center;justify-content:center;gap:10px;min-width:44px;min-height:44px;white-space:nowrap}
.crease .middle{flex:1;min-width:0;display:flex;align-items:center;justify-content:center;gap:12px;line-height:1.15;text-align:center}
.crease .middle span{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden;padding-bottom:4px}
.crease .middle .btn{flex:none;max-width:190px;min-height:44px;max-height:52px;overflow:hidden;padding:4px 14px;font-size:16px;line-height:1.15}.crease .btn{background:none;color:var(--say);box-shadow:inset 0 0 0 2px var(--edge)}.crease .middle [aria-pressed=true]{background:var(--say);box-shadow:none;color:var(--room)}.crease .dots li{box-shadow:inset 0 0 0 2px var(--edge)}.crease .dots .done{background:var(--hush);box-shadow:none;color:var(--room)}.crease .dots .now{box-shadow:inset 0 0 0 3px #FF7F7A;color:#FF7F7A}
.crease .tools{display:flex;align-items:center;gap:18px}.crease .tools>div{display:flex}
.crease [data-paper] i{width:26px;height:26px;border-radius:50%;border:2px solid var(--edge)}.crease [data-paper][aria-pressed=true] i{box-shadow:0 0 0 3px var(--say)}
.crease button[data-size]{font-family:var(--book)}.crease :is(button[data-size],[data-back]):disabled{opacity:.35;cursor:default}
.crease .arrows{display:flex;gap:10px}.crease .arrows button{width:64px;min-height:48px;border-radius:6px;box-shadow:inset 0 0 0 2px var(--say)}.crease .arrows [data-back]{box-shadow:inset 0 0 0 2px var(--edge)}.crease [data-back] svg{transform:scaleX(-1)}
.crease .told{display:grid;gap:3px;max-width:560px}.crease .told span{-webkit-line-clamp:2;padding-bottom:0}.crease .told span{color:var(--say);font-weight:600}.crease .told:not(:has(small)) span{color:inherit;font-weight:400}.crease .told small{font-size:14.5px;line-height:1.25}
.crease main{flex:1;min-height:0;display:flex;justify-content:center;padding:6px 56px 30px}
.crease article{position:relative;width:min(100%,1320px,max(1090px,(100vh - 160px)*1.5));display:flex;color:var(--on-paper)}
.crease section{isolation:isolate;position:relative;--out:66px;--in:56px;flex:1 1 0;min-width:0;display:flex;flex-direction:column;padding:34px var(--in) 30px var(--out)}
.crease section+section{padding:34px var(--out) 30px var(--in)}
.crease .leaf{z-index:3;position:absolute;inset:0 0 0 50%;transform-origin:0 50%;transform-style:preserve-3d}.crease .leaf section{position:absolute;inset:0;backface-visibility:hidden}.crease .leaf canvas{position:absolute;z-index:-1;left:0;top:-26px;width:100%;height:calc(100% + 52px)}.crease .leaf section:first-child{transform:rotateY(180deg)}
.crease .top{position:relative;z-index:1;flex:none;height:38px;display:flex;align-items:center;justify-content:space-between;gap:14px;margin-bottom:26px;font-family:var(--book);color:var(--soft);white-space:nowrap}
.crease .top b{flex:none;font-weight:400;font-size:27px}.crease .top .no{color:var(--on-paper)}.crease .no span{position:relative;margin-left:1px}.crease .no span{color:var(--hot);font-weight:600}.crease .no svg{position:absolute;left:50%;top:100%;transform:translateX(-50%)}
.crease .top em{flex:1;min-width:0;text-align:center;font-size:16px;overflow:hidden;text-overflow:ellipsis;font-style:normal}.crease .top::before,.crease .top::after{content:"";width:34px;flex:none}.crease section:not(.r)>.top::before,.crease .r>.top::after{display:none}.crease .top:has(.tag)::after{display:none}.crease .tag{flex:none;margin-right:auto;border:2px solid currentColor;border-radius:6px;padding:1px 9px;font:600 15px/1.4 var(--ui)}
.crease .top{border-bottom:1.2px solid var(--edge2)}.crease [data-aa]{font:600 19px/1 var(--book)!important}.crease [data-aa][aria-expanded=true]{text-decoration:underline;text-underline-offset:6px}
.crease .text{position:relative;z-index:1;font-family:var(--face,var(--book));font-size:var(--size);line-height:var(--line);text-align:justify;hyphens:auto;hyphenate-limit-chars:7 3 3;font-kerning:normal;font-variant-numeric:oldstyle-nums}.crease .text p{margin:0;text-indent:1.4em}.crease .text p.first{text-indent:0}.crease .text p.over{text-align-last:justify}.crease.ragged .text p.over,.crease .text:is(:lang(ta),:lang(te),:lang(ml),:lang(kn)) p.over{text-align-last:auto}
.crease.ragged .text{text-align:left}.crease .text:is(:lang(ta),:lang(te),:lang(ml),:lang(kn)){text-align:left}.crease .text:lang(mr){--book:Literata,"Kitab Marathi",Georgia,serif}      /* these words are long, and straight edges would tear holes in the lines */
.crease .text.open:lang(en) p.first::first-letter{-webkit-initial-letter:3;initial-letter:3;margin-right:.09em;font-weight:400}
.crease .title{position:relative;z-index:1;flex:none;display:grid;justify-items:center;gap:4px;padding:0 0 1.1em;text-align:center;font-family:var(--book);color:var(--on-paper)}.crease .title b{font-weight:400;font-size:34px;line-height:1.2}.crease .title span{font-size:16px;color:var(--soft)}.crease .title i{display:block;width:44px;border-top:1.2px solid var(--edge2);margin-top:9px}.crease .title.plain svg{display:none}
.crease .end{position:relative;z-index:1;flex:none;display:grid;justify-items:center;padding:22px 0 4px;color:var(--soft)}
.crease .foot{position:relative;z-index:1;flex:none;height:22px;margin-top:10px;font:400 14.5px/22px var(--book);color:var(--soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.crease .r>.foot{padding-right:34px}.crease section:has(>.note)>.foot{visibility:hidden}.crease .title .sofar{position:static!important;margin-top:14px;padding:0;font-size:16px;line-height:1.4;text-align:center;text-wrap:balance}.crease .title .sofar b{font-size:inherit}
.crease .far,.crease .after,.crease .card{display:none}.crease [data-prize] i{font-style:normal}
.crease button.corner{position:absolute!important;z-index:2;right:0;bottom:0;width:52px;height:52px;min-width:0!important}
.crease .guide{position:absolute;z-index:0;left:calc(var(--in) - 14px);right:calc(var(--in) - 14px);border-radius:5px;background:var(--edge2);opacity:.26;pointer-events:none}.crease section:not(.r) .guide{left:calc(var(--out) - 14px)}.crease .r .guide{right:calc(var(--out) - 14px)}
.crease .dots .just{background:#FF7F7A;box-shadow:0 0 0 5px #FF7F7A44;color:var(--room)}.crease .heard{position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%)}
.crease .fly{position:absolute;inset:0;z-index:5;pointer-events:none}.crease .fly svg{display:block;width:100%;height:100%}.crease .fly b{position:absolute;left:-56px;top:-56px;width:112px;height:112px;border-radius:50%;background:var(--ball);color:#fff;display:grid;place-content:center;font:500 72px/1 var(--title);letter-spacing:-.04em}.crease .fly b.long{font-size:52px}
.crease.scored header,.crease.scored footer{opacity:1}.crease.rest footer{display:none}.crease.rest .foot{visibility:hidden}
.crease .pause{position:relative;z-index:1;flex:none;height:90px;display:flex;align-items:center;justify-content:space-between;gap:32px;padding:0 var(--side);border-top:1.6px solid var(--edge);background:#0D0A0CB8;color:var(--say)}.crease .pause p{margin:0}
.crease .pause .dots{gap:6px;font-size:16px}.crease .pause .dots li{width:32px;height:32px}.crease .pause .dots .out{background:var(--ball);color:#fff}.crease .tally{flex:none}.crease .tally p{margin-top:5px;font-size:15.5px;line-height:1.3}.crease .tally b{font:500 20px/1 var(--title);color:#fff}
.crease .words{flex:1;max-width:740px}.crease .words [data-show]{font:500 21px/1.2 var(--title);letter-spacing:-.01em}.crease .words [data-en]{margin-top:3px;font-size:15.5px;line-height:1.25;color:var(--hush)}
.crease .go{flex:none;display:grid;justify-items:center}.crease .go .btn{min-height:46px;padding:8px 24px;background:var(--green);box-shadow:none;color:#fff}.crease .go .link{min-height:32px!important;font-size:15.5px;text-decoration:underline;text-decoration-thickness:1.6px;text-underline-offset:5px}
.crease .set{display:none;align-items:center;justify-content:center;gap:0 22px;flex:1}.crease .set>div{display:flex}.crease.aa .set{display:flex}.crease .set button:not(.word){min-width:42px}.crease .set [data-face]{font-size:21px}.crease .set [data-guide][aria-pressed=true]{text-decoration:underline;text-decoration-thickness:2.4px;text-underline-offset:7px}.crease .set :is([data-face],[data-air])[aria-pressed=true]{box-shadow:inset 0 -2.4px 0 var(--say)}.crease .set [data-face=book]{font-family:var(--book)}.crease .set [data-face=plain]{font-family:Geist,Anek,sans-serif}.crease .set [data-face=clear]{font-family:Atkinson,sans-serif}.crease .word{font-size:16px}
.crease [data-text]{flex:1;min-height:0;overflow:hidden}
.crease header,.crease footer,.crease .top{user-select:none}.crease .text ::selection,.crease .text::selection{background:var(--edge2);color:var(--on-paper)}
.crease button.help{position:absolute;left:50%;transform:translate(-50%,-50%);width:82px;padding:6px 3px;border-radius:9px;background:var(--pen);color:var(--paper);font:600 14px/1.15 var(--ui);white-space:normal}
.crease .note{color:var(--pen);font:400 17px/1.35 var(--book);user-select:text}.crease .note b{font:600 .94em/1.35 var(--ui);margin-right:12px}.crease section .note{position:absolute;left:var(--out);right:var(--in);bottom:12px}.crease section+section .note{left:var(--in);right:var(--out)}
.crease .middle .note{color:var(--say);font-size:15px;line-height:1.2;text-align:left}.crease .middle:has(.note)>:not(.note){display:none}
.crease .ruler{position:absolute;left:0;top:0;visibility:hidden}
@media (max-height:760px),(max-width:1340px){.crease footer{gap:18px}.crease .tools{gap:10px}.crease .middle{font-size:15px;line-height:1.15;gap:10px}.crease .middle .btn{max-width:136px;padding:4px 8px;font-size:15px}}
@media (max-height:760px) and (min-width:821px) {.crease header{height:54px;padding-top:0}.crease footer{height:88px;padding-top:15px;padding-bottom:18px}.crease .pause{height:88px}.crease .middle .btn{min-height:44px;max-height:48px}.crease section{--out:56px;--in:44px;padding-top:20px;padding-bottom:16px}.crease section+section{padding-top:20px;padding-bottom:16px}.crease .top{margin-bottom:12px}.crease article{width:min(100%,1190px)}.crease .foot{display:none}}
.crease.aa .middle{display:none}
@media (max-width:820px),(max-height:480px){.crease.aa .middle{display:flex}#screen>.crease{min-height:0;height:100dvh}.crease header{height:54px;padding-top:0}.crease header>div{zoom:.74!important}.crease header>span{display:none}
.crease main{padding:0 14px}.crease article{display:block;overflow-y:auto;overscroll-behavior:contain}.crease section,.crease section+section{padding:14px 20px}.crease .top{order:-2;height:42px;margin-bottom:18px}.crease section+section{padding-top:26px}.crease .corner{display:none!important}.crease section:not(.r)>.foot{display:none}.crease .r>.foot{padding:0;text-align:center;margin-top:26px}.crease .title{padding-bottom:22px;order:-1}.crease .title b{font-size:30px}.crease .guide,.crease section .guide{left:8px!important;right:8px!important}
.crease article{-webkit-mask-image:linear-gradient(#000 calc(100% - 26px),transparent);mask-image:linear-gradient(#000 calc(100% - 26px),transparent)}.crease [data-text]{flex:none;overflow:visible;overflow-wrap:break-word}
.crease footer{height:auto;flex-wrap:wrap;gap:0 12px;padding:22px var(--side) calc(10px + env(safe-area-inset-bottom))}.crease .tools{display:contents}
.crease .text.open:lang(en) p.first::first-letter{-webkit-initial-letter:2;initial-letter:2}.crease .set .word{flex:1 0 40%;justify-content:flex-start!important}.crease.aa .set{order:-1;flex:1 0 100%;flex-wrap:wrap;justify-content:space-between;gap:0 10px;border-top:1.2px solid var(--edge);margin-top:6px}.crease .arrows{margin-left:auto}
.crease [data-leave] kbd{display:none}
.crease .pause{height:auto;flex-direction:column;align-items:stretch;gap:10px;padding:12px var(--side) calc(10px + env(safe-area-inset-bottom))}.crease .tally{display:flex;align-items:center;justify-content:space-between;gap:12px}.crease .tally p{margin:0;white-space:nowrap}.crease .pause .dots li{width:28px;height:28px}.crease .words{flex:none;max-width:none}.crease .words [data-show]{font-size:18px}.crease .go{grid-template-columns:1fr auto;gap:18px}.crease .go .btn{justify-self:stretch}.crease .go .link{min-height:44px!important}
.crease .middle{order:-2;flex:1 0 100%;flex-wrap:wrap;gap:6px 10px}.crease .middle>.told{flex:1 0 100%;max-width:none;text-wrap:balance}.crease .middle:has(small){padding-bottom:10px}.crease .middle .btn{max-width:calc(50% - 5px)}.crease .middle:has(.help)>:not(.help){display:none}.crease .middle button.help{position:static;transform:none;width:auto;padding:4px 18px;font-size:15px;background:var(--say);color:var(--room)}.crease .quick{font-size:13px;bottom:calc(58px + env(safe-area-inset-bottom));background:var(--room);line-height:24px}
.crease{height:100svh!important}.crease header{height:44px}.crease header h1{font-size:18px}.crease header>div{zoom:.66!important}.crease main{padding:4px 8px 12px}
.crease section{padding:8px 16px 0}.crease section+section{padding:0 16px 14px}.crease .r>.top,.crease .r>.text{display:none}.crease .top{height:34px;margin-bottom:12px}.crease .top b{font-size:23px}.crease .top em{font-size:14.5px}.crease .far{display:block}.crease .top .far{color:var(--soft)}.crease .top::before,.crease .top::after{display:none}
.crease .title{padding-bottom:18px}.crease .title b{font-size:27px}.crease .title .sofar{font-size:15px;margin-top:8px}
.crease .after{display:grid;gap:14px;margin-top:22px;padding-top:16px;border-top:1.2px solid var(--edge2);text-align:center;font-size:15px;line-height:1.4;color:var(--soft)}.crease .after p{margin:0;text-wrap:balance}.crease .after b{display:block;font-size:16px;font-weight:600;color:var(--on-paper);text-wrap:balance}
.crease.asking article{display:none}.crease.asking .card{display:flex}.crease section.card{height:100%;flex-direction:column;align-items:center;justify-content:safe center;gap:16px;overflow-y:auto;text-align:center;padding:20px 14px}
.crease .card p{margin:0;color:var(--soft);font-size:16px;text-wrap:balance}.crease .card .q{font:400 29px/1.25 var(--book);color:var(--on-paper)}.crease .card div{display:grid;gap:10px;width:min(290px,100%);margin:10px 0}.crease .card .btn{min-height:52px;color:var(--on-paper);box-shadow:inset 0 0 0 2px var(--soft)}.crease .card [aria-pressed=true]{background:var(--on-paper);box-shadow:none;color:var(--paper)}.crease .card [data-prize]{font-size:min(15.5px,4vw);line-height:1.6}.crease .card [data-prize] i{display:block}
.crease:has(.quick.on) main{padding-bottom:32px}.crease .r>.foot{margin-top:14px;font-size:13.5px}.crease:not(.plain) .r>.foot{display:none}.crease .end{padding:18px 0 0}.crease section+section{padding-bottom:28px}
.crease .pause .voice-at{position:absolute;left:50%;top:0;min-height:0;transform:translateX(-50%) scale(.72)}.crease footer{padding:8px 14px calc(6px + env(safe-area-inset-bottom))}.crease .middle:not(:has(.note)):not(:has(.help)){display:none!important}.crease .middle .btn,.crease .middle small{display:none}.crease .arrows button{width:60px;min-height:44px}}`;

/* These outlive the screen, because it is built again for every page. */
let spent = { page: "", ms: 0 };                // time already spent on this page, so that a talk with the umpire doesn't start it again
let fitted = { key: "", set: {} };            // which text sizes fit every leaf of this book in this window, and the line height for each: { 21: 1.74 }
const kept = {}, once = (what, key, ask) => (kept[what]?.key === key ? kept[what] : (kept[what] = { key, soon: ask() })).soon;      // what was asked for this page. Each one costs money, so coming back to the page doesn't ask again
let lit = "day";                                // the paper to go back to when N turns the night off

/* What is heard while the leaf turns, and how long until it is silent again, or a moment longer when he hasn't finished. sounds: [name, volume, when]. The crowd is far away, well under his voice */
const HIT = {
  0: { ms: 700, sounds: [] },
  1: { ms: 1150, sounds: [["bat", .4, 60], ["clap", .25, 260]] },
  2: { ms: 1150, sounds: [["bat", .5, 60], ["clap", .4, 260]] },
  4: { ms: 1200, sounds: [["bat", .6, 60], ["cheer", .3, 260]] },
  6: { ms: 1300, sounds: [["bat", .6, 60], ["roar", .28, 260]] },
  mark: { ms: 1700, sounds: [["bat", .6, 60], ["roar", .35, 260], ["dhol", .25, 420]] },
};
const FLIGHT = 850;                             // how long the number is in the air
/* What he calls out is in lines.json, c1 to c100: a few words, another one every time. His whole sentence waits for the end of the over. This is for a screen reader */
const HEARD = { 1: "One run!", 2: "Two runs!", 4: "Four!", 6: "Six!", 50: "Fifty!", 100: "A hundred!" };
/* the biggest shot, and the later one of two that are equal */
const best = shots => shots.reduce((a, s) => (s.runs && s.runs >= (a?.runs || 0) ? s : a), null);

/* What the next pages bring, in plain words. A phone has room to say it. */
const AHEAD = { length: "A calm part. The story moves along.", full_toss: "Something warm or funny.", yorker: "Danger is close.", bouncer: "A sudden shock.", slower: "It goes quiet. Something is being held back.", googly: "A twist. Something is not what it seems." };

export default function crease(el, game) {
  const { rules, art, state, quiet: plain } = game, leaf = game.leaf;
  if (!leaf) { el.innerHTML = `<div style="display:grid;place-content:center;gap:20px;justify-items:center;text-align:center;padding:40px"><h1 class="big">The next ${plain ? "pages are" : "over is"} still being prepared</h1><button type="button" class="btn">Back to the ${plain ? "home page" : "pavilion"}</button></div>`; el.querySelector("button").onclick = () => game.go("home"); return; }
  const page = leaf.page, here = game.inn.i, to = page + 2, q = !plain && leaf.next?.ask ? leaf.next : null, mark = !plain && rules.toMark(game.inn, game.book);
  const id = `${state.current} ${page}`, opened = game.note.since || Date.now() - (spent.page === id ? spent.ms : 0);      // since: when the leaf landed, a moment before this
  const next = plain ? "" : rules.isWicketBall(page) ? `Page ${page} ends in 0: memory test after this page.` : q ? "Guess what comes next: " + q.ask : leaf.next ? `Page ${page} ends in ${page % 10}: ${rules.runsFor(page) === 1 ? "1 run" : rules.runsFor(page) + " runs"}. Next ball: ${game.lines.balls[leaf.next.ball]}` : "Last ball of the innings.";
  const run = rules.runsFor(page), short = game.inn.target < rules.OVER, rest = !plain && !game.demo && game.note.over;      // short: a day made shorter by the umpire. rest: they have just finished five pages
  const about5 = shot => ({ shot, leaf: game.book.pages.find(l => l.page === shot.page), key: [state.current, shot.page, game.inn.no, state.box, state.lang].join(" ") });
  /* While they read, the commentary box gets ready, so that nobody ever waits for a voice: the call of this ball, the umpire's question, and on the last page before the break the whole talk about this over */
  let call = null, question = null;
  if (!plain && !game.demo) {
    const now = [id, game.inn.no, game.inn.runs, state.box, state.lang].join(" "), five = [...game.inn.shots.slice(-4), { page, runs: run }], top = best(five), big = mark?.turns === 1 && "c" + mark.mark;
    if (run) call = once("call", now, () => game.ready(game.line(game.lines.say[big] ? big : "c" + run)));
    if (leaf.stumps && rules.isWicketBall(page)) question = once("question", now, () => game.live("wicket", { cues: leaf.stumps.map(s => s.cue) }));
    if (top && (rules.isWicketBall(page) || (game.inn.today + 1 === game.inn.target && !short))) { opener(five, game.inn.runs + run); replay(top); }
  }
  const latin = /^en/.test(game.book.lang), lang = latin ? "en" : game.book.lang;      // browsers know where to break an English word only when it is called "en"
  const minutes = list => Math.round(list.reduce((n, l) => n + rules.textOf(l).length, 0) / 1000 * 2) / 2, about = m => (m < 1 ? "half a minute" : m < 1.5 ? "a minute" : `${Math.round(m)} minutes`);      // a calm reader, about 180 words a minute
  let at = here, carded = false, warned = false, turned = false, gone = false, hurry = null, strip = null, idle = 0, quick = 0, size = state.size, mouse = "";

  el.innerHTML = `<style>${css}</style>
  <div class="crease${plain ? " plain" : ""}"><canvas class="bed" aria-hidden="true"></canvas>
    <header>
      <h1>${plain ? art.esc(state.name) : `${art.esc(state.name || "Batter")} ${game.inn.runs}*`}</h1>
      ${plain ? "" : `<div style="zoom:.86">${art.dots(game)}</div>`}
      <span>${mark ? `${mark.left} more for your ${mark.mark === 50 ? "fifty" : mark.mark}` : ""}</span>
    </header>
    <main><article></article>${q ? `<section class="card" aria-label="Guess what comes next"><p>Guess what comes next</p><p class="q">${art.esc(q.ask)}</p><div>${q.options.map((o, k) => `<button type="button" class="btn" data-pick="${k}" aria-pressed="${game.inn.guess[to] === k}">${art.esc(o)}</button>`).join("")}</div><p data-prize></p></section>` : ""}</main>
    <footer><div class="voice-at" data-voice></div>
      <button type="button" data-leave><kbd>B</kbd> I want to stop</button>
      <div class="middle"><div class="told"><span data-next></span>${q ? `<small data-prize></small>` : ""}</div>${q ? q.options.map((o, k) => `<button type="button" class="btn" data-pick="${k}" title="${art.esc(o)}" aria-pressed="${game.inn.guess[to] === k}">${art.esc(o)}</button>`).join("") : ""}</div>
      <div class="set">
        <div role="group" aria-label="Paper">${Object.keys(PAPER).map(k => `<button type="button" data-paper="${k}" aria-label="${k[0].toUpperCase() + k.slice(1)} paper" title="${k === "night" ? "Night, or press N" : k[0].toUpperCase() + k.slice(1)}"><i style="background:${PAPER[k].dot}"></i></button>`).join("")}</div>
        <div role="group" aria-label="Text size"><button type="button" data-size="-1" aria-label="Smaller text" title="Smaller, or press -">A</button><button type="button" data-size="1" aria-label="Bigger text" title="Bigger, or press +" style="font-size:27px">A</button></div>
        <div role="group" aria-label="Letters">${Object.entries(FACE).filter(([k]) => k !== "clear" || latin).map(([k, [name]]) => `<button type="button" data-face="${k}" aria-label="${name}" title="${name}">Ag</button>`).join("")}</div>
        <div role="group" aria-label="Space between lines">${Object.entries(AIR).map(([k, [, , gap]]) => `<button type="button" data-air="${k}" aria-label="${k[0].toUpperCase() + k.slice(1)} lines" title="${k[0].toUpperCase() + k.slice(1)} lines"><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 ${12 - gap}H21M3 12H21M3 ${12 + gap}H21" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>`).join("")}</div>
        <button type="button" class="word" data-guide title="Or press G. The up and down arrows move it">Line guide</button>
      </div>
      <div class="tools">
        <button type="button" data-aa aria-expanded="false" aria-label="Paper, letters and other help with reading" title="Help with reading">Aa</button>
        <div class="arrows"><button type="button" data-back aria-label="Page before" title="Page before, or the left arrow key">${art.arrow}</button><button type="button" data-turn aria-label="Turn the page" title="Turn the page, or the right arrow key or Space">${art.arrow}</button></div>
      </div>
    </footer>
    ${rest ? pause() : ""}
    <p class="quick" role="status"></p><p class="heard" role="status"></p>
  </div>`;
  const small = matchMedia("(max-width:820px),(max-height:480px)");      // a phone, upright or sideways: the two pages stand under each other, and the reader scrolls
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches, later = [], after = (ms, f) => later.push(setTimeout(f, ms)), wait = ms => new Promise(r => after(ms, r));
  const $ = s => el.querySelector(s), root = $(".crease"), article = $("article");

  /* ---------- the two pages ---------- */
  const para = (text, cls = "") => `<p${cls ? ` class="${cls}"` : ""}>${art.esc(text)}</p>`, paras = (l, side) => l[side].map((x, k) => para(x, !k && (side === "left" || l.on?.includes("right")) ? "first" : "")).join("");
  const whole = l => (l.on?.includes("right") ? [...l.left.slice(0, -1), l.left.at(-1) + " " + l.right[0], ...l.right.slice(1)] : [...l.left, ...l.right]);      // both pages as one text
  const heading = () => `<div class="title">${art.sign(game.book, 46)}<b>${art.esc(game.book.title)}</b><span>${art.esc(game.book.author)}</span><i></i>${game.book.so_far ? `<div class="note sofar"><b>So far</b>${art.esc(game.book.so_far)}</div>` : ""}</div>`;
  const digit = (no, old) => (plain ? no : `${no.slice(0, -1)}<span>${no.at(-1)}${old ? "" : art.ball(9)}</span>`);      // the digit that counts is red, and a small ball lies under it
  function sides(l, old) {                      // the left and the right side of a leaf. With no leaf (the book has ended), two empty sides
    if (!l) return ["<section></section>", '<section class="r"></section>']; const no = String(l.page), k = game.book.pages.indexOf(l), first = !k && !game.demo, last = !plain && k === game.book.pages.length - 1 && !game.book.more;      // last: three small stumps stand under the last words
   
    const today = game.book.pages.slice(here, here + Math.max(0, game.inn.target - game.inn.today)), foot = s => `<div class="foot">${old ? "" : s}</div>`, text = `data-text lang="${art.esc(lang)}"`, set = pour(k);
    return [`<section><div class="top"><b class="no">${digit(no, old)}</b>${old ? `<span class="tag">Already read</span>` : ""}<em>${art.esc(game.book.title)}</em><b class="far">${l.page + 1}</b></div>${first ? heading() : ""}<div class="text${first ? " open" : ""}" ${text}>${set.left}</div>${foot(`About ${about(minutes([l]))} for these two pages`)}</section>`,
      `<section class="r"><div class="top"><em>${art.esc(game.book.author)}</em><b>${l.page + 1}</b></div><div class="text" ${text}>${set.right}</div>${last ? `<div class="end"><svg width="42" height="40" viewBox="0 0 42 40" aria-hidden="true"><path d="M9 38V8M21 38V8M33 38V8M8 4.500H20M22 4.500H34M2 38H40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></div>` : ""}${old ? "" : `<div class="after">${meaning()}</div>`}${foot(plain ? `Page ${l.page} of ${game.book.pages.at(-1).page + 1}` : today.length ? `About ${about(minutes(today))} to the end of this over` : "Today's play is done")}</section>`];
  }
  function draw() {
    const old = at < here;
    article.innerHTML = sides(game.book.pages[at], old).join("") + `<button type="button" class="corner" data-corner tabindex="-1" aria-hidden="true" title="Turn the page"></button>`; article.scrollTop = 0; $("[data-corner]").onclick = turn;
    root.classList.toggle("old", old); $("[data-back]").disabled = !at && !carded;
    $("[data-next]").textContent = old ? "You are looking back." + (plain ? "" : " It costs nothing.") : next;
    prize(old);
    el.querySelectorAll("[data-pick]").forEach(b => { b.hidden = old; });
  }
  /* the book under the words. It is drawn again only when something about it has changed: the page, the paper, the window */
  let drawn = "", cut = null;
  function bed(again) {
    if (gone) return; const where = carded ? $(".card") : article, r = where.getBoundingClientRect(), key = [innerWidth, innerHeight, devicePixelRatio, r.left, r.top, r.width, r.height, at, state.paper].join(" "); if (!r.width || (key === drawn && !again)) return;
    drawn = key; try { cut = drawBook($(".bed"), where, { name: state.paper, paper: PAPER[state.paper].paper, read: at / Math.max(1, game.book.pages.length - 1), one: small.matches }); } catch (e) { console.warn(e); cut = () => ""; root.classList.add("bare"); }      // an old browser that can't draw it gets plain paper
  }
  /* under the text of a phone: what this page is worth, and what comes after it */
  function meaning() {
    const say = (title, text) => `<div><b>${title}</b><p>${text}</p></div>`, runs = game.inn.runs, today = game.book.pages.slice(here, here + Math.max(0, game.inn.target - game.inn.today)), then = q ? "One quick question, before you turn the page." : AHEAD[leaf.next?.ball];
    return (plain ? "" : run ? say(`This page gives you ${run} run${run > 1 ? "s" : ""}`, `Page ${page} ends in ${page % 10}. If you skip it without reading, you get 0.`)
      : say("Next, the umpire asks you 3 things from the story", game.inn.freeHit ? "You guessed right before, so you can't get out this time." : runs ? `Remember 2 of them and you keep your ${runs} run${runs > 1 ? "s" : ""}. If not, you can lose them.` : "Remember 2 of them and you stay in."))
      + (then && (run || plain) ? say(q ? "Next" : "Next in the story", then) : "") + (plain ? "" : `<p>${today.length ? `${about(minutes(today)).replace(/^./, c => c.toUpperCase())} of reading left for today` : "Your reading for today is done"}</p>`);
  }
  /* why we ask, and what they get for it */
  function prize(old = at < here) { const mine = game.inn.guess[to]; for (const p of el.querySelectorAll("[data-prize]")) { p.hidden = old; p.innerHTML = mine === undefined ? "<i>Right: the next wicket ball can't get you out.</i> <i>Wrong: you lose nothing.</i>" : `You guessed "${art.esc(q.options[mine])}". Read the next page to find out.`; } }

  /* ---------- setting the type, as a printer does. The letters are the same on every page of a book ---------- */
  /* Both pages are one text. It fills the left page to its last line and runs on, in the middle of a sentence, to the right one. Then the lines move apart a little, until the last lines stand level at the foot. */
  const most = game.demo ? 42 : BIG;             // the demo's pages are short, so their letters are big
  let typed = false;                             // true once this screen has its letters. Before that nothing can be measured
  const LOOSER = 1.24;                           // how far apart the lines may move to fill a page
  function rule(html, w, px, line) { const n = document.createElement("div"); n.className = "ruler text"; n.lang = lang; n.style.width = w + "px"; n.style.setProperty("--size", px + "px"); n.style.lineHeight = line + "px"; n.innerHTML = html; root.append(n); return n; }
  const flow = (l, k) => `<div class="text${k ? "" : " open"}" style="line-height:inherit">${whole(l).map((x, i) => para(x, i ? "" : "first")).join("")}</div>`;
  /* how many lines stand on the left and the right page when a leaf has n lines in all */
  function share(n, k) { const { h, head } = fitted; for (let right = Math.max(2, Math.floor(n / 2)); ; right++) { const line = h / right, left = k ? right : Math.floor((h - head) / line + .01); if (left + right >= n) return { left, right, line }; } }
  function measure(w, h) {
    const tight = AIR[state.air][0], probe = rule(heading(), w, 21, 30); fitted.head = probe.offsetHeight; probe.remove(); fitted.biggest = SMALL; fitted.lines = {};
    const full = l => whole(l).join("").length + 45 * whole(l).length, all = game.book.pages.map((l, k) => [k, full(l)]).sort((a, b) => b[1] - a[1]), some = [0, ...all.slice(0, 24).map(([k]) => k)];      // the first page has the title, and the fullest leaves decide for the rest. All 300 of a novel would take seconds
    const n = rule(some.map(k => flow(game.book.pages[k], k)).join(""), w, most, 40);
    for (let lo = SMALL, hi = most; lo <= hi;) { const px = (lo + hi) >> 1; n.style.setProperty("--size", px + "px"); const least = px * (px > EASY ? tight : Math.min(tight, 1.42)); if ([...n.children].every((x, i) => share(Math.round(x.offsetHeight / 40), some[i]).line >= least)) { fitted.biggest = px; lo = px + 1; } else hi = px - 1; }
    n.remove();
  }
  function pour(k) {
    const l = game.book.pages[k]; if (small.matches) return { left: whole(l).map((x, i) => para(x, i ? "" : "first")).join(""), right: "" };      // a phone scrolls, so both pages are one long one
    if (!typed) return { left: paras(l, "left"), right: paras(l, "right") };
    if (fitted.set[k]) return fitted.set[k];
    const { w, h, size } = fitted, n = rule(flow(l, k), w, size, 40), all = whole(l), ps = [...n.firstChild.children], s = share(Math.round(n.offsetHeight / 40), k), most = size * AIR[state.air][0] * LOOSER, left = [], right = [];
    let room = s.left; if (s.line > most) { s.line = most; const fits = Math.floor(h / most + .01); room = k ? Math.min(fits, s.left) : s.left; }
    ps.forEach((p, i) => {
      const lines = Math.round(p.offsetHeight / 40), cls = i ? "" : "first", text = all[i];
      if (lines <= room) { left.push(para(text, cls)); room -= lines; return; } if (!room) { right.push(para(text, right.length || !i ? cls : cls)); return; }
      const node = p.firstChild, top = p.getBoundingClientRect().top, range = document.createRange(), line = at => { range.setStart(node, at); range.setEnd(node, at + 1); const q = range.getClientRects(); const c = q[q.length - 1]; return Math.floor(((c.top + c.bottom) / 2 - top) / 40); };      // the middle of the letter: big letters are taller than their line
      let a = Math.min(3, text.length - 1), z = text.length - 1; while (a < z) { const m = (a + z) >> 1; line(m) >= room ? (z = m) : (a = m + 1); }
      while (a > 1 && /[\p{M}\u200c\u200d]/u.test(text[a])) a--;      // never between a letter and its sign
      const cut = /\p{L}/u.test(text[a]) && /[\p{L}\p{M}]/u.test(text[a - 1]); left.push(para(text.slice(0, a).trimEnd() + (cut ? "-" : ""), (cls + " over").trim())); right.push(para(text.slice(a).trimStart(), "first")); room = 0;
    });
    n.remove(); return (fitted.set[k] = { left: left.join(""), right: right.join(""), line: s.line, pad: k ? 0 : Math.max(0, h - fitted.head - s.left * s.line) });
  }
  function fit() {
    root.style.setProperty("--face", FACE[state.face][1]); const boxes = el.querySelectorAll("[data-text]"), title = $(".title"), end = $(".end"); if (end) end.hidden = true; if (title && !small.matches) title.hidden = true;
    const w = boxes[0].clientWidth, h = small.matches ? 0 : boxes[0].clientHeight - 2, key = [state.current, game.book.pages.length, w, h, state.face, state.air].join(" "); if (title) title.hidden = false;
    if (fitted.key !== key) { fitted = { key, w, h, set: {}, size: 0, biggest: most }; if (!small.matches) measure(w, h); }
    const before = fitted.size; size = Math.min(state.sized ? state.size : small.matches ? (game.demo ? 21 : PHONE) : (game.demo ? most : ROOMY), fitted.biggest); if (before !== size) { fitted.size = size; fitted.set = {}; }
    root.style.setProperty("--size", size + "px"); root.style.setProperty("--line", small.matches ? AIR[state.air][1] : AIR[state.air][0]); root.classList.toggle("ragged", w / size < 17);      // with so few words in a line, straight edges would tear holes
    $("[data-size='1']").disabled = size >= fitted.biggest; $("[data-size='-1']").disabled = size <= (small.matches ? TINY : SMALL);
    typed = true; const s = pour(at); boxes[0].innerHTML = s.left; boxes[1].innerHTML = s.right; for (const b of boxes) b.style.lineHeight = s.line ? s.line + "px" : ""; if (title) title.style.paddingBottom = s.pad === undefined ? "" : `calc(${s.pad}px + 1.1em)`;
    if (end) { end.hidden = false; const b = boxes[1]; if (!small.matches && b.scrollHeight > b.clientHeight + 1) end.hidden = true; }      // only where the words leave room
    lines(); bed();
  }
  function resize(by) { const px = Math.max(small.matches ? TINY : SMALL, Math.min(size + by * STEP, fitted.biggest)); if (px === size) return; state.size = px; state.sized = true; game.save(); fit(); }

  /* ---------- the letters, the space between lines, and the guide ---------- */
  async function type(what, name) { state[what] = name; game.save(); marks(); if (what === "face") await document.fonts.load(`21px ${FACE[name][1].split(",")[0].replace("var(--book)", "Literata")}`, rules.textOf(leaf).slice(0, 40)).catch(() => {}); if (!gone) { fitted.key = ""; fit(); } }
  function marks() { for (const k of ["face", "air"]) el.querySelectorAll(`[data-${k}]`).forEach(b => b.setAttribute("aria-pressed", b.dataset[k] === state[k])); $("[data-guide]").setAttribute("aria-pressed", state.guide); }
  /* The guide is a soft band behind one line. It goes where the reader points or taps, and the up and down arrows move it. It never moves by itself. */
  let rows = [], row = 0;
  function lines() {
    rows = []; el.querySelector(".guide")?.remove(); if (!state.guide) return;
    for (const box of el.querySelectorAll("[data-text]")) for (const p of box.children) { const r = document.createRange(), top = box.parentElement.getBoundingClientRect().top; r.selectNodeContents(p); if (latin && p.matches(".open > .first")) r.setStart(p.firstChild, 2); for (const q of r.getClientRects()) { const y = q.top - top, l = rows.at(-1); if (l?.side === box.parentElement && Math.abs(l.y - y) < q.height * .6) l.h = Math.max(l.h, q.height); else rows.push({ side: box.parentElement, y, h: q.height }); } }
    row = Math.min(row, rows.length - 1); band();
  }
  function band(to = row) { if (!rows[to]) return; row = to; const g = el.querySelector(".guide") || Object.assign(document.createElement("div"), { className: "guide" }), l = rows[to], more = 4; if (g.parentElement !== l.side) l.side.append(g); g.style.top = l.y - more + "px"; g.style.height = l.h + 2 * more + "px"; if (small.matches) { const y = l.side.offsetTop + l.y; if (y < article.scrollTop + 20 || y > article.scrollTop + article.clientHeight - 90) article.scrollTop = y - 60; } }
  function point(e) { if (!state.guide || !rows.length) return; const side = e.target.closest?.(".crease section"); if (!side) return; const y = e.clientY - side.getBoundingClientRect().top, k = rows.findIndex(l => l.side === side && y >= l.y - 8 && y <= l.y + l.h + 8); if (k >= 0 && k !== row) band(k); }
  function guide() { state.guide = !state.guide; row = 0; game.save(); marks(); lines(); }

  /* ---------- the paper ---------- */
  function paper(name) {
    if (!PAPER[name]) name = "day"; if (name !== "night") lit = name;
    const { ink, ...rest } = PAPER[name]; root.style.setProperty("--on-paper", ink); for (const [k, v] of Object.entries(rest)) root.style.setProperty("--" + k, v);
    el.querySelectorAll("[data-paper]").forEach(b => b.setAttribute("aria-pressed", b.dataset.paper === name));
    if (state.paper !== name) { state.paper = name; game.save(); } bed();
  }

  /* ---------- the twelfth man: select a word or a line, and he writes what it means at the foot of the page ---------- */
  let helpTimer = 0, asking = 0; const HELP = 300;      // the most letters he explains at once
  function noHelp() { clearTimeout(helpTimer); el.querySelector(".help")?.remove(); }
  function wipe() { el.querySelectorAll(".note:not(.sofar)").forEach(n => n.remove()); }      // on a phone "So far" stands above the text, and the text must not jump
  function noNote() { asking++; noHelp(); wipe(); }
  /* The button stands in the fold between the pages, as high as the words, so that it covers nothing. A phone has no fold, so there it stands in the bar. */
  function offer() {
    noHelp(); const s = getSelection(), words = s.toString().replace(/\s+/g, " ").trim(), side = s.anchorNode?.parentElement?.closest("[data-text]");
    if (turned || !words || !side || !article.contains(side) || !(side.contains(s.focusNode) || side.textContent.includes(words))) return; if (!small.matches) aa(false);      // three clicks on a last paragraph end just outside it
    const r = s.getRangeAt(0).cloneRange(); if (!side.contains(r.endContainer)) r.setEnd(side, side.childNodes.length);
    const box = r.getBoundingClientRect(), page = article.getBoundingClientRect(), b = document.createElement("button");
    b.type = "button"; b.className = "help"; b.textContent = "What does this mean?"; b.style.top = Math.max(34, Math.min(page.height - 34, (box.top + box.bottom) / 2 - page.top)) + "px";
    b.onpointerdown = b.onmousedown = e => e.preventDefault();      // or the click would take the selection away
    b.onclick = () => explain(words.length > HELP ? words.slice(0, HELP).replace(/\s\S*$/, "") : words, side.parentElement); (small.matches ? $(".middle") : article).append(b);
  }
  const picked = () => { clearTimeout(helpTimer); if (getSelection().isCollapsed) noHelp(); else helpTimer = setTimeout(offer, 250); };
  async function explain(words, side) {
    noNote(); const mine = asking, name = words.length > 34 ? words.slice(0, 30).trim() + "..." : words, own = game.book.lang === state.lang, simple = own && state.lang === "en-IN", all = rules.textOf(leaf), from = Math.max(0, all.indexOf(words) - 140); note(side, "", plain ? "One moment" : "On his way");
    let text; try { ({ text } = await game.api.meaning({ ...game.ctx(), lang: own && !simple ? "en-IN" : state.lang, read: words, ...(simple ? { explain: true, text: all.slice(from, from + 290) } : {}) })); } catch (e) { console.warn(e); }      // the same language would explain nothing, so an English reader gets simple words, and everybody else the translation
    if (gone || mine !== asking) return; text ? note(side, name + ": ", text) : note(side, "", plain ? "That didn't work. Try again." : "The twelfth man didn't hear you. Try again.");
  }
  /* At the foot of this page if there is room under the text, or of the other page, or else in the dark bar. Never over the text. */
  function note(side, name, text, who = plain ? "Meaning" : "Twelfth man") {
    wipe(); if (!small.matches) aa(false);      // his answer may need the bar
    const n = document.createElement("div"), sides = [...article.querySelectorAll("section")]; n.className = "note"; n.setAttribute("role", "status"); n.innerHTML = `<b>${who}</b>${art.esc(name + text)}`;
    if (small.matches) return $(".middle").append(n);      // the foot of the page may be out of sight
    for (const s of [side, ...sides.filter(x => x !== side)]) {
      s.append(n); const end = s.querySelector("[data-text]").lastElementChild?.getBoundingClientRect().bottom || 0;
      for (const px of [17, 16, 15]) { n.style.fontSize = px + "px"; if (n.getBoundingClientRect().top >= end + 6) return; }
    }
    n.style.fontSize = ""; $(".middle").append(n); for (let px = 15; px > 11 && n.offsetHeight > $("footer").clientHeight - 24; px--) n.style.fontSize = px - 1 + "px";
  }


  /* ---------- it gets out of the way: two seconds without a movement ---------- */
  function wake() { clearTimeout(idle); root.classList.remove("still"); idle = setTimeout(() => { if (at === here) root.classList.add("still"); }, 2000); }
  function aa(on) { $("[data-aa]").setAttribute("aria-expanded", on); root.classList.toggle("aa", on); }
  const moved = e => { point(e); const now = e.screenX + " " + e.screenY; if (now !== mouse) { mouse = now; wake(); } };      // browsers also send this when only the pointer's shape changed

  /* ---------- what the reader does ---------- */
  /* its own line under the bar, for five seconds. It covers nothing and moves nothing. */
  function warn() { warned = true; hint(`That was quick. Read it, or turn again${plain ? "" : " for no run"}.`); }
  function hint(text) { clearTimeout(quick); const p = $(".quick"); p.textContent = text; p.classList.add("on"); quick = setTimeout(calmDown, 5000); }
  function calmDown() { clearTimeout(quick); $(".quick").classList.remove("on"); }
  function look(k) { if (k < 0 || k > here || k === at) return; at = k; calmDown(); noNote(); draw(); fit(); wake(); }
  /* On a phone the question has a page of its own, after the text */
  function ask(on) { carded = on; calmDown(); noNote(); root.classList.toggle("asking", on); $("[data-back]").disabled = !at && !on; wake(); }
  const back = () => (carded ? ask(false) : look(at - 1));
  /* Turns the leaf in a third of a second, with the next one already under it. The score has been saved before this starts. */
  function flip() {
    noNote(); let move; if (!calm) game.sound.play("page"); if (calm || small.matches) move = article.animate({ opacity: [1, 0] }, { duration: 200, fill: "forwards" });
    else {
      const [left, right] = sides(game.book.pages[here + 1]), front = $("article > .r"); article.style.perspective = "2600px";
      front.insertAdjacentHTML("afterend", right + `<div class="leaf">${left}</div>`); const leafNode = $(".leaf"); leafNode.append(front); leafNode.firstChild.append(cut(-1)); front.append(cut(1));
      move = leafNode.animate({ transform: ["rotateY(0deg)", "rotateY(-180deg)"] }, { duration: 340, easing: "cubic-bezier(.45,.05,.5,.95)", fill: "forwards" });
    }
    return Promise.race([move.finished, new Promise(r => setTimeout(r, 700))]).catch(() => {});
  }
  function turn() {
    if (turned) return;                         // the next screen is still loading: a second press must not play the next page
    if (at < here) return look(at + 1);         // they were looking back: one page forward again
    if (strip) { goOn(); if (rules.tooFast(leaf, Date.now() - opened)) return; }      // the key for the next over. Someone who has read the page under the strip turns it at once
    if (q && !carded && small.matches) return ask(true);
    const fast = rules.tooFast(leaf, Date.now() - opened);
    if (fast && !warned) return warn();
    turned = true; game.api.log("page", page); if (plain) { game.play(rules.isWicketBall(page) ? "badLight" : "turn"); return game.go(game.inn.done ? "finish" : "crease"); }
    const what = game.play("turn", { fast });
    if (what.kind === "wicket_ball") return game.go("wicket", { page, soon: question });
    calmDown(); if (game.demo) return flip().then(() => { if (!gone) game.go("cheer", { ...what, line: leaf.line }); });      // the demo still tells its story with the whole stadium
    score(what);
  }

  /* ---------- the runs come while the leaf turns. A moment later it is silent and still again ---------- */
  async function score(what) {
    const { inn } = game, kind = !what.runs ? 0 : what.mark ? "mark" : what.runs, { ms, sounds } = HIT[kind], began = Date.now(), next = game.book.pages[here + 1]; let landed = 0, left = false;
    const tell = what.guess === "right" ? "You guessed right! The next wicket ball can't get you out." : what.guess === "wrong" ? "Your guess was wrong this time. You lose nothing." : what.fast ? "No run this time. That page went by quickly." : "";
    const go = () => { if (gone || left) return; left = true; if (what.last) return game.go("finish"); const day = what.dayDone && inn.today === inn.target; day && short ? game.go("stumps") : game.go("crease", { since: landed, tell, over: day }); };
    hurry = () => { if (landed) go(); else hurry = go; };                 // any key, and Back: straight to the new page
    root.classList.add("scored"); for (const [name, volume, when] of sounds) after(when, () => game.sound.play(name, volume)); if (what.guess === "right") after(700, () => game.sound.play("bell", .6));
    let said = null; if (kind) after(300, async () => { const l = await Promise.race([call, wait(150)]); if (l && !gone && !left) said = game.sound.say(l); });
    const flown = kind && !calm ? fly(what.mark || what.runs) : wait(300), soon = hurry; await flip(); if (gone) return; landed = Date.now();
    if (small.matches || calm) { root.classList.remove("asking"); article.innerHTML = sides(next).join(""); article.scrollTop = 0; $(".after")?.remove(); article.getAnimations().forEach(a => a.cancel()); article.animate({ opacity: [0, 1] }, { duration: 200 }); }
    if (hurry !== soon) return go();
    await flown; if (gone) return;
    if (!inn.done) $("header .dots").outerHTML = art.dots(game, page);
    $("h1").textContent = `${state.name || "Batter"} ${inn.runs}*`; $(".heard").textContent = kind ? `${HEARD[what.mark] || HEARD[what.runs]} ${inn.runs} not out.` : "No run.";
    after(Math.max(250, began + ms - Date.now()), async () => { await Promise.race([said, wait(1000)]); go(); });
  }
  /* the red digit leaves the page, grows into the ball, and lands on its place in the over. Resolves when it is there */
  function fly(text) {
    const middle = n => { const r = n.getBoundingClientRect(), o = root.getBoundingClientRect(); return [r.left + r.width / 2 - o.left, r.top + r.height / 2 - o.top]; };
    const [x, y] = middle(small.matches ? $("[data-turn]") : $(".no span") || $(".no")), [u, v] = middle($("header .now") || $("header .dots")), w = root.clientWidth, h = root.clientHeight, side = small.matches ? .7 : 1;
    const [a, b] = small.matches ? [w * .3, h * .45] : [(x + u) / 2, y + Math.min(230, h * .28)], on = t => [(1 - t) ** 2 * x + 2 * t * (1 - t) * a + t * t * u, (1 - t) ** 2 * y + 2 * t * (1 - t) * b + t * t * v], path = `d="M${x} ${y}Q${a} ${b} ${u} ${v}" fill="none" stroke-linecap="round"`;
    root.insertAdjacentHTML("beforeend", `<div class="fly" aria-hidden="true"><svg><mask id="flown" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><path ${path} stroke="#fff" stroke-width="12" pathLength="1" stroke-dasharray="1 1"/></mask><path ${path} stroke="#C8162C" stroke-width="3.4" stroke-dasharray=".1 12" mask="url(#flown)"/></svg><b${String(text).length > 1 ? ' class="long"' : ""}>${text}</b></div>`);
    const steps = Array.from({ length: 21 }, (_, k) => { const t = k / 20, [px, py] = on(t); return { transform: `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) scale(${((.2 + .1 * t + .8 * Math.sin(Math.PI * t)) * side).toFixed(3)})` }; }), how = { duration: FLIGHT, easing: "cubic-bezier(.4,0,.35,1)", fill: "both" };
    $(".fly mask path").animate({ strokeDashoffset: [1, 0] }, how); const move = $(".fly b").animate(steps, how);
    return Promise.race([move.finished, wait(FLIGHT + 400)]).catch(() => {}).then(() => $(".fly")?.remove());
  }

  /* ---------- after five pages: a strip below the book. He speaks here, and nowhere else ---------- */
  function pause() {
    const five = game.inn.shots.slice(-5), sum = five.reduce((n, s) => n + s.runs, 0), end = five.at(-1), ball = s => rules.isWicketBall(s.page);
    return `<div class="pause" role="region" aria-label="End of the over"><div class="tally"><ol class="dots">${five.map(s => `<li class="${s.out ? "out" : "done"}" aria-label="${ball(s) ? (s.out ? "out" : "wicket ball") : s.runs}">${ball(s) ? "W" : s.runs}</li>`).join("")}</ol><p>${end?.out ? "<b>0*</b> new innings" : `<b>${sum} run${sum === 1 ? "" : "s"}</b> ${end && ball(end) ? "this over" : "today"}`}</p></div><div class="voice-at" data-voice></div>
      <div class="words" aria-live="polite"><p class="about"></p><p data-show></p><p data-en></p></div><div class="go"><button type="button" class="btn red" data-on>Next over ${art.arrow}</button><button type="button" class="link" data-stop>Stop here</button></div></div>`;
  }
  /* He opens the talk: somebody is out, a fifty in this over, or an over like any other. five: the last shots. total: the score after them */
  function opener(five, total) {
    const out = five.at(-1).out, runs = five.slice(five.findLastIndex(s => s.out) + 1).reduce((n, s) => n + s.runs, 0), up = Math.floor(total / 50) * 50, mark = !out && up > total - runs ? up : 0;
    return { mark, soon: once("opener", [state.current, five.at(-1).page, total, runs, out, state.box, state.lang].join(" "), () => game.ready(game.line(out ? "over_out" : mark ? { 50: "fifty", 100: "hundred" }[mark] || "milestone" : "over", { r: runs, mark }))) };
  }
  /* the best shot of the over once more, in Sarvam's words. Null when there is no key, or when they were not good enough */
  function replay(top) { const a = about5(top); return once("replay", a.key, () => game.api.line({ ...game.ctx(), page: top.page, hit: top.runs, read: rules.textOf(a.leaf), before: game.aired }).catch(() => null)); }
  /* Like on television: he closes the over, tells its best shot once more, and his friend answers him. When a fifty is near, she thinks of nothing else. The poet has a couplet first, and she enjoys it */
  async function speak() {
    const five = game.inn.shots.slice(-5), top = best(five), mine = strip, old = () => gone || strip !== mine, HER = .3, poem = state.box === "shayari", english = l => (l && state.lang === "en-IN" && l.en && l.show !== l.en ? { show: l.en, speak: l.en, en: "", lang: "en-IN" } : l);      // the line in the book is written in Hindi
    const put = l => { const p = $("[data-show]"), box = $(".words"); p.textContent = l.show; $("[data-en]").textContent = l.en === l.show ? "" : l.en || ""; for (let px = small.matches ? 18 : 21; px >= 15; px--) { p.style.fontSize = px + "px"; if (small.matches || box.offsetHeight <= 78) break; } };
    const about = top ? `Your best page of these five was page ${top.page}: ${top.runs} run${top.runs === 1 ? "" : "s"}. The commentator remembers it:` : ""; $(".about").textContent = about;      // or nobody knows what he is talking about
    const quick = line => Promise.race([game.ready(line), wait(1800).then(() => line)]), her = (key, more) => quick(game.line(key, more));      // its voice, or only its words when the server takes too long
    async function say(soon, seat = 0) { const l = await soon; if (!l || old()) return; put(l); $(".about").textContent = seat ? "The friend next to him:" : about; game.aired = `${game.aired} ${l.en || l.show}`.slice(-200); await game.sound.say(l, seat); if (!old()) await wait(seat ? 60 : 160); }
    if (!top) return put({ show: "Five pages done. A new over starts here." });
    game.sound.play("clap", .5); game.sound.ground(.3); const { mark, soon } = opener(five, game.inn.runs); replay(top);
    const couplet = poem && !mark ? quick(game.line("r" + top.runs)) : null, waah = couplet && her("waah");
    await say(soon); if (mark && !old()) await say(her("bravo"), HER); if (couplet) { if (!old()) await say(couplet); if (!old()) await say(waah, HER); } if (old()) return;
    const line = about5(top).leaf?.line, tale = (await Promise.race([replay(top), wait(2500)])) || (!poem && (line ? { ...english(line), reply: english(line.reply) } : game.line("r" + top.runs))), near = rules.near(game.inn, game.book);
    const answer = near && !mark && !poem && Math.random() < .6 ? her("near", { mark: near.mark }) : !poem && tale.reply && quick(tale.reply); if (tale) await say(quick(tale)); if (answer && !old()) await say(answer, HER);
    if (tale && !old()) { put(tale); $(".about").textContent = about; }      // the story stays there to be read, not her answer to it
    if (!old()) game.sound.hush(1.5);           // and it is silent again, because the next page is already there
  }
  function goOn() { if (!strip) return; strip.remove(); strip = null; root.classList.remove("rest"); game.sound.hush(.3); wake(); if (game.note.tell) hint(game.note.tell); }
  const home = () => { game.api.log("leave", page); game.go("home"); };
  const leave = () => hurry ? hurry() : turned || (plain ? home() : game.go(rules.dayDone(game.inn) ? "stumps" : "umpire", steps || {}));
  /* The umpire or the host hears them coming: a hand that rests on the button is enough, and he thinks of what to say */
  let steps = null, near = 0; const come = () => { near = setTimeout(() => { if (steps || plain || game.demo || !game.inn.shots.length) return; const read = game.finished(); steps = rules.dayDone(game.inn) ? { soon: game.live("stumps_day", { today: rules.dayReport(game.inn).pages, read }) } : rules.near(game.inn, game.book) ? {} : { why: game.live("why", { read }) }; }, 150); };      // near a fifty he talks about that, and thinks of it on his own screen
  for (const b of el.querySelectorAll("[data-leave],[data-stop]")) { b.onpointerenter = b.onfocus = come; b.onpointerleave = b.onblur = () => clearTimeout(near); }
  const full = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())?.catch(() => {});

  $("[data-aa]").onclick = () => aa(!root.classList.contains("aa")); $("[data-guide]").onclick = guide; for (const k of ["face", "air"]) el.querySelectorAll(`[data-${k}]`).forEach(b => { b.onclick = () => type(k, b.dataset[k]); }); $("[data-back]").onclick = back;      // on a phone these stay out of the way until they are asked for
  if (rest) { strip = $(".pause"); root.classList.add("rest"); $("[data-on]").onclick = goOn; $("[data-stop]").onclick = () => leave(); $("[data-on]").focus({ preventScroll: true }); speak(); if (rules.dayDone(game.inn)) come(); } else if (game.note.tell) hint(game.note.tell);
  $("[data-turn]").onclick = turn; $("[data-leave]").onclick = leave;
  el.querySelectorAll("[data-paper]").forEach(b => { b.onclick = () => paper(b.dataset.paper); });
  el.querySelectorAll("[data-size]").forEach(b => { b.onclick = () => resize(+b.dataset.size); });
  root.addEventListener("click", e => { const b = e.target.closest("[data-pick]"); if (!b || turned) return; game.play("guess", to, +b.dataset.pick); el.querySelectorAll("[data-pick]").forEach(x => x.setAttribute("aria-pressed", x.dataset.pick === b.dataset.pick)); prize(); });      // it is there twice: in the bar of a laptop, and on the card of a phone
  $("footer").addEventListener("click", e => { if (e.detail) document.activeElement?.blur(); });      // after a mouse click, Space turns the page again and doesn't press the same button

  const KEYS = { arrowright: turn, " ": turn, arrowleft: back, arrowup: () => state.guide && band(row - 1), arrowdown: () => state.guide && band(row + 1), g: guide, b: leave, f: full, n: () => paper(state.paper === "night" ? lit : "night"), "+": () => resize(1), "=": () => resize(1), "-": () => resize(-1), _: () => resize(-1) };
  const keys = e => {
    const k = e.key.toLowerCase(); if (e.ctrlKey || e.metaKey || e.altKey || (e.shiftKey && k.startsWith("arrow")) || !Object.hasOwn(KEYS, k) || (k === " " && e.target.tagName === "BUTTON") || (/^arrow(up|down)$/.test(k) && !state.guide)) return;
    e.preventDefault(); if ((e.repeat && !/^arrow(up|down)$/.test(k)) || turned) return hurry && !e.repeat ? hurry() : undefined;   // a key held down is one press, or it would run through pages nobody has read
    wake(); KEYS[k]();
  };
  const listen = { keydown: keys, resize: () => { noNote(); fit(); }, pointermove: moved, pointerdown: e => { point(e); wake(); }, focusin: wake };
  for (const [name, f] of Object.entries(listen)) addEventListener(name, f);

  document.addEventListener("selectionchange", picked);
  /* a phone goes dark after half a minute without a touch, and a page takes longer */
  let awake; const stay = () => { if (document.visibilityState === "visible") navigator.wakeLock?.request("screen").then(l => { if (gone) l.release(); else awake = l; }, () => {}); }; stay(); document.addEventListener("visibilitychange", stay);
  if (!FACE[state.face] || (state.face === "clear" && !latin)) state.face = "book"; if (!AIR[state.air]) state.air = "normal"; marks();
  paper(state.paper); draw(); fit(); wake(); if (small.matches && spent.page === id) { article.scrollTop = spent.y || 0; if (spent.carded) ask(true); }      // back from the umpire, at the same line
  const sized = new ResizeObserver(() => bed()); sized.observe(article); if (!ready) loaded.then(() => bed(true));      // on a phone the page gets shorter while a warning stands under it
  if (document.fonts.status === "loading") {    // only the first time: measure again with the real letters, and show the text when it has its final size
    article.style.visibility = "hidden"; const show = () => { if (gone) return; fitted.key = ""; fit(); article.style.visibility = ""; };
    Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1200))]).then(show); document.fonts.ready.then(show);
  }
  return () => { gone = true; later.forEach(clearTimeout); sized.disconnect(); spent = { page: id, ms: turned ? 0 : Date.now() - opened, y: carded ? spent.y : article.scrollTop, carded }; awake?.release().catch(() => {}); document.removeEventListener("visibilitychange", stay); clearTimeout(idle); clearTimeout(quick); clearTimeout(helpTimer); document.removeEventListener("selectionchange", picked); for (const [name, f] of Object.entries(listen)) removeEventListener(name, f); };
}
