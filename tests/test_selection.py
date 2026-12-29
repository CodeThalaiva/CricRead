"""Selection Day in a real browser. The server has no key here, so the lines come from the cards of the books, and the microphone is played by a stub."""
import pytest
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

def test_a_live_talk_goes_on_by_itself_and_silence_is_not_sent(device):
    page = device(); visit(page); page.evaluate("""() => { window.sent = []; window.heard = 0; game.mic.ok = true; game.sound.say = () => new Promise(r => setTimeout(r, 40)); game.api.showVoice = async () => null;
      game.mic.listen = async ({ onLevel }) => { heard++; if (heard === 3) { await new Promise(r => setTimeout(r, 200)); return new Blob(["x"]); } onLevel(.6); await new Promise(r => setTimeout(r, 60)); return new Blob(["x"]); };
      game.api.show = async (w, c, audio) => { sent.push([w, !!audio]); return { heard: "kuch funny", heard_en: "something funny", lang: "hi-IN", verdict: "go_on", next: "talk", book: null, line: { show: "Kitna time hai?", en: "How much time?", voice: "x" } }; }; }""")
    page.evaluate("game.go('talk')"); tongue(page, "hi-IN"); page.click("[data-mic]"); page.wait_for_function("document.querySelector('[data-words]').textContent.includes('hear anything')"); assert page.evaluate("[heard, sent.length, sent.every(s => s[1]), game.show.lang, game.show.said.join()]") == [3, 2, True, "hi-IN", "something funny,something funny"]
    page.evaluate("""() => { game.api.show = async () => ({ heard: "x", heard_en: "", lang: "en-IN", verdict: "serious" }); heard = 5; }"""); page.click("[data-mic]"); page.wait_for_selector(".talk .two [data-home]"); assert not page.is_visible("form") and not page.locator("[data-fight]").count(), "no show when it is serious"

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
