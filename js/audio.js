/* ============================================================
 * Web Audio API 合成音效 —— 枪声 / 爆头 / 击杀 / 换弹 / 命中
 * ============================================================ */

class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = true;
    this._noiseBuf = null;
  }

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.6;
    this.master.connect(this.ctx.destination);
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  _noise() {
    if (this._noiseBuf) return this._noiseBuf;
    const len = this.ctx.sampleRate * 1;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this._noiseBuf = buf;
    return buf;
  }

  /* 枪声：type 决定音色 */
  gunshot(type, distance = 0) {
    if (!this.ctx || !this.enabled) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    // 参数按枪械类型
    const P = {
      pistol:  { freq: 140, decay: 0.09, noise: 0.35, vol: 0.5 },
      smg:     { freq: 120, decay: 0.07, noise: 0.3,  vol: 0.45 },
      rifle:   { freq: 100, decay: 0.12, noise: 0.4,  vol: 0.6 },
      sniper:  { freq: 70,  decay: 0.28, noise: 0.55, vol: 0.85 },
      heavy:   { freq: 90,  decay: 0.1,  noise: 0.35, vol: 0.5 },
      shotgun: { freq: 80,  decay: 0.15, noise: 0.6,  vol: 0.7 },
    }[type] || { freq: 100, decay: 0.12, noise: 0.4, vol: 0.6 };

    // 距离衰减
    const att = Math.max(0.15, 1 - distance / 40);
    const vol = P.vol * att;

    // 噪声爆破
    const src = ctx.createBufferSource();
    src.buffer = this._noise();
    const bp = ctx.createBiquadFilter();
    bp.type = 'lowpass';
    bp.frequency.value = P.freq * 12;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(vol * P.noise, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + P.decay);
    src.connect(bp); bp.connect(ng); ng.connect(this.master);
    src.start(t); src.stop(t + P.decay);

    // 低频"砰"
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(P.freq * 1.8, t);
    osc.frequency.exponentialRampToValueAtTime(P.freq * 0.4, t + P.decay);
    const og = ctx.createGain();
    og.gain.setValueAtTime(vol * 0.9, t);
    og.gain.exponentialRampToValueAtTime(0.0001, t + P.decay);
    osc.connect(og); og.connect(this.master);
    osc.start(t); osc.stop(t + P.decay);
  }

  /* 爆头"叮" */
  headshot() {
    if (!this.ctx || !this.enabled) return;
    const ctx = this.ctx, t = ctx.currentTime;
    [1800, 2700].forEach((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.25, t + i * 0.001);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18 + i * 0.02);
      osc.connect(g); g.connect(this.master);
      osc.start(t + i * 0.001); osc.stop(t + 0.25);
    });
  }

  /* 击杀音 */
  kill() {
    if (!this.ctx || !this.enabled) return;
    const ctx = this.ctx, t = ctx.currentTime;
    [660, 880, 1320].forEach((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.2, t + i * 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.05 + 0.12);
      osc.connect(g); g.connect(this.master);
      osc.start(t + i * 0.05); osc.stop(t + i * 0.05 + 0.15);
    });
  }

  /* 命中肉感 */
  hit() {
    if (!this.ctx || !this.enabled) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this._noise();
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 300; bp.Q.value = 1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.2, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    src.connect(bp); bp.connect(g); g.connect(this.master);
    src.start(t); src.stop(t + 0.08);
  }

  /* 换弹 */
  reload() {
    if (!this.ctx || !this.enabled) return;
    const ctx = this.ctx, t = ctx.currentTime;
    [0, 0.25, 0.5].forEach((dt) => {
      const src = ctx.createBufferSource();
      src.buffer = this._noise();
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.12, t + dt);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dt + 0.03);
      src.connect(bp); bp.connect(g); g.connect(this.master);
      src.start(t + dt); src.stop(t + dt + 0.04);
    });
  }
}
