"""Shows how sure the real judge is of each stump, next to what a fair person decided in memories.json.   python start.py -m voice.try_memories
Run it after changing STUMP_ASK, SAFE or CLOSE. Real voice notes from friends stay out of the repo."""
import json, sys
from concurrent.futures import ThreadPoolExecutor
from dotenv import load_dotenv
load_dotenv()
from voice import sarvam

def main():
    if not sarvam.READY:
        sys.exit("Put your Sarvam key in the .env file first.")
    memories = json.loads((sarvam.ROOT / "voice/memories.json").read_text(encoding="utf-8"))
    ideas = {b: [s["idea"] for p in json.loads((sarvam.ROOT / f"shared/books/{b}.json").read_text(encoding="utf-8"))["pages"] for s in p.get("stumps", [])] for b in memories}
    jobs = [(b, m) for b in memories for m in memories[b]]
    with ThreadPoolExecutor(3) as pool:
        got = list(pool.map(lambda j: sarvam.stumps(j[1]["said"], ideas[j[0]]), jobs))
    unfair = lucky = 0
    for (_, m), sure in zip(jobs, got):
        stands = [p >= sarvam.SAFE for p in sure]
        cheated, passed = sum(w and not s for w, s in zip(m["want"], stands)), sum(s and not w for w, s in zip(m["want"], stands))
        unfair, lucky = unfair + cheated, lucky + passed
        if cheated or passed:
            print(f"  LOOK  {m['said']}: sure {sure}, fair is {m['want']}")
    print(f"  Right answers refused: {unfair}. Wrong answers let through: {lucky}.")
    return 0 if unfair <= 2 and lucky == 0 else 1

if __name__ == "__main__":
    sys.exit(main())
