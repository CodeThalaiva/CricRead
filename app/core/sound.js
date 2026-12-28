/* Every sound. The rule: total silence while someone is reading.
   sound.play("roar")  bat page key roar cheer clap groan chant thud crash heart dhol bell ring
   await sound.say(line)  speaks a line. Every voice is Sarvam's. A line without a recording is only shown, never read by the browser. */
let ac, out, muted = false, now = 0, hushed = 0; const files = {}, playing = new Set(), voice = new Audio();
const NAMES = ["bat", "page", "key", "roar", "cheer", "clap", "groan", "chant", "thud", "crash", "heart", "dhol", "bell", "ring"];
const load = name => (files[name] ||= fetch(`/sounds/${name}.mp3`).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).catch(() => null));
export const sound = {
  start() {                                              // main.js calls this on the first click or key: browsers allow no sound before that
    if (ac) return ac.resume();
    ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = muted ? 0 : 1; out.connect(ac.destination); NAMES.forEach(load);
  },
  async play(name, volume = 1) {
    if (!ac || muted) return; const mine = hushed, b = await load(name); if (!b || muted || mine !== hushed) return;      // a slow sound must not start after the hush, when they are reading
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = volume; s.connect(g).connect(out); s.start(); const p = { s, g }; playing.add(p); s.onended = () => playing.delete(p);
  },
  say(line) {                                            // resolves when the line has been spoken, or after 9 seconds at most
    const id = ++now; voice.pause();
    if (muted || !line) return Promise.resolve();
    return new Promise(r => {
      const end = () => { if (id === now) r(); else r(); }; setTimeout(end, 9000);
      if (line.audio) { voice.src = "data:audio/mpeg;base64," + line.audio; voice.onended = voice.onerror = end; voice.play().catch(end); return; }
      end();                                             // no recording: the words are on the screen, and nobody else reads them
    });
  },
  hush(seconds = .6) {                                   // fade everything out. crease.js calls it, because reading is silent
    now++; hushed++; voice.pause();
    for (const { s, g } of playing) { g.gain.setTargetAtTime(0, ac.currentTime, seconds / 4); s.stop(ac.currentTime + seconds); }
  },
  mute(m) { muted = m; if (out) out.gain.value = m ? 0 : 1; if (m) sound.hush(.05); },
};
