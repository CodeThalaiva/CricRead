/* The ear of a live talk: it hears when somebody begins, when they only stop to think, and when they go on. No browser in here, so a test can play it any sound.
   const e = ear({ onStart, onPause, onResume, onNobody });  e.feed(samples, ms) for every small piece of sound
   onStart(goesOn)  they begin to talk. goesOn: he had only just begun to answer, so this is still the same sentence
   onMaybe()        while he speaks: a sound that could be the beginning of a word
   onPause()        they are quiet for a moment. The answer can be asked for now, but they may go on
   onResume()       they do go on, so that answer is thrown away, and at the next pause e.words has all of it
   onNobody()       nobody has said anything for a long time */
const loudness = x => { let s = 0; for (const v of x) s += v * v; return Math.sqrt(s / (x.length || 1)); };
export function ear({ onStart = () => {}, onPause = () => {}, onResume = () => {}, onNobody = () => {}, onMaybe = () => {}, pause = 700, patience = 12000, longest = 28000 } = {}) {
  let lately = [], first = [], skip = 0, run = 0, quiet = 0, waited = 0, echo = 0, since = 0, learn = 0, long = 0, talking = false, full = false;      // first: the last moments before a word, or its beginning is cut off
  const e = {
    words: [], said: false, still: 0, he: false,          // still: ms since they last spoke. he: the Specialist is speaking, and some of that comes back through the microphone
    /* a new sentence */
    /* they have pressed the button to interrupt: what still comes for a moment is the end of his voice, not theirs */
    cut(ms = 450) { skip = ms; lately = []; first = []; },
    next() { e.words = []; e.said = talking = full = false; run = quiet = waited = long = 0; },
    speaks(on) { e.he = on; since = echo = 0; learn = on && !run ? 350 : 0; },      // whoever is already talking when he begins is not his echo
    get loud() { return run > 0; },
    now() { if (!e.said || full) return; talking = false; run = 0; e.still = 1e6; onPause(); },      // they pressed "that's all"
    feed(x, ms) {
      if (skip > 0) { skip -= ms; return; }
      const v = loudness(x); if (v > 1e-5) lately.push(v); if (lately.length * ms > 1500) lately.shift();      // the quietest moment of the last second and a half is the room. Everybody who talks has such moments, and a fan has none
      const room = Math.min(.02, Math.max(.002, Math.min(...lately))); since += ms;
      const learning = e.he && since < learn; if (learning) echo = Math.max(echo, v);      // how much of his voice comes back
      const bar = e.he ? Math.max(.025, room * 4, Math.min(.07, echo * 2)) : Math.max(.01, room * 3), loud = v > bar * (talking ? .6 : 1) && !learning;
      if (loud && !run && e.he) onMaybe();
      run = loud ? run + ms : Math.max(0, run - ms * .8); first.push(x); if (first.length * ms > (e.he ? 900 : 600)) first.shift();
      if (e.said && !full) { e.words.push(x); long += ms; }
      if (!talking) {
        e.still += ms;
        if (run >= (e.he ? 230 : 130) && !full) {
          talking = true; quiet = e.still = 0; if (e.said) return onResume();
          const goesOn = e.he && since < 1600; e.words = [...first]; long = e.words.length * ms; e.said = true; onStart(goesOn);
        } else if (!e.said && !e.he && (waited += ms) >= patience) { waited = -1e9; onNobody(); }
        return;
      }
      quiet = loud ? 0 : quiet + ms; e.still = quiet;
      if (long >= longest) full = true;                    // Saaras takes half a minute
      if (quiet >= pause || full) { talking = false; run = 0; onPause(); }
    },
  };
  return e;
}
/* The pieces as a small file that every browser can make and Saaras can read: 16,000 numbers a second */
export function wav(pieces, rate) {
  const n = pieces.reduce((s, p) => s + p.length, 0), all = new Float32Array(n); let at = 0; for (const p of pieces) { all.set(p, at); at += p.length; }
  const step = rate / 16000, m = Math.floor(n / step), out = new DataView(new ArrayBuffer(44 + m * 2)), text = (i, s) => [...s].forEach((c, k) => out.setUint8(i + k, c.charCodeAt(0)));
  text(0, "RIFF"); out.setUint32(4, 36 + m * 2, true); text(8, "WAVEfmt "); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true); out.setUint32(24, 16000, true); out.setUint32(28, 32000, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true); text(36, "data"); out.setUint32(40, m * 2, true);
  for (let i = 0; i < m; i++) { const a = Math.floor(i * step), b = Math.max(a + 1, Math.floor((i + 1) * step)); let s = 0; for (let k = a; k < b; k++) s += all[k]; out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s / (b - a))) * 32767, true); }
  return new Blob([out.buffer], { type: "audio/wav" });
}
