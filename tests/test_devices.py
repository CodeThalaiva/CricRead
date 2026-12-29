"""One reader, two browsers: what the account carries over, and what logging out leaves behind. In a real browser, with the stand-in."""
import json, time
import pytest
from browser import ROOT, URL, browser

PASSWORD = "chauka chhakka"

@pytest.fixture(scope="module")
def chrome():
    with browser() as page:
        yield page.context.browser

@pytest.fixture
def device(chrome):
    made = []
    def new():
        page = chrome.new_context(viewport={"width": 1280, "height": 800}).new_page(); page.mistakes = []; page.on("pageerror", lambda e: page.mistakes.append(str(e)))
        made.append(page); visit(page); return page
    yield new
    for page in made:
        assert not page.mistakes, page.mistakes
        page.context.close()

names = iter(range(100))
fresh_name = lambda: f"r{int(time.time() * 10) % 10**9}_{next(names)}@example.com"
def at(page, screen): page.wait_for_function(f"document.body.dataset.screen === '{screen}'")
def visit(page, where="?fake"):
    page.goto("about:blank"); page.goto(URL + where); page.wait_for_function("document.body.dataset.screen")
def play(page, book="super-over", turns=2):
    """Reads on, without waiting for the clock"""
    page.evaluate("""async ([book, turns]) => { game.state.name ||= "Asha"; await game.open(book); for (let k = 0; k < turns; k++) if (game.play("turn").kind === "wicket_ball") game.play("wicket", ["safe", "safe", "safe"]); }""", [book, turns])
score = lambda page, book="super-over": page.evaluate("b => { const i = game.state.innings[b]; return i ? [i.runs, i.i] : null; }", book)
def saved(page): page.wait_for_function("game.account.saved()")
def until(page, js, want):
    """wait_for_function doesn't wait for a promise, so this asks again and again"""
    for _ in range(150):
        got = page.evaluate(js)
        if got == want: return
        page.wait_for_timeout(100)
    assert got == want, js
def in_account(page, count): until(page, "game.api.myBooks().then(r => r.ids.length)", count)
def on_shelf(page, count): until(page, "game.mybooks.all().then(all => all.length)", count)
def account(page, face, name, bring=None):
    page.evaluate("game.go('login')"); at(page, "login")
    if face == "register":
        page.click("[data-face=register]")
        if bring is not None:
            page.wait_for_selector(".bring:visible"); page.set_checked("[name=bring]", bring)
    page.fill("[name=username]", name); page.fill("[name=password]", PASSWORD); page.keyboard.press("Enter")
    if face == "register":
        page.wait_for_selector(".login .code"); page.click("[data-kept]")
    at(page, "home")
def log_out(page): page.evaluate("game.go('login')"); page.click("[data-out]")
def in_storage(page): return page.evaluate("async () => JSON.stringify({ ...localStorage }) + JSON.stringify(await indexedDB.databases())")

def test_a_second_device_carries_on_from_the_same_page_and_score(device):
    laptop, phone, name = device(), device(), fresh_name()
    account(laptop, "register", name); play(laptop, turns=3); laptop.evaluate("game.state.size = 27; game.save()"); saved(laptop)
    account(phone, "login", name)
    assert score(phone) == score(laptop) == [12, 3] and phone.evaluate("[game.state.name, game.state.size]") == ["Asha", 27]
    play(phone, turns=1); saved(phone); visit(laptop); assert score(laptop) == score(phone) and score(laptop)[1] == 4
    laptop.reload(); at(laptop, "home"); assert laptop.evaluate("game.api.user") == name

def test_two_devices_that_were_apart_lose_nothing(device):
    a, b, name = device(), device(), fresh_name()
    account(a, "register", name); play(a, turns=1); saved(a); account(b, "login", name)
    a.context.set_offline(True); a.evaluate("game.play('turn'); game.play('turn')"); far = score(a); a.evaluate("game.state.paper = 'night'; game.save()")
    play(b, "band-haveli", 2); play(b, "super-over", 1); b.evaluate("game.state.box = 'shayari'; game.save()"); saved(b)
    a.context.set_offline(False); a.evaluate("game.account.sync()"); saved(a); visit(b)
    for page in (a, b):
        assert score(page) == far and score(page, "band-haveli")[1] == 2 and page.evaluate("[game.state.paper, game.state.box]") == ["night", "shayari"]

def test_the_page_under_a_readers_eyes_never_changes_by_itself(device):
    a, b, name = device(), device(), fresh_name()
    account(a, "register", name); play(a, turns=1); a.evaluate("game.go('crease')"); at(a, "crease"); saved(a)
    account(b, "login", name); play(b, turns=2); saved(b)
    a.evaluate("game.state.mute = true; game.save()"); a.evaluate("game.account.sync()"); assert score(a)[1] == 1
    a.evaluate("game.go('home')"); saved(a); a.wait_for_function("game.state.innings['super-over'].i === 3"); assert a.evaluate("game.state.mute")

def test_coming_back_to_an_open_book_catches_up(device):
    a, b, name = device(), device(), fresh_name()
    account(a, "register", name); play(a, turns=1); a.evaluate("game.go('crease')"); at(a, "crease"); saved(a)
    account(b, "login", name); play(b, turns=2); saved(b)
    a.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); a.wait_for_function("game.inn?.i === 3 && document.body.dataset.screen === 'crease'")

def test_when_the_database_is_down_reading_goes_on_and_is_saved_later(device):
    page, name = device(), fresh_name(); account(page, "register", name); saved(page)
    page.route("**/api/account/**", lambda r: r.fulfill(status=503, json={"detail": "down"}))
    visit(page); assert page.evaluate("game.api.user") == name; play(page, turns=2); page.evaluate("game.account.sync()"); assert not page.evaluate("game.account.saved()") and score(page)[1] == 2
    page.unroute("**/api/account/**"); visit(page); saved(page); assert score(page)[1] == 2

def test_every_finished_innings_is_kept(device):
    page, name = device(), fresh_name(); play(page, turns=9); first = page.evaluate("Object.values(game.state.finished)")
    assert len(first) == 1 and first[0]["book"] == "super-over" and first[0]["title"] == "2:17" and first[0]["done"]
    play(page, turns=1); assert score(page)[1] == 1 and page.evaluate("Object.values(game.state.finished)") == first
    play(page, turns=9); runs = page.evaluate("Object.values(game.state.finished).map(f => [f.id, f.runs, f.shots.length])"); assert len(runs) == 2
    account(page, "register", name, bring=True); saved(page); other = device(); account(other, "login", name)
    assert sorted(other.evaluate("Object.values(game.state.finished).map(f => [f.id, f.runs, f.shots.length])")) == sorted(runs)

def test_a_finished_innings_from_before_accounts_is_kept_too(device):
    page = device(); play(page, turns=9)
    page.evaluate("() => { const s = JSON.parse(localStorage['book-cricket']); delete s.finished; Object.values(s.innings).forEach(i => delete i.id); localStorage['book-cricket'] = JSON.stringify(s); }")
    visit(page); play(page, turns=1); assert page.evaluate("Object.values(game.state.finished).length") == 1

MY_BOOK = """async () => { const b = await game.api.book("super-over"); await game.mybooks.put({ ...b, id: "my-1", title: "My diary" });
    const { guess } = await import("/screens/stumps.js"); await guess.keep({ id: "super-over", day: "2026-12-27", page: 4, text: "the lift stops", audio: null }); }"""
def test_a_guests_progress_moves_into_the_new_account(device):
    page, name = device(), fresh_name(); play(page, turns=2); page.evaluate(MY_BOOK); before = score(page)
    account(page, "register", name, bring=True); saved(page)
    assert score(page) == before and page.evaluate("game.mybooks.all().then(b => b.map(x => x.title))") == ["My diary"]
    assert page.evaluate("import('/screens/stumps.js').then(m => m.guess.get('super-over')).then(g => g.text)") == "the lift stops"
    log_out(page); page.wait_for_selector("[data-sure]"); assert "Your guess about what happens next will be deleted." in page.inner_text(".top") and "book you added" not in page.inner_text(".top")
    page.click("[data-sure]"); page.wait_for_selector("[data-send=login]")
    assert score(page) is None and page.evaluate("game.mybooks.all()") == []; kept = in_storage(page); assert name not in kept and "My diary" not in kept and "super-over" not in kept
    account(page, "login", name); assert score(page) == before and titles(page) == ["My diary"]

def test_a_guest_who_says_no_keeps_their_things_apart(device):
    page, name = device(), fresh_name(); play(page, turns=2); page.evaluate(MY_BOOK); before = score(page)
    account(page, "register", name, bring=False); assert score(page) is None and page.evaluate("game.mybooks.all()") == []
    play(page, "band-haveli", 1); saved(page); log_out(page); page.wait_for_selector("[data-send=login]")
    assert score(page) == before and score(page, "band-haveli") is None and len(page.evaluate("game.mybooks.all()")) == 1 and name not in in_storage(page)

def test_logging_out_says_so_when_pages_are_not_saved_yet(device):
    page, name = device(), fresh_name(); account(page, "register", name); saved(page)
    page.route("**/api/account/save", lambda r: r.fulfill(status=503, json={"detail": "down"})); play(page, turns=1); log_out(page)
    page.wait_for_selector("[data-sure]"); assert "Your last pages have not reached your account yet." in page.inner_text(".top")
    page.click(".ticket [data-home]"); at(page, "home"); assert page.evaluate("game.api.user") == name and score(page)[1] == 1

def test_another_tab_is_logged_out_too(device):
    page, name = device(), fresh_name(); account(page, "register", name); play(page, turns=1); saved(page)
    tab = page.context.new_page(); visit(tab); assert tab.evaluate("game.api.user") == name
    log_out(page); page.wait_for_selector("[data-send=login]"); tab.wait_for_function("window.game?.lines && !game.api.user && !game.state.innings['super-over']"); until(page, "Object.keys(localStorage).filter(k => k.includes('@')).length", 0); assert name not in in_storage(page)
    page.evaluate("localStorage['book-cricket-base@' + 'someone'] = '{}'"); visit(tab); assert "someone" not in in_storage(tab)      # what a slow tab can leave behind

def test_a_login_that_ran_out_loses_nothing(device):
    page, name = device(), fresh_name(); account(page, "register", name); saved(page)
    page.route("**/api/account/save", lambda r: r.abort()); play(page, turns=2); page.context.clear_cookies(); page.unroute("**/api/account/save")
    visit(page); assert page.evaluate("game.api.user") is None and score(page) is None
    account(page, "login", name); assert score(page)[1] == 2; saved(page)

def test_joining_two_copies(device):
    """The rules, without a server"""
    inn = lambda n, id="1", **more: {"id": id, "shots": [0] * n, "done": False, "closed": False, **more}
    def blend(**k):
        full = lambda s: {"innings": {}, "cards": {}, "finished": {}, "gone": {}, **s}
        return device.page.evaluate("([w, a, b]) => import('/core/account.js').then(m => m.blend(w, a, b))", [full(k["was"]), full(k["a"]), full(k["b"])])
    device.page = device()
    assert blend(was={"size": 21, "box": "x"}, a={"size": 25, "box": "x"}, b={"size": 21, "box": "y"}) == {"size": 25, "box": "y", "innings": {}, "cards": {}, "finished": {}, "gone": {}}
    got = lambda was, a, b: blend(was={"innings": was}, a={"innings": a}, b={"innings": b})["innings"]
    assert got({"k": inn(1)}, {"k": inn(4)}, {"k": inn(2)}) == {"k": inn(4)} and got({"k": inn(1)}, {"k": inn(2)}, {"k": inn(4)}) == {"k": inn(4)}
    assert got({"k": inn(1)}, {"k": inn(5, done=True)}, {"k": inn(1, "2")}) == {"k": inn(1, "2")}
    assert got({"k": inn(1)}, {}, {"k": inn(1)}) == {} and got({"k": inn(1)}, {}, {"k": inn(3)}) == {"k": inn(3)}
    both = blend(was={}, a={"finished": {"1": {"runs": 5}}}, b={"finished": {"2": {"runs": 9}}})["finished"]; assert set(both) == {"1", "2"}
    mine = {"innings": {"my-1": inn(2)}, "cards": {"my-1": {}}, "finished": {"7": {"book": "my-1"}, "8": {"book": "idgah"}}, "current": "my-1"}      # off the shelf on one device, read on with the other
    for a, b in ((mine, {"gone": {"my-1": 5}}), ({"gone": {"my-1": 5}}, mine)):
        assert blend(was={}, a=a, b=b) == {"innings": {}, "cards": {}, "finished": {"8": {"book": "idgah"}}, "gone": {"my-1": 5}, "current": ""}

# ---------- My innings: the ticket wall ----------
def wall(page): return page.eval_on_selector_all(".innings .tk", "all => all.map(t => [t.querySelector('b').textContent, t.querySelector('.t').textContent])")
def numbers(page): return page.evaluate("Object.fromEntries([...document.querySelectorAll('.innings .stats div')].map(d => [d.querySelector('span').textContent, +d.querySelector('b').textContent]))")
def my_innings(page): page.evaluate("game.go('innings')"); at(page, "innings")

def test_the_wall_is_empty_until_a_book_is_finished(device):
    page = device(); my_innings(page); assert page.inner_text(".innings h1") == "No tickets yet." and not page.query_selector(".innings h2") and wall(page) == [] and numbers(page) == {}
    page.click(".innings .btn[data-home]"); at(page, "home"); play(page, turns=2); my_innings(page)
    assert wall(page) == [] and numbers(page)["runs"] == 6 and "2:17, page 6" in page.inner_text(".go"); page.click("[data-resume]"); at(page, "crease"); assert score(page) == [6, 2]

def test_the_wall_shows_every_finished_innings_on_every_device(device):
    page, name = device(), fresh_name(); play(page, turns=5); play(page, turns=5); play(page, "band-haveli", 6); play(page, "idgah", 2)
    page.evaluate("async () => { await game.open('devdas'); game.play('turn'); game.play('leave', 'wrong_book'); game.state.current = 'idgah'; game.save(); }")      # given up: its page counts, but it has no ticket
    my_innings(page); tickets, counted = wall(page), numbers(page); best = page.evaluate("Object.values(game.state.finished).find(f => f.book === 'band-haveli').runs")
    assert page.inner_text(".innings h1") == "Three tickets." and page.inner_text(".innings h2") == "Past books" and page.inner_text(".tk span") == "Finished today" and tickets == [["Band Haveli", str(best)], ["2:17", "13"], ["2:17", "13"]] and page.inner_text(".t.best") == str(best)
    assert counted == {"runs": 13 + 13 + best + 6 + 2, "highest score": best, "pages read": 2 * (5 + 5 + 6 + 2 + 1), "fours": 4, "sixes": 3, "wicket balls survived": 3}
    account(page, "register", name, bring=True); saved(page); other = device(); account(other, "login", name); other.click("[data-login]"); at(other, "login"); other.click("[data-innings]"); at(other, "innings")
    assert wall(other) == tickets and numbers(other) == counted; other.reload(); at(other, "innings"); assert wall(other) == tickets

def test_a_wicket_and_bad_light_are_not_wicket_balls_survived(device):
    page = device(); play(page, turns=4); page.evaluate("game.play('useReview'); game.play('wicket', ['gone', 'gone', 'gone'])"); play(page, turns=4); page.evaluate("game.play('badLight')")
    my_innings(page); n = numbers(page); assert n["wicket balls survived"] == 0 and n["highest score"] == 13 and [t[1] for t in wall(page)] == ["13", "0"]

def test_a_title_from_a_file_is_only_text_on_the_wall(device):
    page = device(); play(page, turns=5); page.evaluate("Object.values(game.state.finished)[0].title = '<img src=x onerror=alert(1)>'"); my_innings(page)
    assert page.query_selector(".tk img") is None and wall(page)[0][0].startswith("<img")

# ---------- a new guest ----------
def finish(page):
    """Finishes the open book, and stands on its last page"""
    page.evaluate("() => { while (!game.inn.done) if (game.play('turn').kind === 'wicket_ball') game.play('wicket', ['safe', 'safe', 'safe']); game.go('finish'); }"); at(page, "finish")
def sign_up(page, name):
    page.fill("[name=username]", name); page.fill("[name=password]", PASSWORD); page.keyboard.press("Enter"); page.wait_for_selector(".login .code"); page.click("[data-kept]")

def test_the_site_opens_on_the_landing_page_and_a_link_to_a_screen_still_works(device):
    page = device(); page.goto(URL); page.wait_for_url("**/welcome/"); page.wait_for_selector("body[data-ready]"); page.wait_for_timeout(2200)
    assert page.evaluate("scrollY") == 0 and page.locator("header .menu > *").all_inner_texts() == ["Home", "Books", "Add a book", "My innings", "Leaderboard", "How it works", "Log in"] and page.get_attribute("header [data-login]", "href") == "/#login"
    page.goto(URL + "#home"); at(page, "login"); page.click("[data-guest]"); at(page, "home"); page.reload(); at(page, "home")

@pytest.mark.parametrize("press, screen", [("a[href='/#demo']", "demo"), ("header a[href='/#leaders']", "leaders"), ("header a[href='/#pitch']", "pitch"), ("header a[href='/#home']", "home")])
def test_somebody_new_chooses_first_and_then_gets_what_they_pressed(device, press, screen):
    page = device(); page.goto(URL + "welcome/"); page.wait_for_selector("body[data-ready]"); page.evaluate("s => document.querySelector(s).click()", press); at(page, "login"); assert "Then you go straight to" in page.inner_text(".say")
    page.reload(); at(page, "login"); page.wait_for_selector("[data-guest]"); page.click("[data-guest]"); at(page, screen); page.reload(); at(page, screen); page.evaluate("game.go('innings')"); at(page, "innings")

def test_nothing_but_the_landing_page_is_open_to_somebody_new(device):
    for where in ("#home", "#demo", "#crease", "#innings", "#leaders", "#finish", "#nonsense"):
        page = device(); page.goto(URL + where); at(page, "login"); page.click(".menu [data-home]"); page.wait_for_timeout(150); at(page, "login")
    page = device(); page.goto(URL + "results/"); at(page, "login"); page.click("[data-guest]"); page.wait_for_url("**/results/"); page.wait_for_selector("[data-turns]")
    page = device(); page.goto(URL + "#crease"); at(page, "login"); page.click("[data-guest]"); at(page, "home")

def test_signing_up_leads_to_what_they_pressed_and_logging_out_closes_the_door(device):
    page = device(); page.goto(URL + "#leaders"); at(page, "login"); page.click("[data-face=register]"); page.fill("[name=username]", fresh_name()); page.fill("[name=password]", PASSWORD); page.keyboard.press("Enter"); page.click("[data-kept]"); at(page, "leaders")
    page.evaluate("game.go('login')"); page.click("[data-out]"); page.wait_for_selector("[data-guest]"); page.evaluate("game.go('innings')"); page.wait_for_timeout(300); at(page, "login")

def test_going_back_from_the_login_page_opens_nothing(device):
    page = device(); page.goto(URL + "welcome/"); page.wait_for_selector("body[data-ready]"); page.click("header a[href='/#home']"); at(page, "login"); page.go_back(); page.wait_for_url("**/welcome/"); page.wait_for_selector("body[data-ready]")
    for press in ("header a[href='/#home']", "header a[href='/#leaders']", "a[href='/#demo']"): page.evaluate("s => document.querySelector(s).click()", press); at(page, "login"); assert page.locator(".login").count(); page.go_back(); page.wait_for_url("**/welcome/"); page.wait_for_selector("body[data-ready]")
    page.go_forward(); at(page, "login"); page.reload(); at(page, "login")
    for button in ("home", "pitch", "innings", "leaders"): page.click(f".menu [data-{button}]"); page.wait_for_timeout(200); at(page, "login")

def test_having_played_here_before_opens_nothing_but_nothing_is_lost(device):
    page = device(); page.goto(URL + "#home"); page.click("[data-guest]"); at(page, "home"); play(page, "super-over", 2); runs = score(page); assert runs
    page.evaluate("sessionStorage.clear()"); page.goto("about:blank")                    # they closed the tab, and come back another day
    for where in ("#home", "#crease", "#innings"): page.goto("about:blank"); page.goto(URL + where); at(page, "login")
    page.click("[data-guest]"); page.wait_for_function("document.body.dataset.screen !== 'login'"); assert score(page) == runs

def test_the_inside_of_the_demo_is_no_way_around(device):
    page = device(); page.goto(URL + "?demo"); at(page, "login"); page.click("[data-guest]"); at(page, "demo"); page.click("[data-play]"); page.wait_for_function("document.querySelector('iframe').contentDocument.body.dataset.screen === 'crease'")
    source = (ROOT / "app/core/main.js").read_text(encoding="utf-8"); assert "HERE && (query.has(\"dev\") || query.has(\"fake\"))" in source, "our own ?fake and ?dev open nothing on the public site"
def test_a_new_guest_goes_from_the_landing_page_to_a_saved_innings(device):
    page, name = device(), fresh_name(); page.goto(URL + "welcome/"); page.click("header [data-login]"); at(page, "login"); page.click("[data-guest]"); at(page, "home")
    page.evaluate("game.go('toss', { id: 'super-over', title: '2:17' })"); at(page, "toss"); page.keyboard.press("Enter"); page.fill("#who", "Asha"); page.keyboard.press("Enter"); page.wait_for_function("document.body.dataset.screen === 'crease'", timeout=20000); assert page.evaluate("game.book.id") == "super-over"
    finish(page); assert page.inner_text(".btn.red") == "Save it to an account" and "only on this device" in page.inner_text(".said-it"); page.click("[data-save]"); at(page, "login"); page.wait_for_selector("[data-send=register] .bring:visible")
    sign_up(page, name); at(page, "innings"); assert wall(page) == [["2:17", "13"]]; saved(page); other = device(); account(other, "login", name); assert other.evaluate("Object.values(game.state.finished).length") == 1
    assert other.inner_text("[data-login]") == name.split("@")[0]      # the whole email is not for the top of every page

def test_signing_up_asks_for_an_email(device):
    page = device(); page.evaluate("game.go('login')"); at(page, "login"); assert page.is_visible("[data-send=login]") and page.is_visible("[data-guest]")
    page.click("[data-face=register]"); page.fill("[name=username]", "asha"); page.fill("[name=password]", PASSWORD); page.click("[type=submit]"); page.wait_for_timeout(300); assert not page.query_selector(".login .code") and page.evaluate("game.api.user") is None

def test_an_innings_played_as_a_guest_joins_an_account_that_has_its_own(device):
    page, name = device(), fresh_name(); account(page, "register", name); play(page, "band-haveli", 6); play(page, "idgah", 3); page.evaluate("game.state.name = 'Meera'; game.state.size = 27; game.save()"); saved(page); log_out(page); page.wait_for_selector("[data-send=login]")
    play(page, turns=4); play(page, "idgah", 1); page.evaluate(MY_BOOK); play(page, turns=0); finish(page); page.click("[data-save]"); page.click("[data-face=login]"); page.wait_for_selector(".bring:visible"); page.fill("[name=username]", name); page.fill("[name=password]", PASSWORD); page.keyboard.press("Enter"); at(page, "innings")
    assert sorted(wall(page)) == [["2:17", "13"], ["Band Haveli", "50"]] and score(page, "idgah")[1] == 3 and page.evaluate("[game.state.name, game.state.size]") == ["Meera", 27]
    assert page.evaluate("game.mybooks.all().then(b => b.map(x => x.title))") == ["My diary"]; saved(page); other = device(); account(other, "login", name); my_innings(other); assert len(wall(other)) == 2
    log_out(page); page.click("[data-sure]"); page.wait_for_selector("[data-send=login]"); assert score(page) is None and not page.evaluate("Object.keys(game.state.finished).length")

def test_saying_no_when_logging_in_leaves_the_guest_alone(device):
    page, name = device(), fresh_name(); account(page, "register", name); saved(page); log_out(page); page.wait_for_selector("[data-send=login]"); play(page, turns=1); finish(page)
    page.click("[data-save]"); page.click("[data-face=login]"); page.wait_for_selector(".bring:visible"); page.uncheck("[name=bring]"); page.fill("[name=username]", name); page.fill("[name=password]", PASSWORD); page.keyboard.press("Enter"); at(page, "innings"); assert wall(page) == []
    log_out(page); page.wait_for_selector("[data-send=login]"); my_innings(page); assert len(wall(page)) == 1

def test_the_last_page_asks_only_once(device):
    page = device(); play(page, turns=1); finish(page); assert page.query_selector(".btn.red[data-save]"); play(page, turns=1); finish(page)
    assert page.inner_text(".btn.red") == "Pick the next book" and page.query_selector(".link[data-save]"); account(page, "register", fresh_name(), bring=False); play(page, turns=1); finish(page); assert page.query_selector("[data-save]") is None

# ---------- the books they added ----------
def add_book(page, id="my-1", title="My diary", more=False): page.evaluate("async ([id, title, more]) => { const b = await game.api.book('super-over'); await game.arrived({ ...b, id, title, more }); }", [id, title, more])
def titles(page): return page.evaluate("game.mybooks.all().then(all => all.map(b => b.title).sort())")

def test_a_book_added_on_one_device_is_on_the_shelf_of_the_other(device):
    laptop, phone, name = device(), device(), fresh_name(); account(laptop, "register", name); account(phone, "login", name); assert titles(phone) == []
    add_book(laptop); play(laptop, "my-1", 2); saved(laptop); in_account(laptop, 1)
    visit(phone); phone.wait_for_selector("[data-shelf] [data-book=my-1]"); assert titles(phone) == ["My diary"] and score(phone, "my-1") == score(laptop, "my-1")
    phone.context.set_offline(True); play(phone, "my-1", 1); assert score(phone, "my-1")[1] == 3      # it is really here, and needs no internet
    phone.context.set_offline(False); log_out(laptop); laptop.wait_for_selector("[data-send=login]"); assert "My diary" not in in_storage(laptop) and titles(laptop) == []      # nothing to warn about, and nothing left

def test_a_book_added_while_reading_does_not_wait_for_the_reader_to_stop(device):
    page, name = device(), fresh_name(); account(page, "register", name); play(page, turns=1); page.evaluate("game.go('crease')"); at(page, "crease"); saved(page)
    add_book(page, more=True); page.wait_for_timeout(900); assert page.evaluate("game.api.myBooks()")["ids"] == []      # half a book is not kept
    add_book(page); in_account(page, 1); assert page.evaluate("document.body.dataset.screen") == "crease" and score(page)[1] == 1

def test_a_book_taken_off_the_shelf_does_not_come_back(device):
    a, b, name = device(), device(), fresh_name(); account(a, "register", name); add_book(a); add_book(a, "my-2", "My essay"); in_account(a, 2); account(b, "login", name); on_shelf(b, 2)
    play(b, "my-1", 5); saved(b); visit(a); a.wait_for_selector("[data-shelf] [data-book=my-1]")
    a.evaluate("async () => { await game.mybooks.remove('my-1'); game.forget('my-1'); }"); saved(a); a.evaluate("game.account.shelve()"); in_account(a, 1)
    b.context.set_offline(True); b.evaluate("game.state.size = 25; game.save()"); b.context.set_offline(False); visit(b); on_shelf(b, 1); assert titles(b) == ["My essay"] and score(b, "my-1") is None and not b.evaluate("Object.keys(game.state.finished).length")
    for page in (a, b):
        page.evaluate("game.account.sync()"); saved(page)
    assert a.evaluate("game.api.myBooks()")["ids"] == ["my-2"] and titles(a) == ["My essay"]

def test_a_browser_that_lost_its_books_gets_them_back(device):
    page, name = device(), fresh_name(); account(page, "register", name); add_book(page); in_account(page, 1)
    page.evaluate("async () => { game.mybooks.close(); await new Promise(ok => { const r = indexedDB.deleteDatabase('book-cricket@' + game.api.user); r.onsuccess = r.onblocked = ok; }); }")
    visit(page); page.wait_for_selector("[data-shelf] [data-book=my-1]"); assert titles(page) == ["My diary"] and page.evaluate("game.api.myBooks()")["ids"] == ["my-1"]

def test_a_book_that_cannot_be_saved_stays_and_logging_out_says_so(device):
    page, name = device(), fresh_name(); account(page, "register", name); page.route("**/api/account/books/*", lambda r: r.fulfill(status=413, json={"detail": "too big"}))
    add_book(page); page.wait_for_timeout(700); log_out(page); page.wait_for_selector("[data-sure]"); assert "A book you added is only on this device, and will be deleted." in page.inner_text(".top")
    page.click(".ticket [data-home]"); at(page, "home"); assert titles(page) == ["My diary"]

def test_a_login_that_ran_out_leaves_no_book_behind(device):
    page, name = device(), fresh_name(); account(page, "register", name); add_book(page); in_account(page, 1); page.evaluate("game.account.sync()"); saved(page)
    page.context.clear_cookies(); visit(page); assert page.evaluate("game.api.user") is None and titles(page) == [] and name not in in_storage(page)
    account(page, "login", name); on_shelf(page, 1)

def test_the_demo_leaves_the_account_alone(device):
    page, name = device(), fresh_name(); account(page, "register", name); play(page, turns=2); saved(page); calls = []; page.on("request", lambda r: calls.append(r.url) if "/api/account" in r.url and r.frame != page.main_frame else None)
    before = page.evaluate("JSON.stringify(localStorage)"); page.evaluate("game.go('demo')"); at(page, "demo"); page.frame_locator("iframe").locator("body").wait_for(state="attached"); page.wait_for_function("document.querySelector('iframe').contentWindow.game?.demo?.ready"); assert calls == [] and page.evaluate("JSON.stringify(localStorage)") == before

# ---------- a new password, and deleting the account ----------
def test_the_login_page_says_when_the_last_page_has_been_saved(device):
    page = device(); account(page, "register", fresh_name()); play(page, turns=2); page.evaluate("game.go('login')"); at(page, "login"); page.wait_for_selector("text=Your page and your score are saved to your account.", timeout=5000)

def test_a_page_read_while_the_shelf_is_still_loading_is_saved_too(device):
    page = device(); account(page, "register", fresh_name()); saved(page); page.wait_for_timeout(500); waiting, hold = [], [True]; page.route("**/api/account/books", lambda route: waiting.append(route) if hold else route.continue_())
    page.evaluate("game.go('innings')"); at(page, "innings"); page.evaluate("game.go('home')"); at(page, "home")
    for _ in range(50):
        if waiting: break
        page.wait_for_timeout(100)
    assert waiting; play(page, turns=2); page.evaluate("game.go('login')"); at(page, "login"); page.wait_for_timeout(300); hold.clear(); [route.continue_() for route in waiting]
    until(page, "game.api.load().then(r => r.data?.innings['super-over']?.i)", 2)

def test_a_new_password(device):
    page, other, name = device(), device(), fresh_name(); account(page, "register", name); saved(page); account(other, "login", name); page.click("[data-login]"); at(page, "login"); page.click("[data-face=password]")
    page.fill("[name=password]", "not this one"); page.fill("[name=new]", "a new password"); page.keyboard.press("Enter"); page.wait_for_function("document.querySelector('.wrong').textContent"); assert page.inner_text(".wrong") == "That isn't your password."
    page.fill("[name=password]", PASSWORD); page.keyboard.press("Enter"); page.wait_for_selector("text=Your new password is saved."); assert page.inner_text(".owner") == name and page.evaluate("game.api.user") == name
    visit(other); assert other.evaluate("game.api.user") is None; other.click("[data-login]"); at(other, "login"); other.fill("[name=username]", name); other.fill("[name=password]", "a new password"); other.keyboard.press("Enter"); at(other, "home"); assert other.evaluate("game.api.user") == name

def test_deleting_the_account(device):
    page, other, name = device(), device(), fresh_name(); account(page, "register", name); play(page, turns=5); add_book(page); page.evaluate(MY_BOOK); in_account(page, 1); saved(page); account(other, "login", name); on_shelf(other, 1); until(other, "game.account.atRisk().then(r => r.books)", 0)
    page.click("[data-login]"); at(page, "login"); page.click("[data-face=erase]"); page.click("[data-face=in]"); assert page.inner_text(".owner") == name; page.click("[data-face=erase]")
    page.fill("[name=password]", "not this one"); page.keyboard.press("Enter"); page.wait_for_function("document.querySelector('.wrong').textContent"); assert page.inner_text(".wrong") == "That isn't your password." and page.evaluate("game.api.user") == name
    page.fill("[name=password]", PASSWORD); page.click(".ticket [type=submit]"); page.wait_for_selector("text=Account deleted."); assert page.evaluate("game.api.user") is None and name not in in_storage(page) and titles(page) == [] and score(page) is None
    visit(other); assert other.evaluate("game.api.user") is None and titles(other) == [] and score(other) is None and name not in in_storage(other)
    stranger = device(); account(stranger, "register", name); assert score(stranger) is None and stranger.evaluate("game.api.myBooks()")["ids"] == []      # the name is free again, and empty

def test_a_name_that_is_used_again_starts_empty_even_here(device):
    page, other, name = device(), device(), fresh_name(); account(page, "register", name); saved(page); page.route("**/api/account/save", lambda r: r.abort()); play(page, turns=2); page.wait_for_timeout(1500)      # pages the account never got
    account(other, "login", name); other.evaluate("p => game.account.erase(p)", PASSWORD); page.unroute("**/api/account/save"); visit(page); assert page.evaluate("game.api.user") is None and name in in_storage(page)
    account(page, "register", name); assert score(page) is None

def test_when_the_server_is_away_nothing_is_deleted(device):
    page, name = device(), fresh_name(); account(page, "register", name); play(page, turns=2); saved(page); page.click("[data-login]"); at(page, "login"); page.click("[data-face=erase]"); page.route("**/api/account/delete", lambda r: r.abort()); page.fill("[name=password]", PASSWORD); page.keyboard.press("Enter")
    page.wait_for_function("document.querySelector('.wrong').textContent"); assert page.inner_text(".wrong") == "We can't reach the server. Try again in a moment." and page.evaluate("game.api.user") == name and score(page)[1] == 2
