"""Opens a real browser on a private copy of the game, with the stand-in instead of Sarvam. Used by look.py and play.py.
It uses the Chrome or Edge you already have."""
import os, subprocess, sys, time, urllib.request
from contextlib import contextmanager
from pathlib import Path

ROOT, PORT = Path(__file__).resolve().parent.parent, 8124
URL = f"http://127.0.0.1:{PORT}/"

@contextmanager
def browser(width=1440, height=900):
    from playwright.sync_api import sync_playwright
    server = subprocess.Popen([sys.executable, "-m", "uvicorn", "main:app", "--port", str(PORT), "--log-level", "warning"], cwd=ROOT, env={**os.environ, "SARVAM_API_KEY": "", "SARVAM_BASE": "", "DATABASE_URL": ""})
    try:
        for _ in range(60):
            try:
                urllib.request.urlopen(URL + "api/health", timeout=1); break
            except OSError:
                time.sleep(.25)
        else:
            raise RuntimeError("The game's own server did not start. Is another program using port 8124?")
        with sync_playwright() as p:
            for channel in ("chrome", "msedge", None):    # None is Playwright's own browser: python -m playwright install chromium
                try:
                    b = p.chromium.launch(channel=channel, args=["--autoplay-policy=no-user-gesture-required"]); break
                except Exception as e:
                    problem = e
            else:
                raise problem
            page = b.new_context(viewport={"width": width, "height": height}).new_page()
            page.mistakes = []
            page.on("pageerror", lambda e: page.mistakes.append(str(e)))
            page.on("console", lambda m: page.mistakes.append(m.text) if m.type == "error" else None)
            yield page
            b.close()
    finally:
        server.terminate()
        try:
            server.wait(10)                               # or the next test finds the port still taken, and its server can't start
        except subprocess.TimeoutExpired:
            server.kill(); server.wait()
