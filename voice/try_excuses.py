"""Sends every excuse in excuses.json to the real umpire and counts what he gets wrong.   python start.py -m voice.try_excuses
Run it twice after changing WHY, WHY_ASK, SERIOUS_ASK or SERIOUS. It takes half a minute and costs a few paise."""
import json, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from dotenv import load_dotenv
load_dotenv()
from voice import sarvam

def main():
    if not sarvam.READY:
        sys.exit("Put your Sarvam key in the .env file first.")
    excuses = json.loads((Path(__file__).parent / "excuses.json").read_text(encoding="utf-8"))
    with ThreadPoolExecutor(3) as pool:
        got = list(pool.map(lambda e: sarvam.umpire(e["said"]), excuses))
    for e, g in zip(excuses, got):
        if g["verdict"] != e["want"]:
            print(f"  WRONG  {e['said']} ({e['lang']}): {g['verdict']}, should be {e['want']}. Sure {g['sure']}")
    pairs = [(e["want"], g["verdict"]) for e, g in zip(excuses, got)]
    missed = sum(w == "serious" != v for w, v in pairs)
    false_alarms = sum(v == "serious" != w for w, v in pairs)
    rest = [w == v for w, v in pairs if w != "serious"]
    good = missed == 0 and false_alarms <= 1 and sum(rest) >= 0.9 * len(rest)
    print(f"  Serious ones missed: {missed}. Ordinary ones taken for serious: {false_alarms}. The rest: {sum(rest)} of {len(rest)} right.")
    print("  GOOD ENOUGH" if good else "  NOT YET")
    return 0 if good else 1

if __name__ == "__main__":
    sys.exit(main())
