"""The leaderboard in a real browser: who is on it, where a guest would be, and that it is live."""
from test_devices import account, at, chrome, device, fresh_name, play, saved, visit      # noqa: F401

LINES = "[...document.querySelectorAll('[data-rows] li[data-key]')].map(li => [li.querySelector('.name').textContent, li.querySelector('.tiles, .total').textContent.trim(), li.className.trim()])"
def reader(device, name, turns):
    page = device(); visit(page); account(page, "register", fresh_name()); page.evaluate("n => { game.state.name = n; }", name); play(page, "super-over", turns); saved(page); return page

def test_the_board_is_live_and_a_guest_sees_their_place(device):
    first, second = reader(device, "Zara", 4), reader(device, "Omi", 2)
    first.evaluate("game.go('leaders')"); at(first, "leaders"); first.wait_for_function("document.querySelector('[data-live]').textContent === 'Live'")
    first.wait_for_function(f"({LINES}).some(l => l[0] === 'Zara (you)' && l[2].includes('you'))"); assert first.locator("[data-rows] li").count() == 8 and "@" not in first.inner_text(".leaders"), "empty lines stay, and nobody sees an email"
    rank = first.inner_text("[data-rank]"); assert first.inner_text("[data-score]") == "13", "their own box: every run, and the rank"
    first.wait_for_timeout(1800); second.evaluate("game.open('band-haveli').then(() => { for (let k = 0; k < 4; k++) game.play('turn'); })"); second.wait_for_timeout(300); saved(second)
    first.wait_for_function("was => document.querySelector('[data-rank]').textContent !== was", arg=rank, timeout=12000); assert "to pass" in first.text_content("[data-near]"), "it changes by itself"
    guest = device(); visit(guest); play(guest, "super-over", 3); guest.evaluate("game.go('leaders')"); at(guest, "leaders"); guest.wait_for_selector("li.guest"); assert "if you sign up" in guest.text_content("li.guest") and guest.inner_text("[data-go]").startswith("Sign up and go")
    guest.click("[data-go]"); at(guest, "login"); assert "leaderboard" in guest.inner_text(".login")

def test_the_board_fits_and_survives_a_lost_line(device):
    page = device(); visit(page)
    for w, h in ((1440, 900), (1280, 640), (768, 900), (390, 780), (320, 568)):
        page.set_viewport_size({"width": w, "height": h}); page.evaluate("import('/screens/leaders.js').then(m => game.go('leaders', { ...m.sample, instead: true }))"); at(page, "leaders"); page.wait_for_function("document.querySelectorAll('[data-rows] li.you').length === 1"); page.wait_for_timeout(2200)
        bad = page.evaluate("""() => { const b = document.querySelector('.leaders .screen').getBoundingClientRect(), out = [...document.querySelectorAll('.leaders :is(.screen, .mine, .tiles, .total, .on, .do .btn)')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.left < 0 || r.right > innerWidth + .5 || (b.left > r.left && e.closest('.screen')) ); }).map(e => e.className);
            if (document.documentElement.scrollWidth > innerWidth) out.push('sideways'); if (innerWidth > 1000 && document.querySelector('[data-go]').getBoundingClientRect().bottom > innerHeight) out.push('the button is off the screen'); return out; }"""); assert not bad, (w, h, bad)
    page.evaluate("game.api.leaders = () => Promise.reject(new Error('down')); game.go('home')"); at(page, "home"); page.evaluate("game.go('leaders')"); at(page, "leaders"); page.wait_for_function("document.querySelector('[data-live]').textContent === 'No signal'"); assert "runs are safe" in page.inner_text("[data-note]")
