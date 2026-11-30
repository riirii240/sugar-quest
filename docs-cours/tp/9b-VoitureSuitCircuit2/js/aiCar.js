class AICar extends Car {
  constructor(track, speed, brain, { training = false, start, livery } = {}) {
    super(track, speed, brain, { legacyTraining: false, training, start, outputs: AI.commands.length });
    this.livery = livery;
  }

  applyBehaviors(track, speed = ARCADE.surfaces.asphalt.speed) {
    this.maxSpeed = speed;
    const [throttle, brake, direction] = this.brain.predict(this.look(track.wallsNear(this.pos)));
    const threshold = AI.brakeThreshold;
    this.applyArcadeControls(track, {
      throttle: this.training && this.frameCount < 30 ? Math.max(0.6, throttle) : throttle,
      brake: Math.max(0, (brake - threshold) / (1 - threshold)),
      steering: 2 * direction - 1,
      drs: false
    });
  }

  // En course : monoplace aux couleurs du pilote ; en entraînement : rectangle de la population.
  show(isBest) {
    if (this.training) return super.show(isBest);
    if (this.dead) return;
    this.drawFormula(this.livery);
    if (!Vehicle.debug) return;
    push();
    stroke(255, 255, 0, 120);
    strokeWeight(0.6);
    for (const ray of this.rays) if (ray.end) line(this.pos.x, this.pos.y, ray.end.x, ray.end.y);
    stroke("#ff6176");
    line(this.pos.x, this.pos.y, this.pos.x + this.vel.x * 8, this.pos.y + this.vel.y * 8);
    pop();
  }

  mutate(rate) {
    if (this.training) super.mutate(rate);
  }

  static fromArchive(track, archive, entry, options) {
    const brain = archive.createBrain(entry);
    try {
      return new AICar(track, ARCADE.surfaces.asphalt.speed, brain, options);
    } finally {
      brain.dispose();
    }
  }
}
