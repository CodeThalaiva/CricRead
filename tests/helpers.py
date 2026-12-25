"""Starts the free stand-in for Sarvam once, for every test."""
import json, os, sys, threading, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path[:0] = [str(ROOT), str(ROOT / "tests")]
os.environ.update(SARVAM_API_KEY="test", SARVAM_BASE="http://127.0.0.1:9012")

import uvicorn
import fake_sarvam as fake
from fastapi.testclient import TestClient
import main

threading.Thread(target=uvicorn.Server(uvicorn.Config(fake.app, port=9012, log_level="error")).run, daemon=True).start()
time.sleep(1.2)
web = TestClient(main.app)
quiet = TestClient(main.app, raise_server_exceptions=False)
AUDIO = {"audio": ("blob", b"0" * 4000, "audio/webm;codecs=opus")}
book = lambda name: json.loads((ROOT / "shared/books" / f"{name}.json").read_text(encoding="utf-8"))
calls = lambda kind: [c for c in fake.CALLS if c[0] == kind]

def send(path, files=None, client=web, headers=None, **data):
    return client.post("/api/" + path, data={"data": json.dumps(data)}, files=files, headers=headers)
