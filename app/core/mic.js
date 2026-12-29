/* The stump mic. A screen starts it only when the reader presses the microphone, never by itself. Only the live talk with the Book Specialist (talk.js) goes on listening after each answer, once they have pressed it. It stops by itself when the reader goes quiet.
   const audio = await mic.listen({ onLevel: v => ... })   v is 0 to 1, for the bars. Throws if there is no microphone or it was refused. */
import { ear, wav } from "./ear.js";
const wait = ms => new Promise(r => setTimeout(r, ms));
let finish = null, dropped = false;
const session = type => { try { navigator.audioSession.type = type; } catch {} };      // an iPhone wants to know what the sound is for
export const mic = {
  ok: !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder),
  /* skip: so many ms at the beginning don't count, because they are the last of the voice they have just interrupted. patience: how long it waits for the first word */
  async listen({ onLevel = () => {}, onOpen = () => {}, max = 15000, quiet = 1300, skip = 0, patience = 0 } = {}) {
    mic.stop(); dropped = false; session("play-and-record");
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).catch(e => { session("playback"); throw e; }), close = () => { stream.getTracks().forEach(t => t.stop()); session("playback"); };
    if (dropped) { close(); throw new Error("stopped"); }
    const type = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg"].find(t => MediaRecorder.isTypeSupported(t)), rec = new MediaRecorder(stream, type ? { mimeType: type } : {}), parts = [];
    rec.ondataavailable = e => parts.push(e.data);
    const ended = new Promise(r => { rec.onstop = r; }), pressed = new Promise(r => { finish = r; });
    const ac = new AudioContext(), meter = ac.createAnalyser(), buf = new Float32Array(1024); meter.fftSize = 1024; ac.createMediaStreamSource(stream).connect(meter); ac.resume();
    let on = true, spoke = false, since = 0, run = 0; const began = Date.now();
    const hush = (async () => { while (on) { await wait(60); meter.getFloatTimeDomainData(buf); const v = Math.hypot(...buf) / 32; const age = Date.now() - began; if (age < skip) continue; onLevel(Math.min(1, v * 7)); run = v > .015 ? run + 60 : 0; if (patience && !spoke && age > skip + patience) return; if (v > .015) { spoke ||= !skip || run >= 180; since = 0; } else if (spoke) { since ||= Date.now(); if (Date.now() - since > quiet) return; } } })();
    rec.start(); onOpen(); await Promise.race([hush, pressed, wait(max)]); on = false; onLevel(0); finish = null;
    rec.stop(); await ended; close(); ac.close();
    if (dropped) throw new Error("stopped");
    return new Blob(parts, { type: rec.mimeType });
  },
  /* A live talk, for the Book Specialist: once they have pressed the microphone it stays open, so that they can stop to think, go on, and interrupt him. What it tells is in core/ear.js. close() turns it off.
     const line = await mic.open({ onLevel, onStart, onPause, onResume, onNobody });  line.fresh() begins a new sentence, and await line.audio() is what they have said of it so far */
  async open({ onLevel = () => {}, ...on } = {}) {
    mic.stop(); session("play-and-record"); let stream, ac;
    const close = () => { stream?.getTracks().forEach(t => t.stop()); if (ac && ac.state !== "closed") ac.close(); session("playback"); };
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); ac = new AudioContext(); ac.resume(); await ac.audioWorklet.addModule("/core/ear-worklet.js");
    } catch (e) { close(); throw e; }
    const e = ear({ ...on, onMaybe: () => record() }), small = "audio/webm;codecs=opus", can = MediaRecorder.isTypeSupported(small); let rec = null, parts = [], got = () => {}, shut = false;
    const record = () => { drop(); if (!can || shut) return; const mine = parts = []; rec = new MediaRecorder(stream, { mimeType: small, audioBitsPerSecond: 32000 }); rec.ondataavailable = x => { mine.push(x.data); got(); }; rec.start(); };      // while he speaks it begins again with every sound that could be them, so that his own voice is not in it
    const drop = () => { if (rec && rec.state !== "inactive") rec.stop(); rec = null; };
    const node = new AudioWorkletNode(ac, "ear", { channelCount: 1, channelCountMode: "explicit" });
    node.port.onmessage = ({ data }) => { if (shut) return; let s = 0; for (const v of data) s += v * v; onLevel(Math.min(1, Math.sqrt(s / data.length) * 7)); e.feed(data, data.length / ac.sampleRate * 1000); };
    ac.createMediaStreamSource(stream).connect(node); node.connect(ac.destination);      // it says nothing there, but some browsers only run what leads to the speaker
    stream.getTracks()[0].onended = () => { if (!shut) on.onNobody?.(); };      // somebody pulled the headset out
    return {
      ear: e,
      fresh() { e.next(); record(); },
      /* a few kilobytes, or the raw sound in a browser without this format */
      async audio() { const raw = () => wav(e.words, ac.sampleRate), all = parts; if (!rec) return raw(); await new Promise(r => { got = r; setTimeout(r, 400); rec.requestData(); }); return all.length ? new Blob(all, { type: "audio/webm" }) : raw(); },
      close() { if (shut) return; shut = true; drop(); onLevel(0); close(); },
    };
  },
  interrupts: !navigator.audioSession,                    // an iPhone plays quietly while the microphone is open, so there it is closed while he speaks, and they tap to interrupt
  done() { finish?.(); },                                // the reader pressed "that's all"
  stop() { dropped = true; finish?.(); },                // leave the screen: throw the recording away
};
