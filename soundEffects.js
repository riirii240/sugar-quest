class SoundEffects {
  static cues = {
    bite: [[660, 460, 0, 0.085, 0.16, "triangle"], [910, 740, 0.035, 0.08, 0.09, "sine"]],
    combo: [[520, 620, 0, 0.12, 0.12, "triangle"], [660, 800, 0.045, 0.12, 0.12, "triangle"],
      [880, 1160, 0.085, 0.16, 0.1, "sine"]],
    explosion: [[155, 49, 0, 0.18, 0.19, "triangle"], [240, 55, 0.014, 0.12, 0.04, "sawtooth"]],
    alert: [[700, 650, 0, 0.075, 0.13, "square"], [520, 475, 0.10, 0.10, 0.11, "square"]],
    power: [[560, 760, 0, 0.15, 0.11, "sine"], [900, 1350, 0.08, 0.16, 0.12, "triangle"]]
  };

  constructor(settings) {
    this.settings = settings;
    this.last = {};
  }

  unlock() {
    try {
      if (!this.context) {
        this.context = new AudioContext();
        this.master = this.context.createGain();
        this.master.connect(this.context.destination);
      }
      this.sync();
      if (this.context.state === "suspended") this.context.resume().catch(() => {});
    } catch { /* Le jeu continue si Web Audio est indisponible. */ }
  }

  sync() {
    if (!this.master) return;
    this.master.gain.setTargetAtTime(this.settings.effectsEnabled ? this.settings.volume : 0, this.context.currentTime, 0.015);
  }

  play(name, combo = 1) {
    if (!this.settings.effectsEnabled || !this.settings.volume || this.context?.state !== "running") return false;
    const recipe = SoundEffects.cues[name];
    if (!recipe || !this.master) return false;
    const now = this.context.currentTime;
    if (now - (this.last[name] ?? -Infinity) < (name === "alert" ? 0.35 : 0.07)) return false;
    this.last[name] = now;
    const pitch = name === "combo" ? 1 + (combo - 2) * 0.14 : 1;
    for (const [start, end, offset, duration, volume, shape] of recipe) {
      const at = now + offset;
      const tone = this.context.createOscillator();
      const gain = this.context.createGain();
      tone.type = shape;
      tone.frequency.setValueAtTime(start * pitch, at);
      tone.frequency.exponentialRampToValueAtTime(end * pitch, at + duration);
      gain.gain.setValueAtTime(0.001, at);
      gain.gain.exponentialRampToValueAtTime(volume, at + 0.016);
      gain.gain.exponentialRampToValueAtTime(0.001, at + duration);
      tone.connect(gain).connect(this.master);
      tone.onended = () => { tone.disconnect(); gain.disconnect(); };
      tone.start(at);
      tone.stop(at + duration + 0.01);
    }
    return true;
  }
}
