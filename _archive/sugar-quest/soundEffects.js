class SoundEffects {
  static cues = {
    wall: [[245,110,0,.10,.16,"triangle"]],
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
    const volume = this.settings.effectsEnabled ? this.settings.volume : 0;
    this.master.gain.setTargetAtTime(volume, this.context.currentTime, 0.015);
  }

  setTheme(stage) {
    this.theme = stage;
    this.nextNote = 0;
  }

  tickTheme() {
    if (!this.settings.effectsEnabled || this.context?.state !== "running") return;
    const themes = [[60,64,67,72,69,67], [65,69,72,77,74,72], [57,60,64,67,66,62],
      [53,60,65,68,65,60], [62,69,74,71,67,64]];
    const now = this.context.currentTime;
    if (now < this.nextNote) return;
    this.nextNote = now + [0.37, 0.26, 0.49, 0.33, 0.42][this.theme];
    const notes = themes[this.theme];
    const note = notes[(this.noteIndex ?? 0) % notes.length];
    this.noteIndex = (this.noteIndex ?? 0) + 1;
    const tone = this.context.createOscillator();
    const envelope = this.context.createGain();
    tone.type = this.theme === 2 ? "sine" : "triangle";
    tone.frequency.value = 440 * 2 ** ((note - 69) / 12);
    envelope.gain.setValueAtTime(.001, now);
    envelope.gain.exponentialRampToValueAtTime(.045, now + .035);
    envelope.gain.exponentialRampToValueAtTime(.001, now + .29);
    tone.connect(envelope).connect(this.master);
    tone.onended = () => { tone.disconnect(); envelope.disconnect(); };
    tone.start(now);
    tone.stop(now + .31);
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
