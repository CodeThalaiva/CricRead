"""A free stand-in for Sarvam's real server. It refuses anything the real one would refuse, so mistakes show up before they cost credits.
   python start.py tests/fake_sarvam.py      then set SARVAM_BASE=http://127.0.0.1:9011 in .env"""
import base64, json, os, re, sys
from fastapi import FastAPI, File, Form, Request, UploadFile
from fastapi.responses import JSONResponse
import sarvamai

root = os.path.dirname(sarvamai.__file__)
SPEAKERS = set(re.findall(r'"([a-z0-9_]+)"', open(f"{root}/types/text_to_speech_speaker.py", encoding="utf-8").read())) | {"sreejith_ml_customer", "ipsita_or_customer"}
MODES = ("transcribe", "translate", "verbatim", "translit", "codemix")
TONE = base64.b64encode(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "tone.mp3"), "rb").read()).decode()
S = dict(heard="I have other projects to judge", lang="en-IN", english="I have other projects to judge", ahead=.05, rude=.02, line=None, down=False, deaf_to="", status=["running", "completed"], sure=None)
CALLS = []
app = FastAPI()
bad = lambda m, code=400: JSONResponse({"error": {"message": m}}, status_code=code)

@app.middleware("http")
async def outage(request: Request, call_next):
    return bad("down", 500) if S["down"] and not request.url.path.startswith("/_") else await call_next(request)

@app.post("/speech-to-text")
async def stt(file: UploadFile = File(...), model: str = Form(...), mode: str = Form(...), language_code: str = Form("unknown"), keyterms: str = Form("[]")):
    CALLS.append(("stt", file.content_type, mode, keyterms))
    if model != "saaras:v4" or mode not in MODES: return bad("model or mode")
    if ";" in (file.content_type or ""): return bad("codec in the content type")
    if S["deaf_to"] == mode: return bad("this mode is down", 500)
    said = {"translate": S["english"], "translit": f"[roman] {S['heard']}"}.get(mode, S["heard"])
    return {"request_id": "1", "transcript": said, "language_code": S["lang"], "language_probability": .95}

KNOWS = {"eleventh door": r"eleven|gyarah", "nobody was inside": r"nobody|no one|koi nahi|empty|khali", "tape": r"tape|record|papa|baba|father", "tuesday": r"tuesday|mangal|twelve|barah"}
@app.post("/v2/systemone")
async def prism(request: Request):
    b = await request.json(); CALLS.append(("prism", b["state"], b["questions"])); out = {}
    if b["model"] != "sarvam-prism" or set(b) - {"model", "state", "questions"}: return bad("unknown key", 422)
    said = str(b["state"].get("reader_said", "") if isinstance(b["state"], dict) else b["state"]).lower()
    for k, q in b["questions"].items():
        if set(q) - {"type", "instructions", "criteria"}: return bad("unknown key", 422)
        if q["type"] == "choice":
            pick = ("wrong_book" if re.search("hate|bakwas", said) else "short_time" if re.search("minute", said) else "real" if re.search("neend|sleep|exam|tired", said) else "weak") if k == "why" else \
                   ("googly" if "twist" in str(b["state"]).lower() else "length")
            p = {o: .02 for o in q["criteria"]}; p[pick] = 1 - .02 * (len(p) - 1)
            out[k] = {"type": "choice", "choice": pick, "confidence": .8, "probabilities": p}
        else:
            n = S.get(k, .05)
            if k == "serious": n = .9 if re.search("hospital|died|bimar", said) else .03
            if re.fullmatch(r"s\d", k): n = S["sure"][int(k[1])] if S["sure"] else next((.92 for a, r in KNOWS.items() if a in q["instructions"].lower() and re.search(r, said)), .08)
            if k == "trouble": n = .9 if re.search("hospital|died|bimar", said) else .03
            if "these pages state" in q["instructions"]: n = .95
            out[k] = {"type": "noul", "noul": n}
    return {"model": "sarvam-prism", "answers": out, "usage": {"input_tokens": 100, "output_tokens": 0}}

@app.post("/v1/chat/completions")
async def chat(request: Request):
    b = await request.json(); CALLS.append(("chat", b["model"], b["messages"][0]["content"], b["messages"][1]["content"]))
    if b["model"] not in ("sarvam-105b", "sarvam-105b-conversations"): return bad("model")
    if b["model"] == "sarvam-105b" and b.get("reasoning_effort", "low") and b.get("max_tokens", 0) < 3000: return bad("it would spend all its tokens thinking and answer nothing")
    txt = S["line"] or "SPEAK: और ये लगाया चौका! क्या पन्ना था!\nSHOW: Aur yeh lagaya chauka! Kya panna tha!\nEN: That's four! What a page!"
    rf = b.get("response_format")
    if rf:
        s = rf["json_schema"]["schema"]
        if rf["type"] != "json_schema" or set(s["required"]) != set(s["properties"]): return bad("schema")
        txt = json.dumps({k: f"The {k}" if k.startswith("cue") else ["he found a small key", "somebody left the old house", "there was a train at night"][int(k[-1]) - 1] if k.startswith("idea") else " ".join(b["messages"][1]["content"].split()[:6]) if k.startswith("quote") else f"{k} thing" for k in s["properties"]})
    return {"id": "x", "object": "chat.completion", "created": 1, "model": b["model"], "usage": {"prompt_tokens": 1, "completion_tokens": 1, "total_tokens": 2},
            "choices": [{"index": 0, "finish_reason": "stop", "message": {"role": "assistant", "content": txt}}]}

@app.post("/text-lid")
async def lid(request: Request):
    t = (await request.json())["input"]; CALLS.append(("lid", t))
    script = next((c for c, a, z in (("ta-IN", 0xB80, 0xBFF), ("hi-IN", 0x900, 0x97F), ("te-IN", 0xC00, 0xC7F), ("bn-IN", 0x980, 0x9FF)) if any(a <= ord(ch) <= z for ch in t)), None)
    return {"request_id": "1", "language_code": script or ("hi-IN" if re.search(r"\b(hai|kal|nahi|raha|rahi|yaar)\b", t.lower()) else "en-IN"), "script_code": "Latn"}

@app.post("/translate")
async def translate(request: Request):
    b = await request.json(); CALLS.append(("translate", b["target_language_code"], b["input"]))
    if b["model"] != "mayura:v1" or len(b["input"]) > 1000 or b["mode"] not in ("formal", "modern-colloquial", "classic-colloquial", "code-mixed"): return bad("translate")
    return {"request_id": "1", "translated_text": f"[{b['target_language_code']}] {b['input']}", "source_language_code": "en-IN"}

@app.post("/text-to-speech")
async def tts(request: Request):
    b = await request.json(); CALLS.append(("tts", b["speaker"], b["language_code"], b["text"]))
    if b["speaker"] not in SPEAKERS or b["model"] != "bulbul:v4-flash": return bad("speaker or model")
    if not (.5 <= b["pace"] <= 2 and .01 <= b["temperature"] <= 1 and len(b["text"]) <= 2500): return bad("range")
    return {"request_id": "1", "audios": [TONE]}

@app.post("/doc-ai/v1/job/parse")
async def parse(request: Request):
    f = await request.form(); CALLS.append(("parse", f.get("language"), f.get("output_format")))
    if "language_code" in f or f.get("output_format") != "md" or f.get("model", "sarvam-vision-v1") != "sarvam-vision-v1": return bad("parse")
    S["left"] = list(S["status"]); return {"job_id": "j1", "status": "pending", "run_id": "r"}
@app.get("/doc-ai/v1/job/j1/status")
def status():
    return {"job_id": "j1", "status": S["left"].pop(0) if len(S["left"]) > 1 else S["left"][0], "usage": {}, "created_at": "", "updated_at": ""}
@app.get("/doc-ai/v1/job/j1/results")
def results():
    bl = lambda n, t: {"block_id": str(n), "text": t, "layout_tag": "paragraph", "reading_order": n}
    return {"type": "digitise", "job_id": "j1", "status": "completed", "usage": {}, "documents": [{"filename": "a", "pages": [{"page_num": 1, "blocks": [bl(2, "Second."), bl(1, "First.")]}, {"page_num": 2, "blocks": [bl(1, "Third.")]}]}]}

if __name__ == "__main__":
    import uvicorn
    print("Stand-in Sarvam on http://127.0.0.1:9011", file=sys.stderr); uvicorn.run(app, port=9011, log_level="warning")
