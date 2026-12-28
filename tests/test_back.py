"""The browser's own Back button, in a real browser with the stand-in: one page back, never out of the game by surprise, and never a second try at a ball."""
import pytest
from browser import URL
from test_devices import account, at, chrome, device, fresh_name, play

def start(device, hash=""):
    page = device(); page.goto(URL + "?fake" + hash); page.wait_for_function("document.body.dataset.screen"); return page
def go(page, *screens):
    for s in screens: page.evaluate("s => { game.go(s) }", s); at(page, s)
def back(page, screen): page.evaluate("history.back()"); at(page, screen); page.wait_for_timeout(150); assert page.evaluate("[document.body.dataset.screen, location.hash]") == [screen, "#" + screen]
trail = lambda page: page.evaluate("history.state.trail")

@pytest.mark.parametrize("path", [["home", "login", "innings"], ["home", "pitch"], ["home", "demo"], ["home", "innings", "login", "pitch"]])
def test_back_goes_to_the_page_before_and_forward_returns(device, path):
    page = start(device); go(page, *path[1:])
    for before in path[-2::-1]: back(page, before)
    page.evaluate("history.forward()"); at(page, path[1])

def test_back_while_reading_asks_the_umpire_and_costs_nothing(device):
    page = start(device); play(page, "band-haveli", 2); go(page, "crease"); score = page.evaluate("[game.inn.runs, game.inn.i]")
    back(page, "umpire"); back(page, "crease"); back(page, "umpire"); assert page.evaluate("[game.inn.runs, game.inn.i]") == score
    page.click("[data-do=stay]"); at(page, "crease"); assert trail(page) == ["home", "book"]

def test_a_book_that_was_left_is_not_a_page_to_go_back_to(device):
    page = start(device); go(page, "innings"); go(page, "home"); play(page, "band-haveli", 5); go(page, "crease")
    back(page, "stumps"); page.click("[data-home]"); at(page, "home"); assert trail(page) == ["home", "innings", "home"]; back(page, "innings")

def test_back_from_the_cheer_and_the_stumps(device):
    page = start(device); play(page, "band-haveli", 1); go(page, "crease")
    page.evaluate("game.go('cheer', { ...game.play('turn'), line: null })"); at(page, "cheer"); i = page.evaluate("game.inn.i"); back(page, "crease"); assert page.evaluate("game.inn.i") == i
    go(page, "stumps"); back(page, "home")

def ball(page):
    play(page, "band-haveli", 4); go(page, "crease"); page.evaluate("game.play('turn').kind"); page.evaluate("game.go('wicket', { page: game.leaf.page })"); at(page, "wicket")
def test_back_never_gives_a_ball_away_or_a_second_try(device):
    page = start(device); ball(page); i = page.evaluate("game.inn.i"); back(page, "crease"); assert page.evaluate("game.inn.i") == i, "the ball is still to come"
    page.evaluate("game.go('wicket', { page: game.leaf.page })"); at(page, "wicket"); page.evaluate("game.api.stumps = async () => ({ stumps: ['gone', 'gone', 'gone'].map(call => ({ call })) })")
    page.fill("#memory", "nothing"); page.keyboard.press("Enter"); page.wait_for_selector("[data-again]", timeout=15000); assert page.evaluate("game.rules.hasReview(game.inn)")
    back(page, "crease"); assert not page.evaluate("game.rules.hasReview(game.inn)") and page.evaluate("game.inn.i") == i

def test_the_last_page_and_the_radio(device):
    page = start(device); play(page, "super-over", 1); go(page, "crease"); play(page, "super-over", 9); runs = page.evaluate("game.inn.runs"); go(page, "finish"); assert trail(page) == ["home", "finish"]
    go(page, "radio"); back(page, "finish"); assert page.evaluate("game.inn.runs") == runs
    page.reload(); at(page, "finish"); assert page.evaluate("[game.inn.runs, game.state.name]") == [runs, "Asha"], "a refresh shows their own ticket"
    go(page, "home"); back(page, "finish"); back(page, "home")

def test_a_login_that_is_done_is_not_a_page_to_go_back_to(device):
    page = start(device); go(page, "pitch"); account(page, "register", fresh_name()); assert trail(page) == ["home", "pitch", "home"]; back(page, "pitch"); back(page, "home")

def test_home_stays_where_it_was_scrolled(device):
    page = start(device); page.set_viewport_size({"width": 390, "height": 640}); page.reload(); page.wait_for_selector("[data-shelf] [data-book]")
    where = "[Math.round(scrollY), Math.round(document.querySelector('[data-shelf]').scrollLeft)]"
    page.evaluate("scrollTo(0, 420); document.querySelector('[data-shelf]').scrollLeft = 146"); page.wait_for_timeout(300); was = page.evaluate(where); assert was[0] > 200 and was[1] > 50
    def same(): page.wait_for_selector("[data-shelf] [data-book]"); page.wait_for_timeout(300); assert page.evaluate(where) == was
    go(page, "innings"); assert page.evaluate("scrollY") == 0
    back(page, "home"); same(); go(page, "login", "home"); same(); page.reload(); at(page, "home"); same()
    page.goto(URL + "welcome/"); page.go_back(); at(page, "home"); same()

def test_a_typed_address_and_the_demo_keep_the_way_back(device):
    page = start(device); page.evaluate("location.hash = 'innings'"); at(page, "innings"); back(page, "home")
    n = page.evaluate("history.length"); go(page, "demo"); page.wait_for_selector("[data-play]"); page.click("[data-play]"); page.wait_for_timeout(2000); assert page.evaluate("history.length") <= n + 1; back(page, "home")

# ---------- the menu ----------
MAIN = ["home", "login", "innings", "pitch", "finish", "radio", "leaders", "talk", "selection"]
def test_the_menu_is_on_every_main_page_and_reaches_the_others(device):
    page = start(device); play(page, "super-over", 9)
    for screen, lit in zip(MAIN, ["Books", "Log in", "My innings", "Add a book", "My innings", "My innings", "Leaderboard", "Books", "Books"]):
        go(page, screen); assert page.inner_text(".menu [aria-current]") == lit and page.locator(".menu > *").all_inner_texts() == ["Home", "Books", "Add a book", "My innings", "Leaderboard", "How it works", "Log in"], screen
        assert page.locator("header a.brand").count() == 1
        for text, to in [("My innings", "innings"), ("Log in", "login"), ("Books", "home")]:
            page.click(f".menu >> text={text}"); at(page, to)
    go(page, "innings"); page.click("header .menu [data-home]"); at(page, "home"); page.click(".menu >> text=How it works"); page.wait_for_url("**/welcome/#how"); page.go_back(); at(page, "home")

def test_no_menu_and_no_movement_while_reading(device):
    page = start(device); play(page, "band-haveli", 1)
    for screen in ("crease", "umpire"):
        go(page, screen); assert page.locator(".menu").count() == 0
    page.evaluate("window.moved = 0; const real = Element.prototype.animate; Element.prototype.animate = function (...a) { moved++; return real.apply(this, a); }; 0")
    go(page, "crease"); page.wait_for_timeout(300); assert page.evaluate("moved") == 0
    go(page, "home"); assert page.evaluate("moved") > 0

def test_someone_who_wants_no_movement_gets_none(device):
    page = start(device); page.emulate_media(reduced_motion="reduce"); page.evaluate("window.moved = 0; const real = Element.prototype.animate; Element.prototype.animate = function (...a) { moved++; return real.apply(this, a); }; 0")
    go(page, "innings", "login", "home"); assert page.evaluate("moved") == 0

def test_the_menu_shows_the_name_at_once(device):
    page, name = start(device), fresh_name(); account(page, "register", name); assert page.inner_text(".menu [data-login]") == name.split('@')[0]
    go(page, "login"); page.click("[data-out]"); page.wait_for_selector("[data-face=register]"); assert page.inner_text(".menu [data-login]") == "Log in"

@pytest.mark.parametrize("width", [320, 390, 768, 1280])
def test_the_menu_fits_and_covers_nothing_at_the_end(device, width):
    page = start(device); page.set_viewport_size({"width": width, "height": 640}); play(page, "super-over", 9)
    for screen in MAIN:
        go(page, screen); page.evaluate("""async () => { for (let was = 0, same = 0, k = 0; same < 3 && k < 50; k++) { scrollTo(0, 99999); await new Promise(r => setTimeout(r, 100)); const h = document.documentElement.scrollHeight; same = h === was ? same + 1 : 0; was = h; } }""")      # pictures and books still arrive, and the page grows
        bad = page.evaluate("""() => { scrollTo(0, 99999); const m = document.querySelector('.menu'), r = m.getBoundingClientRect(), out = [];
          if (r.left < 0 || r.right > innerWidth || (innerWidth > 330 && document.documentElement.scrollWidth > innerWidth)) out.push('too wide');
          for (const b of m.children) if (b.scrollWidth > b.clientWidth + 1) out.push('cut: ' + b.textContent);
          if (innerWidth <= 760) for (const e of document.querySelectorAll('#screen :is(button, a, input, p)')) { const x = e.getBoundingClientRect(); if (!m.contains(e) && e.offsetParent && x.height && x.bottom > r.top + 1 && x.top < r.bottom) out.push('under the menu: ' + (e.innerText || e.tagName)); }
          return out; }"""); assert not bad, (screen, bad)

def test_a_way_out_of_the_toss_and_the_demo(device):
    page = start(device)
    for screen in ("toss", "demo"): go(page, screen); page.click(".menu [data-home]" if screen == "toss" else ".brand"); at(page, "home")
