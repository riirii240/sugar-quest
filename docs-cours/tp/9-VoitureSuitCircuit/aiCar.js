class AICar extends ArcadeCar {
  constructor(track, { controller, training = false, start = track.start, heading = track.startHeading, livery = "#7bbdff" } = {}) {
    super(track, start, livery);
    this.heading = heading;
    this.controller = controller;
    this.training = training;
    this.createRays();
    this.previousPosition = this.pos.copy();
    this.nextCheckpoint = 1;
    this.completedCheckpoints = 0;
    this.bestProgress = 0;
    this.lastProgressStep = 0;
    this.steps = 0;
  }

  applyBehaviors(track) {
    const inputs = this.readSensors(track.walls, this.heading);
    const [throttle, brake, direction] = this.controller.predict(inputs);
    const threshold = AI_CONFIG.brakeThreshold;
    super.applyBehaviors(track, {
      throttle,
      brake: Math.max(0, (brake - threshold) / (1 - threshold)),
      steering: 2 * direction - 1,
      drs: false
    });
  }

  update(track) {
    this.previousPosition.set(this.pos);
    super.update();
    if (!this.training) return;

    this.steps++;
    for (const { index, forward } of track.checkpointCrossings(this.previousPosition, this.pos)) {
      if (!forward || index !== this.nextCheckpoint) continue;
      this.completedCheckpoints++;
      this.nextCheckpoint = (index + 1) % track.checkpoints.length;
    }
    const progress = track.progressBetweenCheckpoints(this.pos, this.nextCheckpoint);
    if (track.surfaceAt(this.pos) === "asphalt") {
      this.bestProgress = Math.max(this.bestProgress, this.completedCheckpoints + progress);
    }
    if (this.bestProgress >= this.fitness + 0.04) {
      this.fitness = this.bestProgress;
      this.lastProgressStep = this.steps;
    }
    this.finished = this.completedCheckpoints >= track.checkpoints.length;
    this.dead = !this.finished && (this.steps >= AI_CONFIG.episodeSteps ||
      this.steps - this.lastProgressStep >= AI_CONFIG.noProgressSteps);
    if (this.finished || this.dead) this.fitness = Math.max(this.completedCheckpoints, this.bestProgress);
  }

  mutate() {
    if (this.training) this.controller.mutate(MUTATION_RATE);
  }

  dispose() {
    this.controller.dispose();
  }

  showSensors() {
    if (!Vehicle.debug) return;
    this.showVelocity();
    for (const ray of this.rays) ray.show();
  }
}
