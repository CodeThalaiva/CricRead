# Sarvam cheat sheet

The exact calls this project makes, checked against the Python SDK `sarvamai` 0.1.52 and Sarvam's documentation on 25 December 2026. **Copy from here. Don't write a Sarvam call from memory**, because names and rules have changed many times.

- Every call lives in `voice/sarvam.py`, one function for each job. Nothing else in the project imports `sarvamai`.
- Documentation: https://docs.sarvam.ai/llms.txt lists every page. Claude Code can also search it: `claude mcp add --transport http sarvam-docs https://docs.sarvam.ai/_mcp/server`
- The key is in `.env` as `SARVAM_API_KEY`. It never goes into the browser, the repo or a chat.

## What we use

| In the game | Model | Our function | Price |
|---|---|---|---|
| Everybody who speaks: nine people in Hindi and in English | Bulbul, `bulbul:v4-flash` | `speak()` | Rs 2 per 1,000 letters |
| Scriptwriter | `sarvam-105b` | `commentary()`, `now()`, `says()`, `thing()` | Rs 10 in and Rs 25 out per million tokens |
| Stump mic | Saaras, `saaras:v4` | `hear()` | Rs 0.49 a minute |
| Judge | Prism, `sarvam-prism` | `umpire()`, `stumps()`, `is_fine()`, `ball()` | Rs 4 per million tokens |
| Twelfth man, and lines in nine more languages | Mayura, `mayura:v1` | `translate()`, `localise()` | per letter, see Sarvam's price list |
| Language of a typed answer | Language identification | `language()` | see the price list |
| Reading scans and photos | Document AI | `scan()` | per page, see the price list |
| Stumps and googlies for a new book | `sarvam-105b` | `as_json()` | Rs 10 in and Rs 25 out per million tokens |

My estimates from the price list, not measured: about Rs 0.25 for one leaf with live commentary, Rs 0.3 for one answer to the umpire, and Rs 3 to prepare a 250-leaf book that isn't a scan.

## How many calls a minute

The limit is for the whole account, so four laptops and the live site share it. On pay as you go:

| | Calls a minute |
|---|---|
| 105B, both kinds | **60** |
| Prism | 120 |
| Saaras | 150. We make three for every spoken answer |
| Bulbul | 150 |
| Mayura and language identification, together | 60 |

Players need the 105B calls, so preparing an uploaded book must start **no more than 20 a minute** after its first over. Over the limit you get error 429. Credits used up is error 402.

## The calls

```python
import httpx
from sarvamai import SarvamAI
client = SarvamAI(api_subscription_key=KEY, timeout=httpx.Timeout(6, connect=1.5),
                  httpx_client=httpx.Client(transport=httpx.HTTPTransport(retries=2)))
```
- On some networks one new connection in four is lost, and a plain `timeout=9` then waits nine seconds for nothing. This gives up after 1.5 seconds and tries again, three times in all. The limit must be in the library's own `timeout`, because it overrides the one on the httpx client.
- Make one client and keep it. An open connection answers four times faster than a new one.
- An open connection can go silent too. `voice/sarvam.py` then asks once more, for every kind of call.

**Hear someone (Saaras).** Clips of up to 30 seconds.

```python
r = client.speech_to_text.transcribe(file=("say.webm", audio_bytes, "audio/webm"), model="saaras:v4",
        mode="transcribe", language_code="unknown", keyterms=["Tara", "Baba"])
r.transcript, r.language_code        # language_code can be None
```
- `mode`: `transcribe` (their own script), `translit` (Roman letters), `translate` (English), `verbatim` or `codemix`. We ask for the first three at the same time.
- Send the type without `;codecs=opus`, or it's refused.
- `keyterms`: 50 at most, 64 letters each.
- It understands 22 Indian languages and English.

**Judge something (Prism).** It answers with probabilities, so there is no text to parse.

```python
r = client.decisions.create(model="sarvam-prism", state={"reader_said": "..."},
        questions={"why": {"type": "choice", "instructions": "What kind of reason is this?", "criteria": {"weak": "...", "real": "..."}},
                   "serious": {"type": "noul", "instructions": "Does the reader mention illness or danger?"}})
r.answers["why"].choice, r.answers["why"].probabilities["weak"], r.answers["serious"].noul     # noul is 0 to 1
```
- `noul` is a yes or no question. `choice` picks one of your options.
- No `temperature`, no `max_tokens`, and no other keys inside a question: each one is an error 422.
- Ask everything you need in one call.

**Write a line (105B).**

```python
r = client.chat.completions(model="sarvam-105b-conversations", temperature=0.8, max_tokens=300,
        messages=[{"role": "system", "content": "..."}, {"role": "user", "content": "Your line, please."}])
r.choices[0].message.content
```

**Get an answer in a fixed shape (105B).**

```python
r = client.chat.completions(model="sarvam-105b", temperature=0.3, max_tokens=1200, reasoning_effort=None,
        messages=[...], response_format={"type": "json_schema", "json_schema": {"name": "answer", "strict": True, "schema": {...}}})
```
- `reasoning_effort=None` turns off its thinking. Thinking is on by default, it's slow, and it counts towards `max_tokens`, so with a small `max_tokens` you can get an empty answer. If you want better stumps and don't mind waiting, use `"low"` with `max_tokens=4000`.
- End the task with "Answer in JSON, all of it on one line." Without it, one answer in eight was empty lines until the tokens ran out.
- It is good at saying what is on a page, in one plain sentence. It is weak at jokes, shouts and rhymes. So those are ours, in `voice/prompts.py` and `shared/lines.json`, and it only writes the part that changes with the story.

**Speak (Bulbul).**

```python
mp3 = b"".join(client.text_to_speech.convert_stream(text="नमस्कार!", language_code="hi-IN", model="bulbul:v4-flash", speaker="ratan_hi_sports",
        pace=1.0, temperature=0.6, output_audio_codec="mp3", output_audio_bitrate="64k", speech_sample_rate=24000))
```
- There is no switch for a mood, so the mood is in the voice and in the words. "!" lifts the voice, "..." makes it wait, a full stop calms it down. Short sentences sound alive, long ones sound like a news reader.
- Each voice was made for one kind of talk, and its name says which: `sports`, `social`, `latenight`, `interview`. A sports voice that has to console somebody sounds wrong, so every part has its own. They are in `LANGS`, with a note on how we chose them.
- English words in a Hindi line stay in English letters: `क्या timing! चौका!` It says numbers right by itself: 48 becomes "adtaalis".
- Now and then one call hangs for ten seconds while the next one takes one. `quickly()` starts a second one after two and a half seconds and plays whichever is there first.
- To check a voice without listening to it, let Saaras write down what it hears. `python start.py -m voice.prepare` does that for every line that it records.
- Speaks 11 languages: hi en ta te bn mr gu kn pa ml od, each followed by `-IN`.
- Write Hindi in its own script. Roman letters sound wrong.
- A speaker belongs to one model. Voices are listed at https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/voices

**Translate (Mayura).** Up to 1,000 letters.

```python
r = client.text.translate(input="...", source_language_code="auto", target_language_code="ta-IN", model="mayura:v1", mode="modern-colloquial")
r.translated_text
```

**Which language is this text?**

```python
client.text.identify_language(input="kal padhunga").language_code      # can be None
```

**Read a scan or a photo (Document AI).** It's a queue, so use it only in a background job.

```python
job = client.doc_ai.parse(file=[("page.pdf", io.BytesIO(data))], language="hi-IN", output_format="md").job_id
client.doc_ai.get_status(job).status     # wait for completed, partially_completed, failed or rejected
client.doc_ai.get_results(job).documents[0].pages[0].blocks[0].text      # sort blocks by reading_order
```
- **20 pages at a time.** `books/make_book.py` already cuts a long scan into parts.
- Send the language, but never `en-IN`. `hi-IN` reads English just as well, and Tamil or Bengali much better. Our form says English until somebody changes it.
- Send files as `io.BytesIO(data)`, recordings too. Plain bytes go out as one piece with one time limit, and then a megabyte never gets through a slow connection.
- `output_format="md"`, not `markdown`.

## Practise without spending

`python start.py tests/fake_sarvam.py` starts a stand-in that answers in the same shapes, and refuses most of what the real one refuses. Then set `SARVAM_BASE=http://127.0.0.1:9011` in `.env`. The tests use it too.
