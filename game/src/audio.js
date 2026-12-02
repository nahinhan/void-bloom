// Void Bloom: retro sounds, synthesized with Web Audio, no files. The
// context is created on the first user gesture (browsers block audio before
// one), so calling any effect before that is a safe no-op.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.master = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.16;
      this.master.connect(this.ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  tone(freq0, freq1, dur, type, vol) {
    if (!this.ensure()) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, freq1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  noise(dur, vol, freq) {
    if (!this.ensure()) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(t);
  }

  shoot() {
    this.tone(720, 240, 0.09, 'square', 0.25);
  }
  boom() {
    this.noise(0.28, 0.5, 900);
    this.tone(160, 40, 0.25, 'sawtooth', 0.3);
  }
  pickup() {
    this.tone(880, 1320, 0.08, 'sine', 0.3);
  }
  nova() {
    this.tone(180, 1400, 0.5, 'sawtooth', 0.25);
    this.noise(0.5, 0.35, 2400);
  }
  hurt() {
    this.tone(220, 55, 0.35, 'sawtooth', 0.5);
    this.noise(0.2, 0.4, 500);
  }
  wave() {
    this.tone(523, 523, 0.09, 'triangle', 0.3);
    setTimeout(() => this.tone(659, 659, 0.09, 'triangle', 0.3), 90);
    setTimeout(() => this.tone(784, 784, 0.14, 'triangle', 0.3), 180);
  }
  over() {
    this.tone(392, 392, 0.16, 'triangle', 0.35);
    setTimeout(() => this.tone(311, 311, 0.16, 'triangle', 0.35), 160);
    setTimeout(() => this.tone(233, 110, 0.4, 'triangle', 0.35), 320);
  }
}
