// Explosion d'un Donut capturé : particules (miettes, vermicelles, plumes, étoiles roses),
// un texte « BOOM ! » et un flash rose plein écran qui s'estompe.
// Options : { particles: 40, boom: true, flash: 70 } — une « morsure » utilise un petit effet sans BOOM ni flash.
// Conteneur qui orchestre des Vehicle (Particle, BoomText) : lui-même n'est pas un Vehicle.
class Explosion {
  constructor(x, y, options = {}) {
    const total = options.particles ?? 40;
    const scale = total / 40;
    this.particles = [];
    const kinds = [["crumb", 12], ["sprinkle", 12], ["feather", 8], ["star", 8]];
    for (const [kind, count] of kinds) {
      for (let i = 0; i < Math.max(1, Math.round(count * scale)); i++) {
        const particle = Particle.take(x, y, kind);
        if (particle) this.particles.push(particle);
      }
    }
    this.boom = options.boom === false ? null : new BoomText(x, y - 20);
    this.flash = options.flash ?? 70; // alpha initial du flash rose (0-255)
  }

  update() {
    for (const p of this.particles) {
      p.applyBehaviors();
      p.update();
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const particle = this.particles[i];
      if (!particle.isDead()) continue;
      Particle.release(particle);
      this.particles.splice(i,1);
    }
    if (this.boom) {
      this.boom.applyBehaviors();
      this.boom.update();
    }
    this.flash *= 0.85;
  }

  release() {
    for (const particle of this.particles) Particle.release(particle);
    this.particles.length = 0;
  }

  show() {
    for (const p of this.particles) {
      p.show();
    }
    if (this.boom && !this.boom.isDead()) {
      this.boom.show();
    }
  }

  // flash rose sur tout l'écran (à dessiner par-dessus la scène)
  showFlash() {
    if (this.flash < 1) {
      return;
    }
    push();
    noStroke();
    fill(255, 91, 166, this.flash);
    rect(0, 0, width, height);
    pop();
  }

  isDone() {
    return this.particles.length === 0 && (!this.boom || this.boom.isDead()) && this.flash < 1;
  }
}
