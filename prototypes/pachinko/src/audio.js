/**
 * Tiny synthesised sound kit. No audio files, no external libraries, and the
 * whole thing is off until the visitor asks for it.
 */
export class PachinkoAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noise = null;
    this.enabled = false;
  }

  async enable() {
    this.ensure();
    await this.ctx.resume();
    this.enabled = true;
  }

  disable() {
    this.enabled = false;
    if (this.ctx) this.ctx.suspend();
  }

  async toggle() {
    if (this.enabled) {
      this.disable();
      return false;
    }
    await this.enable();
    return true;
  }

  ensure() {
    if (this.ctx) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioContext();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.55;
    this.master.connect(this.ctx.destination);

    const length = Math.floor(this.ctx.sampleRate * 0.24);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noise = buffer;
  }

  tone({ freq = 440, end = freq, dur = 0.1, type = 'sine', gain = 0.04, delay = 0 }) {
    if (!this.enabled || !this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, end), t + dur);
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(gain, t + 0.008);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  click(strength = 1) {
    if (!this.enabled || !this.ctx) return;
    const t = this.ctx.currentTime;
    const source = this.ctx.createBufferSource();
    source.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1600 + Math.random() * 2200;
    filter.Q.value = 1.1;
    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(0.0001, t);
    amp.gain.exponentialRampToValueAtTime(0.03 * Math.min(2, strength), t + 0.002);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
    source.connect(filter).connect(amp).connect(this.master);
    source.start(t);
    source.stop(t + 0.06);
  }

  launch() {
    this.tone({ freq: 240, end: 90, dur: 0.24, type: 'sine', gain: 0.075 });
    this.tone({ freq: 620, end: 180, dur: 0.2, type: 'triangle', gain: 0.025 });
    this.click(1.4);
  }

  pocket() {
    this.tone({ freq: 659.25, end: 659.25, dur: 0.16, type: 'triangle', gain: 0.045 });
    this.tone({ freq: 987.77, end: 987.77, dur: 0.22, type: 'triangle', gain: 0.035, delay: 0.09 });
  }

  nudge() {
    this.tone({ freq: 110, end: 70, dur: 0.08, type: 'square', gain: 0.03 });
    this.click(0.7);
  }

  tilt() {
    this.tone({ freq: 90, end: 60, dur: 0.28, type: 'sawtooth', gain: 0.025 });
  }
}
