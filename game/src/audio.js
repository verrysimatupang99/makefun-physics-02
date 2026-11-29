export class AudioDirector {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
    this.unlocked = false;
    this.lastImpact = 0;
    this.lastSnap = 0;
  }

  unlock() {
    if (this.unlocked) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.context = new AudioContext();
    this.master = this.context.createGain();
    this.master.gain.value = 0.18;
    this.master.connect(this.context.destination);
    this.unlocked = true;
    this.startAmbientBed();
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.18;
  }

  startAmbientBed() {
    const ctx = this.context;
    const low = ctx.createOscillator();
    const lowGain = ctx.createGain();
    low.type = 'sine';
    low.frequency.value = 48;
    lowGain.gain.value = 0.028;
    low.connect(lowGain).connect(this.master);
    low.start();
    const noise = this.noiseSource(2.5);
    const filter = ctx.createBiquadFilter();
    const noiseGain = ctx.createGain();
    filter.type = 'lowpass';
    filter.frequency.value = 240;
    noiseGain.gain.value = 0.018;
    noise.connect(filter).connect(noiseGain).connect(this.master);
    noise.start();
  }

  noiseSource(seconds = 1) {
    const ctx = this.context;
    const buffer = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * seconds)), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    return source;
  }

  handleEvents(events) {
    if (!this.unlocked || this.muted) return;
    const now = performance.now();
    for (const event of events) {
      if (event.type === 'impact' && now - this.lastImpact > 80) {
        this.lastImpact = now;
        this.thump(Math.min(1, event.strength / 150));
      } else if (event.type === 'snap' && now - this.lastSnap > 90) {
        this.lastSnap = now;
        this.snap();
      } else if (event.type === 'explosion') {
        this.explosion();
      } else if (event.type === 'ignite') {
        this.ignite();
      } else if (event.type === 'contract') {
        this.contractSeal();
      }
    }
  }

  thump(strength) {
    const ctx = this.context;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(92 + strength * 50, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(38, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.12 + strength * 0.16, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
    osc.connect(gain).connect(this.master);
    osc.start();
    osc.stop(ctx.currentTime + 0.17);
  }

  snap() {
    const ctx = this.context;
    const noise = this.noiseSource(0.22);
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    filter.type = 'bandpass';
    filter.frequency.value = 1600;
    gain.gain.setValueAtTime(0.16, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);
    noise.connect(filter).connect(gain).connect(this.master);
    noise.start();
    noise.stop(ctx.currentTime + 0.1);
  }

  explosion() {
    const ctx = this.context;
    const noise = this.noiseSource(0.7);
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(70, ctx.currentTime + 0.7);
    gain.gain.setValueAtTime(0.55, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.78);
    noise.connect(filter).connect(gain).connect(this.master);
    noise.start();
    noise.stop(ctx.currentTime + 0.8);
  }

  ignite() {
    const ctx = this.context;
    const noise = this.noiseSource(0.35);
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    filter.type = 'highpass';
    filter.frequency.value = 900;
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    noise.connect(filter).connect(gain).connect(this.master);
    noise.start();
    noise.stop(ctx.currentTime + 0.32);
  }

  contractSeal() {
    const ctx = this.context;
    for (const [index, frequency] of [392, 523, 659].entries()) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = frequency;
      const start = ctx.currentTime + index * 0.055;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.12, start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.32);
      osc.connect(gain).connect(this.master);
      osc.start(start);
      osc.stop(start + 0.34);
    }
  }
}
