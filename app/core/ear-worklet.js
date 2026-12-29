/* Runs beside the page and hands the sound of the microphone to core/mic.js, in pieces of 2048 numbers */
registerProcessor("ear", class extends AudioWorkletProcessor {
  constructor() { super(); this.piece = new Float32Array(2048); this.at = 0; }
  process([input]) { const x = input[0]; if (x) { this.piece.set(x, this.at); this.at += x.length; if (this.at >= 2048) { this.port.postMessage(this.piece.slice()); this.at = 0; } } return true; }
});
