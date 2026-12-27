"""Does the real judge decide like a fair person?   python start.py -m voice.try_memories
memories.json has what readers say, and what a fair person thinks of each stump: 1 remembered, 0 not, null arguable. "band-haveli 30" is the ball on page 30.
Run it after changing STUMP_ASK, SAFE or CLOSE. Real voice notes from friends stay out of the repo."""
import json, sys
from concurrent.futures import ThreadPoolExecutor
from dotenv import load_dotenv
load_dotenv()
from voice import sarvam

def asked(ball: str) -> list[tuple[str, str]]:
    book, _, page = ball.partition(" ")
    pages = json.loads((sarvam.ROOT / f"shared/books/{book}.json").read_text(encoding="utf-8"))["pages"]
    return next([(s["cue"], s["idea"]) for s in p["stumps"]] for p in pages if p.get("stumps") and page in ("", str(p["page"])))

def main():
    if not sarvam.READY:
        sys.exit("Put your Sarvam key in the .env file first.")
    memories = json.loads((sarvam.ROOT / "voice/memories.json").read_text(encoding="utf-8"))
    jobs = [(asked(ball), m) for ball in memories for m in memories[ball]]
    with ThreadPoolExecutor(3) as pool:
        got = list(pool.map(lambda j: sarvam.stumps({"heard": j[1]["said"], "heard_en": "", "lang": j[1].get("lang", "en-IN")}, j[0]), jobs))
    lost = kept = cheated = lucky = 0
    for (_, m), sure in zip(jobs, got):
        want, stands = m["want"], [c != "gone" for c in sarvam.calls(sure)]
        lost, kept = lost + sum(w == 1 and not s for w, s in zip(want, stands)), kept + sum(w == 0 and s for w, s in zip(want, stands))
        fair, out = want.count(1) < 2, sum(stands) < 2    # two gone is out
        if None not in want and out != fair:
            cheated, lucky = cheated + out, lucky + fair
            print(f"  LOOK  {'given out' if out else 'let off'}: {m['said']}: sure {sure}, fair is {want}")
    right, wrong = sum(m["want"].count(1) for _, m in jobs), sum(m["want"].count(0) for _, m in jobs)
    print(f"  {len(jobs)} answers. Remembered, but given out: {cheated}. Didn't remember, but let off: {lucky}.\n  Single stumps: {lost} of {right} right ones lost, {kept} of {wrong} wrong ones kept.")
    return 0 if cheated <= 1 and lucky == 0 else 1

if __name__ == "__main__":
    sys.exit(main())
