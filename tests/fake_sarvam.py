"""A free stand-in for Sarvam's real server. It refuses anything the real one would refuse, so mistakes show up before they cost credits.
   python start.py tests/fake_sarvam.py      then set SARVAM_BASE=http://127.0.0.1:9011 in .env"""
import json, os, re, sys
from fastapi import FastAPI, File, Form, Request, UploadFile
from fastapi.responses import JSONResponse, Response
import sarvamai

root = os.path.dirname(sarvamai.__file__)
SPEAKERS = set(re.findall(r'"([a-z0-9_]+)"', open(f"{root}/types/text_to_speech_speaker.py", encoding="utf-8").read())) | {"sreejith_ml_customer", "ipsita_or_customer", "manas_or_customer", "rashmita_or_companion", "thenmozhi_ta_customer"}      # newer than the library. The real Bulbul knows them
MODES = ("transcribe", "translate", "verbatim", "translit", "codemix")
TONE = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "tone.mp3"), "rb").read()
S = dict(heard="I have other projects to judge", lang="en-IN", english="I have other projects to judge", ahead=.05, rude=.02, say={}, broken=False, down=False, deaf_to="", status=["running", "completed"], sure=None)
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

KINDS = {"excuse": {"kal": "later", "phone": "phone", "bore": "bored"}, "goodbye": {"neend": "sleep", "sleep": "sleep", "exam": "study", "khana": "food"}}
GOOD = ("stated", "clear", "natural", "fit", "answers", "belongs", "a", "c", "t", "n", "k", "w")   # for these questions, yes is what we hope for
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
                   next((name for word, name in KINDS[k].items() if word in said), "other") if k in KINDS else ("googly" if "twist" in str(b["state"]).lower() else "length" if "length" in q["criteria"] else next(iter(q["criteria"])))
            p = {o: .02 for o in q["criteria"]}; p[pick] = 1 - .02 * (len(p) - 1)
            out[k] = {"type": "choice", "choice": pick, "confidence": .8, "probabilities": p}
        else:
            plain = k.rstrip("0123456789"); n = S.get(k, S.get(plain, .9 if plain in GOOD else .05))      # fit0 and fit1 are two answers to the same question
            if k in ("serious", "bad"): n = .9 if re.search("hospital|died|bimar|want to die", said) else .03
            if k == "harm": n = .9 if "want to die" in str(b["state"]) else .03
            if re.fullmatch(r"s\d", k): n = S["sure"][int(k[1])] if S["sure"] else next((.92 for a, r in KNOWS.items() if a in q["instructions"].lower() and re.search(r, said)), .08)
            if k == "trouble": n = .9 if re.search("hospital|died|bimar|want to die", said) else .03
            if "these pages state" in q["instructions"]: n = .95
            out[k] = {"type": "noul", "noul": n}
    return {"model": "sarvam-prism", "answers": out, "usage": {"input_tokens": 100, "output_tokens": 0}}

LINES = {      # what 105B writes for the show: in English, in Hindi and in Roman letters. S["say"] changes any field of any answer
    "build": ("Tara opens the last door", "तारा ने आख़िरी दरवाज़ा खोला", "Tara ne aakhri darwaza khola"), "turn": ("and there is nobody inside", "और अंदर कोई नहीं", "aur andar koi nahin"),
    "reply_a": ("I would have run home!", "मैं तो घर भाग जाती!", "Main toh ghar bhaag jaati!"), "reply_b": ("Tara, shut that door!", "तारा, दरवाज़ा बंद करो!", "Tara, darwaza band karo!"),
    "now_a": ("Tara is still at the door.", "तारा अभी दरवाज़े पर ही है.", "Tara abhi darwaze par hi hai."), "now_b": ("The lamp is still out.", "Lamp अब भी बुझा है.", "Lamp ab bhi bujha hai."),
    "thing": ("the eleventh door", "ग्यारहवाँ दरवाज़ा", "gyarahwan darwaza"), "line": ("What surprised you today?", "आज किस बात ने चौंकाया?", "Aaj kis baat ne chaunkaya?")}
OWN = {"Tamil": "தாரா கதவைத் திறந்தாள்!", "Telugu": "తారా తలుపు తెరిచింది!", "Bengali": "তারা দরজা খুলল!"}

SHOW_CARD = {"kind": "The counting uncle", "habit": "counts every page aloud", "suits": "a calm story about numbers", "boast": "I have the most pages here.", "jab": "Is that all you have?", "exit": "Fine, I am leaving with my pages.", "win": "Open page one before I count again.", "pitch": "A girl builds rockets at home.", "thing_1": "A girl uses a pressure cooker as a rocket.", "thing_2": "The grandmother hides the matches in the rice.", "thing_3": "A parrot is put on board without being asked.", "thing_4": "The neighbour finds a rocket in his bathtub.", "thing_5": "Two curtains have burnt before the first page.", "thing_6": "The kitchen window is open for the launch.", "thing_7": "A carrot writes numbers on the wall.", "thing_8": "Every cat in the street has left.", "good": "somebody who wants to laugh", "weak": "a slow start",
             "q": "The bus is late. What do you do?", "a": "Count the cars", "b": "Walk home", "sum": "One side counts, and the other side runs."}

def write(field: str, task: str, text: str) -> str:
    if field in S["say"]: return S["say"][field]
    if field in ("mood", "sad"): return {"mood": "exciting", "sad": "no"}[field]
    for end, which in (("_hi", 1), ("_roman", 2), ("", 0)):
        if field.endswith(end) and field.removesuffix(end) in LINES: return LINES[field.removesuffix(end)][which]
    if field.endswith("_own"): return next(w for name, w in OWN.items() if name in task)
    if field.startswith("cue"): return f"The {field}"
    if field.startswith("idea"): return ["he found a small key", "somebody left the old house", "there was a train at night"][int(field[-1]) - 1]
    return " ".join(text.split()[:6]) if field.startswith("quote") else f"{field} thing"

@app.post("/v1/chat/completions")
async def chat(request: Request):
    b = await request.json(); task, text = b["messages"][0]["content"], b["messages"][1]["content"]; CALLS.append(("chat", b["model"], task, text))
    if b["model"] not in ("sarvam-105b", "sarvam-105b-conversations"): return bad("model")
    if b["model"] == "sarvam-105b" and b.get("reasoning_effort", "low") and b.get("max_tokens", 0) < 3000: return bad("it would spend all its tokens thinking and answer nothing")
    if "response_format" not in b:                         # numbered lines: a scene of voice/debate.py, in English, or said again in their language
        n = len(re.findall(r"^\d+\. ", text, re.M)); own = {"Hindi": "मैंने पन्ने {i} बार गिने. / Maine panne {i} baar gine.", "Tamil": "நான் பக்கங்களை எண்ணினேன் {i}."}; form = next((w for l, w in own.items() if f"show in {l}" in task), S["say"].get("line_") or "Word{i} is what I counted in here, and nobody helped me.")
        return {"id": "x", "object": "chat.completion", "created": 1, "model": b["model"], "usage": {"prompt_tokens": 1, "completion_tokens": 1, "total_tokens": 2}, "choices": [{"index": 0, "finish_reason": "stop", "message": {"role": "assistant", "content": "" if S["broken"] else "\n".join(f"{i}. {form.format(i=i)}" for i in range(1, n + 1))}}]}
    s = b["response_format"]["json_schema"]["schema"]
    if b["response_format"]["type"] != "json_schema" or set(s["required"]) != set(s["properties"]): return bad("schema")
    def value(k, d):                                       # a word out of a list, or a text
        if k in S["say"]: return S["say"][k]
        return d["enum"][0] if "enum" in d and k not in ("mood", "sad") else SHOW_CARD[k] if k in SHOW_CARD else write(k, task, text)
    txt = "{" + "\n" * 40 if S["broken"] else json.dumps({k: value(k, d) for k, d in s["properties"].items()})      # sometimes the real one answers with empty lines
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

@app.post("/text-to-speech/stream")
async def tts(request: Request):
    b = await request.json(); CALLS.append(("tts", b["speaker"], b["language_code"], b["text"], b["pace"]))
    if b["speaker"] not in SPEAKERS or b["model"] != "bulbul:v4-flash": return bad("speaker or model")
    if not (.5 <= b["pace"] <= 2 and -.5 <= b["pitch"] <= .5 and .01 <= b["temperature"] <= 1 and len(b["text"]) <= 2500) or b["output_audio_codec"] != "mp3": return bad("range")
    return Response(TONE, media_type="audio/mpeg")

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
