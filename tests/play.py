"""Plays the whole game in a real browser, with the stand-in instead of Sarvam. It is part of:   python start.py test
It presses the data-... names in the screens (data-turn, data-on, data-leave and so on), so keep those names when you redo a screen."""
import sys, tempfile, time
from pathlib import Path
from browser import URL, browser

def say(text): print("  ok ", text)

def main():
    with browser() as page:
        page.clock.install()
        at = lambda: page.evaluate("document.body.dataset.screen")
        runs = lambda: page.evaluate("game.inn.runs")
        def arrive(name): page.wait_for_function(f"document.body.dataset.screen === '{name}'", timeout=15000)
        def read(): page.clock.fast_forward(60_000)       # a minute passes
        def turn(): page.keyboard.press("ArrowRight")
        def landed(leaf): page.wait_for_function(f"game.inn.i === {leaf} && document.body.dataset.screen === 'crease' && !document.querySelector('.scored')", timeout=15000)      # the page has turned, the runs have flown, and it is silent again

        page.goto(URL + "?fake"); arrive("home"); page.wait_for_selector("[data-shelf] [data-book=band-haveli]"); say("home shows the shelf")
        page.click("[data-book=super-over]"); arrive("toss"); page.keyboard.press("Enter"); page.fill("#who", "Asha"); page.keyboard.press("Enter"); arrive("crease"); say("toss, name, crease")
        assert runs() == 0
        turn(); assert at() == "crease"; say("turning too fast gives a warning first")
        turn(); landed(1); assert runs() == 0 and "No run" in page.inner_text(".quick"); say("turning again gives no run")
        for leaf, want in ((2, 4), (3, 10), (4, 11)):
            read(); turn(); landed(leaf); assert runs() == want and f"{want}*" in page.inner_text("h1"), runs()
        say("4, 6 and 1 make 11, and the book never leaves the screen")

        page.keyboard.press("b"); arrive("umpire"); page.fill("#excuse", "kal padhunga"); page.keyboard.press("Enter"); page.wait_for_selector("#excuse:visible"); say("a weak excuse is not out, and he asks again")
        page.fill("#excuse", "mujhe neend aa rahi hai"); page.keyboard.press("Enter"); page.click("[data-do=more]"); arrive("crease"); assert runs() == 11; say("a good reason is retired hurt, and the score is safe")

        judged = lambda text: page.evaluate("text => import('/core/fake.js').then(m => m.fake.stumps({ text, stumps: ['Kites', 'The drawing', 'Bhulo'].map(cue => ({ cue, idea: 'he wanted to fly kites' })) })).then(r => r.stumps[0].call, () => 'bad light')", text)
        assert [judged(t) for t in ("patang udana tha", "பட்டம் விட ஆசை", "he slept all day")] == ["bad light", "bad light", "gone"]; say("without a key, an answer in a language the stand-in can't read is bad light, never a wicket")
        read(); turn(); arrive("wicket"); page.fill("#memory", "no idea at all"); page.keyboard.press("Enter"); page.click("[data-again]"); say("three wrong stumps give a review")
        page.fill("#memory", "his own number, and he dropped the phone in the river"); page.keyboard.press("Enter"); page.click("[data-on]"); arrive("finish"); assert runs() == 11; say("two stumps standing is not out, and the book is finished")

        page.click("[data-home]"); arrive("home"); page.click("[data-bring]"); arrive("pitch")
        file = Path(tempfile.mkdtemp()) / "story.txt"; file.write_text("Once upon a time. " * 900)
        page.set_input_files("input[type=file]", file); page.fill("input[name=title]", "My story"); page.locator("[data-form] button.red").click(); page.wait_for_selector("[data-start]:visible", timeout=60000)
        page.click("[data-start]"); arrive("crease"); assert page.evaluate("game.book.title") == "My story"; say("a book of your own opens after its first over")
        page.wait_for_function("!game.book.more", timeout=60000); page.goto("about:blank"); page.goto(URL + "?fake"); arrive("home"); page.wait_for_selector("[data-shelf] [data-book^=my-]"); say("and it is still on the shelf after closing the site")

        page.click("[data-shelf] [data-book=band-haveli]"); arrive("crease"); read(); turn(); landed(1)
        page.keyboard.press("b"); arrive("umpire"); page.fill("#excuse", "I only have 5 minutes"); page.keyboard.press("Enter"); page.click("[data-do=playshort]"); arrive("crease"); read(); turn(); arrive("stumps"); say("DLS makes the day shorter, and then it's stumps")
        page.click("[data-home]"); arrive("home"); score = runs(); page.click(f"[data-book=band-haveli]:not([data-shelf] *)"); arrive("crease"); assert runs() == score > 26; say("resume carries on from the same score")
        page.keyboard.press("b"); arrive("stumps"); say("after the day's play, you may leave without being asked")
        page.click("[data-home]"); arrive("home"); page.click("[data-shelf] [data-book=super-over]"); arrive("crease"); read(); turn(); landed(1); page.keyboard.press("b"); arrive("umpire")
        for button in ("quiet", "leaving", "walk", "close"):
            page.click(f"[data-do={button}]")
        arrive("home"); assert page.evaluate("[game.inn.runs, game.inn.i, game.inn.no]") == [0, 1, 2]; say("you can always leave without a word: the score goes, the page stays")

        page.evaluate("s => { s.innings['band-haveli'].shots.push({ page: 30, runs: 0, day: '2020-01-01' }); s.innings['band-haveli'].i = 5; s.innings['band-haveli'].day = '2020-01-01'; game.save(); }", page.evaluate_handle("game.state"))
        page.click("[data-shelf] [data-book=band-haveli]"); arrive("morning"); score = runs(); page.click("[data-blank]"); page.wait_for_selector("[data-result=missed]"); page.click("[data-start]"); arrive("crease"); assert runs() == score; say("the next morning asks one question, and a wrong answer costs nothing")
        page.evaluate("delete game.inn.met; game.save()"); page.reload(); arrive("morning"); page.fill("#recall", "she found an eleventh door, the room was empty, the voice was a tape"); page.keyboard.press("Enter"); page.wait_for_selector("[data-result=held]"); page.click("[data-start]"); arrive("crease"); page.reload(); arrive("crease"); say("a right answer brings the wheel back, and it asks only once a day")
        name = f"asha{int(time.time())}"; page.goto(URL + "?fake"); arrive("home"); page.click("[data-login]"); arrive("login"); page.click("[data-face=register]")
        page.fill("[name=username]", name); page.fill("[name=password]", "chauka chhakka"); page.keyboard.press("Enter"); page.wait_for_selector(".login .code"); code = page.inner_text(".login .code"); page.click("[data-kept]"); arrive("home")
        page.reload(); arrive("home"); assert page.inner_text("[data-login]") == name; page.wait_for_selector("[data-shelf] [data-book^=my-]"); page.click("[data-login]"); arrive("login"); page.click("[data-innings]"); arrive("innings"); assert page.query_selector(".tk"); page.evaluate("game.go('login')"); arrive("login"); page.click("[data-out]"); page.wait_for_selector("[data-send=login]"); assert not page.evaluate("game.mybooks.all()"); say("a new account takes the guest's things along, also the book they added, and stays logged in after a refresh")
        page.click("[data-face=recover]"); page.fill("[name=username]", name); page.fill("[name=code]", code); page.fill("[name=password]", "a new password"); page.keyboard.press("Enter"); page.wait_for_selector(".login .code"); page.click("[data-kept]"); arrive("home"); page.wait_for_selector("[data-shelf] [data-book^=my-]"); say("the recovery code sets a new password, and their own book is back on the shelf")
        page.click("[data-login]"); page.click("[data-out]"); page.click("[data-guest]"); page.wait_for_url("**/welcome/?tour"); page.click("header a"); arrive("toss"); assert not page.evaluate("Object.keys(game.state.innings).length"); say("nothing is left after logging out, and a new guest gets the tour: how it works, then the toss")

        page.goto(URL + "results/"); page.wait_for_selector("[data-turns]"); say("the results page shows what the server counted")
        assert not page.mistakes, page.mistakes
    print("The whole game works.")

if __name__ == "__main__":
    sys.exit(main())
