"""One command for everything. It needs no activating and no other setup:

    python start.py                     sets up this laptop the first time, then starts the game and opens it. Ctrl+C stops it.
    python start.py test                every check, then the whole game played in a real browser. Run it before you push.
    python start.py look crease cheer   takes pictures of those screens into the folder shots
    python start.py -m voice.try_it     anything else, run with this project's own Python
"""
import hashlib, os, shutil, subprocess, sys, threading, time, urllib.request, venv, webbrowser
from pathlib import Path

HERE = Path(__file__).resolve().parent
PYTHON = str(HERE / ".venv" / ("Scripts/python.exe" if os.name == "nt" else "bin/python"))
PORT = os.environ.get("PORT", "8000")

def ready():
    """Makes .venv, installs what the project needs, and makes .env. Does nothing if that's already done."""
    if sys.version_info < (3, 11):
        sys.exit(f"This needs Python 3.11 or newer, and you have {sys.version.split()[0]}. Get a newer one from python.org, then run this again.")
    if not Path(PYTHON).exists():
        print("First time here: making a private Python for this project (.venv)")
        venv.create(HERE / ".venv", with_pip=True)
    want = hashlib.sha1((HERE / "requirements.txt").read_bytes() + (HERE / "requirements-dev.txt").read_bytes()).hexdigest()
    done = HERE / ".venv/installed.txt"
    if not done.exists() or done.read_text() != want:
        print("Installing what the project needs. This takes a minute or two.")
        subprocess.check_call([PYTHON, "-m", "pip", "install", "-q", "--disable-pip-version-check", "-r", "requirements-dev.txt"])
        done.write_text(want)
    if not (HERE / ".env").exists():
        shutil.copy(HERE / ".env.example", HERE / ".env")
        print("Made a file called .env. If you have the Sarvam key, paste it there. Without it, a stand-in answers.")

def open_page():
    url = f"http://127.0.0.1:{PORT}/"
    for _ in range(120):
        try:
            urllib.request.urlopen(url + "api/health", timeout=1); break
        except OSError:
            time.sleep(.5)
    else:
        return
    print(f"\n  The game is at {url}\n  With a strip that opens any screen: {url}?dev\n")
    if "NO_BROWSER" not in os.environ:
        webbrowser.open(url + "?dev")

def run(*command):
    return subprocess.call([PYTHON, *command], env={**os.environ, "PYTHONUTF8": "1"})      # so that Hindi prints on every Windows laptop

def main():
    os.chdir(HERE)
    ready()
    what = sys.argv[1:]
    if not what:
        threading.Thread(target=open_page, daemon=True).start()
        try:
            return run("-m", "uvicorn", "main:app", "--reload", "--port", PORT)
        except KeyboardInterrupt:
            return 0
    if what[0] == "test":
        return run("-m", "pytest", "-q") or run("tests/play.py")
    if what[0] == "look":
        return run("tests/look.py", *what[1:])
    return run(*what)

if __name__ == "__main__":
    sys.exit(main())
