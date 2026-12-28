"""Takes a picture of any screen, so that you, or your AI, can look at it.
    python start.py look                    every screen
    python start.py look crease cheer       just these
Pictures go to the folder "shots", at 1440x900 and at 1280x640 (a small laptop with the browser's bars showing). Compare them with docs/screens.
A longer path takes you further into a screen:  python start.py look umpire --type "kal padhunga"     types an answer and presses Enter"""
import argparse
from browser import ROOT, URL, browser

ALL = ["home", "toss", "pitch", "crease", "cheer", "umpire", "call", "wicket", "stumps", "leaders", "finish", "radio", "demo", "talk", "selection"]
if __name__ == "__main__":
    a = argparse.ArgumentParser(); a.add_argument("screens", nargs="*", default=ALL); a.add_argument("--type", default=""); a.add_argument("--wait", type=float, default=1.2); a = a.parse_args()
    out = ROOT / "shots"; out.mkdir(exist_ok=True)
    with browser() as page:
        for name in a.screens or ALL:
            page.goto("about:blank"); page.goto(f"{URL}?fake#{name}"); page.wait_for_function(f"document.body.dataset.screen === '{name}'"); page.wait_for_timeout(a.wait * 1000)
            if a.type:
                page.fill("#screen input:visible", a.type); page.keyboard.press("Enter"); page.wait_for_timeout(2200)
            for w, h in ((1280, 640), (1440, 900)):
                page.set_viewport_size({"width": w, "height": h}); page.wait_for_timeout(250); file = out / f"{name}{'-small' if w == 1280 else ''}.png"; page.screenshot(path=file); print("saved", file.relative_to(ROOT))
            wide = page.evaluate("document.documentElement.scrollWidth - innerWidth")
            if wide > 0:
                print(f"   {name}: {wide}px too wide, so it scrolls sideways")
        print("Mistakes in the browser:", page.mistakes or "none")
