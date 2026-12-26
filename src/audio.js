// Procedural cozy Web Audio music & foley synthesizer (safe no-op in Node)

const PENTATONIC_HZ = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];

const BIOME_SCORES = {
  glade: {
    tempo: 0.46,
    bass: [130.81, null, 146.83, null, 164.81, null, 146.83, null],
    melody: [523.25, 392.0, 440.0, null, 523.25, 587.33, 440.0, 392.0, 329.63, 392.0, 440.0, null, 392.0, null, 329.63, null],
    wave: "triangle",
    vol: 0.055,
  },
  thicket: {
    tempo: 0.56,
    bass: [110.0, null, 130.81, null, 123.47, null, 98.0, null],
    melody: [329.63, null, 293.66, 261.63, 246.94, null, 220.0, null, 261.63, 293.66, 329.63, null, 293.66, null, 220.0, null],
    wave: "sine",
    vol: 0.05,
  },
  canopy: {
    tempo: 0.38,
    bass: [174.61, null, 196.0, null, 220.0, null, 196.0, null],
    melody: [587.33, 659.25, 783.99, null, 659.25, 587.33, 523.25, null, 440.0, 523.25, 659.25, 783.99, 880.0, null, 783.99, null],
    wave: "triangle",
    vol: 0.052,
  },
  boss: {
    tempo: 0.22,
    bass: [110.0, 110.0, 130.81, 110.0, 146.83, 146.83, 164.81, 130.81],
    melody: [440.0, null, 523.25, 440.0, 587.33, null, 659.25, 587.33, 523.25, 440.0, 392.0, null, 440.0, 523.25, 329.63, null],
    wave: "sawtooth",
    vol: 0.032,
  },
  victory: {
    tempo: 0.36,
    bass: [130.81, null, 196.0, null, 174.61, null, 196.0, null],
    melody: [523.25, 659.25, 783.99, 659.25, 880.0, null, 783.99, null, 659.25, 587.33, 523.25, 659.25, 783.99, null, 1046.5, null],
    wave: "triangle",
    vol: 0.06,
  },
};

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.track = "glade";
    this.stepIndex = 0;
    this.noteTimer = 0.2;
    this.supported = typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext);
  }

  unlock() {
    if (!this.supported) return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.6;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.6, this.ctx.currentTime, 0.04);
    }
    return this.muted;
  }

  setTrack(name) {
    if (BIOME_SCORES[name] && this.track !== name) {
      this.track = name;
      this.stepIndex = 0;
      this.noteTimer = 0.12;
    }
  }

  update(dt) {
    if (!this.ctx || this.ctx.state !== "running" || this.muted) return;
    const score = BIOME_SCORES[this.track] || BIOME_SCORES.glade;
    this.noteTimer -= dt;
    if (this.noteTimer <= 0) {
      this.noteTimer += score.tempo;
      const mFreq = score.melody[this.stepIndex % score.melody.length];
      const bFreq = score.bass[this.stepIndex % score.bass.length];
      if (mFreq) {
        this._tone(mFreq, score.tempo * 1.45, score.wave, score.vol, mFreq * 1.002, this.track === "boss" ? 1100 : 1800);
      }
      if (bFreq) {
        this._tone(bFreq, score.tempo * 1.9, "sine", score.vol * 0.9, bFreq, 420);
      }
      this.stepIndex = (this.stepIndex + 1) % 16;
    }
  }

  _tone(freq, dur, type = "sine", gainAmt = 0.08, endFreq = null, cutoff = 2600) {
    if (!this.ctx || !this.master || this.muted || this.ctx.state !== "running") return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), now + dur);
    }
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(cutoff, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainAmt, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  _noise(dur, gainAmt = 0.06, filterFreq = 1100) {
    if (!this.ctx || !this.master || this.muted || this.ctx.state !== "running") return;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.1;
    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    gain.gain.setValueAtTime(gainAmt, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(now);
  }

  playJump() {
    this._tone(210, 0.14, "triangle", 0.09, 430, 1400);
    this._noise(0.05, 0.02, 700);
  }

  playWallJump() {
    this._tone(260, 0.16, "triangle", 0.11, 560, 1900);
    this._tone(390, 0.1, "sine", 0.06, 620, 2200);
  }

  playLand() {
    this._tone(125, 0.08, "sine", 0.08, 62, 380);
    this._noise(0.05, 0.03, 520);
  }

  playSlash() {
    this._noise(0.11, 0.08, 1750);
    this._tone(540, 0.09, "triangle", 0.05, 220, 1800);
  }

  playPogo(combo = 1) {
    const idx = Math.min(PENTATONIC_HZ.length - 1, Math.max(0, combo));
    const freq = PENTATONIC_HZ[idx] * 1.5;
    this._tone(freq, 0.34, "sine", 0.12, freq * 1.01, 3200);
    this._tone(freq * 2, 0.22, "triangle", 0.04, freq * 2.02, 3600);
  }

  playHit() {
    this._tone(190, 0.12, "square", 0.075, 78, 900);
    this._noise(0.07, 0.06, 900);
  }

  playDash() {
    this._noise(0.18, 0.09, 1300);
    this._tone(420, 0.16, "sine", 0.07, 170, 1400);
  }

  playBindStart() {
    this._tone(330, 0.32, "sine", 0.08, 520, 2000);
    this._tone(495, 0.28, "triangle", 0.05, 660, 2400);
  }

  playBindComplete() {
    [523.25, 659.25, 783.99, 1046.5].forEach((hz, i) => {
      setTimeout(() => this._tone(hz, 0.35, "sine", 0.08, hz, 3400), i * 55);
    });
  }

  playBenchSit() {
    this._tone(261.63, 0.3, "triangle", 0.07, 261.63, 1200);
    setTimeout(() => this._tone(392.0, 0.38, "sine", 0.07, 392.0, 1600), 90);
  }

  playHurt() {
    this._tone(180, 0.22, "sawtooth", 0.1, 70, 620);
    this._noise(0.14, 0.09, 650);
  }

  playAbilityUnlock() {
    [392.0, 493.88, 587.33, 783.99, 987.77].forEach((hz, i) => {
      setTimeout(() => this._tone(hz, 0.5, "triangle", 0.1, hz, 3200), i * 90);
    });
  }

  playRelic() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((hz, i) => {
      setTimeout(() => this._tone(hz, 0.45, "sine", 0.085, hz, 3800), i * 75);
    });
  }

  playDialogueBlip(speaker = "owl") {
    const baseMap = {
      owl: 250,
      piglet: 560,
      eeyore: 165,
      tigger: 420,
      pooh: 300,
    };
    const base = baseMap[speaker] || 300;
    const jitter = 0.92 + Math.random() * 0.16;
    this._tone(base * jitter, 0.055, "triangle", 0.045, base * jitter * 1.05, 1600);
  }

  playBossTelegraph() {
    this._tone(420, 0.22, "sawtooth", 0.05, 740, 1400);
  }

  playBossDefeat() {
    [523.25, 392.0, 523.25, 659.25, 783.99, 1046.5].forEach((hz, i) => {
      setTimeout(() => this._tone(hz, 0.65, "triangle", 0.11, hz, 3200), i * 110);
    });
  }

  playBrambleBreak() {
    this._noise(0.18, 0.1, 680);
    this._tone(160, 0.16, "sawtooth", 0.07, 55, 520);
  }

  playParry() {
    this._tone(987.77, 0.24, "triangle", 0.13, 1480, 4200);
    this._tone(1975.5, 0.18, "sine", 0.075, 2200, 4800);
    this._noise(0.06, 0.09, 2800);
  }

  playClink() {
    this._tone(1320, 0.09, "sine", 0.09, 1080, 3600);
    this._noise(0.035, 0.065, 3200);
  }

  playNeedleCast() {
    this._tone(440, 0.22, "triangle", 0.085, 1180, 3400);
    this._noise(0.14, 0.065, 2200);
  }

  playEnemyDeath() {
    this._tone(320, 0.16, "triangle", 0.09, 120, 1400);
    this._noise(0.12, 0.07, 920);
    setTimeout(() => this._tone(523.25, 0.14, "sine", 0.055, 392, 2400), 55);
  }
}
