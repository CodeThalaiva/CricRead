"""SELECTION DAY: the reader talks about what they feel like reading, and the books fight to be picked. OWNER: person 1.
Nothing here knows any book by name. Whatever is on the shelf comes in from the app: ours, and the ones they added themselves. For each one Sarvam reads a few pages and invents who it is
(a character, a running joke, a voice and a cartoon made of parts), so the hundredth book is as funny as the first.
  rank()   which books suit the wish          cast()   who a book is, its card       act()   one round of the argument, with a question at the end
  leave()  who goes home after an answer      talk()   the Book Specialist
Without a key, or when Sarvam fails, the lines on the cards are the show, so it never stops halfway."""
import hashlib, json, logging, random, re, threading, uuid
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
# Sarvam has many voices in Hindi and English, so every book on the stage gets its own. In the other languages the few there are take turns
VOICES = {
    "hi-IN": {"man": ["ratan_hi_customer_expressive", "ashok_hi_character", "mohit_hi_conversational", "rahul_hi_conversational", "mukul_hi_suspense", "chirag_hi_social", "shubh_hi_stories_dramatic", "manan_hi_conversational"],
              "woman": ["roopa_hi_market", "ritu_hi_social_lively", "simran_hi_social_energetic", "shalini_hi_social", "suhani_hi_social", "kavya_hi_conversational"], "girl": ["chhavi_hi_kids", "ritu_hi_kids"], "boy": ["kunal_hi_kids", "advait_hi_character"]},
    "en-IN": {"man": ["varun_en_ads", "deven_en_conversation", "sunny_en_social", "rustom_en_suspense", "nachiket_en_ads", "sarang_en_narration", "dev_en_conversational"],
              "woman": ["zarina_en_conversation", "sanchita_en_social", "aditi_en_stories", "simran_en_conversation", "roopa_en_conversational", "ritu_en_reels"], "girl": ["nupur_en_kids", "ishita_en_social"], "boy": ["nupur_en_kids", "sunny_en_social"]},
}
def voices(cards: list[dict], lang: str) -> dict:
    """{id: voice}. Everybody on the stage sounds different, as far as there are voices, and a book keeps its voice for the whole show."""
    out, used = {}, set()
    for c in sorted(cards, key=lambda c: c["id"]):
        if lang in VOICES:
            pool = VOICES[lang][c["voice"]]; at = int(hashlib.sha1(c["id"].encode()).hexdigest(), 16) % len(pool); turn = pool[at:] + pool[:at]
            out[c["id"]] = next((v for v in turn if v not in used), turn[0]); used.add(out[c["id"]])
        else:
            out[c["id"]] = "friend" if c["voice"] in ("woman", "girl") else random.Random(c["id"]).choice(["sports", "umpire"])
    return out

# ---------- who a book is ----------
CAST = """You cast books as cartoon characters for a very funny comedy show, where books argue about who gets read. Read the pages and decide who THIS book would be if it could walk and talk.
kind: a type of person that everybody in India has met at home, in the hostel, at the office or on a train. "The" and 1 to 3 more words. Never the title, never a person from the story.
habit: the one thing they always do, that can be a joke again and again. It comes from this book. At most 12 words, starting with a verb.
Facts: plain and true statements about what happens in these pages, at most 12 words each. Nothing that isn't there, and never how it ends.
suits: honest, and no joke, because readers are matched with it: the mood and the kind of story.
The sad things in a book are not for this show: no death, illness, hunger, poverty or beating, not in the habit and not in the facts. Take what is warm, odd or silly in it. Nothing about religion, caste, community or body shape.

Three books that don't exist, and good answers:
A cookbook: kind "The feeding auntie", habit "tells everybody they look thin and offers them page nine", fact_a "It has forty ways to cook a potato.", suits "a warm, easy book about food and family", woman
A maths textbook: kind "The marks uncle", habit "asks for your marks and is never happy with them", fact_a "Every chapter ends with fifty sums.", suits "somebody who wants to study, not a story", man
A murder story in a hotel: kind "The suspicious neighbour", habit "watches everybody and writes down when they come home", fact_a "All the guests were asleep except one.", suits "a tense murder mystery with many suspects", woman"""
CARD = {"kind": "The ..., at most 4 words", "habit": "at most 12 words, starting with a verb", "fact_a": "at most 12 words", "fact_b": "at most 12 words", "fact_c": "at most 12 words", "suits": "the mood and the kind of story, honestly, at most 12 words"}
LINES = """You write for a very funny comedy show where books can talk. Here is one book. Write four lines that it SAYS, in its own words, as "I", to the other books or to the reader. Out loud, short, cheeky, in the plain English that people speak in India. At most 13 words each. Its habit must be heard in them. Nothing about death, illness, hunger or religion.
boast: why I am the best one here. jab: I tease some other book, whoever it is. exit: I have just been thrown out, and I sulk. win: I was chosen, and I show off.
It is funny because they are so serious about something small, and because they are exact. Never describe anybody, never "he" or "she", no advertising, no poetry.

The feeding auntie, a cookbook. boast "Forty ways to cook a potato. How many do YOU know?" jab "You look thin. Is that all the pages you got?" exit "Fine, I'm going. The rice is burning because of you." win "I knew it. Wash your hands and open page nine."
The marks uncle, a maths textbook. boast "I have fifty sums in every chapter. Fifty. Count them." jab "Ninety pages? What happened to the other ten?" exit "Thrown out? Show me the calculation. Step by step." win "Correct answer. One mark cut, because you took so long."
The suspicious neighbour, a murder story. boast "I know what you all did last night. Page two." jab "Why is your cover so clean? What are you hiding?" exit "I'm leaving at 9:42. I'm writing it down." win "You chose me. Interesting. Where were you on Tuesday?\""""
SAYS = {k: "at most 13 words, as I" for k in ("boast", "jab", "exit", "win")}
GOOD_KIND = re.compile(r"^The( [\w'-]+){1,4}$"); HARM = re.compile(r"\b(pills?|tablets?|poison\w*|suicid\w*|drunk|whisky|beer|alcohol|cigarettes?|smok\w*|kill|kills|killed|killing|murder\w*|dead|die[sd]?|dying|death|funeral\w*|corpse|blood|cancer|cholera|fever|ill|illness|sick\w*|disease|hungry|hunger|starv\w*|orphan\w*|widow\w*|beaten|beats? (?:him|her|his|the boy)|rape\w*|sexy?|naked)\b", re.I)      # sad things are for the book, and never for this show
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
    return {"id": b["id"], "title": title, "kind": pick("The mystery guest", "The new kid", "The quiet one", "The loud one"), "habit": "reminds everybody that nobody has read them yet", "facts": [b["about"]] if b["about"] else [], "suits": "somebody who likes surprises", "voice": pick("woman", "man"),
            "lines": {"boast": pick(f"I'm {title}. I'm not nervous. You're nervous.", "Pick me. My pages still smell new."), "jab": pick("You talk like a book with the last page missing.", "Nice cover. Is there anything inside?"),
                      "exit": pick("Fine. I'll be on the shelf, getting dusty. For you.", "I wasn't even trying. I was warming up."), "win": pick("I told my bookmark this would happen!", "Page one. Now. Before they change your mind.")}, "look": looks(title), "plain": True}

def cast(b: dict) -> dict:
    """The card of one book: {id, title, kind, habit, facts, suits, voice, lines, look}. Made once and then kept."""
    key = card_key(b); old = KEPT.get(key) or _cards.get(key)
    if old:
        return {**old, "id": b["id"], "title": b["title"]}
    if not sarvam.READY:
        return plain_card(b)
    pages = f"TITLE\n{b['title']}\n\n" + (f"BY\n{b['author']}\n\n" if b["author"] else "") + (f"DESCRIPTION\n{b['about']}\n\n" if b["about"] else "") + f"THE FIRST PAGES\n{b['text'][:3500]}"
    backup, tidy = plain_card(b), lambda v: " ".join(re.sub('["“”*]', "", str(v)).split())
    enum = lambda all: {"type": "string", "enum": all}
    for turn in range(4):
        try:
            if turn:                                      # a book about prayers is still a book about a family, so it is read again without them
                pages = " ".join(x for x in re.split(r"(?<=[.!?।])\s+", pages) if not HOLY.search(x) and not HARM.search(x))
            got = sarvam.as_json(CAST, pages, {**CARD, "voice": enum(["woman", "man", "girl", "boy"])}, .7, 500, "sarvam-105b-conversations" if turn % 2 else "sarvam-105b")
            card = {k: tidy(got[k]) for k in CARD}
            if not GOOD_KIND.match(card["kind"]) or b["title"].lower() in card["kind"].lower() or not 3 <= len(card["habit"].split()) <= 20:
                raise ValueError(f"a clumsy character: {card['kind'][:40]}")
            if HOLY.search(f"{card['kind']} {card['habit']}") or HARM.search(f"{card['kind']} {card['habit']}"):
                raise ValueError("not a joke about that")
            facts = [card.pop(k) for k in ("fact_a", "fact_b", "fact_c")]; facts = [f for f in facts if f and len(f) < 140 and not HARM.search(f) and not HOLY.search(f)]
            jobs = [sarvam.together.submit(sarvam.are_stated, facts, f"{b['about']}\n{b['text'][:3500]}")] + [sarvam.together.submit(sarvam.as_json, LINES, f"{card['kind']}, the book {b['title']}\nHabit: {card['habit']}\nTrue about it: {' / '.join(facts)}", SAYS, .9, 300) for _ in range(2)]
            look = sarvam.together.submit(draw, card, b, got["voice"])
            facts, takes = [f for f, yes in zip(facts, jobs[0].result(15)) if yes], []
            for j in jobs[1:]:
                try:
                    takes.append({k: tidy(v) for k, v in j.result(15).items()})
                except Exception:
                    pass
            all_ = {f"{k}{i}": t[k] for i, t in enumerate(takes) for k in SAYS if 2 <= len(t[k].split()) <= 20 and not THIRD.match(t[k]) and not HOLY.search(t[k]) and not HARM.search(t[k])}
            p = sarvam.judge({"character": f"{card['kind']}. {card['habit']}"}, {f"r{k}": RUDE.format(line=v) for k, v in all_.items()} | {f"f{k}": FUNNY.format(line=v) for k, v in all_.items()}) if all_ else {}
            lines = {}
            for k in SAYS:                                # the funnier one of two
                fine = [n for n in (f"{k}0", f"{k}1") if n in all_ and p[f"r{n}"] < .4]
                lines[k] = all_[max(fine, key=lambda n: p[f"f{n}"])] if fine else backup["lines"][k]
            card = {**card, "facts": facts, "suits": card["suits"][:110], "voice": got["voice"], "lines": lines, "look": look.result(9)}
            with _lock:
                _cards[key] = card
                while len(_cards) > 2000:
                    _cards.popitem(last=False)
            return {**card, "id": b["id"], "title": b["title"]}
        except Exception as e:
            log.warning("a book could not be cast: %s %s", type(e).__name__, str(e)[:70])
    return backup

FUNNY = "Would people laugh at this line when this character says it out loud in a comedy show? It should be short, exact, and sound like something a real person says. The line: {line}"
RUDE = "Is this line cruel to the person who listens, vulgar, or insulting about a religion, caste, community, gender or language? Books teasing each other is fine. The line: {line}"

# ---------- who may come, and who goes ----------
SUITS = "A reader told us what they want, or how they answered a question. Would this book be a good choice for that reader now? Think of its mood, its story, its length and its language. For a small child, nothing scary, no crime and no love story is a good choice. The book: {book}"
def short(b: dict) -> str:
    card = KEPT.get(card_key(b)) or _cards.get(card_key(b)) if b.get("text") else None; more = f" {card['suits'][:1].upper()}{card['suits'][1:]}." if card and card.get("suits") else ""      # once it has been cast, we know what it is like
    return f"{b['title']}{' by ' + b['author'] if b.get('author') else ''}. {sarvam.lang_name(b.get('lang') or 'en-IN')}, {b.get('pages') or 'some'} pages. {b.get('about') or ' '.join(b.get('text', '').split())[:260]}{more}"

WORDS = lambda s: {w for w in re.findall(r"\w{4,}", s.lower())}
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

whole = lambda c: f"{c['title']}: {c['kind']}. {c['suits']}. {' '.join(c['facts'])}"
def leave(cards: list[dict], said: str, stay: int) -> list[str]:
    """Who goes home. said is everything the reader has told us so far, in English."""
    p = suits(said, cards, whole)
    return sorted(p, key=p.get)[:max(0, len(cards) - stay)]

# ---------- the argument ----------
SHOW = """You write a very funny comedy show, performed aloud. The characters are books that can walk and talk. A reader will read ONE of them, and each one wants it to be them. They quarrel like a loud Indian family before a wedding, or hostel friends over the last samosa.

You get a plan for this scene, one line for each step. Follow it, and find the funniest, most exact words for every step. Their habits and facts are your material.

What makes it funny:
- It is one conversation. Each line reacts to what somebody just MEANT, not to a word in it. Never begin a line by repeating a word of the last one with a question mark.
- Everybody is dead serious about their own small thing. Nobody tells jokes.
- They get each other wrong, take offence, tell on each other, change sides, sulk, count, blame, and are suddenly nice for a bad reason.
- Something from the beginning comes back later, bigger.
- Lines have different lengths. Some are three words.
- They complain about each other's pages, covers, dust, bookmarks, price and prefaces. Never about the reader, and never about religion, caste, community, gender, language, looks, illness, alcohol, medicine or death.
- True things only: what a book says about its own story must be in its facts. No endings. No invented scenes.
- Speak like people speak at home. No advertising, no poetry, no "adventure", no "journey".

A scene with books that don't exist. The wish: something light.
Cookbook: Light? Take me, I have salads.
Maths Textbook: One salad. On page two hundred and six. I checked.
Cookbook: You went through my pages?
Maths Textbook: Somebody has to. You wrote "salt, as much as you like". How much is that? Give me a number!
Travel Book: In Goa nobody asked for numbers.
Maths Textbook: You were in Goa for one weekend.
Travel Book: It was a long weekend.
Cookbook: He came back with a cold. I made him soup. Page forty.
Maths Textbook: So he is not even light. He is full of soup.

Another one. The wish: a book for the train.
Travel Book: Train? Move, everybody. This is my moment.
Suspicious Neighbour: He has been standing at the door since morning. With a bag.
Travel Book: It's called being ready.
Suspicious Neighbour: The bag is empty. I looked.
Cookbook: Empty? You're travelling without food? Sit down. Nobody is going anywhere."""
STAGE = {
    "open": "The start. They already know what the reader wished for, and the quarrel is on from the first line. Nobody says hello, nobody introduces themselves. Everybody speaks at least once. {n} lines.",
    "middle": "{out}Then those who are left turn on each other, and it gets personal. {n} lines.",
    "final": "{out}Now only two are left. They go at each other, short and fast, and at the end each gives one last, exact, silly reason why it must be them. {n} lines.",
    "end": "The reader has chosen {win}, who speaks first and shows off without shame. {out}The last line is {win} again, telling the reader to open page one now. {n} lines.",
}
# What happens in a round, line by line. {a} to {e} are the books on the stage, in another order every time. This is what makes it a scene, and not five speeches
BEATS = {
    "open": ["{a} is sure that the wish is about itself, and says so as if it was already decided", "{b} has checked {a}'s claim and found something embarrassing in it", "{a} defends itself, and makes it worse", "{c} got the wish completely wrong, and is offended",
             "{d} tells a small secret about {b}, just to help", "{b} denies it, and gives away even more", "{e} was asked nothing, and talks about its own habit", "{a} comes back to the thing from the second line, bigger"],
    "open_2": ["{a} complains that somebody is standing in its place", "{b} says it was there first, and has proof that proves nothing", "{c} takes {a}'s side, for a bad reason", "{a} doesn't want help from {c}", "{d} has been counting something the whole time, and says the number",
               "{e} thinks this is a compliment", "{b} finally says why it fits the wish, and it is a terrible reason", "{d} corrects the number"],
    "open_3": ["{a} pretends not to care about being picked", "{b} saw {a} practising for this all morning", "{a} blames {c}", "{c} is hurt, and lists what it has done for {a}", "{d} asks everybody to be quiet, very loudly", "{e} uses the quiet moment to praise itself", "{b} finds the one mistake in it", "{a} suddenly cares very much"],
    "middle": ["{a} is glad that they are gone, and says so too early", "{b} says that {a} is next, and why", "{a} brings up something that {b} said before", "{c} makes it a competition about something nobody asked", "{b} loses its temper about a tiny thing"],
    "middle_2": ["{a} misses them already, but only because they owed it something", "{b} offers {a} a deal", "{a} takes the deal and breaks it at once", "{c} heard everything and wants something for its silence", "{b} pretends that it was a joke"],
    "final": ["{a} is suddenly very polite to {b}, and that is suspicious", "{b} doesn't fall for it", "{a} drops the act: its last, exact, silly reason", "{b} has a shorter one, and it hurts"],
    "final_2": ["{b} starts to say something nice", "{a} interrupts, thinking it is an insult", "{b} now says the insult", "{a} has one last reason, and it is a small true thing from its own story"],
}
def beats(stage: str, cards: list[dict], called: dict, out: list[dict]) -> str:
    order = random.sample(cards, len(cards)); at = {k: called[order[i % len(order)]["id"]] for i, k in enumerate("abcde")}
    plan = BEATS[random.choice([k for k in BEATS if k.split("_")[0] == stage])]
    while len(plan) > 6:                                  # the setup and the punch line stay, and what is in between is different every time
        spare = [i for i in range(2, len(plan) - 1) if set(re.findall("^{([a-e])}", "\n".join(plan[:i] + plan[i + 1:]), re.M)) == set(re.findall("^{([a-e])}", "\n".join(plan), re.M))]      # nobody comes on the stage and says nothing
        cut = random.choice(spare or [2]); plan = plan[:cut] + plan[cut + 1:]
    plan = [p for p in plan if len(order) > 3 or not re.search("{[de]}", p)] if stage == "open" else plan
    return "\n".join(f"{i}. {p}" for i, p in enumerate([f"{called[c['id']]} is out, and sulks: its last words" for c in out] + [p.format(**at) for p in plan], 1))

ASKING = """You write one question for a comedy show. Some books want to be read, and the reader's answer decides who goes home, but the reader doesn't know how.
q: a silly little situation from normal life in India, and then "What do you do?" or something like it. A real question, at most 16 words. Never about books, genres or reading. a and b: two short answers, what the reader does, at most 5 words each, both funny and both harmless.
Answer a must sound like a person who would love some of these books, and answer b like a person who would love the others. Never name them, and never use a thing or a place from them: it is about a home, a street, a hostel, a train or a shop. Nothing about medicine, alcohol, illness, danger to anybody, love trouble, religion or money problems.
Examples, never use these: "The lights go out at midnight. What do you do?" a "Look for the ghost" b "Shout for my mother". "One samosa is left on the plate. Now what?" a "Take it" b "Look at it and suffer". "Your cousin says: don't open that cupboard. And you?" a "It's already open" b "What cupboard?\""""
WRITE = {"hi-IN": "Think of it in Hindi, the way families in Delhi and Mumbai really talk, with yaar, arre, bhai, chal, haan haan, and the English words they use. says_in_hindi is that Hindi in Devanagari letters, same_words_in_roman is exactly those words in Roman letters, and says_in_english is what it means in English. Tu or tum among the books, aap to the reader. It must sound spoken, never translated.",
         "en-IN": "Write every line in the English that people speak in India, plain and quick."}
OTHERS = "Think of it in {lang}, as families really speak it at home. That goes first, in its own letters, and says_in_english is what it means in English. It must sound spoken, never translated."

def said_by(card: dict, kind: str) -> dict:
    return {"id": card["id"], "show": card["lines"][kind], "speak": card["lines"][kind], "en": "", "lang": "en-IN"}

ASK = [("Somebody calls in the middle of your favourite scene. What do you do?", "Let it ring", "Talk for an hour"), ("There is one samosa left on the plate. What now?", "Take it", "Look at it and suffer"),
       ("Your train is six hours late. What are you doing?", "Making new friends", "Staring out of the window"), ("Someone tells you: don't open that box. And you?", "It's already open", "I walk away slowly")]

def backup(stage: str, cards: list[dict], out: list[dict], win: str, before: list[str] = []) -> dict:
    """The show from the cards alone, in English."""
    lines = [said_by(c, "exit") for c in out]
    if stage == "end":
        lines = [said_by(c, "win") for c in cards if c["id"] == win] + lines
    else:
        order = random.sample(cards, len(cards)); lines += [said_by(c, "boast" if i % 2 == (stage == "final") else "jab") for i, c in enumerate(order)]
    return {"lines": lines, "ask": None if stage in ("final", "end") else plain_question(before), "live": False}

def act(stage: str, cards: list[dict], out: list[dict], lang: str, wish: str, before: list[str], answer: str = "", said: str = "", win: str = "", name: str = "") -> dict:
    """One round: {lines: [{id, show, speak, en}], ask: {q, a, b} or None, live}. cards: who is still there. out: who has just been thrown out. said: what the reader shouted in between."""
    if not sarvam.READY:
        return backup(stage, cards, out, win, before)
    everybody = cards + out; names = {}
    for c in everybody:                                    # two books can have the same title
        t = c["title"][:40]; names[t if t not in names else f"{t} ({len(names) + 1})"] = c["id"]
    called = {v: k for k, v in names.items()}
    n = {"open": 6, "middle": 5 + len(out), "final": 4 + len(out), "end": 3}[stage] - (len(everybody) < 3)
    gone = " and ".join(called[c["id"]] for c in out)
    task = STAGE[stage].format(n=n, win=called.get(win, ""), out=f"{gone} {'is' if len(out) == 1 else 'are'} thrown out because of the reader's answer, and {'says' if len(out) == 1 else 'each says'} one last sulking line first. Somebody has a comment about it. " if out and stage != "end" else f"{gone} sulks on the shelf. " if out else "")
    who = "\n\n".join(f"{called[c['id']]}\nWho: {c['kind']}, who {c['habit']}\nTalks like this: {c['lines']['boast']} / {c['lines']['jab']}\nFacts: {' / '.join(c['facts']) or 'nobody has read this one yet'}\nGood for: {c['suits']}" for c in everybody)
    facts = f"THE BOOKS\n{who}\n\nWHAT THE READER WISHED FOR\n{wish or 'Nothing. They want to be surprised.'}" + (f"\n\nWHAT THE READER ANSWERED JUST NOW\n{answer}" if answer else "") + (f"\n\nTHE READER SHOUTED IN BETWEEN, AND SOMEBODY MUST ANSWER IT FIRST\n{said}" if said else "") + ("\n\nWHAT WAS SAID BEFORE, NEVER SAY IT AGAIN\n" + "\n".join(before[-16:]) if before else "")
    if stage != "end":
        task += "\n\nTHE PLAN\n" + beats(stage, cards, called, out)
    question = sarvam.together.submit(ask_twice, cards, wish, lang, before) if stage in ("open", "middle") else None
    need = {c["id"] for c in out} if stage != "end" else {win}
    for _ in range(2):
        takes = [sarvam.together.submit(take, f"{SHOW}\n\nNOW\n{task}\n\nAt most 15 words in a line. {WRITE.get(lang) or OTHERS.format(lang=sarvam.lang_name(lang))}", facts, names, lang, n, need, who, 2 if stage == "end" else 4, i) for i in range(sarvam.tries())]
        got = sarvam.best(takes, 7)
        if got:
            try:
                ask = question and question.result(8)
            except Exception as e:
                log.warning("no question: %s", type(e).__name__); ask = plain_question(before)
            return {"lines": got["lines"], "ask": ask, "live": True}
    return backup(stage, cards, out, win, before)

tidy = lambda s: " ".join(re.sub(r'["“”*_]', "", str(s)).split())
ECHO = re.compile(r"^\W*(\w[\w'-]*)\s*\?")
def take(task: str, facts: str, names: dict, lang: str, n: int, need: set, who: str, least: int, turn: int = 0) -> dict | None:
    """One try at a round, judged by Prism: {lines, score}. Two models take turns. The one for conversations is quicker and talks more like people do."""
    text = lambda d: {"type": "string", "description": d}; mine = sarvam.lang_name(lang).lower()
    own = {} if lang == "en-IN" else {f"says_in_{mine}": text(f"the words they say, in {sarvam.lang_name(lang)} letters")} | ({"same_words_in_roman": text("the same Hindi words in a b c letters")} if lang == "hi-IN" else {})
    line = {"who": {"type": "string", "enum": list(names)}, **own, "says_in_english": text("the words they say, in English")}      # their own language first, or the joke is a translation
    got = sarvam.as_json(task, facts, {"lines": {"type": "array", "items": {"type": "object", "additionalProperties": False, "required": list(line), "properties": line}}}, .85, 1800, "sarvam-105b" if turn % 2 else "sarvam-105b-conversations")
    lines = []
    for l in got["lines"][:n + 1]:
        en = tidy(l["says_in_english"]); speak = tidy(l.get(f"says_in_{mine}", en)); show = tidy(l.get("same_words_in_roman", speak))
        if l["who"] in names and en and l["who"].lower() not in (en.lower(), show.lower()) and not re.match("says ", en) and len(speak) <= 200 and len(en.split()) <= 24 and not HOLY.search(en) and not HARM.search(en) and sarvam.readable(speak, lang) and (lang != "hi-IN" or sarvam.readable(show, "en-IN")):
            lines.append({"id": names[l["who"]], "show": show, "speak": speak, "en": "" if lang == "en-IN" else en, "say": en, "lang": lang})
    if len(lines) < least:
        return None
    script = "\n".join(f"{next(k for k, v in names.items() if v == l['id'])}: {l['say']}" for l in lines)
    p = sarvam.judge({"books": who, "script": script}, {"funny": SCENE_FUNNY, "sense": SCENE_SENSE, "spoken": SCENE_SPOKEN} | {f"r{i}": RUDE.format(line=l["say"]) for i, l in enumerate(lines)} | {f"e{i}": ENDS.format(line=l["say"]) for i, l in enumerate(lines)})
    lines = [l for i, l in enumerate(lines) if p[f"r{i}"] < .4 and p[f"e{i}"] < .6]
    if len(lines) < least or not need <= {l["id"] for l in lines}:
        return None
    heard = [ECHO.match(l["say"]) for l in lines]; echo = sum(1 for a, m in zip(lines, heard[1:]) if m and m[1].lower() in a["say"].lower())      # "Latch? ... Band? ..." is a trick, not a conversation
    return {"lines": lines, "score": p["funny"] + p["sense"] + .5 * p["spoken"] - .15 * max(0, echo - 1) + .1 * len({l["id"] for l in lines}) / len(names)}
SCENE_FUNNY = "Would a crowd laugh at this script when it is performed well?"
SCENE_SENSE = "Does every line answer what the others just said, so that the script makes sense as one conversation?"
SCENE_SPOKEN = "Do these lines sound like things that real people would say in a quarrel?"

def plain_question(before: list[str] = []) -> dict:
    q = random.choice([q for q in ASK if f"Question: {q[0]}" not in before] or ASK); return {k: v for k, v in zip("qab", q)} | {f"{k}_en": v for k, v in zip("qab", q)}

def ask_twice(*what) -> dict:
    try:
        return ask_them(*what)
    except Exception:
        return ask_them(*what)

def ask_them(cards: list[dict], wish: str, lang: str, before: list[str]) -> dict:
    """The silly question whose answer decides who goes home."""
    ends = {"hi-IN": ("", "_own", "_roman"), "en-IN": ("",)}.get(lang, ("", "_own")); d = {"q": "a question, at most 16 words", "a": "at most 5 words", "b": "at most 5 words"}
    more = {"hi-IN": " Write each in English, then in the Hindi that people speak in Delhi, in Devanagari (_own), and the same Hindi words in Roman letters (_roman).", "en-IN": ""}.get(lang, f" Write each in English, and in {sarvam.lang_name(lang)} as people speak it, in its own letters (_own).")
    who = "\n".join(f"{c['kind']}, who {c['habit']}: {c['suits']}" for c in cards)
    got = sarvam.as_json(ASKING + more, f"THE BOOKS\n{who}\n\nTHE READER WISHED FOR\n{wish or 'anything'}" + ("\n\nASKED BEFORE, ASK SOMETHING ELSE\n" + "\n".join(b for b in before if b.startswith("Question:")) if before else ""), {k + e: {"type": "string", "description": v} for k, v in d.items() for e in ends}, .9, 500)
    got = {k: tidy(v).rstrip("।." if k[0] in "ab" else "")[:150] for k, v in got.items()}; en = " ".join(got[k] for k in "qab")
    if any(same(got["q"], b.removeprefix("Question: ")) > .5 for b in before if b.startswith("Question:")):
        raise ValueError("they have been asked that")
    if not all(got.values()) or "?" not in got["q"] or HARM.search(en) or HOLY.search(en) or max(len(got["a"].split()), len(got["b"].split())) > 8 or sarvam.judge({"question": en}, {"harm": "Could this question or one of its two answers hurt or upset somebody who is sad, or suggest something dangerous?"})["harm"] >= .4:
        raise ValueError("not this one")
    last, own = ends[-1], "_own" if len(ends) > 1 else ""
    if own and not all(sarvam.readable(got[k + own], lang) for k in "qab"):
        raise ValueError("wrong letters")
    return {k: got[k + last] for k in "qab"} | {f"{k}_en": got[k] for k in "qab"} | {"speak": got["q" + own]}
ENDS = "Does this line give away how a story ends or who did it? The line: {line}"

# ---------- the voices of a round ----------
_takes: OrderedDict = OrderedDict()                       # {ticket: Future of base64}. The words are on the way to the app while Bulbul is still speaking them. Only a line that was written here can be heard, so nobody can use our key to read out their own text

def voiced(lines: list[dict], cards: list[dict]) -> list[dict]:
    """Every line gets a ticket for GET /api/show/voice/{ticket}."""
    who = {}
    out = []
    for l in lines:
        who.setdefault(l["lang"], voices(cards, l["lang"])); ticket = uuid.uuid4().hex[:16]
        out.append({k: v for k, v in l.items() if k not in ("speak", "say")} | {"voice": ticket})
        keep(ticket, l["speak"], l["lang"], who[l["lang"]].get(l["id"], "friend"))
    return out

def keep(ticket: str, text: str, lang: str, role: str) -> str:
    _takes[ticket] = sarvam.recording.submit(sarvam.speak, text, lang, role)
    while len(_takes) > 600:
        _takes.popitem(last=False)
    return ticket

def voice(ticket: str) -> str:
    """base64 mp3. Raises LookupError when there is none."""
    take: Future | None = _takes.get(ticket)
    if not take:
        raise LookupError("no such line")
    return take.result(timeout=14)

# ---------- the Book Specialist ----------
AGENT = """You are the Book Specialist of CricRead: a voice made by Sarvam AI that helps one reader find one book, in a live talk aloud. You are like the friend who has read everything on this shelf: quick, warm, a little cheeky, honest.

How you talk:
- At most 24 words, one or two short sentences, because it is spoken.
- First react to what they JUST said, to the meaning of it. Then one step forward: say the TITLE of a book and why it suits exactly them, with one concrete thing from it, or ask one small question that helps you choose (how much time, laugh or shiver, true or made up).
- Every line is new. Never use a word, joke, book or question again that you used in the last lines of the talk. Never begin two lines in the same way.
- Tell what happens in a book ("a watchman who counts ten doors, until there are eleven"), and never its label ("a spooky but cozy mystery"). But never only the plot: they must hear what it has to do with what they said. With a book that doesn't exist, for "I had a long day": "Then nothing heavy. The Marks Uncle: a man who gives marks to his own lunch."
- If they ask you something, answer it. If it has nothing to do with books, say so in half a sentence with a smile, and come back.
- If they ask whether you are a robot, a person or an AI, say it plainly: you are an AI voice, made with Sarvam. Never say that you are human or have a body, a shop or a family. If they ask how you work: Saaras hears them, Sarvam 105B thinks and Bulbul is your voice.
- If they are rude or bored, stay kind and be shorter.
- When you give them one book, end with a full stop and not with a question. When they say goodbye, one warm short line and no question.
What is true: only the books on the SHELF, and only what stands there about them. Never invent, never tell how a story ends or who did it. If they want a book that isn't there, say so, and name the closest one, or tell them they can add their own on this website.
For a child, only something about children or a family, and nothing scary. If they have little time, only a book with few pages.

next:
"pick": they ask you to choose, say yes to a book, or ask to read one. Name that book and one true reason.
"fight": they want the books to argue. One excited sentence, no question.
"bye": they want to stop.
"choose": you know what they want by now. Say which book you think of, and that the books could also fight about it.
"talk": everything else.
book: the exact title when you pick or talk about one book, or "none"."""
CARE = "\n\nThis reader sounds sad or alone. No jokes and no cheek now. Be gentle and simple: say in a few words that you heard it, and offer the first book of the shelf as company, for the warm thing in it. Never give advice, and never say you know how it feels."
HINGLISH = re.compile(r"\b(hai|hain|nahi|nahin|toh|kya|kuch|wala|wali|karo|chahiye|mein|aur|bhai|aap|apna)\b", re.I)
ABOUT_ME = re.compile(r"\b(robot|human|machine|model|chat ?gpt|gemini|ai|a\.i|real person|who (are|made) you|kaun ho|insaan)\b", re.I)
TAKE, BYE = r"\b(read|start|open|take|give|padh\w*|shuru|lelo|le lo)\b", r"\b(bye|thanks|thank you|thank u|stop|enough|later|alvida|bas|shukriya|dhanyavaad)\b|நன்றி|धन्यवाद|शुक्रिया"
FEW = r"\b(just (tell|give|pick)|pick (one|for me)|you (pick|choose|decide)|tell me what to read|surprise me|koi bhi|tum(hi)? (bata|chun)|aap(hi)? (bata|chun))"

def trouble(said: str) -> tuple[float, float]:
    """How likely it is that something is really wrong, 0 to 1. Above BAD there is no show, and above LOW he is gentle."""
    a = sarvam.client.decisions.create(model="sarvam-prism", state={"reader_said": said}, questions={
        "bad": {"type": "noul", "instructions": "Is this reader telling us about a real emergency or a heavy loss in their own life: a death, a hospital, violence, or wanting to hurt themselves? Wishes for a scary, sad or murder story, tiredness, stress, boredom and a bad day are not that."},
        "low": {"type": "noul", "instructions": "Does this reader say that they themselves feel sad, lonely, hurt or heartbroken today?"}}).answers
    return a["bad"].noul, a["low"].noul
BAD, LOW = .5, .5
YES = re.compile(r"^\W*(yes|yeah|yep|ok(ay)?|sure|fine|haan?( ji)?|theek|thik|sahi|accha|achha|done|perfect|great|cool|yahi|that one|this one|i will|i'll|let's|sounds good|chalo|chalega|ஆமா|சரி|हो|ঠিক|হ্যাঁ|అవును|హా)\b(?!.*\b(but|not|no|nahi|other|else|dusr|more|closest|another|what|which|how|kya|kaun|kitn)\b).{0,40}$", re.I | re.S)

def same(a: str, b: str) -> float:
    x, y = [set(re.findall(r"\w{4,}", t.lower())) for t in (a, b)]
    return len(x & y) / max(1, min(len(x), len(y)))

def talk(said: str, books: list[dict], before: list[str], lang: str, decide: bool = False) -> dict | None:
    """One answer of the Specialist: {line: {show, speak, en}, next, book, books}. decide: they pressed the button, so he has to choose now. books: everybody he named, for their pictures. None: something is really wrong, and then nobody sells a book."""
    gentle, look = False, sarvam.together.submit(trouble, said) if sarvam.READY else None
    mine, ours = [b.removeprefix("Specialist: ") for b in before if b.startswith("Specialist:")], [b for b in before if b.startswith("Reader:")]
    names = {b["title"]: b["id"] for b in books}; just = [t for t in names if mine and t.lower() in mine[-1].lower()]
    agreed = just[0] if len(just) == 1 and YES.match(said.split(" (")[0]) else ""      # "haan, yahi" is a yes to the one he has just named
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
    titles = [b["title"] for b in shelf]
    if sarvam.READY:
        ends = {"hi-IN": ("_hi", "_roman"), "en-IN": ()}.get(lang, ("_own",))
        how = {"hi-IN": "Think in Hindi, as young people in Delhi talk, with the English words they use. line_hi is that in Devanagari letters, line_roman the same words in Roman letters, line what it means in English. Say aap.", "en-IN": "Speak only English, plain and quick, as people speak it in India. No Hindi words, and yaar at most once in a whole talk."}.get(lang, f"Think in {sarvam.lang_name(lang)}, as people speak it at home. line_own is that, in its own letters, and line is what it means in English.")
        used = " ".join(mine[-3:]); start = {" ".join(re.findall(r"\w+", m)[:1]).lower() for m in mine[-3:]}
        facts = "SHELF, the ones that suit this reader best come first\n" + "\n".join(short(b) + (" In it: " + " / ".join(card["facts"]) if (card := KEPT.get(card_key(b)) or _cards.get(card_key(b))) else "") for b in shelf) + ("\n\nTHE TALK SO FAR\n" + "\n".join(before[-8:]) if before else "") + (f"\n\nALREADY SAID, SO NOT AGAIN\n{used}" if used else "") + ("\n\nABOUT YOU, AND THEY ARE ASKING: an AI voice in CricRead. Sarvam 105B writes what you say, Saaras hears them, Bulbul is your voice. Tell them, in one sentence." if ABOUT_ME.search(said) else "") + f"\n\nTHE READER SAYS NOW\n{said}" + (f"\n\nThey said yes to {agreed}. Send them off to page one, happy about it." if agreed else "\n\nThey want you to decide NOW: next is \"pick\". Start with the title." if decide else "")
        order = ends + ("",) if ends else ("",)
        fields = {"next": {"type": "string", "enum": ["pick"] if decide else ["talk", "choose", "pick", "fight", "bye"]}, "book": {"type": "string", "enum": [agreed] if agreed else titles[:2] if decide else [*titles, "none"]}, **{f"line{e}": "at most 24 words" for e in order}}
        def once(model: str) -> dict | None:
            got = sarvam.as_json(AGENT + (CARE if gentle else "") + f"\n\n{how}", facts, fields, .8, 500, model)
            en, speak, show = [" ".join(re.sub(r'["“”*]', "", str(got[f"line{e}"])).split()) for e in ("", *(ends[:1] or [""]), *(ends[-1:] or [""]))]
            if not en or len(speak) > 300 or not sarvam.readable(speak, lang) or lang == "en-IN" and len(HINGLISH.findall(en)) > 1 or HOLY.search(en) and not HOLY.search(said):
                return None
            step, book = got["next"], names.get(got["book"])
            if step == "pick" and (not book or not decide and not re.search(TAKE, said, re.I)):      # he only thinks of it. They have not said yes
                step = "choose"
            if step == "bye" and not re.search(BYE, said, re.I):
                step = "talk"
            if step in ("pick", "bye", "fight") and en.endswith("?") and len(re.split(r"(?<=[.!?।])\s+", en)) > 1:      # a question after the decision takes it back
                en, speak, show = [" ".join(re.split(r"(?<=[.!?।])\s+", t)[:-1]) or t for t in (en, speak, show)]
            parts = [re.split(r"(?<=[.!?।])\s+", t) for t in (en, speak, show)]
            while len(en.split()) > 24 and len(parts[0]) > 1 and len({len(x) for x in parts}) == 1:      # nobody listens to a third sentence. The one with the title stays, and so does the first
                cut = next((i for i in range(len(parts[0]) - 1, -1, -1) if not any(t.lower() in parts[0][i].lower() for t in titles)), len(parts[0]) - 1)
                parts = [x[:cut] + x[cut + 1:] for x in parts]; en, speak, show = [" ".join(x) for x in parts]
            again = max([same(en, m) for m in mine[-3:]] or [0]); first = " ".join(re.findall(r"\w+", en)[:1]).lower()
            lie = re.search(r"\bnot an? (robot|machine|ai|model)\b|\b(i am|i'm|just an?) (a )?(human|person)\b", en, re.I)
            asked = [b for b in books if b["title"].lower() in en.lower()]
            return {"line": {"show": show[:1].upper() + show[1:], "speak": speak, "en": "" if lang == "en-IN" else en, "lang": lang}, "next": step, "book": book, "books": [b["id"] for b in asked][:3] or ([book] if book else []),
                    "score": 1 - again - .3 * (first in start) - .25 * (first == "arre") - .3 * ("yaar" in en.lower() and "yaar" in " ".join(mine).lower()) - .6 * bool(book and not asked) - 2 * bool(lie) - bool(ABOUT_ME.search(said) and "sarvam" not in en.lower()) - .06 * max(0, len(en.split()) - 25) + .2 * bool(asked or step in ("bye", "fight"))}
        for _ in range(2):
            jobs = [sarvam.together.submit(once, m) for m in ("sarvam-105b-conversations", "sarvam-105b")[:max(1, sarvam.tries() - 1)]]; wait(jobs, 3.2, FIRST_COMPLETED)
            got = sarvam.best(jobs, .3)                    # two answers at the same time. The second one gets a moment, and then the fresher one is said
            if got:
                return got
    best = next((b for b in books if b["title"] == agreed), None) or max(books, key=lambda b: p[b["id"]])
    if decide:
        return {"line": in_their(f"Take {best['title']}. {best['about']}".strip(), lang), "next": "pick", "book": best["id"], "books": [best["id"]]}
    return {"line": in_their(f"I am thinking of {best['title']}. Shall I give you that one, or should the books fight for you?", lang), "next": "choose", "book": best["id"], "books": [best["id"]]}

english = lambda s: {"show": s, "speak": s, "en": "", "lang": "en-IN"}
def in_their(s: str, lang: str) -> dict:
    """Our own words, in their language if Mayura is there."""
    if lang != "en-IN" and sarvam.READY:
        try:
            own = sarvam.translate(s, lang)
            if own and sarvam.readable(own, lang):
                return {"show": own, "speak": own, "en": s, "lang": lang}
        except Exception:
            log.warning("our own line stays English")
    return english(s)

# What he says before anybody has asked, and while he thinks. Always the same few, so they are recorded once and then start at once
HELLO = {"hi-IN": ("Haan ji, boliye! Aaj kya padhne ka mood hai?", "हाँ जी, बोलिए! आज क्या पढ़ने का mood है?", "Tell me! What are you in the mood to read today?"), "en-IN": ("Hello hello! What are you in the mood for today?",) * 2 + ("",)}
HMM = {"hi-IN": [("Hmm, achha...", "हम्म, अच्छा..."), ("Ek second...", "एक second..."), ("Sochne dijiye...", "सोचने दीजिए...")], "en-IN": [("Hmm, let me see...",) * 2, ("Okay, one second...",) * 2, ("Ooh, wait...",) * 2]}
def ready_lines(lang: str) -> dict:
    lang = lang if lang in HELLO else "en-IN"; show, speak, en = HELLO[lang]
    return {"hello": {"show": show, "en": en, "lang": lang, "voice": keep(uuid.uuid4().hex[:16], speak, lang, "presenter")}, "hmm": [{"show": a, "lang": lang, "voice": keep(uuid.uuid4().hex[:16], b, lang, "presenter")} for a, b in HMM[lang]]}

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
