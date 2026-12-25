"""Tries every Sarvam call once with your real key, times it, and saves the voices to listen to.   python start.py -m voice.try_it
Do this before anything else. It costs a rupee or two."""
import base64, time
from dotenv import load_dotenv
load_dotenv()
from voice import prompts as P, sarvam

HINDI = ("और ये लगाया छक्का! पन्ना नंबर छब्बीस, और क्या शानदार तरीक़े से पढ़ा गया है! "
         "रुकिए! बल्लेबाज़ मैदान छोड़ना चाहते हैं? फ़ैसला अब थर्ड अंपायर के पास! नॉट आउट! एक पन्ना और!")
VOICES = ["ratan_hi_sports", "simran_hi_social_excited", "ashok_hi_character", "advait_hi_character", "mahesh_hi_documentary", "kavya_hi_conversational"]
READ = "The lamp went out on the third step. Tara put out her hand and felt wood. An eleventh door. On the other side, someone was breathing."
FACTS = dict(name="Saharsh", runs=38, read=READ)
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

def save(voice):
    out.mkdir(exist_ok=True)
    (out / f"{voice}.mp3").write_bytes(base64.b64decode(sarvam.record(HINDI, "hi-IN", voice)))
    return f"saved listen/{voice}.mp3"

def reply(said, lang, job, **more):
    return sarvam.write(P.UMPIRE, lang, manner=P.MANNER["sports"], said=said, job=P.JOB[job], before="", near="", last=READ, example=P.EXAMPLE["umpire" if lang == "hi-IN" else "umpire_en"], **FACTS, **more)

def main():
    global count
    count = 0
    if not sarvam.READY:
        return print("Put your Sarvam key in the .env file first.")
    print("Bulbul, the voices")
    for v in VOICES:
        attempt(v, lambda: save(v), 2)
    print("Saaras, the stump mic. It listens to sentences that Bulbul speaks, so you don't need a microphone")
    clips = {}
    for lang, text in (("hi-IN", "मैं कल पढ़ूँगा, आज मुझे दूसरे प्रोजेक्ट देखने हैं।"), ("ta-IN", "நாளைக்கு படிக்கிறேன்")):
        attempt(f"speak an excuse in {lang}", lambda: clips.update({lang: base64.b64decode(sarvam.record(text, lang, sarvam.LANGS[lang]["sports"]))}) or "ready")
        if lang in clips:
            attempt(f"understand it, lang should be {lang}", lambda: sarvam.hear(clips[lang], "audio/mpeg", ["Tara"]), 2.5)
    attempt("language of typed words, should be hi-IN", lambda: sarvam.language("kal padhunga yaar"))
    print("Prism, the third umpire")
    for said, want in (("kal padhunga, doosre project dekhne hain", "not_out"), ("bahut neend aa rahi hai", "retired_hurt"), ("bas paanch minute hain mere paas", "short_time"),
                       ("yeh kitaab bakwas hai", "wrong_book"), ("papa hospital mein hain", "serious")):
        attempt(f"{said}, should be {want}", lambda: sarvam.umpire(said), 1)
    ideas = ["there was an eleventh door", "nobody was inside the room", "her father's voice came from a tape recorder"]
    attempt("three stumps, should be three high numbers", lambda: sarvam.stumps("gyarahva darwaza tha, andar koi nahi tha, bas tape pe papa ki awaaz thi", ideas), 1)
    attempt("empty talk, should be three low numbers", lambda: sarvam.stumps("it was a very interesting chapter about doors and voices", ideas), 1)
    print("Sarvam 105B, the scriptwriter")
    for box in ("sports", "shayari"):
        attempt(f"live line, {box}", lambda: sarvam.write(P.LINE, "hi-IN", style=P.STYLE[box], example=P.EXAMPLE[box], rhyme=P.RHYME if box == "shayari" else "", page=26, hit="a six", **FACTS), 2)
    if results.get("live line, sports"):
        attempt("that line passes the checks, should be True", lambda: sarvam.is_fine(results["live line, sports"], READ + P.MATCH.format(name="Saharsh", page=26, runs=38) + " The last shot was a six."))
    attempt("the umpire answers in Hindi", lambda: reply("kal padhunga, yaar", "hi-IN", "not_out_1"), 2)
    attempt("the umpire answers in Tamil", lambda: reply("நாளைக்கு படிக்கிறேன்", "ta-IN", "not_out_1"), 2)
    attempt("answers in a fixed shape", lambda: sarvam.as_json("Give the hero's name and what they felt.", READ, {"name": "the name", "felt": "what they felt"}))
    print("Mayura, the twelfth man")
    attempt("meaning", lambda: sarvam.translate("She stopped to trim the lamp.", "hi-IN"), 2)
    print("\nNow play the files in the listen folder, and pick a voice for each job in voice/sarvam.py. If anything says FAILED or SLOW, give this whole output to your Claude.")

if __name__ == "__main__":
    main()
