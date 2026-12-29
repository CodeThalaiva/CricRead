/* Every sound. The rule: total silence while someone is reading.
   sound.play("roar")  bat page key roar cheer clap groan chant thud crash heart dhol bell ring
   sound.ground()  the far away murmur of a full ground, under the voices. Only between pages
   await sound.say(line, seat)  speaks a line of Bulbul's, and the crowd goes down under it like on the radio. seat: 0 is the caller, .3 a little to the right of him, where his friend sits.
   sound.voice(v)  is called while a voice plays, with how loud it is now, 0 to 1, and with null when it ends. main.js draws it.
   A line without audio is never read out by the browser, because one robot spoils the whole stadium. Then say() waits as long as somebody needs to read it. */
let ac, out, crowd, booth, muted = false, turn = 0, hushed = 0, quit = () => {}; const files = {}, playing = new Set();
const NAMES = ["bat", "page", "key", "roar", "cheer", "clap", "groan", "chant", "thud", "crash", "heart", "dhol", "bell", "ring"], UNDER = .3, LOUD = .72;      // how loud the crowd is while somebody speaks, and how loud everything is together
const load = name => (files[name] ||= fetch(`/sounds/${name}.mp3`).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).catch(() => null));
const node = (kind, more, to) => { const n = new window[kind](ac, more); n.connect(to); return n; };
const add = (s, g) => { const p = { s, g }; playing.add(p); s.onended = () => playing.delete(p); };
/* Bulbul leaves a little silence on both sides. Between two people who answer each other that is a long time */
function edges(b) { const d = b.getChannelData(0); let i = 0, j = d.length - 1; while (i < j && Math.abs(d[i]) < .012) i++; while (j > i && Math.abs(d[j]) < .012) j--; return [Math.max(0, i / b.sampleRate - .03), Math.min(b.duration, j / b.sampleRate + .12)]; }
const reading = l => Math.max(1200, Math.min(4500, (l.show || "").split(/\s+/).length * 280 + 600));
export const sound = {
  voice() {},
  awake() { if (ac && ac.state !== "running") ac.resume().catch(() => {}); return ac; },
  start() {                                              // main.js calls this on every press: browsers allow no sound before the first, and an iPhone can stop it at any time
    if (ac) return sound.awake();
    try { navigator.audioSession.type = "playback"; } catch {}      // an iPhone on silent would play nothing at all
    ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = muted ? 0 : LOUD; out.connect(ac.destination); NAMES.forEach(load); crowd = node("GainNode", {}, out);
    /* what a commentary box does to a voice: no rumble, a little more of what makes words clear, and quiet and loud words closer together */
    booth = node("BiquadFilterNode", { type: "highpass", frequency: 90 }, node("BiquadFilterNode", { type: "peaking", frequency: 3200, Q: .8, gain: 3 }, node("DynamicsCompressorNode", { threshold: -24, knee: 12, ratio: 3, attack: .004, release: .18 }, out)));
  },
  async play(name, volume = 1) {
    if (!sound.awake() || muted) return; const mine = hushed, b = await load(name); if (!b || muted || mine !== hushed) return;      // a slow sound must not start after the hush, when they are reading
    const g = node("GainNode", { gain: volume }, crowd), s = node("AudioBufferSourceNode", { buffer: b }, g); s.start(); add(s, g);
  },
  async ground(volume = .5) {
    if (!sound.awake() || muted) return; const mine = hushed, b = await load("cheer"); if (!b || muted || mine !== hushed) return;
    const g = node("GainNode", { gain: 0 }, crowd), far = node("BiquadFilterNode", { type: "lowpass", frequency: 650 }, g); g.gain.setTargetAtTime(volume, ac.currentTime, .5);
    for (const playbackRate of [.71, .87]) { const s = node("AudioBufferSourceNode", { buffer: b, loop: true, loopStart: b.duration * .15, loopEnd: b.duration * .7, playbackRate }, far); s.start(0, b.duration * .2); add(s, g); }      // two speeds, so that nobody hears it come round again
  },
  /* Resolves when it has been said, or at once when somebody hushes it or says something else. early: so many seconds before the end, because the next one can't wait and speaks into it. The end is still heard, a little quieter. */
  async say(line, seat = 0, early = 0) {
    quit(); const mine = ++turn; if (!line) return; let b = null;
    if (line.audio && sound.awake() && !muted) try { b = await ac.decodeAudioData(Uint8Array.from(atob(line.audio), c => c.charCodeAt(0)).buffer); } catch (e) { console.warn("this voice can't be played", e); }
    if (mine !== turn) return;
    return new Promise(done => {
      let s, g, beat; const [from, to] = b ? edges(b) : [0, 0], timer = setTimeout(() => quit(), b ? (to - from) * 1000 + 1500 : reading(line));      // a phone call can stop the sound, and then it never ends
      quit = (fade = .06) => { quit = () => {}; clearTimeout(timer); if (s) { clearInterval(beat); sound.voice(null); s.onended = null; g.gain.setTargetAtTime(0, ac.currentTime, fade / 4); s.stop(ac.currentTime + fade); crowd.gain.setTargetAtTime(1, ac.currentTime, .3); } done(); };
      if (!b) return; crowd.gain.setTargetAtTime(UNDER, ac.currentTime, .07);
      g = node("GainNode", {}, node("StereoPannerNode", { pan: seat }, booth)); s = node("AudioBufferSourceNode", { buffer: b }, g); s.onended = () => quit(); s.start(0, from, to - from);
      if (early && to - from > early + .8) setTimeout(() => { if (mine !== turn || !s.onended) return; clearInterval(beat); clearTimeout(timer); add(s, g); g.gain.setTargetAtTime(.55, ac.currentTime, .05); quit = () => {}; sound.voice(0); done(); }, (to - from - early) * 1000);
      const meter = ac.createAnalyser(), buf = new Float32Array(1024); meter.fftSize = 1024; g.connect(meter); sound.voice(0); beat = setInterval(() => { meter.getFloatTimeDomainData(buf); sound.voice(Math.min(1, Math.hypot(...buf) / 32 * 5)); }, 60);
    });
  },
  hush(seconds = .6) {                                   // fade everything out. crease.js calls it, because reading is silent
    turn++; hushed++; quit(seconds); for (const { s, g } of playing) { g.gain.cancelScheduledValues(ac.currentTime); g.gain.setTargetAtTime(0, ac.currentTime, seconds / 4); s.stop(ac.currentTime + seconds); }
  },
  mute(m) { muted = m; if (out) out.gain.value = m ? 0 : LOUD; if (m) sound.hush(.05); },
};
