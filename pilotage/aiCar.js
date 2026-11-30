// Voiture pilotée par un réseau : capteurs → réseau → force de pilotage.
class AICar extends Car {
  constructor(track, slot, brain, couleur = "#7fb2ff") {
    super(track, slot, couleur);
    this.brain = brain;
    this.rays = Array.from({ length: SENSORS.count }, () => new Ray());
    this.inputs = new Float32Array(NETWORK.inputs);
    this.resetAhead = RACE.resetAhead; // sinon elle raterait le même virage
    this.isDead = false;
    this.hasFinished = false;
    this.firstLapStep = null;
  }

  applyBehaviors(world) {
    this.debugForces.length = 0; // à ×50, on ne dessine que les forces du dernier pas
    this.look(this.track.wallsNear(this.pos));
    const [steering, throttle] = this.brain.predict(this.inputs);
    this.applyWeighted(this.drive(steering, throttle), 1, "#ff7b00");
    if (world.hasContacts) this.applyContacts(world);
  }

  // Remplit les entrées du réseau : proximité des murs (0 = loin, 1 = contre le mur), puis vitesse.
  look(walls) {
    const first = this.heading - SENSORS.spread / 2;
    const step = SENSORS.spread / (SENSORS.count - 1);
    this.rays.forEach((ray, i) => {
      ray.aim(this.pos, first + i * step);
      this.inputs[i] = 1 - ray.cast(walls, SENSORS.range) / SENSORS.range;
    });
    this.inputs[SENSORS.count] = this.vel.mag() / this.maxSpeed;
  }

  // =========================================================================
  // Entraînement : fin de l'essai et fitness
  // =========================================================================
  checkTrial() {
    if (this.firstLapStep === null && this.laps >= 1) this.firstLapStep = this.steps;
    this.hasFinished = this.laps >= EVOLUTION.lapsPerTrial;
    this.isDead = this.hasFinished || this.steps >= EVOLUTION.maxSteps ||
      this.stalledSteps > EVOLUTION.stalledSteps ||
      this.track.touchesWall(this.pos, this.r);
  }

  // Progression sur le circuit, avec un bonus de vitesse quand l'essai est terminé.
  get fitness() {
    const progress = EVOLUTION.pointsPerLap * Math.min(this.laps, EVOLUTION.lapsPerTrial);
    const bonus = this.hasFinished ? EVOLUTION.speedBonus * (1 - this.steps / EVOLUTION.maxSteps) : 0;
    return progress + bonus;
  }

  drawDebug() {
    super.drawDebug();
    for (const ray of this.rays) ray.show();
  }
}
