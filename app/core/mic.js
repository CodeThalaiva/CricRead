/* The stump mic. It starts by itself, and stops by itself when the reader goes quiet.
   const audio = await mic.listen({ onLevel: v => ... })   v is 0 to 1, for the bars. Throws if there is no microphone or it was refused. */
const wait = ms => new Promise(r => setTimeout(r, ms));
let finish = null, dropped = false;
const session = type => { try { navigator.audioSession.type = type; } catch {} };      // an iPhone wants to know what the sound is for
export const mic = {
  ok: !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder),
  async listen({ onLevel = () => {}, max = 15000, quiet = 1300 } = {}) {
    mic.stop(); dropped = false; session("play-and-record");
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).catch(e => { session("playback"); throw e; }), close = () => { stream.getTracks().forEach(t => t.stop()); session("playback"); };
    if (dropped) { close(); throw new Error("stopped"); }
    const type = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg"].find(t => MediaRecorder.isTypeSupported(t)), rec = new MediaRecorder(stream, type ? { mimeType: type } : {}), parts = [];
    rec.ondataavailable = e => parts.push(e.data);
    const ended = new Promise(r => { rec.onstop = r; }), pressed = new Promise(r => { finish = r; });
    const ac = new AudioContext(), meter = ac.createAnalyser(), buf = new Float32Array(1024); meter.fftSize = 1024; ac.createMediaStreamSource(stream).connect(meter); ac.resume();
    let on = true, spoke = false, since = 0;
    const hush = (async () => { while (on) { await wait(60); meter.getFloatTimeDomainData(buf); const v = Math.hypot(...buf) / 32; onLevel(Math.min(1, v * 7)); if (v > .015) { spoke = true; since = 0; } else if (spoke) { since ||= Date.now(); if (Date.now() - since > quiet) return; } } })();
    rec.start(); await Promise.race([hush, pressed, wait(max)]); on = false; onLevel(0); finish = null;
    rec.stop(); await ended; close(); ac.close();
    if (dropped) throw new Error("stopped");
    return new Blob(parts, { type: rec.mimeType });
  },
  /* asks for permission early, at the toss, so the browser's question doesn't spoil the umpire's */
  async ask() { if (!mic.ok) return false; session("play-and-record"); try { const s = await navigator.mediaDevices.getUserMedia({ audio: true }); s.getTracks().forEach(t => t.stop()); return true; } catch { return false; } finally { session("playback"); } },
  done() { finish?.(); },                                // the reader pressed "that's all"
  stop() { dropped = true; finish?.(); },                // leave the screen: throw the recording away
};
