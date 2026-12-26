/* Checks the rules. Run by pytest when Node is installed, or open /rules.html in the browser. Returns a list of what is wrong. */
import * as R from "./rules.js";

export function check(haveli) {
  const bad = [], is = (name, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) bad.push(`${name}: got ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`); };
  const make = n => ({ start: { page: 2, runs: 0 }, pages: Array.from({ length: n }, (_, k) => ({ page: 2 + 2 * k, left: ["one two three four five"], right: ["six seven eight nine ten"], next: {} })) });
  const D = "2026-12-26", S = ["safe", "safe", "gone"], G = ["safe", "gone", "gone"];
  /* plays on until the page is on screen */
  const upto = (book, page, inn = R.newInnings(book, D)) => { while (book.pages[inn.i].page < page) { const r = R.turn(inn, book); inn = r.what.kind === "wicket_ball" ? R.wicket(inn, book, S).inn : r.inn; } return inn; };

  is("runs by the last digit", [2, 4, 6, 8, 10, 22, 136, 250].map(R.runsFor), [2, 4, 6, 1, 0, 2, 6, 0]);
  const long = make(130);
  is("ten pages give 13", upto(long, 12).runs, 13); is("thirty pages give 39", upto(long, 32).runs, 39); is("250 pages give 325", upto(long, 252).runs, 325);
  is("the fifty comes on page 36, with a six", R.toMark(upto(long, 28), long), { mark: 50, turns: 5, runs: 13, left: 12, at: 36 });
  is("the hundred comes on page 76", R.toMark(upto(long, 72), long)?.at, 76);
  is("no nerves on page 28", R.near(upto(long, 28), long), null); is("nervous forties on page 32", R.near(upto(long, 32), long)?.turns, 3); is("one turn away on page 36", R.near(upto(long, 36), long)?.turns, 1);
  let r = R.turn(upto(long, 36), long); is("passing fifty is announced", [r.what.mark, r.what.score, r.what.runs], [50, 51, 6]);
  r = R.turn(upto(long, 76), long); is("passing a hundred is announced", [r.what.mark, r.what.score], [100, 103]);

  is("ten words in half a second is too fast", R.tooFast(long.pages[0], 500), true); is("ten words in a second is fine", R.tooFast(long.pages[0], 1000), false);
  r = R.turn(upto(long, 4), long, { fast: true }); is("a page turned too fast gives no run, and still turns", [r.what.runs, r.inn.runs, r.inn.i], [0, 2, 2]);

  const at10 = upto(long, 10);
  r = R.turn(at10, long); is("a page ending in 0 asks first and changes nothing", [r.what.kind, r.inn === at10], ["wicket_ball", true]);
  r = R.wicket(at10, long, S); is("two stumps standing is safe", [r.what.kind, r.inn.runs, r.inn.i], ["safe", 13, 5]);
  r = R.wicket(at10, long, ["safe", "call", "gone"]); is("umpire's call keeps you in", [r.what.kind, r.what.close], ["safe", true]);
  r = R.wicket(at10, long, G); is("one stump standing: the review comes first", [r.what.kind, r.inn === at10], ["review", true]);
  const used = R.useReview(at10); is("one review a day", [R.hasReview(at10), R.hasReview(used), R.hasReview(R.newDay(used, "2026-12-27"))], [true, false, true]);
  r = R.wicket(used, long, G); is("out: the score goes, the place stays", [r.what.kind, r.inn.runs, r.inn.i, r.inn.no, r.what.lost], ["out", 0, 5, 2, 13]);
  r = R.badLight(at10, long); is("bad light costs nothing and is not a save", [r.what.kind, r.inn.runs, r.inn.i, r.inn.shots.at(-1).saved], ["bad_light", 13, 5, undefined]);

  const twist = make(12); twist.pages[1].next = { ball: "googly", ask: "Who?", options: ["A", "B"], right: 1 };       // asked on page 4, settled on page 6
  r = R.turn(R.guess(upto(twist, 6), twist, 6, 1), twist); is("a right guess earns a free hit", [r.what.guess, r.inn.freeHit], ["right", true]);
  is("a wrong guess costs nothing", (x => [x.what.guess, x.inn.freeHit, x.inn.runs])(R.turn(R.guess(upto(twist, 6), twist, 6, 0), twist)), ["wrong", false, 12]);
  const hit = upto(twist, 10, r.inn); r = R.wicket(R.useReview(hit), twist, ["gone", "gone", "gone"]); is("a free hit can't get you out, once", [r.what.kind, r.inn.runs, r.inn.freeHit], ["free_hit", 13, false]);
  const early = make(6); early.pages[3].next = { ball: "googly", ask: "Who?", options: ["A", "B"], right: 0 };        // the twist is on the wicket ball itself
  is("a right guess counts on the wicket ball it was about", R.wicket(R.useReview(R.guess(upto(early, 10), early, 10, 0)), early, G).what.kind, "free_hit");

  is("five leaves are a day's play", [R.dayDone(upto(long, 10)), R.dayDone(upto(long, 12))], [false, true]);
  is("DLS makes it two leaves", [R.shortDay(R.newInnings(long, D)).target, R.dayDone(upto(long, 6, R.shortDay(R.newInnings(long, D))))], [2, true]);
  is("DLS late in the day asks for one more leaf", R.shortDay(upto(long, 8)).target, 4);
  is("a new day starts from nought, the score stays", (x => [x.today, x.target, x.runs])(R.newDay(upto(long, 12), "2026-12-27")), [0, 5, 13]);
  const slept = R.newDay(upto(long, 12), "2026-12-27");
  is("a new day opens with the morning, once", [R.isMorning(upto(long, 12)), R.isMorning(slept), R.isMorning(R.meet(slept)), R.isMorning(R.newDay(R.newInnings(long, D), "2026-12-27"))], [false, true, false, false]);
  is("no morning after a finished book", R.isMorning(R.newDay({ ...upto(long, 12), done: true }, "2026-12-27")), false);
  is("walking off after two weak excuses", (x => [x.runs, x.i, x.no])(R.leave(upto(long, 8), long, "retired_out")), [0, 3, 2]); is("a good reason keeps the score", R.leave(upto(long, 8), long, "retired_hurt").runs, 12);
  is("the dots of an over", R.over(upto(long, 26), long).map(d => d.label), ["2", "4", "6", "1", "W"]);
  is("the state of each dot", R.over(upto(long, 26), long).map(d => d.state), ["done", "done", "now", "next", "next"]);
  is("the wheel draws scoring pages only", R.wheel(upto(long, 12)).map(s => s.runs), [2, 4, 6, 1]);
  r = R.turn(upto(make(4), 8), make(4)); is("the last page ends the book", [r.what.last, r.inn.done, r.inn.i], [true, true, 3]);

  if (haveli) {
    const h = upto(haveli, 32); is("Band Haveli: 39 after page 30", h.runs, 39); is("Band Haveli: three turns from fifty", R.near(h, haveli)?.turns, 3);
    is("the new ball asks only about finished pages", [R.newBall(upto(haveli, 30), haveli), R.newBall(upto(haveli, 32), haveli).page], [null, 30]);
    r = R.turn(upto(haveli, 36), haveli); is("Band Haveli ends with a fifty", [r.what.score, r.what.mark, r.what.last], [51, 50, true]);
    is("the day's report", R.dayReport(upto(haveli, 32)), { pages: 10, runs: 13, saved: 1, out: false, lastPage: 31 });
  }
  return bad;
}
