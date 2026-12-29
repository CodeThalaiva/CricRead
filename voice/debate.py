"""SELECTION DAY, the argument: books debate, aloud, which of them this reader should take home. OWNER: person 1. voice/show.py makes the cards, and voice/routes.py is the web side.

How it works, for any book:
  1. When a book is cast, we find its true moments (tales), checked against its pages, what an honest friend would warn about, and for whom it is good.
  2. For a round the engine plans the argument: which tale suits this wish, who finds the catch in whom, who has to defend itself. That is logic, so no model invents it.
  3. 105B writes the scene from that plan, several times at once. Prism reads every line (does it answer, is it clear, true, natural, do people smile), and the best version of each line is said.
  4. The host, the Book Specialist, says what the fight is about, asks a question that belongs to it, and says why somebody goes home.
  5. Bulbul speaks each line in one breath, in the mood of that moment. Glued sentence by sentence the melody moves by 11 semitones, in one breath and at full expression by 16. The app lets people speak into each other."""
import logging, random, re
from concurrent.futures import FIRST_COMPLETED, wait
from voice import sarvam, show

log = logging.getLogger("voice")
HOST = "host"

# ---------- what a book knows about itself ----------
DOSSIER = """You read the first pages of a book, so that somebody can later talk a stranger into reading it. The stranger knows nothing about it: no name, no place, no plot.
pitch: what this book is, in one plain sentence that anybody understands at once. Who, where, and what is strange or wants to happen. At most 18 words.
thing_1 to thing_8: eight different things that really happen or are really there in these pages. Each one is a small, concrete picture that makes somebody curious, smile or shiver. Nobody has a name: say who they are ("a schoolboy", "the farmer's wife", "a strict teacher"). Only a name that the whole world knows may stay. At most 16 words each. Every one makes sense alone, so it never begins with he, she or they. Not the same thing twice: people, places, funny moments, odd objects, something somebody says, something unexplained.
good: for whom and for which mood it is right, honestly, at most 12 words.
weak: what an honest friend would warn about: slow start, long, old language, sad, childish, nothing happens at first. At most 8 words.
Only what stands in the text. Never how it ends. Leave out death, illness, hunger, drinking, beating, violence, prayers, gods and how people look: if the pages are full of it, take the people, their quarrels, their tricks and their small habits."""
CLEAR = "Would somebody who has never heard of this book understand this at once, when they hear it only one time? The line: {line}"
CURIOUS = "Somebody at a tea stall tells this about a book. Would a stranger smile, or lean forward and want to know more? What they hear: {line}"
ALONE = re.compile(r"^(he|she|they|his|her|their|it|its|this|that)\b", re.I)      # nobody knows who "he" is
MAX_TALES = 8

def facts_of(b: dict) -> dict:
    keys = {"pitch": "at most 18 words", **{f"thing_{i}": "at most 16 words" for i in range(1, 9)}, "good": "at most 12 words", "weak": "at most 8 words"}; text = f"{b['about']}\n{b['text'][:9000]}"
    kind = " ".join(x for x in re.split(r"(?<=[.!?।])\s+", b["text"][:9000]) if not show.HARM.search(x) and not show.HOLY.search(x)) if re.search("[a-z]{4}", b["text"][:300]) else b["text"][:9000]; have: list[str] = []; last = {}      # what is sad or holy is left out before the book is read, so that it finds something else
    for turn in range(3):
        try:
            got = {k: show.tidy(v) for k, v in sarvam.as_json(DOSSIER, f"TITLE {b['title']}\nBY {b['author']}\nABOUT {b['about']}\n\n{kind}" + ("\n\nWE HAVE THESE ALREADY, FIND OTHERS\n" + "\n".join(have) if have else ""), keys, .6, 900, "sarvam-105b" if turn % 2 == 0 else "sarvam-105b-conversations").items()}
            last = got
            things = [t for t in dict.fromkeys(got[f"thing_{i}"] for i in range(1, 9)) if 4 < len(t.split()) < 28 and not ALONE.match(t) and not show.HARM.search(t) and not show.HOLY.search(t)]
            things = [t for t, yes in zip(things, sarvam.are_stated(things, text)) if yes]
            for t in things:                              # the same moment in other words is not another moment
                if all(show.same(t, h) < .5 for h in have): have.append(t)
            if len(have) < 6 and turn < 2 or show.HARM.search(got["pitch"]) or show.HOLY.search(got["pitch"]):
                raise ValueError(f"only {len(have)} things so far")
            return {"pitch": got["pitch"][:200], "things": have, "good": got["good"][:120], "weak": got["weak"][:90]}
        except Exception as e:
            log.warning("a book kept its secrets: %s %s", type(e).__name__, str(e)[:70])
    return {"pitch": b["about"], "things": have or ([b["about"]] if b["about"] else []), "good": last.get("good") or "somebody who likes surprises", "weak": last.get("weak") or f"{b.get('pages') or 'nobody knows how many'} pages, and nobody has read it yet"}

def told(know: dict) -> list[dict]:
    """Its true moments, the ones that make a stranger curious first."""
    things = know["things"][:MAX_TALES + 4]; p = sarvam.judge({"book": know["pitch"]}, {f"{q}{i}": Q.format(line=t) for i, t in enumerate(things) for q, Q in (("c", CLEAR), ("s", CURIOUS))}) if things else {}
    return sorted(({"en": t, "score": round(p[f"c{i}"] + 1.5 * p[f"s{i}"], 2)} for i, t in enumerate(things)), key=lambda t: -t["score"])[:MAX_TALES]

# ---------- the plan of a round ----------
FITS = "A reader told us what they want. Would they lean forward when they hear this, because it is what they asked for? What they hear: {tale}"
def ready(cards: list[dict], said: str, used: set) -> dict:
    """{id: its tales, the one that suits this reader best first}. Nobody tells the same thing twice in one show."""
    out = {}
    def order(c):
        fresh = [t for t in c.get("tales", []) if t["en"] not in used] or c.get("tales", [])
        if len(fresh) < 2 or not said or not sarvam.READY:
            return fresh
        p = sarvam.judge({"reader": said}, {f"t{i}": FITS.format(tale=t["en"]) for i, t in enumerate(fresh)}); return [t for _, t in sorted(((p[f"t{i}"] + .5 * t.get("score", 0) + random.random() * .06, t) for i, t in enumerate(fresh)), key=lambda x: -x[0])]
    jobs = {c["id"]: sarvam.together.submit(order, c) for c in cards}
    for c in cards:
        try:
            out[c["id"]] = jobs[c["id"]].result(6)
        except Exception:
            out[c["id"]] = c.get("tales", [])
    return out

SHOWS_IT = "Say to the person, as you, what their last answer shows about what they need tonight. One short sentence, kind and a little cheeky. Name no book, and don't say who has to go."
def announced(fact: tuple, lang: str) -> dict:
    """Who goes and who has won is said by the engine and never by a model: once it had thrown out a book that was still standing there."""
    kind, some, rest = fact
    if kind == "two": return show.ours(lang, "both", a=some[0], b=some[1])
    if kind == "won": return show.ours(lang, "won", a=some[0])
    said = show.ours(lang, "out2", a=", ".join(some[:-1]), b=some[-1]) if len(some) > 1 else show.ours(lang, "out1", a=some[0])
    if rest: more = show.ours(lang, "left", a=rest[0], b=rest[1]); said |= {k: f"{said[k]} {more[k]}".strip() for k in ("show", "speak", "en")}
    return said

def steps(stage: str, cards: list[dict], out: list[dict], tales: dict, win: str, said: str) -> list[dict]:
    """The argument, line by line: who speaks, what they are up to, and which true moment they tell. cards: the one that suits the reader best comes first."""
    T = lambda c, i=0: (tales.get(c["id"]) or [])[i:i + 1]; N = lambda c: c["title"]
    weak = lambda c: f"it is {c['pages']} pages long" if (c.get("pages") or 0) > 60 else c["weak"].rstrip(".").lower()
    def line(c, does, most, tale=None, mood="normal", cuts=False, fact=None): return {"fact": fact, "id": c["id"] if isinstance(c, dict) else c, "does": does, "most": most, "tale": tale[0] if tale else None, "mood": mood, "cuts": cuts}
    defend = lambda c, by: line(c, f"Caught by {by}. One short, shameless answer to exactly that catch, with a number or a thing that is really in you.", 7, mood="quick", cuts=True)
    names = lambda some: " and ".join(N(c) for c in some); s = []
    if said:
        s.append(line(cards[0], f"The person has just called out: \"{said}\". Answer that first, honestly, a little caught out.", 16, mood="slow_start"))
    if stage == "open":
        a, b, *rest = cards; m = rest.pop() if rest else None      # m doesn't fit the wish at all, and is funny because of that
        s += [line(a, "Sure that the person means you, as if it was settled. Tell your moment, and why that is exactly what they asked for.", 14, T(a), "proud"),
              line(b, f"A slow, unwilling yes to the thing that {N(a)} has told. Then BUT: the catch about {N(a)}, and why it matters to this person. The catch: {weak(a)}.", 13, mood="grudging"), defend(a, N(b))]
        if not rest or len(cards) < 5: s.append(line(b, "Now you: tell your moment, and in what way that is more what this person asked for.", 14, T(b), "excited"))
        if m: s.append(line(m, "Honest: you are not at all what this person asked for, and you know it. But there is one thing you have to tell them anyway.", 15, T(m), "slow_start"))
        for i, c in enumerate(rest):
            s.append(line(c, f"Tease {N(m)}, in a friendly way, about exactly the thing that it has just told. Then tell your own moment." if i == 0 else "You have been quiet and listened. Now you turn to the person, warmly: what you have understood about them from their wish, and then your moment.", 15, T(c), "teasing" if i == 0 else "soft"))
    elif stage == "middle":
        a, b, *rest = cards
        if out: s.append(line(HOST, SHOWS_IT, 13, mood="host", fact=("out", [N(c) for c in out], [])))
        s += [line(c, "Thrown out. One sentence, hurt and proud: begin to tell your moment, and stop, because now they will never find out how it goes on.", 11, T(c), "hurt") for c in out[:1]]
        s += [line(c, "Thrown out too, and there is nothing to add. Three or four words, dry, on the way to the door.", 4, mood="dry") for c in out[1:]]
        s += [line(a, "Use the person's own answer as proof that they mean you, and tell another moment.", 14, T(a), "excited"), line(b, f"You don't let that stand: find the hole in what {N(a)} has just told, with real logic.", 10, mood="teasing", cuts=True)]
        s += [line(b, "Now your own moment, and why it is the better one for this person.", 14, T(b), "proud"), *[line(c, f"You have heard both. Pick up one thing that {N(a)} or {N(b)} has just told, and then your own moment.", 15, T(c), "excited") for c in rest]]
    elif stage == "final":
        a, b = cards[:2]
        s.append(line(HOST, SHOWS_IT, 13, mood="host", fact=("out", [N(c) for c in out], [N(a), N(b)])) if out else line(HOST, "Say to the person that this will be a close one, short and excited. Name no book.", 10, mood="host", fact=("two", [N(a), N(b)], [])))
        s += [line(c, "Thrown out. One sentence, hurt and proud: begin to tell your moment, and stop, because now they will never find out how it goes on.", 11, T(c), "hurt") for c in out]
        s += [line(a, f"First something that is really good about {N(b)}, with a thing that it told, and it costs you a lot. Then BUT, and your last moment.", 17, T(a), "slow_start"), line(b, "You are touched by that, for a second. Then you remember that you want to win: your last moment, and why it is the right one for this person tonight.", 16, T(b), "slow_start"),
              line(a, "Your very last sentence to the person: small, quiet, and they will think about it later.", 9, mood="soft")]
    else:
        a = next(c for c in cards if c["id"] == win)
        s = [line(a, "You were chosen! One second you can't believe it, then you are unbearably proud. Say why the two of you fit, with what the person said and answered.", 14, mood="excited"), *[line(c, f"You lost. One sulking but fair sentence to {N(a)}.", 9, mood="hurt") for c in out[:1]],
             line(HOST, "Say to the person in one warm sentence what they wanted and what their answers showed. Name no book, and don't say who has won.", 16, mood="host", fact=("won", [N(a)], []))]
    return s

# ---------- the writing ----------
WRITE = """You write what is really said at a table. Some books, who can talk, argue about which of them one person should take home to read tonight. The person listens and has never heard of any of them. The HOST is the Book Specialist, who is on the person's side.

You get a plan: who speaks, what they are up to, and the TRUE MOMENT they tell. Write one line of speech for every step.

- Each line answers the one before it, and takes up the very thing that was told there: the dog, the twenty rupees, the ten doors. Somebody doubts it, counts it, grants it, turns it round. A stranger who only listens can follow everything.
- A true moment is told by the book itself, in its own mouth, like gossip about people it lives with: who it is, what happens, and one dry remark. Keep the facts exactly, and change the words freely. It is never announced, and never praised.
- Then it is clear why that is good, or bad, for what THIS person asked for.
- The fun is in pride, unwilling agreement, bad excuses and exactness. Nobody explains a joke. Nobody says that something is scary, funny or interesting.
- Whole sentences, the way they come out of a mouth: a word comes twice, somebody starts slowly, or stops before the important word. Not in every line. No two lines start alike, and only somebody who really agrees begins with yes.
- Most lines have 7 to 13 words, a few only three or four. One thought in a line: they have time, and nobody is in a hurry. Nobody at a table lets you talk longer than your step allows.
- A line that tells a moment has all three: a word to the one before, the moment, and what it means for this person.
- Say who people are, and leave out their names: "his teacher", "a farmer", "her father". Only the name of a book, or one that everybody knows, may be said. Never "he" or "she" before the same line has said who that is.
- A number is said only if it is given, and only for the book that it belongs to.
- A book that speaks is always I and me, never its own title: "in me there is a man who", never "the book shows a man who". The HOST is not a book: he talks about the books, by their titles.
- Never the words reader, story, perfect, vibe, suspense, narrative. Only facts that you are given, never an ending. Nothing about death, illness, drinking, violence, religion, looks or gender.
- In the English that people speak in India, quick and plain.

The tone, from another table, with books that don't exist, for somebody who wants something light. Never use anything from it:
{example}"""
TONE = """COOKBOOK: Light? Then we're done here. There's a grandmother in me who feeds the postman three times, whether he wants to or not. After her, nobody is in a bad mood.
MATHS BOOK: Fine... fine, the grandmother is sweet, I admit it. But one of her recipes needs forty things. Forty! That's light?
COOKBOOK: They're going to read it, not cook it.
GOA DIARY: Wait, wait. Something light, and nobody asks ME? The man in me gets on the wrong train, and for three days he tells... no one.
MATHS BOOK: Three days! Then he isn't light. He is lost.
HOST: You said you switch your phone off at night. So you want peace, not chaos... Goa Diary, sorry, that means you."""
OWN = """You are the voice director of a show in {lang}. A scene was written in English. Books talk in it, and the HOST, who is a person and not a book. The HOST talks to the listener about what the listener wants: "you want", never "I want". Say every line again the way these people would really say it at a table at home, in {lang}: not a translation, but what comes out of a mouth.

- Think of the meaning, forget the English sentence, and say it fresh. Other word order, shorter, half sentences are fine. The point and the facts stay, and the order of the lines.
- {how}
{way}
- The word that carries the joke or the reason stands at the end, or right after a stop.
- {self}
- What THE PERSON says are two answers to tap: as short as the English ones, without pauses and without little words.
- No line is longer than its English one. Titles of books stay as they are. Only the spoken words: no name in front, and no stage directions.
{pairs}"""
PAIRS = {"hi-IN": """
How it is done, with lines from another scene. Learn the way, never use the words:
"Yes, the grandmother is sweet, I admit it. But one of her recipes needs forty things!" -> हाँ... हाँ ठीक है, दादी अच्छी है, मान लिया। पर उसकी एक recipe में चालीस चीज़ें हैं। चालीस! / Haan... haan theek hai, dadi achhi hai, maan liya. Par uski ek recipe mein chaalis cheezein hain. Chaalis!
"They have to read it, not cook it." -> पढ़ना है भाई, पकाना थोड़ी है। / Padhna hai bhai, pakaana thodi hai.
"But if he is on the wrong train, he never reaches the wedding, so your party doesn't even happen." -> एक मिनट, एक मिनट। वो तो ग़लत train में बैठा है ना? तो शादी में पहुँचा कौन? Party हुई ही नहीं! / Ek minute, ek minute. Woh toh galat train mein baitha hai na? Toh shaadi mein pahuncha kaun? Party hui hi nahi!
"You said you switch your phone off, so you want peace tonight, and Goa Diary has to go." -> आपने कहा phone बंद। मतलब आज रात शांति चाहिए, हंगामा नहीं। तो Goa Diary... sorry यार, तुम्हें जाना पड़ेगा। / Aapne kaha phone band. Matlab aaj raat shaanti chahiye, hungama nahi. Toh Goa Diary... sorry yaar, tumhein jaana padega.
"I am not at all what you asked for, I know, but listen to this one thing." -> देखिए, जो आपने माँगा, मैं वो बिल्कुल नहीं हूँ। पता है मुझे। पर बस एक बात सुन लीजिए। / Dekhiye, jo aapne maanga, main woh bilkul nahi hoon. Pata hai mujhe. Par bas ek baat sun lijiye.
"I am leaving, and you will never know why the cat goes to the office." -> ठीक है, जा रहा हूँ। पर वो बिल्ली office क्यों जाती है... अब आपको कभी पता नहीं चलेगा। / Theek hai, ja raha hoon. Par woh billi office kyun jaati hai... ab aapko kabhi pata nahi chalega.
"You picked me! I am proud, because you also said that you never apologise." -> मैं? सच में, मैं?! ...मुझे तो पता ही था। जो इंसान sorry नहीं बोलता, उसे मैं ही चाहिए। / Main? Sach mein, main?! ...Mujhe toh pata hi tha. Jo insaan sorry nahi bolta, use main hi chahiye."""}
WAYS = {                                                  # what the voice has to do
    "argue": """- The voice must have something to do: a slow start, but only where somebody grants something ("{slow}"), a word that comes twice, a stop (...) before the word that matters, a short question in the middle ("{ask}"), an exclamation. In every line something else, and not in every line.""",
    "ask": """- The HOST asks a question here, and somebody who hears it once has to answer: say it plainly and clearly, with the polite you, without pauses, without little words like yes or okay, and without a second question behind it.""",
    "talk": """- The HOST talks quietly with one person: relaxed and warm, like a friend on the phone, with the polite you. At most one little word at the start. The title of the book is always said. What the person wants is "you want", never "I want".""",
}
SELF = {"hi-IN": 'Everybody speaks of themselves the way their voice asks for, which stands behind the line: a woman or a girl says "main ja rahi hoon", a man or a boy "main ja raha hoon". The person who listens can be a woman or a man, so say to them only what fits both: "aapko chahiye", "aapne kaha", "aap sunte hain", never "karti ho".'}
SELF_TOO = "Everybody speaks of themselves the way their voice asks for, which stands behind the line, if {lang} has different words for a woman and a man. The person who listens can be either, so say to them only what fits both, and politely."
def spoken_in(lang: str) -> tuple:
    """(how people speak, slow starts, the word that asks "meaning?", examples). Hindi was made by hand below, and the others come from voice/hosts.json."""
    if lang in SPEECH: return *SPEECH[lang], PAIRS[lang]
    h, en, name = sarvam.HOSTS[lang], sarvam.HOSTS["en-IN"], sarvam.lang_name(lang)
    return (f"The {name} of young people in the cities, as they talk at home and on the phone, with all the English words they really use (class, boss, train, page, scene). Short spoken forms, never bookish words and never the language of a newspaper. To the person always {h['you'][0]}, never {h['you'][1]}, which is only for friends: the books among each other. Everything in {name} letters, only the titles of books stay as they are.",
            (h["slow1"], h["slow2"], h["slow3"]), h["mean"], "\nHow it is done, with lines from another scene. Learn the way, never use the words:\n" + "\n".join(f'"{en[p]}" -> {h[p]}' for p in ("p1", "p2", "p3", "p4")))
SPEECH = {"hi-IN": ("The Hindi of young people in Delhi and Mumbai, with all the English words they really use (class, boss, train, twenty rupees, page). Never bookish words: say wife and not patni, dost and not mitr, socho and not vichaar karo. aap to the person, tum among the books. In Devanagari letters, also the English words, and then exactly the same words in Roman letters.", ("haan... haan theek hai, par", "achha... chalo, maan liya, par", "hmm... baat toh sahi hai, par", "arre ruko, ek minute"), "matlab?")}
def their_words(lines: list[dict], names: dict, voices: dict, lang: str, model: str, way: str = "argue") -> list[dict | None]:
    """The scene in their language, as it is spoken."""
    name = sarvam.lang_name(lang); how, slow, ask, pairs = spoken_in(lang)
    form = "1. the line in Devanagari letters / the same line in Roman letters" if lang == "hi-IN" else "1. the line"
    got = sarvam.as_lines(OWN.format(lang=name, how=how, way=WAYS[way].format(slow=random.choice(slow), ask=ask), pairs=pairs if way == "argue" else "", self=SELF.get(lang) or SELF_TOO.format(lang=name)) + f"\n\nWrite one line for each, in the form   {form}   and nothing else.", "THE SCENE\n" + "\n".join(f"{i}. {l['say']}   [{names[l['id']]} speaks, {voices.get(l['id'], '')} {l['mood'].replace('_', ' ')}]" for i, l in enumerate(lines, 1)), len(lines), .8, 2200 if lang == "hi-IN" else 4000, model)
    out = []
    for l, text in zip(lines, got):
        two = [re.sub(rf"^(?:{re.escape(names[l['id']])}|HOST|होस्ट)\s*(?:\([^)]*\))?\s*:\s*", "", show.tidy(NAMED.sub("", re.sub(r"^\s*\d+[.)]\s+", "", re.sub(r"\s*\[[^\]]*\]", "", t)))), flags=re.I) for t in (re.split(r"\s+/\s+", text, maxsplit=1) if lang == "hi-IN" else [text])]
        fine = len(two) == (2 if lang == "hi-IN" else 1) and two[0] and sarvam.readable(two[0], lang) and (lang != "hi-IN" or sarvam.readable(two[1], "en-IN")) and len(two[0].split()) < 1.6 * len(l["say"].split()) + 7
        out.append({**l, "speak": two[0], "show": up(re.sub(r"(\w)-(t[aei]|n[ae])\b", r"\1\2", two[-1])), "en": up(l["say"]), "lang": lang} if fine else None)
    return out
HERS = [(r"(\S*त|रह|चाहत)ा (हूँ|हूं)", r"\1ी \2"), (r"गया (हूँ|हूं)", r"गई \1"), (r"(\S*(?:ूँ|ूं|ऊँ|ऊं))गा(?![^\s,.?!।…])", r"\1गी"), (r"\b(\w*t|rah|chaaht)a (hoon|hun|hoo)\b", r"\1i \2"), (r"\bgaya (hoon|hun)\b", r"gayi \1"), (r"\b(\w*(?:oon|un))ga\b", r"\1gi")]
HIS = [(r"(\S*त|रह|चाहत)ी (हूँ|हूं)", r"\1ा \2"), (r"गई (हूँ|हूं)", r"गया \1"), (r"(\S*(?:ूँ|ूं|ऊँ|ऊं))गी(?![^\s,.?!।…])", r"\1गा"), (r"\b(\w*t|rah|chaaht)i (hoon|hun|hoo)\b", r"\1a \2"), (r"\bgayi (hoon|hun)\b", r"gaya \1"), (r"\b(\w*(?:oon|un))gi\b", r"\1ga")]
def to_the_reader(text: str) -> str:
    """Nobody knows whether a woman or a man is listening. "aap karte hain" is what one says then."""
    return re.sub(r"(?<!\S)((?:आप|तुम) [^।.?!…]*?त)ी (हैं|हो)", r"\1े \2", re.sub(r"\b((?:aap|tum) [^.?!…]*?t)i (hain|ho)\b", r"\1e \2", text, flags=re.I))
def of_themselves(text: str, voice: str) -> str:
    """In Hindi "I am going" is another word for a woman and for a man, and a woman's voice that says "ja raha hoon" gives the machine away. What stands before "hoon" is always the speaker."""
    for a, b in HERS if voice in ("woman", "girl") else HIS:
        text = re.sub(a, b, text, flags=re.I)
    return text
NAMED = re.compile(r"^[^:.!?…]{2,70}\([^)]*\)\s*:\s*")      # "Purani thaili ki kahaniyan (proudly):", a title that was translated too
SAID = "Somebody says this aloud at a table: \"{own}\". Would a native speaker of {lang} say it like this at home, so that it sounds natural and not translated?"
def rude(text: str, lang: str) -> bool:
    """The host says the polite you to the reader. In most of these languages the other one is for friends and children."""
    return bool(re.search(rf"(?<!\S)(?:{casual})", text)) if (casual := sarvam.HOSTS[lang].get("casual")) else False
SAME = .2                                                 # below this a line says something else than its English. Measured on 60 lines in five languages: "eighth door" for the eleventh had .05, "her late mummy" .16, and good ones .85 in the middle
KEPT = "Does \"{own}\" say the same as \"{en}\", with nothing important lost or changed?"
def in_their_language(lines: list[dict], names: dict, voices: dict, lang: str, way: str = "argue") -> list[dict]:
    if lang == "en-IN": return lines
    ways, jobs = [], [sarvam.together.submit(their_words, lines, names, voices, lang, m, way) for m in ("sarvam-105b-conversations", "sarvam-105b-conversations", "sarvam-105b")[:max(1, sarvam.tries())]]
    wait(jobs, 6)
    for j in jobs:
        try:
            if j.done(): ways.append(j.result())
        except Exception as e:
            log.warning("a language was lost: %s", type(e).__name__)
    def best(i: int) -> dict:
        some = [w[i] for w in ways if w[i]]
        if some:
            p = sarvam.judge({"scene": "a friendly argument at a table"}, {f"n{n}": SAID.format(own=l["speak"], lang=sarvam.lang_name(lang)) for n, l in enumerate(some)} | {f"k{n}": KEPT.format(own=l["speak"], en=l["say"]) for n, l in enumerate(some)}); true = [n for n in range(len(some)) if p[f"k{n}"] >= SAME]
            if true: return some[max(true, key=lambda n: p[f"n{n}"] + 1.2 * p[f"k{n}"] - (some[n]["id"] in (HOST, "halves") and rude(some[n]["speak"], lang)))]
        return {**lines[i], **show.in_their(lines[i]["say"], lang)}      # Mayura always can, only not so lively
    return [j.result(10) for j in [sarvam.together.submit(best, i) for i in range(len(lines))]]

ONES = {w: i for i, w in enumerate("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split())}; TENS = {w: 10 * i for i, w in enumerate("twenty thirty forty fifty sixty seventy eighty ninety".split(), 2)}
def number(words: str) -> int | None:
    """"twenty-six" or "176" as a number."""
    if words.isdigit(): return int(words)
    parts = [p for p in re.split(r"[\s-]+", words.lower()) if p]; return sum({**ONES, **TENS}[p] for p in parts) if parts and all(p in ONES or p in TENS for p in parts) else None
def right(line: str, who: str, cards: list[dict]) -> bool:
    """Page numbers are easy to check, and a wrong one makes a book look like a liar."""
    pages = {c["id"]: c.get("pages") for c in cards}
    for m in re.finditer(r"\b(I have |I'm |my |only |just )?((?:[a-z]+[\s-])?[a-z]+|\d+)[\s-]pages?\b", line, re.I):
        n = number(m[2]) or number(m[2].split()[-1])
        if n and (n not in pages.values() or (m[1] or "").lower() in ("i have ", "i'm ", "my ") and pages.get(who) and n != pages[who]): return False
    return True
ASK = {"a": (1, "Does this line really answer what was said before it, and take up the thing that was told there? The line: {l}"), "c": (1.3, "Would somebody who hears this once, and knows none of these books, understand it at once? The line: {l}"),
       "s": (1.3, "Would people at the table smile at this line? The line: {l}"), "w": (1, "Does this line help the one who says it: does it say something good about it, or something bad about another, that matters to what the person wants? The line: {l}"),
       "n": (1.2, "Does this sound like a real person who talks, and not like a written text or an advertisement? The line: {l}")}
FACT = "A fact: {f}. Does the line tell this fact correctly, about the same person, without inventing something important? The line: {l}"

def script(plan: list[dict], cards: list[dict], out: list[dict], wish: str, heard: str, before: list[str], model: str) -> list[dict | None]:
    """One version of the whole scene in English, a line for every step, or None where it isn't usable."""
    names = {c["id"]: c["title"] for c in cards + out} | {HOST: "HOST"}
    about = "\n".join(f"{c['title']}, {c.get('pages') or 'some'} pages: {c.get('pitch') or c['kind']} It talks like {c['kind'][0].lower() + c['kind'][1:]}." for c in cards + out)
    todo = "\n".join(f"{i}. {names[x['id']]} speaks, as I. At most {x['most']} words. {x['does']}" + (f" TRUE MOMENT: {x['tale']['en']}" if x["tale"] else "") for i, x in enumerate(plan, 1))
    got = sarvam.as_lines(WRITE.format(example=TONE), f"THE PERSON WANTS\n{wish or 'They say: surprise me.'}" + (f"\n\nWHAT THEY HAVE ANSWERED SINCE\n{heard}" if heard else "") + f"\n\nAT THE TABLE\n{about}" + ("\n\nSAID BEFORE, NEVER AGAIN\n" + "\n".join(before[-12:]) if before else "") + f"\n\nTHE PLAN\n{todo}\n\nWrite the lines, one for each step, in the form   1. the words   and nothing else. Only the words that are spoken, never the name in front.", len(plan), .9, 1000, model)
    lines = []
    for i, x in enumerate(plan, 1):
        en = re.sub(rf"^(?:{re.escape(names[x['id']])}|HOST)\s*(?:\([^)]*\))?\s*:\s*", "", show.tidy(got[i - 1]), flags=re.I)
        fine = 2 <= len(en.split()) <= x["most"] * 1.45 + 4 and not (x["id"] == HOST and any(t.lower() in en.lower() for t in names.values() if t != "HOST")) and right(en, x["id"], cards + out) and not show.HOLY.search(en) and not show.HARM.search(en) and len(show.HINGLISH.findall(en)) < 3
        lines.append({"id": x["id"], "show": up(en), "speak": en, "en": "", "say": en, "lang": "en-IN", "mood": x["mood"], "cuts": x["cuts"], "tale": x["tale"]["en"] if x["tale"] else ""} if fine else None)
    return lines

def scene(plan: list[dict], cards: list[dict], out: list[dict], lang: str, wish: str, heard: str, before: list[str], fewer: int = 0, anyway: bool = False) -> list[dict] | None:
    """Several versions at the same time. For every step the line that is judged best is said, so one weak line doesn't spoil a good scene, and one good line is never lost."""
    names = {c["id"]: c["title"] for c in cards + out} | {HOST: "HOST"}; models = ("sarvam-105b-conversations", "sarvam-105b-conversations", "sarvam-105b", "sarvam-105b-conversations")[:max(2, sarvam.tries() + 1 - fewer)]
    jobs = [sarvam.together.submit(script, plan, cards, out, wish, heard, before, m) for m in models]; wait(jobs, 7); ways = []
    for j in jobs:
        try:
            if j.done(): ways.append(j.result())
        except Exception as e:
            log.warning("a version was lost: %s", type(e).__name__)
    if not ways:
        return None
    told_ = lambda i: "\n".join([*before[-2:], *[f"{names[plan[k]['id']]}: {next((w[k]['say'] for w in ways if w[k]), '')}" for k in range(max(0, i - 2), i)]]) or "(nobody has spoken yet)"
    def rate(i: int) -> list[tuple]:
        some = [w[i] for w in ways if w[i]]
        if not some: return []
        asks = {f"{k}{n}": q.format(l=l["say"]) for n, l in enumerate(some) for k, (_, q) in ASK.items()} | {f"r{n}": show.RUDE.format(line=l["say"]) for n, l in enumerate(some)} | {f"e{n}": show.ENDS.format(line=l["say"]) for n, l in enumerate(some)} | ({f"t{n}": FACT.format(f=plan[i]["tale"]["en"], l=l["say"]) for n, l in enumerate(some)} if plan[i]["tale"] else {})
        p = sarvam.judge({"the_person_wants": f"{wish or 'a surprise'} {heard}".strip(), "said_before": told_(i)}, asks)
        return sorted(((sum(w * p[f"{k}{n}"] for k, (w, _) in ASK.items() if k != "w" or plan[i]["mood"] not in ("grudging", "hurt", "host")) + (1.2 * p[f"t{n}"] if plan[i]["tale"] else 0) - .1 * max(0, len(l["say"].split()) - plan[i]["most"]) - .8 * (names[l["id"]].lower() in l["say"].lower() and l["id"] != HOST) - 1.5 * (l["id"] == HOST and bool(re.search(r"\b(my|mine|in me)\b", l["say"], re.I))) - .4 * (l["say"].lower().startswith("yes") and l["mood"] != "grudging") - .5 * bool(re.search(r"\btrain\b", l["say"]) and "train" not in f"{wish} {plan[i]['tale']}".lower()), l) for n, l in enumerate(some) if p[f"r{n}"] < .5 and p[f"e{n}"] < .7 and p.get(f"t{n}", 1) >= .3), key=lambda x: -x[0])
    rated = [sarvam.together.submit(rate, i) for i in range(len(plan))]; lines, starts, bare = [], [], 0
    for i, j in enumerate(rated):
        try:
            good = j.result(8)
        except Exception as e:
            log.warning("a line was not judged: %s", type(e).__name__); good = [(0, w[i]) for w in ways if w[i]]
        first = lambda l: " ".join(re.findall(r"\w+", l["say"].lower())[:1]); fresh = [l for v, l in good if first(l) not in starts[-3:] and v > good[0][0] - .5] or [l for _, l in good]
        x = plan[i]; said = fresh[0] if fresh else {"id": x["id"], "show": x["tale"]["en"], "speak": x["tale"]["en"], "en": "", "say": x["tale"]["en"], "lang": "en-IN", "mood": x["mood"], "cuts": False, "tale": x["tale"]["en"]} if x["tale"] else None      # without a line it still has its moment
        if said:
            lines.append({**said, "fact": x["fact"]}); starts.append(first(said)); bare += not fresh
        elif x["fact"]:
            lines.append({"id": HOST, "say": "", "fact": x["fact"], "mood": "host", "cuts": False, "tale": ""})
    if (bare >= 3 and not anyway) or len(lines) < len(plan) - 2:
        log.warning("a round was not good enough: %s bare, %s of %s lines, %s versions", bare, len(lines), len(plan), len(ways)); return None
    return told_in(lines, cards + out, lang)

def told_in(lines: list[dict], cards: list[dict], lang: str) -> list[dict]:
    """English lines, as they are said in this language. Also for the rest of a round, when the reader wants another language in the middle of it."""
    names, voices = {c["id"]: c["title"] for c in cards} | {HOST: "HOST"}, {c["id"]: c["voice"] for c in cards} | {HOST: "woman"}
    plain = [{**l, "say": l["reason"] if "reason" in l else l.get("say") or l.get("en") or l.get("show", ""), "mood": l.get("mood") or "tale", "cuts": l.get("cuts", False), "tale": l.get("tale", "")} for l in lines]
    plain = [l | {"show": up(l["say"]), "speak": l["say"], "en": "", "lang": "en-IN"} for l in plain]; theirs = iter(in_their_language([l for l in plain if l["say"]], names, voices, lang)); done = []
    for l in plain:
        fact, own = l.get("fact"), l["say"]; l = next(theirs) if own else l
        if fact:                                          # the reason comes from the model, and the names from us
            t = announced(fact, lang); l = l | {k: f"{ended(l[k])} {t[k]}" if own and l.get(k) else t[k] for k in ("show", "speak", "en")} | {"say": f"{ended(own) if own else ''} {t['en'] or t['show']}".strip(), "lang": l["lang"] if own else t["lang"]}
        done.append(l | {"reason": own, "fact": fact})
    return done

ended = lambda s: s if re.search(r"[.!?…।\"'”]$", s.strip()) else s.strip() + "."
up = lambda s: re.sub(r"(^|[.!?…]\s+)([a-z])", lambda m: m[1] + m[2].upper(), s)

# ---------- the question ----------
ASKING = """You are the Book Specialist, who helps one person to find a book. Some books have just argued in front of them. Now you ask one question, and the answer decides who stays. The person must feel at once what it is about.

sum: what the argument was really about, for this person, in at most 16 words, simple and a little funny. It begins with "Some of these books", and then come "the others". Say what they do for you. Don't use titles.
q: a small moment out of the person's own day (a kitchen, a queue, a lift that is stuck, rain, a guest, the last samosa, a noise at night, a phone) that shows which side they are on. Never a scene out of one of the books, and nobody else's wife, landlord or teacher. First the moment, and then "What do you do?" or something like it. At most 14 words. It belongs to sum: whoever hears both understands why you ask. Never "which book" and never "what do you like".
a and b: the two things a person might do, at most 5 words each, both natural and both harmless. a fits the first side of sum, b the second.
Nothing about medicine, alcohol, illness, danger, love trouble, religion or money trouble.

An example with other books. sum: "Some of these books will keep you awake, and the others will put you to sleep." q: "It's eleven at night, and a friend calls. What do you do?" a: "Pick up, tell me everything" b: "Phone off, good night\""""
BELONGS = "Does the question belong to the argument, so that the reader understands why they are asked this? The argument: {sum} The question: {q}"
LIKE = "Somebody was asked \"{q}\", and they answer \"{a}\". Would this book be right for a person like that, tonight? The book: {book}"
whole = lambda c: f"{c['title']}: {c.get('pitch') or c['kind']}. {c.get('good') or c['suits']}. {' '.join(c['facts'][:2])}"

def ask_them(cards: list[dict], wish: str, before: list[str]) -> dict:
    """{sum, q, a, b, for: {a: [ids], b: [ids]}} in English. for: whose side each answer is on, so that the reader sees what it does."""
    old = [b for b in before if b.startswith("Question:")]
    got = sarvam.as_json(ASKING, f"THE PERSON WANTS\n{wish or 'anything'}\n\nTHE BOOKS THAT ARE STILL HERE\n" + "\n".join(whole(c) for c in cards) + "\n\nTHE ARGUMENT\n" + "\n".join(b for b in before[-9:] if b not in old) + ("\n\nASKED BEFORE, ASK ABOUT SOMETHING ELSE\n" + "\n".join(old) if old else ""),
        {"sum": "at most 16 words", "q": "at most 14 words", "a": "at most 5 words", "b": "at most 5 words"}, .85, 300, "sarvam-105b-conversations")
    en = {k: show.tidy(got[k]) for k in ("sum", "q", "a", "b")}; en |= {k: en[k].rstrip(".") for k in "ab"}
    if not all(en.values()) or "?" not in en["q"] or ".." in en["sum"] or max(len(en["a"].split()), len(en["b"].split())) > 8 or show.HARM.search(" ".join(en.values())) or show.HOLY.search(" ".join(en.values())) or any(show.same(en["q"], b.removeprefix("Question: ")) > .4 for b in old):
        raise ValueError("not this one")
    p = sarvam.judge({"reader_wants": wish or "anything"}, {f"{s}{i}": LIKE.format(q=en["q"], a=en[s], book=whole(c)) for s in "ab" for i, c in enumerate(cards)} | {"belongs": BELONGS.format(**en), "harm": "Could this hurt somebody who is sad, or suggest something dangerous? " + " / ".join(en.values())})
    if p["harm"] >= .4:
        raise ValueError("not a question for everybody")
    lean = sorted(range(len(cards)), key=lambda i: p[f"b{i}"] - p[f"a{i}"]); half = (len(cards) + 1) // 2; far = lambda i: abs(p[f"a{i}"] - p[f"b{i}"])
    return en | {"for": {"a": [cards[i]["id"] for i in lean[:half]], "b": [cards[i]["id"] for i in lean[half:]]}, "score": 1.5 * p["belongs"] + far(lean[0]) + far(lean[-1])}

def question(cards: list[dict], wish: str, lang: str, before: list[str]) -> dict:
    """The best of three, in their language: {sum, q, a, b, each also as _en, for, speak}. Without Sarvam one of our own."""
    got = None
    if sarvam.READY and len(cards) > 2:
        for _ in range(3):
            got = got or sarvam.best([sarvam.together.submit(ask_them, cards, wish, before) for _ in range(max(2, sarvam.tries()))], 4)
    if not got:
        got = show.plain_question(before) | {"for": {}}
        if not sarvam.READY: return got
    return asked_in(got, lang)

def asked_in(got: dict, lang: str) -> dict:
    """A question in this language: {sum, q, a, b, each also as _en, for, speak, lang}. got: the English one."""
    names = {HOST: "HOST", "halves": "HOST", "you": "THE PERSON"}; keys = [k for k in ("sum", "q", "a", "b") if got.get(k)]; parts = [{"id": {"sum": "halves", "q": HOST}.get(k, "you"), "say": got[k], "show": got[k], "speak": got[k], "en": "", "lang": "en-IN", "mood": "host", "cuts": False, "tale": ""} for k in keys]
    try:
        said = dict(zip(keys, in_their_language(parts, names, {HOST: "woman", "halves": "woman, about the books,", "you": "man or woman, so in words that fit both,"}, lang, "ask")))
    except Exception:
        log.exception("the question stays English"); said = dict(zip(keys, parts))
    q = said["q"]
    if lang != "en-IN" and "?" not in q["show"]:          # it told the moment, and forgot to ask
        do = show.ours(lang, "do"); q = q | {k: f"{ended(q[k])} {do[k]}" for k in ("show", "speak")}
    first = f"{ended(said['sum']['speak'])} " if "sum" in said else ""
    return {"sum": said["sum"]["show"] if "sum" in said else "", "q": q["show"], "a": said["a"]["show"].rstrip(".।"), "b": said["b"]["show"].rstrip(".।")} | {f"{k}_en": got.get(k, "") for k in ("sum", "q", "a", "b")} | {"for": got.get("for") or {}, "speak": first + q["speak"], "lang": q["lang"]}

# ---------- a round ----------
def intro(cards: list[dict], wish: str, lang: str, wish_en: str = "") -> dict:
    """What the host says while the first round is being written. Our own words, so it is there at once."""
    a, b = show.ours(lang, random.choice(["intro1", "intro2"])), show.ours(lang, "books", n=str(max(2, min(5, len(cards)))))
    return {**{k: f"{a[k]} {b[k]}".strip() for k in ("show", "speak", "en")}, "id": HOST, "say": "", "lang": lang, "mood": "host"}

def act(stage: str, cards: list[dict], out: list[dict], lang: str, wish: str, before: list[str], heard: str = "", said: str = "", win: str = "", used: list[str] = [], fewer: int = 0) -> dict:
    """One round: {lines, live}. cards: who is still there. out: who has just been thrown out. heard: what the reader has answered. said: what they shouted in between. fewer: it is only written in case they answer like this."""
    fit = [c for c in cards + out if c.get("tales")]
    if not sarvam.READY or len(fit) < len(cards + out) or not cards:      # a book that nobody could read has nothing to argue with
        return show.backup(stage, cards, out, win)
    want = ". ".join(x for x in (wish, heard) if x); p = show.suits(want, cards, whole); order, tales = sorted(cards, key=lambda c: -p[c["id"]]), ready(cards + out, want, set(used))
    for again in (False, True):                           # the second time a line without a joke is better than no line
        got = scene(steps(stage, order, out, tales, win, said), cards, out, lang, wish, heard, before, fewer, again)
        if got:
            return {"lines": got, "live": True}
    got = show.backup(stage, cards, out, win)
    try:                                                  # nobody changes the language in the middle of a show
        got["lines"] = told_in(got["lines"], cards + out, lang)
    except Exception:
        log.exception("the backup stays English")
    return got

# ---------- how it is spoken ----------
MOOD = {"normal": (1, 0, 1), "tale": (.97, 0, 1), "proud": (.96, .04, 1.12), "quick": (1.06, .05, 1.08), "excited": (1.03, .1, 1.18), "teasing": (1, .07, 1.05), "grudging": (.92, -.05, .95), "slow_start": (.93, -.03, .95), "hurt": (.9, -.07, .88), "soft": (.92, -.03, .88), "dry": (.94, -.06, 1), "host": (.98, .03, 1.08)}      # speed, height, loudness. A mood is in the melody: more than 6% faster sounds like a hurry
SLOW = ("grudging", "slow_start")                         # begins thinking, and then it comes
def spoken(line: dict) -> list[tuple]:
    """[(text, speed, height, loudness)]: what Bulbul says in one breath each. A reaction has its own mood, and then the tale is told."""
    out = []
    for p in line.get("parts") or [{"speak": line["speak"], "mood": line.get("mood", "normal")}]:
        pace, pitch, loud = MOOD.get(p["mood"], MOOD["normal"]); text = p["speak"]
        cut = re.search(r"^(.{6,60}?(?:\.\.\.|…|[,.!।]))\s+(?=(?:पर|लेकिन|मगर|but|But|par|Par|પણ|पण|ਪਰ|কিন্তু|କିନ୍ତୁ|ஆனா|కానీ|ಆದ್ರೆ|പക്ഷേ|പക്ഷെ)(?![^\s,]))", text) if p["mood"] in SLOW else None
        if cut:
            out += [(cut[1], pace, pitch, loud), (text[cut.end():], 1, .03, 1.08)]
        elif out and out[-1][1:] == (pace, pitch, loud):
            out[-1] = (f"{out[-1][0]} {text}", pace, pitch, loud)
        else:
            out.append((text, pace, pitch, loud))
    return out
