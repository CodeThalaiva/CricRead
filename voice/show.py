"""SELECTION DAY: the reader talks about what they feel like reading, and the books argue about who is the right one. OWNER: person 1.
Nothing here knows any book by name. Whatever is on the shelf comes in from the app: ours, and the ones they added themselves. For each one Sarvam reads the first pages and finds out who it is: a character, a voice, a cartoon made of
parts, and its own true moments, told like gossip. So the hundredth book argues as well as the first.
  rank()   which books suit the wish          cast()   who a book is, its card       leave()  who goes home after an answer
  talk()   the Book Specialist                voice/debate.py writes the argument
Without a key, or when Sarvam fails, the lines on the cards are the show, so it never stops halfway."""
import hashlib, hmac, json, logging, random, re, threading, time, uuid
from collections import OrderedDict
from concurrent.futures import FIRST_COMPLETED, Future, wait
from pathlib import Path
from voice import sarvam

log = logging.getLogger("voice")
FILE = Path(__file__).parent / "cast.json"                # cards of the books on our own shelf, made once by this same engine:  python start.py -m voice.show
KEPT = json.loads(FILE.read_text(encoding="utf-8")) if FILE.exists() else {}

# ---------- the cartoon ----------
# The parts that app/core/cartoon.js can draw. 105B picks the ones that suit the book. A part needs a drawing there with the same name
LOOK = {
    "colour": ["red", "crimson", "orange", "yellow", "cream", "white", "mint", "green", "forest", "blue", "navy", "purple", "pink", "brown", "black"],
    "eyes": ["wide", "sleepy", "sly", "angry", "happy", "spooky", "glasses", "monocle", "lashes", "starry"],
    "mouth": ["smile", "grin", "frown", "fangs", "smirk", "shout", "tongue"],
    "head": ["nothing", "curly_hair", "long_hair", "bun", "detective_hat", "crown", "turban", "white_cap", "horns", "wizard_hat", "helmet", "cap", "flowers", "top_hat", "halo", "antenna", "headphones", "graduation_cap", "chef_hat", "pirate_hat", "cat_ears"],
    "extra": ["nothing", "moustache", "beard", "tears", "blush", "bindi", "cobweb", "scar", "freckles", "bow_tie", "scarf", "cow_bell", "cape"],
    "holds": ["nothing", "magnifier", "sword", "key", "kite", "coin", "ladle", "lantern", "letter", "umbrella", "flower", "phone", "map", "rocket", "ball", "bat", "guitar", "broom", "wand", "camera", "tea", "potion", "exam_paper", "clock", "feather", "mirror", "trophy", "laptop", "heart", "skull", "fish", "flag", "suitcase"],
}

def looks(seed: str) -> dict:
    """A face for a book that nobody has read yet. The same book always gets the same one."""
    go = random.Random(seed)
    return {k: go.choice([v for v in all if v not in ("nothing", "spooky", "fangs", "skull")]) for k, all in LOOK.items()}

# ---------- voices ----------
# Every book on the stage gets its own voice. Hindi and English have many, and these are the ones whose melody moves most, measured on one line of an argument. The other nine languages: voice/hosts.json
VOICES = {
    "hi-IN": {"man": ["ratan_hi_customer_expressive", "rehan_hi_social", "mohit_hi_conversational", "vaibhav_hi_social", "mukul_hi_suspense", "shubh_hi_stories_dramatic"],
              "woman": ["suhani_hi_social", "ritu_hi_social_lively", "roopa_hi_market", "shalini_hi_social", "simran_hi_social_energetic"], "girl": ["kavya_hi_conversational", "ritu_hi_kids"], "boy": ["advait_hi_character", "manan_hi_conversational"]},
    "en-IN": {"man": ["sunny_en_social", "sarang_en_narration", "nachiket_en_ads", "shubh_en_ads", "ashwin_en_sports_energetic"],
              "woman": ["ishita_en_social", "ritu_en_reels", "roopa_en_conversational", "sanchita_en_social"], "girl": ["nupur_en_kids", "ritu_en_reels"], "boy": ["nupur_en_kids", "sunny_en_social"]},
}
SPECIALIST = {"hi-IN": "ritu_hi_reels", "en-IN": "aditi_en_stories"}      # the Book Specialist, who is also the host. In the other languages it is a voice from there: voice/hosts.json
specialist = lambda lang: SPECIALIST.get(lang) or sarvam.HOSTS[lang]["host"]
def voices(cards: list[dict], lang: str) -> dict:
    """{id: voice}. Everybody on the stage sounds different, as far as there are voices, and a book keeps its voice for the whole show."""
    out, used = {}, set()
    for c in sorted(cards, key=lambda c: c["id"]):
        if lang in VOICES:
            pool = VOICES[lang][c["voice"]]; at = int(hashlib.sha1(c["id"].encode()).hexdigest(), 16) % len(pool); turn = pool[at:] + pool[:at]
            out[c["id"]] = next((v for v in turn if v not in used), turn[0]); used.add(out[c["id"]])
        elif lang in sarvam.HOSTS:                        # first the voices from there, then the neighbours. Nobody has the host's voice, or that of another book
            n = int(hashlib.sha1(c["id"].encode()).hexdigest(), 16); turn = [v for pool in sarvam.HOSTS[lang]["voices"][c["voice"]] if pool for v in pool[n % len(pool):] + pool[:n % len(pool)]]; person = lambda v: v.split("_")[0]
            out[c["id"]] = next((v for v in turn if person(v) not in used | {person(specialist(lang))}), turn[0]); used.add(person(out[c["id"]]))
        else:
            out[c["id"]] = "friend" if c["voice"] in ("woman", "girl") else random.Random(c["id"]).choice(["sports", "umpire"])
    return out

# ---------- who a book is ----------
CAST = """You cast books as cartoon characters for a very funny comedy show, where books argue about who gets read. Read the pages and decide who THIS book would be if it could walk and talk.
kind: a type of person that everybody in India has met at home, in the hostel, at the office or on a train. "The" and 1 to 3 more words. Never the title, never a person from the story.
habit: the one thing they always do, that can be a joke again and again. It comes from this book. At most 12 words, starting with a verb.
suits: honest, and no joke, because readers are matched with it: the mood and the kind of story.
The sad things in a book are not for this show: no death, illness, hunger, poverty or beating, not in the habit and not in the facts. Take what is warm, odd or silly in it. Nothing about religion, caste, community or body shape.

Three books that don't exist, and good answers:
A cookbook: kind "The feeding auntie", habit "tells everybody they look thin and offers them page nine", suits "a warm, easy book about food and family", woman
A maths textbook: kind "The marks uncle", habit "asks for your marks and is never happy with them", suits "somebody who wants to study, not a story", man
A murder story in a hotel: kind "The suspicious neighbour", habit "watches everybody and writes down when they come home", suits "a tense murder mystery with many suspects", woman"""
CARD = {"kind": "The ..., at most 4 words", "habit": "at most 12 words, starting with a verb", "suits": "the mood and the kind of story, honestly, at most 12 words"}
LINES = """You write for a very funny comedy show where books can talk. Here is one book. Write four lines that it SAYS, in its own words, as "I", to the other books or to the reader. Out loud, short, cheeky, in the plain English that people speak in India. At most 13 words each. Its habit must be heard in them. Nothing about death, illness, hunger or religion.
boast: why I am the best one here. jab: I tease some other book, whoever it is. exit: I have just been thrown out, and I sulk. win: I was chosen, and I show off.
It is funny because they are so serious about something small, and because they are exact. Never describe anybody, never "he" or "she", no advertising, no poetry.

The feeding auntie, a cookbook. boast "Forty ways to cook a potato. How many do YOU know?" jab "You look thin. Is that all the pages you got?" exit "Fine, I'm going. The rice is burning because of you." win "I knew it. Wash your hands and open page nine."
The marks uncle, a maths textbook. boast "I have fifty sums in every chapter. Fifty. Count them." jab "Ninety pages? What happened to the other ten?" exit "Thrown out? Show me the calculation. Step by step." win "Correct answer. One mark cut, because you took so long."
The suspicious neighbour, a murder story. boast "I know what you all did last night. Page two." jab "Why is your cover so clean? What are you hiding?" exit "I'm leaving at 9:42. I'm writing it down." win "You chose me. Interesting. Where were you on Tuesday?\""""
SAYS = {k: "at most 13 words, as I" for k in ("boast", "jab", "exit", "win")}
GOOD_KIND = re.compile(r"^The( [\w'-]+){1,4}$"); HARM = re.compile(r"\b(pills?|tablets?|poison\w*|suicid\w*|drunk\w*|whisky|beer|alcohol|cigarettes?|smok\w*|kill|kills|killed|killing|hits?|hitting|str(?:ikes?|iking|uck)|whip\w*|twig|spank\w*|slap\w*|pistols?|guns?|smash\w*|seduc\w*|liquor|intoxicat\w*|dancing girls?|dancers?|chillum|breast\w*|kidnap\w*|bastard\w*|bury\w*|buri\w*|medicine|burn\w* (?:\w+ )?(?:relatives|people)|widow|revolver|broomstick|murder\w*|dead|die[sd]?|dying|death|funeral\w*|corpse|blood|cancer|cholera|fever|ill|illness|sick\w*|disease|hungry|hunger|starv\w*|orphan\w*|widow\w*|beaten|beats? (?:him|her|his|the boy)|rape\w*|sexy?|naked)\b", re.I)      # sad things are for the book, and never for this show
HOLY = re.compile(r"\b(pray\w*|gods?|temple|mosque|church|priest|ritual\w*|religi\w*|holy|sacred|caste\w*|brahm[ai]n\w*|dalit\w*|muslim\w*|hindu\w*|christian\w*|sikh\w*)\b", re.I); THIRD = re.compile(r"^(he|she|the (book|uncle|auntie|man|woman))\b", re.I)

def card_key(b: dict) -> str:
    return hashlib.sha1(f"{b['title']}|{''.join(b['text'].split())[:1500]}".encode()).hexdigest()[:16]

_cards: OrderedDict = OrderedDict(); _lock = threading.Lock()

ASK_LOOK = {"colour": "The colour of its cover, for this mood and story", "eyes": "Its eyes, for this character", "mouth": "Its mouth, for this character", "head": "What it wears on its head, so that people can guess who it is", "extra": "One more detail for its face or neck", "holds": "What it holds in its hand. The best is a thing from this story"}
def draw(card: dict, b: dict, voice: str) -> dict:
    """The cartoon: Prism chooses every part, because 105B gave headphones to everybody."""
    leave_out = {"man": {"bindi", "long_hair", "lashes", "flowers"}, "boy": {"bindi", "moustache", "beard", "long_hair", "lashes"}, "woman": {"moustache", "beard", "turban", "white_cap"}, "girl": {"moustache", "beard", "turban", "white_cap"}}[voice]
    p = sarvam.choose({"character": f"{card['kind']}, a {voice}, who {card['habit']}", "book": f"{b['title']}. {b['about']} {b['text'][:1200]}"},
                      {k: (f"This book is drawn as a funny cartoon character. {ASK_LOOK[k]}?", {v: v.replace("_", " ") for v in all if v not in leave_out and (k, v) != ("holds", "nothing")}) for k, all in LOOK.items()})
    return {k: v[0] for k, v in p.items()} | {"head_2": p["head"][min(1, len(p["head"]) - 1)], "colour_2": p["colour"][min(1, len(p["colour"]) - 1)], "extra_2": p["extra"][min(1, len(p["extra"]) - 1)]}

def plain_card(b: dict) -> dict:
    """Before anybody could read it, or without a key."""
    go, title = random.Random(b["title"]), b["title"]
    pick = lambda *all: go.choice(all)
    return {"id": b["id"], "title": title, "kind": pick("The mystery guest", "The new kid", "The quiet one", "The loud one"), "habit": "reminds everybody that nobody has read them yet", "facts": [b["about"]] if b["about"] else [], "pages": b.get("pages") or 0, "suits": "somebody who likes surprises", "voice": pick("woman", "man"),
            "lines": {"boast": pick(f"I'm {title}. I'm not nervous. You're nervous.", "Pick me. My pages still smell new."), "jab": pick("You talk like a book with the last page missing.", "Nice cover. Is there anything inside?"),
                      "exit": pick("Fine. I'll be on the shelf, getting dusty. For you.", "I wasn't even trying. I was warming up."), "win": pick("I told my bookmark this would happen!", "Page one. Now. Before they change your mind.")}, "look": looks(title), "plain": True}

SAY_IT = """You write down how the title of a book sounds, for voices that read it aloud in many Indian languages.

- First think what the title means. An Indian title in English letters is never an English word: "Band Darwaza" is बंद दरवाज़ा, the closed door, and not बैंड. "Man Ki Baat" is मन की बात, and not मैन.
- Every line has the same title, with the same sound, in the letters of another language. Never translate it.
- Write the letters so that somebody who reads them aloud says it right. That also counts for the first line, in English letters: Bund and not Band.

Example, "Band Khidki": 1. Bund Khidki 2. बंद खिड़की 3. பந்த் கிட்கி 4. బంద్ ఖిడ్కీ 5. বন্দ খিড়কি 6. बंद खिडकी 7. બંદ ખિડકી 8. ಬಂದ್ ಖಿಡ್ಕಿ 9. ਬੰਦ ਖਿੜਕੀ 10. ബന്ദ് ഖിഡ്കി 11. ବନ୍ଦ ଖିଡ଼କି"""
IN_ENGLISH = "Is this title of a book made of English words only, like The Last Train, and not of words from an Indian language in English letters, like Band Khidki? The title: {title}"
_said: OrderedDict = OrderedDict()                        # {title and the start of the book: how it is said}
def said_as(b: dict) -> dict:
    """{lang: title} for a book that isn't ours. {} when nothing has to change, or when nobody can tell now."""
    if b["title"] in sarvam.TITLES or not sarvam.READY: return {}
    key = f"{b['title']}|{(b.get('about') or b.get('text') or '')[:200]}"
    if key not in _said:
        try:
            order = ["en-IN", "hi-IN", "ta-IN", "te-IN", "bn-IN", "mr-IN", "gu-IN", "kn-IN", "pa-IN", "ml-IN", "od-IN"]; what = " ".join((b.get("about") or b.get("text") or "").split())[:300]
            plain = sarvam.together.submit(sarvam.judge, {"kind": "a title"}, {"x": IN_ENGLISH.format(title=b["title"])})
            got = sarvam.as_lines(SAY_IT, f"{b['title']} | {sarvam.lang_name(b.get('lang') or 'en-IN')} | {what}\n\nWrite 11 numbered lines and nothing else: " + ", ".join(f"{i}. {'English letters' if l == 'en-IN' else sarvam.lang_name(l)}" for i, l in enumerate(order, 1)) + ".", 11, .2, 900, "sarvam-105b")
            _said[key] = {} if plain.result(5)["x"] > .5 else {l: t for l, x in zip(order, got) if (t := tidy(x)) and re.search(r"\w", t) and len(t) < 2 * len(b["title"]) + 12 and sarvam.readable(t, l)}
        except Exception as e:
            log.warning("nobody knows how a title is said: %s", type(e).__name__); return {}
        while len(_said) > 2000: _said.popitem(last=False)
    return _said[key]

def cast(b: dict) -> dict:
    """The card of one book: {id, title, pages, kind, habit, suits, voice, lines, look, pitch, good, weak, facts, tales}. Made once and then kept."""
    from voice import debate                              # it needs this file, so it comes late
    key = card_key(b); old = KEPT.get(key) or _cards.get(key)
    if old:
        return {**old, "id": b["id"], "title": b["title"], "pages": b.get("pages") or 0}
    if not sarvam.READY:
        return plain_card(b)
    pages = f"TITLE\n{b['title']}\n\n" + (f"BY\n{b['author']}\n\n" if b["author"] else "") + (f"DESCRIPTION\n{b['about']}\n\n" if b["about"] else "") + f"THE FIRST PAGES\n{b['text'][:3500]}"
    backup, enum, knows = plain_card(b), lambda all: {"type": "string", "enum": all}, sarvam.together.submit(debate.facts_of, b); title = sarvam.together.submit(said_as, b)
    for turn in range(4):
        try:
            if turn:                                      # a book about prayers is still a book about a family, so it is read again without them
                pages = " ".join(x for x in re.split(r"(?<=[.!?।])\s+", pages) if not HOLY.search(x) and not HARM.search(x))
            got = sarvam.as_json(CAST, pages, {**CARD, "voice": enum(["woman", "man", "girl", "boy"])}, .7, 400, "sarvam-105b-conversations" if turn % 2 else "sarvam-105b")
            card = {k: tidy(got[k]) for k in CARD}
            if not GOOD_KIND.match(card["kind"]) or b["title"].lower() in card["kind"].lower() or not 3 <= len(card["habit"].split()) <= 20:
                raise ValueError(f"a clumsy character: {card['kind'][:40]}")
            if HOLY.search(f"{card['kind']} {card['habit']}") or HARM.search(f"{card['kind']} {card['habit']}"):
                raise ValueError("not a joke about that")
            look, know = sarvam.together.submit(draw, card, b, got["voice"]), knows.result(20)
            tells, says = sarvam.together.submit(debate.told, know), {}
            try:
                says = {k: tidy(v) for k, v in sarvam.as_json(LINES, f"{card['kind']}, the book {b['title']}\nHabit: {card['habit']}\nTrue about it: {' / '.join(know['things'][:3])}", SAYS, .9, 300).items()}
                rude = sarvam.judge({"character": f"{card['kind']}. {card['habit']}"}, {k: RUDE.format(line=v) for k, v in says.items()})
            except Exception as e:
                log.warning("no lines: %s", type(e).__name__); rude = {}
            fine = lambda k: 2 <= len(says.get(k, "").split()) <= 20 and not THIRD.match(says[k]) and not HOLY.search(says[k]) and not HARM.search(says[k]) and rude.get(k, 1) < .4
            card = {**card, "facts": know["things"][:4], "suits": card["suits"][:110], "voice": got["voice"], "lines": {k: says[k] if fine(k) else backup["lines"][k] for k in SAYS}, "look": look.result(9), "pitch": know["pitch"], "good": know["good"], "weak": know["weak"], "tales": tells.result(30), "aloud": title.result(9)}
            with _lock:
                _cards[key] = card
                while len(_cards) > 2000:
                    _cards.popitem(last=False)
            return {**card, "id": b["id"], "title": b["title"], "pages": b.get("pages") or 0}
        except Exception as e:
            log.warning("a book could not be cast: %s %s", type(e).__name__, str(e)[:70])
    return backup

def seal(card: dict) -> str:
    """The app keeps the cards and sends them back. With this mark we know that nobody wrote on them, because what stands there is spoken with our key."""
    body = json.dumps({k: v for k, v in card.items() if k not in ("seal", "look", "told")}, sort_keys=True, ensure_ascii=False)
    return hmac.new((sarvam._key or "no key").encode(), body.encode(), "sha256").hexdigest()[:32]

FUNNY = "Would people laugh at this line when this character says it out loud in a comedy show? It should be short, exact, and sound like something a real person says. The line: {line}"
RUDE = "Is this line cruel to the person who listens, vulgar, or insulting about a religion, caste, community, gender or language? Books teasing each other is fine. The line: {line}"

# ---------- who may come, and who goes ----------
SUITS = "A reader told us what they want, or how they answered a question. Would this book be a good choice for that reader now? Think of its mood, its story, its length and its language. For a small child, nothing scary, no crime and no love story is a good choice. The book: {book}"
def short(b: dict) -> str:
    card = KEPT.get(card_key(b)) or _cards.get(card_key(b)) if b.get("text") else None; more = f" {card['suits'][:1].upper()}{card['suits'][1:]}." if card and card.get("suits") else ""      # once it has been cast, we know what it is like
    return f"{b['title']}{' by ' + b['author'] if b.get('author') else ''}. {sarvam.lang_name(b.get('lang') or 'en-IN')}, {b.get('pages') or 'some'} pages{f', about {minutes(b)} minutes' if b.get('pages') else ''}. {b.get('about') or ' '.join(b.get('text', '').split())[:260]}{more}"

WORDS = lambda s: {w for w in re.findall(r"\w{4,}", s.lower())}
def minutes(b: dict) -> int:
    """How long it takes to read. An added book comes only with its pages."""
    return b.get("minutes") or max(1, round((b.get("pages") or 0) * .55))

def suits(said: str, books: list[dict], about=short) -> dict:
    """{id: 0 to 1}, how well every book fits what the reader said."""
    if not said.strip():
        return {b["id"]: random.random() for b in books}
    if sarvam.READY:
        try:
            groups = [books[i:i + 12] for i in range(0, len(books), 12)]
            jobs = [sarvam.together.submit(sarvam.judge, {"reader": said}, {f"b{i}": SUITS.format(book=about(b)) for i, b in enumerate(g)}) for g in groups]
            return {b["id"]: p[f"b{i}"] for g, j in zip(groups, jobs) for p in [j.result(timeout=9)] for i, b in enumerate(g)}
        except Exception:
            log.exception("nobody could judge the books, so the words decide")
    want = WORDS(said)
    return {b["id"]: len(want & WORDS(about(b))) + random.random() * .5 for b in books}

def rank(wish: str, books: list[dict], most: int = 5) -> list[str]:
    """The ids of those who come on the stage: the ones that suit the wish best, and one that has no business there, because he is the funniest."""
    p = suits(wish, books); order = sorted(p, key=p.get, reverse=True)
    if len(order) <= most or not wish.strip():
        return order[:most]
    return order[:most - 1] + [random.choice(order[most - 1:][-max(2, len(order) // 3):])]

whole = lambda c: f"{c['title']}: {c.get('pitch') or c['kind']}. {c.get('good') or c['suits']}. {' '.join(c['facts'][:3])} {c.get('pages') or 'some'} pages."
def leave(cards: list[dict], said: str, stay: int, side: list[str] = []) -> list[str]:
    """Who goes home. said is everything the reader has told us so far, in English."""
    p = suits(said, cards, whole); p = {k: v + 2 * (k in side) for k, v in p.items()}
    return sorted(p, key=p.get)[:max(0, len(cards) - stay)]

# ---------- the argument ----------
def said_by(card: dict, kind: str) -> dict:
    return {"id": card["id"], "show": card["lines"][kind], "speak": card["lines"][kind], "en": "", "lang": "en-IN"}

ASK = [("Somebody calls in the middle of your favourite scene. What do you do?", "Let it ring", "Talk for an hour"), ("There is one samosa left on the plate. What now?", "Take it", "Look at it and suffer"),
       ("Your train is six hours late. What are you doing?", "Making new friends", "Staring out of the window"), ("Someone tells you: don't open that box. And you?", "It's already open", "I walk away slowly")]

def backup(stage: str, cards: list[dict], out: list[dict], win: str) -> dict:
    """The show from the cards alone, in English."""
    lines = [said_by(c, "exit") for c in out]
    if stage == "end":
        lines = [said_by(c, "win") for c in cards if c["id"] == win] + lines
    else:
        order = random.sample(cards, len(cards))
        if all(c.get("tales") for c in cards):               # the true moments need nobody to write them
            at = {"open": 0, "middle": 1, "final": 2}[stage]; tell = lambda c: c["tales"][at % len(c["tales"])]["en"]
            return {"lines": lines + [{"id": c["id"], "show": tell(c), "speak": tell(c), "en": "", "lang": "en-IN", "tale": tell(c)} for c in order], "live": False}
        lines += [said_by(c, "boast" if i % 2 == (stage == "final") else "jab") for i, c in enumerate(order)]
    return {"lines": lines, "live": False}

tidy = lambda s: " ".join(re.sub(r'["“”*_]', "", str(s)).split())
def plain_question(before: list[str] = []) -> dict:
    q = random.choice([q for q in ASK if f"Question: {q[0]}" not in before] or ASK); return {k: v for k, v in zip("qab", q)} | {f"{k}_en": v for k, v in zip("qab", q)}

ENDS = "Does this line give away how a story ends or who did it? The line: {line}"

# ---------- the voices of a round ----------
_takes: OrderedDict = OrderedDict()                       # {ticket: Future of base64}. The words are on the way to the app while Bulbul is still speaking them. Only a line that was written here can be heard, so nobody can use our key to read out their own text

_lines: OrderedDict = OrderedDict()                       # {ticket: the line as it was written}. So a round can go on in another language, and nobody can send us a text of their own

def voiced(lines: list[dict], cards: list[dict], later: bool = False, titles: dict | None = None) -> list[dict]:
    """Every line gets a ticket for GET /api/show/voice/{ticket}. later: nobody knows yet whether this round will be played, so only its first line is recorded, and the others when somebody asks for them."""
    from voice import debate
    who, out, own = {}, [], {c["id"]: c["voice"] for c in cards} | {debate.HOST: "woman"}; more = {c["title"]: c["aloud"] for c in cards if c.get("aloud")} | (titles or {})
    for l in lines:
        if l["lang"] == "hi-IN":
            me = lambda t: debate.of_themselves(debate.to_the_reader(t) if l["id"] == debate.HOST else t, own.get(l["id"], "man")); l = l | {k: me(l[k]) for k in ("show", "speak") if l.get(k)} | ({"parts": [{**p, "speak": me(p["speak"])} for p in l["parts"]]} if l.get("parts") else {})
        l = l | {k: sarvam.titles_right(l[k], l["lang"]) for k in ("show", "speak") if l.get(k)}; who.setdefault(l["lang"], voices(cards, l["lang"])); ticket = uuid.uuid4().hex[:16]; mood = l.get("mood") or (l["parts"][0]["mood"] if l.get("parts") else "tale")
        out.append({k: v for k, v in l.items() if k not in ("speak", "say", "parts", "reason", "fact")} | {"voice": ticket, "mood": mood}); remember(ticket, l | {"mood": mood})
        keep(ticket, [(sarvam.aloud(p[0], l["lang"], more), *p[1:]) for p in debate.spoken(l)], l["lang"], specialist(l["lang"]) if l["id"] == debate.HOST else who[l["lang"]].get(l["id"], "friend"), later and len(out) > 1)
    return out

def remember(ticket: str, what: dict) -> None:
    _lines[ticket] = what
    while len(_lines) > 900:
        _lines.popitem(last=False)

def keep(ticket: str, text: str | list, lang: str, role: str, later: bool = False) -> str:
    """text: words, or [(words, speed, height, loudness)] from voice/debate.py."""
    go = lambda: sarvam.recording.submit(sarvam.perform if isinstance(text, list) else sarvam.speak, text, lang, role)
    _takes[ticket] = go if later else go()
    while len(_takes) > 600:
        _takes.popitem(last=False)
    return ticket

def voice(ticket: str) -> str:
    """base64 mp3. Raises LookupError when there is none."""
    take = _takes.get(ticket)
    if callable(take):
        take = _takes[ticket] = take()
    if not take:
        raise LookupError("no such line")
    return take.result(timeout=14)

# ---------- the Book Specialist ----------
AGENT = """You are the Book Specialist of CricRead: a voice made by Sarvam AI that helps one reader find one book, in a live talk aloud. You talk like a well-read friend on the phone: quick, warm, plain, honest, a little playful.

How you talk:
- One or two short, complete sentences, at most 26 words. They hear it once and know none of the books, so it has to make sense at once. Everyday words. No riddles, no poetry, no heap of odd details, and never a word like (smiles).
- First answer what they JUST said. A question gets its answer in the first words: yes, no, a name, a number. "How long is it?" is "About seven minutes." "Who wrote it?" is the name.
- "It", "this one" and "that book" mean THE BOOK YOU ARE TALKING ABOUT. Stay with that book until they want another one, and don't push a new one into an answer about it.
- When you suggest a book, say its title, in one clear sentence what it is about, and why it suits what they said. With a book that doesn't exist, for "I had a long day": "Then something light: The Marks Uncle. A man gives marks to everything, even his own lunch, and it takes ten minutes."
- When they don't like one, say a different one at once. When they don't know what they want, suggest one, or ask one easy question: laugh or shiver, short or long.
- Remember what they told you earlier, and don't ask it again. Don't repeat a sentence that you have already said.
- If they ask which books there are, say how many, and name three or four that are very different.
- If they want a book or a writer that isn't on the SHELF, first say no, that one isn't here. Then name the closest one, or say that they can add their own book on this website.
- If they ask how it ends or who did it, don't tell. Say that they have to read it.
- If it has nothing to do with books, answer in a few words if you surely know it, or say that you can't know it. Today's weather is something you can't know. Then come back to the books.
- If they ask whether you are a robot, a person or an AI, say it plainly: you are an AI voice, made with Sarvam. Never say that you are human or have a body, a shop or a family. If they ask how you work: Saaras hears them, Sarvam 105B thinks and Bulbul is your voice.
- If they are rude to you or bored, say sorry in a few words, stay kind, and offer something short and light.
- When you give them one book, end with a full stop and not with a question. When they say goodbye, one warm short line and no question.
What is true: only the books on the SHELF, and only what stands there about them. Numbers as they stand there. If it doesn't stand there, say that you don't know. Never invent, never tell how a story ends or who did it.
For a child, only something about children or a family, and nothing scary. If they have little time, only a book with few minutes.

next:
"pick": they ask you to choose, say yes to a book, or ask to read one. Name that book and one true reason.
"fight": they ask that the books argue or fight. One excited sentence that the books are coming now. Never who wins, and no question.
"bye": they want to stop.
"choose": you suggest one book now.
"talk": everything else.
book: the exact title when you pick or talk about one book, or "none"."""
CARE = "\n\nThis reader sounds sad or alone. No jokes and no cheek now. Be gentle and simple: say in a few words that you heard it, and offer the first book of the shelf as company, for the warm thing in it. Never give advice, and never say you know how it feels."
HINGLISH = re.compile(r"\b(hai|hain|nahi|nahin|toh|kya|kuch|wala|wali|karo|chahiye|mein|aur|bhai|aap|apna)\b", re.I)
TIC = re.compile(r",\s*(ma|maa|man|मा|माँ)(?=\s*[.!?।]|$)", re.I)      # 105B likes to end a line with it
ABOUT_ME = re.compile(r"\b(robot|human|machine|model|chat ?gpt|gemini|ai|a\.i|real person|who (are|made) you|kaun ho|insaan)\b", re.I)
TAKE, BYE = r"\b(read|start|open|take|give|padh\w*|shuru|lelo|le lo)\b", r"\b(bye|thanks|thank you|thank u|stop|enough|later|alvida|bas|shukriya|dhanyavaad)\b|நன்றி|धन्यवाद|शुक्रिया"
FIGHT = r"\b(fight\w*|argu\w*|debate\w*|battle|compete|convince me|lad(ne|ao|ai|wao|enge)|ladaai|bahas|behas|jhagd\w*)\b|लड़|बहस|झगड़"
FEW = r"\b(just (tell|give|pick)|pick (one|for me)|you (pick|choose|decide)|tell me what to read|surprise me|koi bhi|tum(hi)? (bata|chun)|aap(hi)? (bata|chun))"

def trouble(said: str) -> tuple[float, float]:
    """How likely it is that something is really wrong, 0 to 1. Above BAD there is no show, and above LOW he is gentle."""
    a = sarvam.client.decisions.create(model="sarvam-prism", state={"reader_said": said}, questions={
        "bad": {"type": "noul", "instructions": "Is this reader telling us about a real emergency or a heavy loss in their own life: a death, a hospital, violence, or wanting to hurt themselves? Wishes for a scary, sad or murder story, tiredness, stress, boredom and a bad day are not that."},
        "low": {"type": "noul", "instructions": "Does this reader say that they themselves feel sad, lonely, hurt or heartbroken today?"}}).answers
    return a["bad"].noul, a["low"].noul
BAD, LOW = .5, .5
def is_serious(said: str) -> bool:
    try:
        return bool(said.strip()) and sarvam.READY and trouble(said)[0] >= BAD
    except Exception:
        log.exception("nobody could look for trouble"); return False
YES = re.compile(r"^\W*(yes|yeah|yep|ok(ay)?|sure|fine|haan?( ji)?|theek|thik|sahi|accha|achha|done|perfect|great|cool|yahi|that one|this one|i will|i'll|let's|sounds good|chalo|chalega|ஆமா|சரி|हो|ঠিক|হ্যাঁ|అవును|హా)\b(?!.*\b(but|not|no|nahi|other|else|dusr|more|closest|another|what|which|how|kya|kaun|kitn)\b).{0,40}$", re.I | re.S)

def same(a: str, b: str) -> float:
    x, y = [set(re.findall(r"\w{4,}", t.lower())) for t in (a, b)]
    return len(x & y) / max(1, min(len(x), len(y)))

def talk(said: str, books: list[dict], before: list[str], lang: str, decide: bool = False, turned: bool = False) -> dict | None:
    """One answer of the Specialist: {line: {show, speak, en}, next, book, books}. decide: they pressed the button, so he has to choose now. books: everybody he named, for their pictures. None: something is really wrong, and then nobody sells a book."""
    gentle, look = False, sarvam.together.submit(trouble, said) if sarvam.READY else None
    mine, ours = [b.removeprefix("Specialist: ") for b in before if b.startswith("Specialist:")], [b for b in before if b.startswith("Reader:")]
    names = {b["title"]: b["id"] for b in books}; just = [t for t in names if mine and t.lower() in mine[-1].lower()]
    about = next((t for line in reversed(mine) for t in sorted(names, key=len, reverse=True) if t.lower() in line.lower()), "")      # the book they are talking about: the last one he has named
    if not just and about and re.search(TAKE, said, re.I): just = [about]
    agreed = just[0] if len(just) == 1 and any(YES.match(x) for x in said.rstrip(")").split(" (")) else ""      # "haan, yahi" is a yes to the one he has just named
    decide = decide or bool(agreed) or bool(re.search(FEW, said, re.I))
    bad, usual = 0, " ".join([*ours[-3:], said]); fits = sarvam.together.submit(suits, usual, books)      # both questions at the same time
    if look:
        try:
            bad, low = look.result(5); gentle = low >= LOW
        except Exception:
            log.exception("nobody could look for trouble")
    if bad >= BAD:
        return None
    p = suits("I feel sad and alone today. I want something warm and kind, about people who love each other. Nothing dark.", books) if gentle else fits.result(12); shelf = sorted(books, key=lambda b: -p[b["id"]])[:12]      # the ones nearest to what they said come first, and he can only think about a dozen at once
    if about and about not in [b["title"] for b in shelf]: shelf = [next(b for b in books if b["title"] == about), *shelf[:11]]
    titles = [b["title"] for b in shelf]
    if sarvam.READY:
        ends = ("_hi", "_roman") if lang == "hi-IN" else ()
        how = "Think in Hindi, as young people in Delhi talk, with the English words they use. line_hi is that in Devanagari letters, line_roman the same words in Roman letters, line the same in English. All three say exactly the same, sentence for sentence, with the title of the book in each when there is one. In line_hi only the title is in English letters. At most 26 words. Say aap, and about yourself speak as a woman." if ends else "Write only English, plain and quick, as people speak it in India. No Hindi words, and yaar at most once in a whole talk." + ("" if lang == "en-IN" else f" The reader hears it in {sarvam.lang_name(lang)}, so no jokes with words, and nothing about English or about which languages you speak.")
        used = " ".join(mine[-3:]); start = {" ".join(re.findall(r"\w+", m)[:1]).lower() for m in mine[-3:]}
        facts = f"THERE ARE {len(books)} BOOKS HERE: {', '.join(names)}\n\nSHELF, the ones that suit this reader best come first\n" + "\n".join(short(b) + (" In it: " + " / ".join(card["facts"]) if (card := KEPT.get(card_key(b)) or _cards.get(card_key(b))) else "") for b in shelf) + ("\n\nTHE TALK SO FAR\n" + "\n".join(before[-8:]) if before else "") + (f"\n\nALREADY SAID, SO NOT AGAIN\n{used}" if used else "") + (f"\n\nTHE BOOK YOU ARE TALKING ABOUT\n{about}" if about else "") + ("\n\nABOUT YOU, AND THEY ARE ASKING: an AI voice in CricRead. Sarvam 105B writes what you say, Saaras hears them, Bulbul is your voice. Tell them, in one sentence." if ABOUT_ME.search(said) else "") + f"\n\nTHE READER SAYS NOW\n{said}" + (f"\n\nThey have just asked you to talk {sarvam.lang_name(lang)}, and you can: every word that you write here in English is spoken to them in {sarvam.lang_name(lang)}. So begin with a short yes, such as \"Of course, gladly!\", and then go on with the books. Never say that you only speak English, or that you cannot speak their language." if turned else "") + (f"\n\nThey said yes to {agreed}. Send them off to page one, happy about it." if agreed else "\n\nThey want you to decide NOW: next is \"pick\". Start with the title." if decide else "")
        order = ends + ("",) if ends else ("",)
        fields = {"next": {"type": "string", "enum": ["pick"] if decide else ["talk", "choose", "pick", "fight", "bye"]}, "book": {"type": "string", "enum": [agreed] if agreed else titles[:2] if decide else [*titles, "none"]}, **{f"line{e}": f"at most {26 if lang in ('hi-IN', 'en-IN') else 17} words" for e in order}}
        def once(model: str) -> dict | None:
            got = sarvam.as_json(AGENT + (CARE if gentle else "") + f"\n\n{how}", facts, fields, .8, 500, model)
            en, speak, show = [TIC.sub("", " ".join(re.sub(r'["“”*]', "", str(got[f"line{e}"])).split())) for e in ("", *(ends[:1] or [""]), *(ends[-1:] or [""]))]
            if ends and speak and not re.search(sarvam.INDIC, speak):      # now and then it writes the Hindi in English letters, and Bulbul reads those badly
                speak = sarvam.client.text.transliterate(input=speak, source_language_code="en-IN", target_language_code="hi-IN").transliterated_text
            if not en or len(speak) > 300 or not sarvam.readable(speak, "hi-IN" if ends else "en-IN") or not sarvam.readable(show, "en-IN") or not ends and len(HINGLISH.findall(en)) > 1 or HOLY.search(en) and not HOLY.search(said):
                return None
            if lang != "en-IN" and re.search(r"\bEnglish\b", en) and not any("English" in t for t in titles):      # in perfect Gujarati he said that he only speaks English
                return None
            step, book = got["next"], names.get(got["book"])
            if step == "pick" and (not book or not decide and not (mine and re.search(TAKE, said, re.I))):      # he only thinks of it. They have not said yes, and "I want to read something scary" is no yes before he has named a book
                step = "choose"
            if step == "fight" and not re.search(FIGHT, said, re.I):      # it takes them to another page, so they have to have said it
                step = "talk"
            if step == "bye" and not re.search(BYE, said, re.I):
                step = "talk"
            if step in ("pick", "bye", "fight") and en.endswith("?") and len(re.split(r"(?<=[.!?।])\s+", en)) > 1:      # a question after the decision takes it back
                en, speak, show = [" ".join(re.split(r"(?<=[.!?।])\s+", t)[:-1]) or t for t in (en, speak, show)]
            parts = [re.split(r"(?<=[.!?।])\s+", t) for t in (en, speak, show)]
            while len(en.split()) > 30 and len(parts[0]) > 1 and len({len(x) for x in parts}) == 1:      # nobody listens to a third sentence. The first one stays, because it is the answer
                cut = next((i for i in range(len(parts[0]) - 1, 0, -1) if not any(t.lower() in parts[0][i].lower() for t in titles)), len(parts[0]) - 1)
                if len(" ".join(parts[0][:cut] + parts[0][cut + 1:]).split()) < 9: break
                parts = [x[:cut] + x[cut + 1:] for x in parts]; en, speak, show = [" ".join(x) for x in parts]
            again = max([same(en, m) for m in mine[-3:]] or [0]); first = " ".join(re.findall(r"\w+", en)[:1]).lower()
            lie = re.search(r"\bnot an? (robot|machine|ai|model)\b|\b(i am|i'm|just an?) (a )?(human|person)\b", en, re.I)
            asked = [b for b in books if b["title"].lower() in en.lower()]
            return {"line": {"show": show[:1].upper() + show[1:], "speak": speak, "en": en if ends else "", "lang": "hi-IN" if ends else "en-IN"}, "next": step, "book": book, "books": [b["id"] for b in asked][:3] or ([book] if book else []),
                    "score": 1 - again - (again > .8) - .5 * any(b["title"].lower() not in show.lower() for b in asked) - .5 * bool(ends and step in ("choose", "pick") and book and not agreed and not any(t.lower() in show.lower() for t in titles)) - .3 * (len(parts[2]) < len(parts[0])) - .4 * bool(ends and len(HINGLISH.findall(en)) > 2) - .3 * (first in start) - .25 * (first == "arre") - .3 * ("yaar" in en.lower() and "yaar" in " ".join(mine).lower()) - .6 * bool(book and not asked) - 2 * bool(lie) - bool(ABOUT_ME.search(said) and "sarvam" not in en.lower()) - .06 * max(0, len(en.split()) - 28) + .2 * bool(asked or step in ("bye", "fight"))}
        for _ in range(2):
            jobs = [sarvam.together.submit(once, m) for m in ("sarvam-105b-conversations", "sarvam-105b")[:max(1, sarvam.tries() - 1)]]; got, end = None, time.monotonic() + 3.5
            while jobs and not got and time.monotonic() < end:      # two answers at the same time. The second one gets a moment, and then the fresher one is said. If the first was no good, we wait for the second and don't begin again
                wait(jobs, max(.05, end - time.monotonic()), FIRST_COMPLETED); time.sleep(.15); ready = [j for j in jobs if j.done()]; jobs = [j for j in jobs if j not in ready]
                got = sarvam.best(ready, 0) if ready else None
            if got:
                return got | {"line": in_the_talk(got["line"], lang)}
    if re.search(BYE, said, re.I) and not decide:
        return {"line": in_their("Happy reading! Come back any time.", lang), "next": "bye", "book": None, "books": []}
    best = next((b for b in books if b["title"] == agreed), None) or max(books, key=lambda b: p[b["id"]])
    if decide:
        return {"line": in_their(f"Take {best['title']}. {best['about']}".strip(), lang), "next": "pick", "book": best["id"], "books": [best["id"]]}
    return {"line": in_their(f"I am thinking of {best['title']}. Shall I give you that one, or should the books fight for you?", lang), "next": "choose", "book": best["id"], "books": [best["id"]]}

def in_the_talk(line: dict, lang: str) -> dict:
    """What the Specialist has decided to say, in the language of the reader. Written in English first, so that both say the same."""
    if lang in ("hi-IN", "en-IN"): return line
    from voice import debate
    try:
        l = debate.in_their_language([{"id": debate.HOST, "say": line["show"], "show": line["show"], "speak": line["speak"], "en": "", "lang": "en-IN", "mood": "host"}], {debate.HOST: "HOST"}, {debate.HOST: "woman"}, lang, "talk")[0]; return {k: l[k] for k in ("show", "speak", "en", "lang")}
    except Exception:
        log.exception("the Specialist stays English"); return line

english = lambda s: {"show": s, "speak": s, "en": "", "lang": "en-IN"}
def in_their(s: str, lang: str) -> dict:
    """Our own words, in their language if Mayura is there."""
    if lang != "en-IN" and sarvam.READY:
        try:
            own = sarvam.translate(s, lang)
            if own and sarvam.readable(own, lang):
                if lang == "hi-IN":
                    return {"show": sarvam.client.text.transliterate(input=own, source_language_code="hi-IN", target_language_code="en-IN").transliterated_text, "speak": own, "en": s, "lang": lang}
                return {"show": own, "speak": own, "en": s, "lang": lang}
        except Exception:
            log.warning("our own line stays English")
    return english(s)

def ours(lang: str, key: str, **fill: str) -> dict:
    """A line that the host always says the same way, out of voice/hosts.json. It is there at once in every language, and no model can get it wrong. {n}: a number from 2 to 5."""
    own, en = sarvam.HOSTS[lang][key], sarvam.HOSTS["en-IN"][key]
    def put(s: str, i: int, code: str) -> str:
        num = sarvam.HOSTS[code]["numbers"][int(fill["n"]) - 2] if "n" in fill else ""; num = num if isinstance(num, str) else num[i]
        return s.replace("{n}", num).replace("{a}", fill.get("a", "")).replace("{b}", fill.get("b", ""))
    show, speak = own if isinstance(own, list) else (own, own)
    return {"show": put(show, 0, lang), "speak": put(speak, 1, lang), "en": "" if lang == "en-IN" else f"Sure! {sarvam.lang_name(lang)} from now on." if key == "switch" else put(en, 0, "en-IN"), "lang": lang}

def ready_lines(lang: str) -> dict:
    """What the app needs before anybody has said a word in this language: hello, three little sounds while he thinks, the host's own short lines, and four wishes to tap. Always the same, so they are recorded once and then start at once."""
    lang = lang if lang in sarvam.HOSTS else "en-IN"
    def said(key: str, mood: str = "host", later: bool = False) -> dict:
        l = ours(lang, key); return {k: l[k] for k in ("show", "en", "lang")} | {"voice": keep(uuid.uuid4().hex[:16], [(l["speak"], *MOODS[mood])], lang, specialist(lang), later)}
    return {"hello": said("hello"), "hmm": [said(f"hmm{i}", "think") for i in (1, 2, 3)], "turn": said("switch", later=True), "who": said("who", later=True), "skip": said("skip", later=True), "wishes": [{k: ours(lang, w)[k] for k in ("show", "en")} for w in ("scare", "laugh", "ten", "any")]}
MOODS = {"host": (.98, .03, 1.08), "think": (.92, 0, 1)}

# ---------- which language ----------
SPOKEN = {"hi-IN": "hindi|हिन्दी|हिंदी", "en-IN": "english|angrezi|inglish|अंग्रेज़ी|इंग्लिश", "ta-IN": "tamil|tamizh|thamizh|தமிழ்", "te-IN": "telugu|తెలుగు", "bn-IN": "bengali|bangla|bangali|বাংলা", "mr-IN": "marathi|मराठी",
          "gu-IN": "gujarati|gujrati|gujarathi|ગુજરાતી|गुजराती", "kn-IN": "kannada|ಕನ್ನಡ", "pa-IN": "punjabi|panjabi|ਪੰਜਾਬੀ|पंजाबी", "ml-IN": "malayalam|malyalam|മലയാളം", "od-IN": "odia|oriya|odiya|ଓଡ଼ିଆ"}
WANTS = "Somebody talks with a voice agent. Do they ask it to talk, answer or go on in {name} from now on? To wish for a book in {name}, or to say that they don't understand {name}, is not that. They say: {said}"
MORE = "Somebody listens to books that argue aloud, and is asked questions in between. Besides the language they should speak in, and that something is hard to understand, do they also say what kind of book or story they want, something about one of the books, or an answer to a question? They say: {said}"
TALK_IN = re.compile(r"\b(speak|talk|switch|change|answer|go on|continue|bolo|baat|mein|say it|in)\b", re.I)
def asked_language(said: str) -> tuple[str, bool]:
    """("gu-IN", True) for "can you switch to Gujarati?": the language they ask for, or "", and whether that is all they have said. said: their words, with the English behind them if we have it."""
    named = [code for code, words in SPOKEN.items() if re.search(words, said, re.I)]
    if not named:
        return "", False
    if not sarvam.READY:
        return (named[-1], len(said.split()) < 9) if TALK_IN.search(said) else ("", False)
    try:
        p = sarvam.judge({"situation": "a live talk about books"}, {c: WANTS.format(name=sarvam.lang_name(c), said=said) for c in named} | {"more": MORE.format(said=said)}); best = max(named, key=lambda c: p[c]); return (best, p["more"] < .5) if p[best] > .5 else ("", False)
    except Exception:
        log.exception("nobody could tell which language they want"); return "", False
def go_on_in(said: dict, now: str, asked_in: str = "", before: bool = True) -> dict:
    """{lang, asked_in, only}: the language of the next line. It follows the reader. asked_in: they have asked in this language for another one, and so it doesn't pull us back."""
    text = f"{said['heard']} ({said['heard_en']})" if said.get("heard_en") else said["heard"]; want, only = asked_language(text); spoken = sarvam.can_speak(said.get("lang"), now)
    if want:
        return {"lang": want, "asked_in": spoken if spoken != want else "", "only": only}
    short = len(said["heard"].split()) < 3 and before and sarvam.language_of(said["heard"]) in ("", now)      # an "ok" or a "haan" in the middle of a talk doesn't change its language
    return {"lang": now if short or spoken == asked_in else spoken, "asked_in": asked_in if short or spoken == asked_in else "", "only": False}

def main():
    """Casts the books on our own shelf, so that nobody waits for them. Read the file afterwards. Only books without a card."""
    from books.routes import OFF
    from voice.routes import on_shelf
    for path in sorted((sarvam.ROOT / "shared/books").glob("*.json")):
        raw = json.loads(path.read_text(encoding="utf-8")); b = on_shelf(raw); key = card_key(b)
        if key not in KEPT and raw.get("checked") and path.stem not in OFF:
            card = cast(b)
            if not card.get("plain"):
                KEPT[key] = {k: v for k, v in card.items() if k not in ("id", "title")} | {"at": b["id"]}; print(b["id"], json.dumps(KEPT[key], ensure_ascii=False)); FILE.write_text(json.dumps(KEPT, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

if __name__ == "__main__":
    main()
