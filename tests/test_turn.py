"""Turning a page, in a real browser with the stand-in: the book never leaves the screen, the runs fly while the leaf turns, and he speaks only after five pages."""
import pytest
from browser import URL
from test_devices import at, chrome, device, play

WATCH = """() => { window.seen = []; window.heard = []; const go = game.go, say = game.sound.say, now = Date.now; let skip = 0;
    game.go = (...a) => { seen.push(a[0]); return go(...a); }; game.sound.say = l => { heard.push(l.show); return say(l); }; Date.now = () => now() + skip; window.minute = () => { skip += 60000; };
    window.flew = []; window.landed = []; let ball, dot;      // the ball is there for less than a second, so the page itself writes down what it showed: a slow computer can't miss it
    new MutationObserver(() => { const b = document.querySelector(".fly b"), j = document.querySelector("header .just"), a = document.querySelector("article"); if (b && b !== ball) flew.push(b.textContent); ball = b;
      if (j && j !== dot) landed.push({ dot: j.textContent, h1: document.querySelector("h1").textContent, page: (n => { const r = n.getBoundingClientRect(); return document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2).map(e => e.closest(".no")).find(Boolean)?.textContent.trim(); })(document.querySelector(".top .no")), top: a.scrollTop, at: window.word && spot(word) }); dot = j; }).observe(document.body, { childList: true, subtree: true });
    window.spot = w => [...document.querySelectorAll("article .text")].filter(t => t.textContent.includes(w)).map(t => { const r = t.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); }).at(-1); }"""
def reading(device, leaves, book="band-haveli", **size):
    page = device(); page.goto(URL + "?fake"); at(page, "home")
    if size: page.set_viewport_size(size)
    play(page, book, leaves); page.evaluate(WATCH); page.evaluate("game.go('crease')"); at(page, "crease"); page.evaluate("seen.length = 0"); return page
def turn(page, read=True):
    if read: page.evaluate("minute()")
    page.keyboard.press("ArrowRight")
quiet = lambda page: page.wait_for_function("document.body.dataset.screen === 'crease' && !document.querySelector('.scored')")

def test_the_book_stays_and_the_runs_fly(device):
    page = reading(device, 1); page.evaluate("window.word = game.book.pages[2].right.at(-1).slice(-12)"); turn(page); quiet(page); page.wait_for_function("game.inn.i === 2 && landed.length")
    [land] = page.evaluate("landed"); assert page.evaluate("flew") == ["4"] and land["dot"] == "4" and land["h1"] == "Asha 41*" and land["page"] == "26", land
    assert page.evaluate("seen") == ["crease"], "no other screen"; assert page.evaluate("heard") == ["Chauka!"], "one word, and never a sentence"
    assert land["at"] and page.evaluate("spot(word)") == land["at"], "the words must not move when it goes quiet"; assert not page.query_selector(".fly, .pause") and page.inner_text(".top .no").strip() == "26"

def test_a_key_or_back_ends_it_at_once_and_never_turns_a_second_page(device):
    page = reading(device, 1); page.evaluate("() => { minute(); for (const _ of [1, 2, 3]) document.querySelector('[data-turn]').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); }"); quiet(page); assert page.evaluate("game.inn.i") == 2
    page.evaluate("() => { minute(); document.querySelector('[data-turn]').click(); history.back(); }"); quiet(page); page.wait_for_timeout(200); assert page.evaluate("[document.body.dataset.screen, game.inn.i]") == ["crease", 3], "the first Back is only for the runs"

def test_the_time_of_the_new_page_starts_when_it_lies_there(device):
    page = reading(device, 1); turn(page); quiet(page); turn(page, read=False); assert page.is_visible(".quick.on") and page.evaluate("game.inn.i") == 2, "too quick"
    turn(page, read=False); quiet(page); assert page.evaluate("game.inn.runs") == 41 and "No run this time" in page.inner_text(".quick") and page.evaluate("heard") == ["Chauka!"], "nobody is told off aloud"

def test_a_guess_is_answered_on_the_next_page(device):
    page = reading(device, 2); page.evaluate("game.play('guess', 28, game.leaf.next.right)"); turn(page); quiet(page); assert page.evaluate("game.leaf.page") == 28; turn(page); quiet(page)
    assert "You guessed right!" in page.inner_text(".quick") and page.evaluate("game.inn.freeHit")

def test_fifty(device):
    page = reading(device, 1); page.evaluate("game.inn.runs = 47"); page.evaluate("game.go('crease')"); page.wait_for_timeout(200); turn(page); quiet(page); page.wait_for_function("landed.length"); assert page.evaluate("flew") == ["50"] and page.evaluate("heard") == ["Fifty!"]

def over(device, calls, **size):
    page = reading(device, 4, **size); page.evaluate("game.api.stumps = async () => ({ stumps: %s.map(call => ({ call })) })" % calls); page.evaluate("game.play('useReview')")
    turn(page); at(page, "wicket"); page.fill("#memory", "the voice was a tape"); page.keyboard.press("Enter"); page.click("[data-on]", timeout=20000); page.wait_for_selector(".pause [data-show]:not(:empty)"); page.evaluate("seen.length = 0"); return page
def test_after_five_pages_he_speaks_below_the_book(device):
    page = over(device, ["safe"] * 3); assert page.evaluate("document.body.dataset.screen") == "crease" and page.inner_text(".top .no").strip() == "32", "the book is already open at the next page"
    assert page.inner_text(".tally").split() == ["2", "4", "6", "1", "W", "13", "runs", "this", "over"]; assert "Chaabi uthi bhi nahi" in page.inner_text("[data-show]"), "the best shot of the over"
    book, strip = (page.eval_on_selector(s, "n => { const r = n.getBoundingClientRect(); return [r.top, r.bottom]; }") for s in ("article", ".pause")); assert strip[0] >= book[1], "it never covers the page"
    page.wait_for_function("heard.at(-1)?.startsWith('Chhakka!')"); turn(page, read=False); assert not page.query_selector(".pause") and page.is_visible("footer") and page.evaluate("game.inn.i") == 5, "the key is for the next over, not for the page"
    assert not page.evaluate("seen.length")

def test_someone_who_has_read_on_turns_the_page_at_once(device):
    page = over(device, ["safe"] * 3); turn(page); page.wait_for_function("game.inn.done")

def test_stop_for_today(device):
    page = over(device, ["gone"] * 3); assert "new innings" in page.inner_text(".tally") and page.inner_text("h1") == "Asha 0*"; page.click("[data-stop]"); at(page, "stumps")

def test_back_from_the_strip_is_stop_for_today(device):
    page = over(device, ["safe"] * 3); page.evaluate("history.back()"); at(page, "stumps")

def test_stopping_before_the_days_play_is_done_still_goes_to_the_umpire(device):
    page = reading(device, 5); page.evaluate("game.inn.today = 3; game.go('crease', { over: true })"); page.wait_for_selector(".pause"); page.click("[data-stop]"); at(page, "umpire")

def test_his_line_is_asked_for_once_an_over_and_only_about_pages_they_have_read(device):
    page = reading(device, 0); page.evaluate("""() => { window.asks = []; game.api.live = true; game.api.say = async a => a.line; game.api.line = async c => { asks.push([c.page, c.hit, c.read === game.rules.textOf(game.book.pages.find(p => p.page === c.page))]); return { show: 'Live line', speak: 'x', en: '', lang: 'hi-IN' }; }; }""")
    for leaf in range(1, 5): turn(page); quiet(page); assert page.evaluate("game.inn.i") == leaf
    assert page.evaluate("asks") == [[26, 6, True]]; page.evaluate("game.play('wicket', ['safe', 'safe', 'safe']); game.go('crease', { over: true })"); page.wait_for_selector("text=Live line"); assert len(page.evaluate("asks")) == 1

@pytest.mark.parametrize("width,height", [(390, 740), (740, 360)])
def test_a_phone(device, width, height):
    page = reading(device, 1, width=width, height=height); page.evaluate("document.querySelector('article').scrollTop = 1e6; minute()"); page.click("[data-turn]"); page.wait_for_function("landed.length"); assert page.evaluate("[landed[0].page, landed[0].top]") == ["26", 0]; quiet(page)
    page.evaluate("game.go('home')"); at(page, "home"); page = over(device, ["safe"] * 3, width=width, height=height)
    assert page.evaluate("[...document.querySelectorAll('.pause button, .pause p')].every(n => { const r = n.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; })") and page.evaluate("document.querySelector('article').clientHeight") > 100

def test_someone_who_wants_no_movement(device):
    page = reading(device, 1); page.emulate_media(reduced_motion="reduce"); page.evaluate("game.go('crease')"); page.wait_for_timeout(300); turn(page); page.wait_for_function("landed.length"); assert page.evaluate("flew") == []; quiet(page); assert page.inner_text(".top .no").strip() == "26"
