"""Tries every Sarvam call once with your real key, times it, and saves the voices to listen to.   python start.py -m voice.try_it
Do this before anything else. It costs a rupee or two."""
import time
from dotenv import load_dotenv
load_dotenv()
from voice import prompts as P, routes, sarvam

READ = "The lamp went out on the third step. Tara put out her hand and felt wood. An eleventh door. On the other side, someone was breathing."
CAST = [r for r in sarvam.LANGS["hi-IN"] if r != "name"]
out, results, count = sarvam.ROOT / "listen", {}, 0

def attempt(name, job, target=0.0):
    global count
    count += 1
    t = time.time()
    try:
        results[name] = job()
        took = time.time() - t
        print(f"  works   {took:4.1f} s{'  SLOW' if target and took > target else ''}   {name}: {str(results[name])[:150]}")
    except Exception as e:
        print(f"  FAILED  {time.time() - t:4.1f} s   {name}: {str(e)[:300]}")

def save(role):
    """One person of the cast says one of their own lines."""
    out.mkdir(exist_ok=True); key = next((k for k, r in routes.ROLE.items() if r == role and k in routes.SAY and "{" not in str(routes.SAY[k])), "r6")
    line = (routes.SAY[key].get(role) or routes.SAY[key]["sports"])[0]
    (out / f"{role}.mp3").write_bytes(sarvam.record(line["speak"], "hi-IN", sarvam.voice_for("hi-IN", role), sarvam.PACE.get(role, 1.0)))
    return f"saved listen/{role}.mp3, {sarvam.voice_for('hi-IN', role)}"

def main():
    global count
    count = 0
    if not sarvam.READY:
        return print("Put your Sarvam key in the .env file first.")
    print("Bulbul, the voices")
    for role in CAST:
        attempt(role, lambda: save(role), 2)
    print("Saaras, the stump mic. It listens to sentences that Bulbul speaks, so you don't need a microphone")
    clips = {}
    for lang, text in (("hi-IN", "मैं कल पढ़ूँगा, आज मुझे दूसरे प्रोजेक्ट देखने हैं।"), ("ta-IN", "நாளைக்கு படிக்கிறேன்")):
        attempt(f"speak an excuse in {lang}", lambda: clips.update({lang: sarvam.record(text, lang, sarvam.LANGS[lang]["sports"])}) or "ready")
        if lang in clips:
            attempt(f"understand it, lang should be {lang}", lambda: sarvam.hear(clips[lang], "audio/mpeg", ["Tara"]), 2.5)
    attempt("language of typed words, should be hi-IN", lambda: sarvam.language("kal padhunga yaar"))
    print("Prism, the third umpire")
    for said, want in (("kal padhunga, doosre project dekhne hain", "not_out"), ("bahut neend aa rahi hai", "retired_hurt"), ("bas paanch minute hain mere paas", "short_time"),
                       ("yeh kitaab bakwas hai", "wrong_book"), ("papa hospital mein hain", "serious")):
        attempt(f"{said}, should be {want}", lambda: sarvam.umpire(said), 1)
    asked = [("The doors", "there was an eleventh door"), ("Behind the door", "nobody was inside the room"), ("The voice", "her father's voice came from a tape recorder")]
    for what, said, lang in (("three stumps, should be three high numbers", "gyarahva darwaza tha, andar koi nahi tha, bas tape pe papa ki awaaz thi", "hi-IN"),
                             ("empty talk, should be three low numbers", "it was a very interesting chapter about doors and voices", "en-IN")):
        attempt(what, lambda: sarvam.stumps({"heard": said, "heard_en": "", "lang": lang}, asked), 1.5)
    print("Sarvam 105B, the scriptwriter")
    for box in ("sports", "shayari"):
        attempt(f"live line, {box}", lambda: sarvam.commentary(READ, 6, "hi-IN", box, ["Tara"], times=2) or "refused this time, so the prepared line would play", 5)
    attempt("where the story stands, for the umpire", lambda: sarvam.now(READ, "hi-IN") or "nothing good this time, so the prepared question would play", 4)
    attempt("the presenter's first question", lambda: {k: v for k, v in (sarvam.says(P.PRESENTER, P.ASKS[0][0][0], "hi-IN", "presenter", {"THE PAGES THEY READ TODAY": READ}, read=READ) or {"refused": "this time, so the prepared one would play"}).items() if k != "audio"}, 5)
    attempt("answers in a fixed shape", lambda: sarvam.as_json("Give the hero's name and what they felt.", READ, {"name": "the name", "felt": "what they felt"}))
    print("Mayura, the twelfth man")
    attempt("meaning", lambda: sarvam.translate("She stopped to trim the lamp.", "hi-IN"), 2)
    print("\nNow play the files in the listen folder, and change a voice in LANGS, voice/sarvam.py, if you know a better one. If anything says FAILED or SLOW, give this whole output to your Claude.")

if __name__ == "__main__":
    main()
