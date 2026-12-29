"""Selection Day in a real browser. The server has no key here, so the lines come from the cards of the books, and the microphone is played by a stub."""
import json, subprocess
import pytest
from browser import ROOT
from test_devices import at, chrome, device, visit      # noqa: F401

OWN = """async n => { for (let i = 0; i < n; i++) await game.mybooks.put({ id: "my-t" + i, title: "My Own Story " + i, author: "", lang: "en-IN", about: "", cover: "plain", start: { page: 2, runs: 0 }, names: [], pages: Array.from({ length: 6 }, (_, k) => ({ page: 2 + k * 2, left: ["The rocket flew away."], right: ["It came back."], ball: "length" })) }); }"""
STAGE = "[...document.querySelectorAll('.cast li')].map(l => l.dataset.id)"
def quick(page): page.evaluate("() => { game.sound.say = () => new Promise(r => setTimeout(r, 30)); game.state.name = 'Asha'; }")
def tongue(page, lang="en-IN"):      # the first thing they are asked
    at(page, "talk"); assert not page.is_visible("form") and not page.is_visible("[data-mic]") and "language you talk in" in page.inner_text("[data-which]"); page.click(f"[data-lang={lang}]"); assert not page.is_visible("[data-which]")
def gate(device, own=0):
    page = device(); visit(page); quick(page); page.evaluate(OWN, own); page.evaluate("game.go('selection')"); at(page, "selection"); page.wait_for_selector("[data-tile]"); page.wait_for_function("[...document.querySelectorAll('.squad svg.toon')].length >= 8"); return page

@pytest.mark.parametrize("way, title, screen", [("talk", "Talk to the Book Specialist", "talk"), ("fight", "Let the books fight for you", "selection"), ("bring", "Add your own book", "pitch")])
def test_every_way_to_a_book_explains_itself_and_opens(device, way, title, screen):
    for size in ({"width": 1440, "height": 900}, {"width": 390, "height": 780}):
        page = device(); page.set_viewport_size(size); visit(page); quick(page); page.wait_for_selector("[data-why]"); assert page.locator(".way").count() == 3 and page.locator("[data-why][aria-label]").count() == 3
        page.click(f"[data-why={way}]"); box = page.locator("[data-about]"); assert box.is_visible() and page.inner_text("#way-title") == title and page.locator("[data-about] li").count() == 3 and page.locator("[data-about] .picture svg").count(), "a picture, three steps"
        assert page.evaluate("[...document.querySelectorAll('.ways .does, [data-about]')].every(b => b.scrollWidth <= b.clientWidth) && document.documentElement.scrollWidth <= innerWidth && document.activeElement.matches('.btn')")
        page.keyboard.press("Escape"); assert not box.is_visible(); page.click(f"[data-why={way}]"); page.mouse.click(4, 4); assert not box.is_visible(), "a click beside it"
        page.click(f"[data-why={way}]"); page.click(f"[data-about] [data-{way}]"); at(page, screen)
        page.evaluate("game.go('home')"); at(page, "home"); page.click(f".ways [data-{way}]"); at(page, screen)

def test_from_the_shelf_to_the_specialist_to_the_winner_and_into_the_book(device):
    page = device(); visit(page); quick(page); page.click("[data-talk]"); tongue(page); assert page.is_visible("form") and not page.inner_text("[data-now]"), "without a key they type"
    page.fill("[name=said]", "something funny"); page.keyboard.press("Enter"); page.click(".talk [data-fight]"); at(page, "selection"); assert page.input_value("[data-wish]") == "something funny"
    page.click("[data-start]"); page.wait_for_selector("[data-answer=a]"); assert len(page.evaluate(STAGE)) == 5
    page.click("[data-answer=a]"); page.wait_for_function(f"{STAGE}.length === 3"); page.wait_for_selector("[data-answer=b]"); page.click("[data-answer=b]"); page.wait_for_selector("[data-win]"); page.wait_for_function(f"{STAGE}.length === 2"); assert not page.locator("[data-back]").count(), "no review in the super over"
    win = page.get_attribute("[data-win]", "data-win"); page.click("[data-win]"); page.wait_for_selector("[data-read]"); page.wait_for_function(f"{STAGE}.join() === '{win}'"); page.click("[data-read]"); at(page, "crease"); assert page.evaluate("game.book.id") == win

def test_somebody_who_does_not_know_what_to_say_gets_help_and_sees_the_books_he_names(device):
    page = device(); visit(page); quick(page); page.evaluate("game.go('talk')"); tongue(page); assert page.locator("[data-start-with]").count() == 4
    page.click("[data-start-with='1']"); page.wait_for_selector("[data-decide]"); assert page.inner_text("[data-you]") == "You: I want to laugh" and page.locator("[data-start-with]").count() == 0
    page.wait_for_selector("[data-pal] svg.toon"); page.click("[data-pal]"); page.wait_for_function("document.querySelector('[data-you]').textContent.startsWith('You: Tell me more about')"); page.wait_for_selector("[data-decide]"); page.click("[data-decide]"); page.wait_for_selector("[data-read]"); page.click("[data-read]"); at(page, "crease")

def test_the_reader_says_who_may_come(device):
    page = gate(device, 3); assert page.locator("[data-tile]").count() == 11 and page.inner_text("[data-kind=mine]") == "My own 3"
    page.click("[data-kind=mine]"); assert page.locator("[data-tile][aria-pressed=true]").count() == 3; page.click("[data-tile=my-t0]"); page.click("[data-tile=my-t1]"); assert page.is_disabled("[data-start]"), "one book has nobody to argue with"
    page.click("[data-tile=my-t1]"); page.click("[data-start]"); page.wait_for_selector("[data-win]"); assert set(page.evaluate(STAGE)) == {"my-t1", "my-t2"}, "with two it is the super over at once"
    page.fill("[name=said]", "the second story of course, number 2"); page.evaluate("() => { game.api.show = (f => (w, c, a) => w === 'leave' ? Promise.resolve({ ids: ['my-t1'] }) : f(w, c, a))(game.api.show); }"); page.keyboard.press("Enter"); page.wait_for_function(f"{STAGE}.join() === 'my-t2'")

def test_a_review_brings_one_back_and_only_once(device):
    page = gate(device); page.click("[data-start]"); page.click("[data-answer=a]"); page.wait_for_function(f"{STAGE}.length === 3"); page.wait_for_selector("[data-back]"); back = page.get_attribute("[data-back]", "data-back"); page.click("[data-back]")
    page.wait_for_function(f"{STAGE}.includes('{back}')"); assert not page.locator("[data-back]").count() and "one of them" in page.inner_text(".low"), "four are there, and three may stay"
    page.click("[data-answer=a]"); page.wait_for_function(f"{STAGE}.length === 3"); page.wait_for_selector("[data-answer=b]"); assert not page.locator("[data-back]").count(); page.click("[data-answer=b]"); page.wait_for_selector("[data-win]"); page.wait_for_function(f"{STAGE}.length === 2")

def test_they_interrupt_and_the_books_hear_it_and_a_book_must_say_something_true(device):
    page = gate(device); page.evaluate("""() => { window.asked = []; const f = game.api.show; game.api.show = (w, c, a) => { asked.push([w, c]); return f(w, c, a); }; game.sound.say = () => new Promise(r => setTimeout(r, 1500)); }""")
    page.click("[data-start]"); page.wait_for_selector(".bub:not([hidden])"); page.click("[data-barge]"); page.fill(".low [name=said]", "Stop shouting!"); page.keyboard.press("Enter"); page.wait_for_function("asked.some(([w, c]) => w === 'act' && c.said === 'Stop shouting!')")
    page.wait_for_selector(".bub:not([hidden])"); id = page.evaluate(STAGE)[2]; page.click(f"[data-prove='{id}']"); page.wait_for_function("document.querySelector('.bub b').textContent.endsWith('and this is true')"); page.click("[data-on]"); page.wait_for_selector("[data-skip]"); page.click("[data-skip]"); page.wait_for_selector("[data-answer=a]")

def test_the_interrupt_button_waits_for_their_words(device):
    """It took the end of the books' own voice for the reader, heard nothing, and the books just talked on."""
    page = gate(device); page.evaluate("""() => { window.asked = []; const f = game.api.show; game.sound.say = () => new Promise(r => setTimeout(r, 1500)); let end = () => {}; window.level = .5; window.how = null; game.mic.ok = true; game.mic.done = () => end(); game.mic.stop = () => {};
      game.mic.listen = o => { how = o; return new Promise((yes, no) => { if (level === 'no') return no(new Error('x')); end = () => yes(new Blob(['x'])); setTimeout(() => { o.onOpen(); o.onLevel(level); }, 30); }); };
      window.words = ''; game.api.hear = async () => { if (!words) throw Object.assign(new Error('x'), { status: 422 }); return { heard: words, heard_en: words, lang: 'en-IN' }; }; game.api.show = (w, c, a) => { asked.push([w, c]); return f(w, c, a); }; }""")
    acts = lambda: page.evaluate("asked.filter(([w]) => w === 'act').length"); low = lambda t: page.wait_for_function("t => document.querySelector('.low').innerText.includes(t)", arg=t)
    page.click("[data-start]"); page.wait_for_selector(".bub:not([hidden])"); before = acts(); page.click("[data-barge]"); low("Mic is on. Speak now"); assert not page.is_visible(".bub") and page.evaluate("how.skip >= 300 && how.quiet >= 1500 && how.patience > 5000"), "the end of their own voice doesn't count, and a short pause is no end"
    page.evaluate("level = 0"); page.click("[data-heard-all]"); low("couldn't make out"); page.wait_for_timeout(1800); assert acts() == before and not page.is_visible(".bub"), "they wait, and don't just talk on"
    page.click("[data-barge]"); low("Mic is on"); page.click("[data-heard-all]"); low("didn't hear anything"); page.evaluate("level = 'no'"); page.click("[data-barge]"); low("blocked")
    page.evaluate("level = .5; words = 'Stop shouting!'"); page.click("[data-barge]"); low("Mic is on"); page.click("[data-heard-all]"); page.wait_for_function("asked.some(([w, c]) => w === 'act' && c.said === 'Stop shouting!')")
    page.wait_for_selector(".bub:not([hidden])"); page.click("[data-barge]"); low("Mic is on"); page.click("[data-go-on]"); page.wait_for_selector(".bub:not([hidden])"); assert not page.mistakes, page.mistakes

def test_the_host_says_why_the_answers_show_faces_and_both_ways_are_ready(device):
    page = gate(device); page.evaluate("""() => { window.asked = []; const f = game.api.show, line = (id, show, more = {}) => ({ id, show, en: "", lang: "en-IN", mood: "tale", ...more }); game.api.live = true; game.api.showVoice = async () => null; window.said = []; game.sound.say = async (l, s, e) => { said.push([l.show, e || 0]); await new Promise(r => setTimeout(r, 40)); };
      game.api.show = async (w, c) => { asked.push([w, c]); if (w === 'rank') return f(w, c); if (w === 'intro') return { line: line('host', 'Quiet, everybody!') }; if (w === 'leave') return { ids: c.cards.filter(x => !c.side.includes(x.id)).concat(c.cards.filter(x => c.side.includes(x.id)).reverse()).slice(0, c.cards.length - c.stay).map(x => x.id) };
        if (w === 'ask') { const ids = c.cards.map(x => x.id), n = Math.ceil(ids.length / 2); return { sum: 'Some run and some sit.', q: 'The bus is late?', a: 'Run', b: 'Sit', q_en: 'The bus is late?', a_en: 'Run', b_en: 'Sit', for: { a: ids.slice(0, n), b: ids.slice(n) } }; }
        if (w === 'act') return { live: true, lines: [...(c.out.length || c.stage === 'end' ? [line('host', 'You ' + (c.answer.includes('Run') ? 'run' : 'sit') + ', so they go.')] : []), ...c.out.map(x => line(x.id, 'Bye from ' + x.title, { mood: 'hurt' })), ...c.cards.map((x, i) => line(x.id, 'A tale of ' + x.title, { cuts: i === 1, tale: 'tale ' + x.id + c.stage }))] }; return f(w, c); }; }""")
    page.click("[data-start]"); page.wait_for_selector("[data-answer=a] .faces svg"); assert page.locator("[data-answer=a] .faces svg").count() == 3 and page.locator("[data-answer=b] .faces svg").count() == 2 and "Some run and some sit. Your answer sends two of them home." in page.inner_text(".host")
    page.wait_for_function("asked.filter(([w]) => w === 'act').length === 3"); helped = page.evaluate("asked.find(([w]) => w === 'ask')[1].cards.slice(0, 3).map(c => c.id)"); n = page.evaluate("said.length"); page.click("[data-answer=a]"); page.wait_for_selector(".stamp"); assert page.evaluate("n => said[n][0]", n) == "You run, so they go.", "first the reason, then the stamp, and nothing had to be written"
    page.wait_for_selector("[data-answer=b] .faces svg"); assert set(page.evaluate(STAGE)) == set(helped); first, later = page.evaluate("asked.filter(([w]) => w === 'act').map(([w, c]) => c)[0]"), page.evaluate("asked.filter(([w]) => w === 'act').map(([w, c]) => c).at(-1)")
    assert first["used"] == [] and len(later["used"]) >= 5 and "Run" in later["answer"] and all("look" not in c and c["seal"] for c in later["cards"]) and page.evaluate("said.some(s => s[1] >= .15)"), "somebody could not wait"
    page.click("[data-answer=b]"); page.wait_for_selector("[data-win]"); page.click("[data-win]"); page.wait_for_selector("[data-read]"); page.wait_for_function(f"{STAGE}.length === 1")

MIC = """() => { window.sent = []; window.said = []; window.opened = 0; window.shuts = 0; game.mic.ok = true; game.mic.interrupts = true; game.sound.say = l => { said.push(l.show); return new Promise(r => { window.end = r; }); }; game.sound.hush = () => window.end?.(); game.api.showVoice = async () => "x";
  game.mic.open = async on => { opened++; window.on = on; window.ear = { said: false, still: 5000, loud: false, cut(ms) { this.cuts = ms; }, next() { this.said = false; }, speaks(x) { this.he = x; }, now() { on.onPause(); } }; return { ear, fresh() { ear.next(); }, audio: async () => new Blob(["x"]), close() { shuts++; } }; };
  window.start = goesOn => { ear.said = true; on.onStart(!!goesOn); }; window.reply = {}; game.api.show = (w, c, audio) => new Promise(yes => sent.push({ audio: !!audio, before: c.before, answer: (heard, line, more) => yes({ heard, heard_en: "", lang: "en-IN", verdict: "go_on", next: "talk", book: null, books: [], line: { show: line, en: "", voice: "x" }, ...more }) })); }"""
def live(device): page = device(); visit(page); page.evaluate(MIC); page.evaluate("game.go('talk')"); tongue(page); page.click("[data-mic]"); page.wait_for_function("document.querySelector('[data-now]').textContent.includes('listening')"); return page
def test_he_waits_when_they_stop_to_think_and_hears_the_whole_sentence(device):
    page = live(device); page.evaluate("start(); on.onPause()"); page.wait_for_function("sent.length === 1"); page.evaluate("on.onResume(); sent[0].answer('I want', 'Too early')"); page.wait_for_timeout(250); assert page.evaluate("said") == [] and "listening" in page.inner_text("[data-now]"), "they went on, so nobody talks into it"
    page.evaluate("on.onPause()"); page.wait_for_function("sent.length === 2"); page.evaluate("ear.still = 800; sent[1].answer('I want something funny', 'How much time?')"); page.wait_for_timeout(250); assert page.evaluate("said") == [], "a moment of silence first"
    page.evaluate("ear.still = 1400"); page.wait_for_function("said.length === 1"); assert page.evaluate("[said[0], game.show.said.join(), sent.every(s => s.audio)]") == ["How much time?", "I want something funny", True]
    page.evaluate("end()"); page.wait_for_function("document.querySelector('[data-now]').textContent.includes('listening')"); assert page.evaluate("opened") == 1, "one press for the whole talk"
    page.evaluate("start(); on.onPause()"); page.wait_for_function("sent.length === 3"); page.evaluate("sent[2].answer('I want something with', 'Early')"); page.wait_for_timeout(200); assert page.evaluate("said.length") == 1, "nobody ends a sentence with 'with'"; page.evaluate("ear.still = 3100"); page.wait_for_function("said.length === 2")
def test_they_can_interrupt_him_and_his_own_echo_is_no_answer(device):
    page = live(device); page.evaluate("start(); on.onPause()"); page.wait_for_function("sent.length === 1"); page.evaluate("sent[0].answer('scary', 'Band Haveli has eleven doors')"); page.wait_for_function("said.length === 1"); page.evaluate("start()"); assert "listening" in page.inner_text("[data-now]")
    page.evaluate("on.onPause()"); page.wait_for_function("sent.length === 2"); page.evaluate("sent[1].answer('Haveli has eleven doors', 'Never said')"); page.wait_for_timeout(250); assert page.evaluate("said.length") == 1 and "listening" in page.inner_text("[data-now]")
    page.evaluate("start(); on.onPause()"); page.wait_for_function("sent.length === 3"); page.evaluate("sent[2].answer('something funny', 'Then this one')"); page.wait_for_function("said.length === 2"); assert page.evaluate("shuts") == 1, "his voice comes back through this speaker, so now the microphone is closed while he speaks"
    page.evaluate("end()"); page.wait_for_function("opened === 2"); page.wait_for_function("document.querySelector('[data-now]').textContent.includes('listening')")
def test_the_specialist_has_an_interrupt_button_too(device):
    page = live(device); page.evaluate("start(); on.onPause()"); page.wait_for_function("sent.length === 1"); page.click("[data-cut]"); page.wait_for_function("document.querySelector('[data-now]').textContent.includes('listening')"); page.evaluate("sent[0].answer('x', 'Too late')"); page.wait_for_timeout(250); assert page.evaluate("said") == [], "interrupted while he was thinking"
    page.evaluate("start()"); page.click("[data-mic-done]"); page.wait_for_function("sent.length === 2"); page.evaluate("sent[1].answer('scary', 'Band Haveli has eleven doors')"); page.wait_for_function("said.length === 1"); page.click("[data-cut]"); page.wait_for_function("document.querySelector('[data-now]').textContent.includes('listening')"); assert page.evaluate("ear.cuts") >= 300 and page.evaluate("ear.he") is False and not page.mistakes

def test_the_microphone_closes_when_nobody_talks_or_they_are_done(device):
    page = live(device); page.evaluate("on.onNobody()"); assert "hear anything" in page.inner_text("[data-words]") and page.evaluate("[shuts, sent.length]") == [1, 0]
    page.click("[data-mic]"); page.wait_for_function("opened === 2 && document.querySelector('[data-now]').textContent.includes('listening')"); page.click("[data-mic]"); assert page.evaluate("shuts") == 2 and page.inner_text("[data-now]") == ""
    page.click("[data-mic]"); page.wait_for_function("opened === 3 && document.querySelector('[data-now]').textContent.includes('listening')"); page.evaluate("start(); on.onPause()"); page.wait_for_function("sent.length === 1"); page.evaluate("sent[0].answer('my father died', '', { verdict: 'serious' })"); page.wait_for_selector(".talk .two [data-home]"); assert page.evaluate("shuts") == 3 and not page.is_visible("form") and not page.locator("[data-fight]").count(), "no show when it is serious"
    other = live(device); other.evaluate("game.go('home')"); at(other, "home"); assert other.evaluate("shuts") == 1

EAR = """import { ear, wav } from './app/core/ear.js'; const MS = 2048 / 48, F = a => Float32Array.from({ length: 2048 }, (_, i) => a * Math.SQRT2 * Math.sin(i / 7));
const run = plan => { const log = [], e = ear({ onStart: g => log.push(g ? 'goes on' : 'start'), onPause: () => log.push('pause'), onResume: () => log.push('resume'), onNobody: () => log.push('nobody') }); for (const [a, ms, act] of plan) { act?.(e); for (let k = 0; k < ms / MS; k++) e.feed(F(a > .03 && k % 7 === 6 ? a / 4 : a), MS); } return log.join(' '); };
const R = .003, he = e => { e.next(); e.speaks(true); }, one = [[R, 600], [.08, 900], [R, 1000]];
console.log(JSON.stringify([run(one), run([[R, 600], [.08, 1500], [R, 1000], [.08, 900], [R, 1500]]), run([[R, 600], [.2, 45], [R, 2000]]), run([[.02, 2000], [.12, 1500], [.02, 2000]]), run([[R, 600], [.08, 220], [R, 1500]]), run([[R, 13000]]), run([...one, [.04, 4000, he]]), run([...one, [.03, 3000, he], [.12, 1000], [R, 1000]]), run([...one, [R, 600, he], [.12, 800], [R, 1000]]), run([[R, 600], [.08, 40000]]), (await wav([F(.1), F(.1)], 48000)).size]));"""
def test_the_ear_knows_a_pause_from_an_end_and_a_word_from_a_noise():
    out = json.loads(subprocess.run(["node", "--input-type=module", "-e", EAR], capture_output=True, text=True, cwd=ROOT, check=True).stdout)
    assert out == ["start pause", "start pause resume pause", "", "start pause", "start pause", "nobody", "start pause", "start pause start pause", "start pause goes on pause", "start pause", 44 + 2 * 1365], "one sentence, a pause to think, a click, a fan, a short yes, nobody, his echo, an interruption, going on, no end, and the size"

ELEVEN = """() => { const f = game.api.show; game.api.live = true; game.api.speaks = { "hi-IN": "Hindi", "en-IN": "English", "ta-IN": "Tamil", "te-IN": "Telugu", "bn-IN": "Bengali", "mr-IN": "Marathi", "gu-IN": "Gujarati", "kn-IN": "Kannada", "pa-IN": "Punjabi", "ml-IN": "Malayalam", "od-IN": "Odia" };
  window.asked = []; window.said = []; game.api.showVoice = async v => v; game.sound.say = async l => { said.push(l.show); await new Promise(r => setTimeout(r, l.id ? 220 : 20)); }; const own = (lang, show) => ({ show, en: "In English", lang, voice: "v" });
  game.api.showHello = async lang => { asked.push(["hello", { lang }]); return { hello: own(lang, "hello " + lang), hmm: [own(lang, "hmm " + lang)], turn: own(lang, "turn " + lang), who: own(lang, "who " + lang), skip: own(lang, "skip " + lang), wishes: [1, 2, 3, 4].map(i => ({ show: "wish " + i + " " + lang, en: "" })) }; };
  let t = 0; const line = (id, lang, text) => ({ id, show: text + " " + lang, en: text, lang, mood: "tale", voice: "t" + ++t + "|" + id + "|" + text }), q = lang => ({ sum: "sum " + lang, q: "question? " + lang, a: "Yes", b: "No", sum_en: "The sum.", q_en: "The question?", a_en: "Yes", b_en: "No", for: { a: [], b: [] }, voice: "q" });
  game.api.show = async (w, c, audio) => { asked.push([w, c]); const hear = { ...window.next, heard: window.next?.heard || c.said };
    if (w === "rank" || w === "leave") return w === "rank" ? f(w, c) : { ids: c.cards.slice(c.stay).map(x => x.id) }; if (w === "cast") return f(w, c); if (w === "intro") return { line: line("host", c.lang, "intro") }; if (w === "ask") return q(c.lang); if (w === "heard") return hear;
    if (w === "act") return { live: true, lines: [...c.out.map(x => line(x.id, c.lang, "bye")), ...c.cards.map(x => line(x.id, c.lang, "tale of " + x.title))] }; if (w === "prove") return { line: line(c.cards[0].id, c.lang, "true thing " + c.number) };
    if (w === "again") return c.tickets[0] === "q" ? { ask: q(c.lang) } : { live: true, lines: c.tickets.map(x => x.split("|")).map(([, id, text]) => line(id, c.lang, text)) };
    if (w === "talk") return { ...hear, heard_en: "x", verdict: "go_on", next: "talk", books: [], line: { show: "answer " + hear.lang, en: "The answer", voice: "v" } }; return f(w, c); }; }"""

def test_they_choose_a_language_and_it_follows_what_they_say(device):
    page = device(); visit(page); quick(page); page.evaluate(ELEVEN); page.evaluate("game.go('talk')"); at(page, "talk"); assert page.locator("[data-lang]").count() == 11 and "ગુજરાતી" in page.inner_text("[data-lang=gu-IN]") and page.evaluate("asked.length") == 0
    for w, h in ((1280, 640), (390, 780)): page.set_viewport_size({"width": w, "height": h}); assert page.evaluate("document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.langs button')].every(b => b.scrollWidth <= b.clientWidth && b.offsetHeight >= 44)")
    page.click("[data-lang=gu-IN]"); page.wait_for_function("said.includes('hello gu-IN')"); assert page.inner_text("[data-start-with='0']") == "wish 1 gu-IN" and page.evaluate("[game.show.lang, game.state.talks]") == ["gu-IN", "gu-IN"]
    page.evaluate("window.next = { lang: 'ta-IN', asked_in: '' }"); page.fill("[name=said]", "வணக்கம்"); page.keyboard.press("Enter"); page.wait_for_function("said.includes('answer ta-IN')"); assert page.evaluate("[game.show.lang, asked.filter(([w]) => w === 'talk').at(-1)[1].lang]") == ["ta-IN", "gu-IN"] and "தமிழ்" in page.inner_text("[data-langs]"), "the answer comes in the language they talk in"
    page.evaluate("window.next = { lang: 'mr-IN', asked_in: 'en-IN' }"); page.fill("[name=said]", "Marathi please"); page.keyboard.press("Enter"); page.wait_for_function("game.show.lang === 'mr-IN'"); page.wait_for_function("said.includes('answer mr-IN')"); page.fill("[name=said]", "x"); page.keyboard.press("Enter"); page.wait_for_function("asked.filter(([w]) => w === 'talk').length === 3"); assert page.evaluate("asked.filter(([w]) => w === 'talk').at(-1)[1].asked_in") == "en-IN"
    page.click("[data-langs]"); assert page.is_visible("[data-lang=od-IN]") and page.get_attribute("[data-lang=mr-IN]", "aria-pressed") == "true"

def test_the_books_go_on_in_another_language_in_the_middle_of_it(device):
    page = gate(device); page.evaluate(ELEVEN); page.evaluate("game.go('home')"); at(page, "home"); page.evaluate("game.state.talks = 'hi-IN'; game.show = null; game.mic.ok = false; game.go('selection')"); at(page, "selection"); page.wait_for_selector("[data-start]:not([disabled])"); assert page.input_value("[data-tongue]") == "hi-IN" and page.locator("[data-tongue] option").count() == 11
    page.click("[data-start]"); page.wait_for_function("said.filter(s => s.startsWith('tale of')).length === 2"); page.evaluate("window.next = { lang: 'gu-IN', asked_in: 'en-IN', only: true }"); page.click("[data-barge]"); before = page.evaluate("said.filter(s => s.startsWith('tale of'))")
    page.fill(".low [name=said]", "Can you switch to Gujarati?"); page.keyboard.press("Enter"); page.wait_for_function("said.includes('turn gu-IN')"); page.wait_for_selector("[data-answer=a]"); after = page.evaluate("said.slice(said.indexOf('turn gu-IN') + 1).filter(s => s.startsWith('tale of'))")
    assert after[0] == before[-1].replace("hi-IN", "gu-IN") and len(after) == 4 and all(s.endswith("gu-IN") for s in after), "the line that they didn't understand comes again, and then the rest"
    assert page.input_value("[data-tongue]") == "gu-IN" and "question? gu-IN" in page.inner_text(".host b") and "The sum. The question?" in page.inner_text(".host small") and page.evaluate("asked.filter(([w]) => w === 'act' && w[1]?.stage !== 'open').length") >= 1
    page.select_option("[data-tongue]", "ta-IN"); page.wait_for_function("document.querySelector('.host b').textContent.includes('question? ta-IN')"); assert len(page.evaluate(STAGE)) == 5, "the same question, and nobody has gone"
    page.evaluate("window.next = { lang: 'bn-IN', asked_in: '', heard_en: 'I open the door' }"); page.fill(".low [name=said]", "আমি দরজা খুলব"); page.keyboard.press("Enter"); page.wait_for_function("said.some(s => s.startsWith('bye') && s.endsWith('bn-IN'))"); assert page.evaluate("game.show.lang") == "bn-IN" and "I open the door" in page.evaluate("asked.filter(([w]) => w === 'leave').at(-1)[1].said"), "an answer in Bengali moves the whole round there"
    page.wait_for_selector("[data-answer=a]"); page.click("[data-answer=a]"); page.wait_for_selector("[data-win]"); page.wait_for_function("said.includes('who bn-IN')"); assert "who bn-IN" in page.inner_text(".host b"); page.click("[data-win]"); page.wait_for_selector("[data-read]")

def test_it_fits_every_size(device):
    page = gate(device, 4); page.evaluate("() => { let n = 0; game.sound.say = () => new Promise(r => setTimeout(r, n++ ? 60000 : 30)); }"); page.click("[data-start]"); page.wait_for_selector(".bub:not([hidden])"); page.wait_for_timeout(1300)
    for w, h in ((1440, 900), (1280, 640), (1024, 768)):
        page.set_viewport_size({"width": w, "height": h}); page.wait_for_timeout(200)
        bad = page.evaluate("""() => { const out = []; for (const e of document.querySelectorAll('.cast li, .low .btn, .low .link')) { const r = e.getBoundingClientRect(); if (r.left < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) out.push([e.className || e.dataset.id, Math.round(r.left), Math.round(r.right), Math.round(r.bottom)]); } if (document.documentElement.scrollWidth > innerWidth) out.push('sideways'); return out; }"""); assert not bad, (w, h, bad)
    phone = gate(device, 4); phone.set_viewport_size({"width": 390, "height": 780}); phone.click("[data-start]"); phone.wait_for_selector("[data-answer=a]"); assert phone.evaluate("document.documentElement.scrollWidth") <= 390
    size = phone.evaluate("document.querySelector('.cast svg.toon').getBoundingClientRect().height"); assert size > 105, size
