// Une voiture : véhicule qui sait transformer des commandes en force et mesurer sa progression.
class Car extends Vehicle {
  // Poids des contacts pendant une course
  static wallWeight = 4;
  static separationWeight = 1.2;

  constructor(track, { x, y, heading, index }, couleur) {
    super(x, y, CAR.maxSpeed, CAR.maxForce);
    this.r = CAR.radius;
    this.wallMargin = this.r + 6;
    this.couleur = couleur;
    this.heading = heading;
    this.steps = 0;

    // Progression : pixels parcourus le long de la ligne centrale depuis le départ
    this.track = track;
    this.index = index;
    this.along = 0;
    this.distance = index === 0 ? 0 : -(track.count - index) * track.spacing;
    this.bestDistance = this.distance;

    // Dernier progrès constaté, pour repérer une voiture bloquée
    this.progressStep = 0;
    this.progressDistance = this.distance;
    this.needsReset = false;
    this.resetAhead = 0; // points de la ligne centrale entre la voiture et sa remise en piste
  }

  get stalledSteps() {
    return this.steps - this.progressStep;
  }

  get laps() {
    return Math.max(0, this.bestDistance / this.track.length);
  }

  /**
   * Comportement propre aux voitures : les deux commandes, entre -1 et 1, donnent une vitesse désirée.
   * steering tourne le cap, throttle choisit la vitesse. La force est limitée : à grande vitesse, le virage est large.
   */
  drive(steering, throttle) {
    const speed = this.vel.mag();
    const wanted = this.maxSpeed * (throttle + 1) / 2;
    const targetSpeed = speed + constrain(wanted - speed, -CAR.braking, CAR.acceleration);
    return this.steer(p5.Vector.fromAngle(this.heading + steering * CAR.maxTurn, targetSpeed));
  }

  // En course, les murs repoussent les voitures et elles s'écartent les unes des autres.
  applyContacts(world) {
    this.applyWeighted(this.avoidWalls(this.track.wallsNear(this.pos)), Car.wallWeight, "#8d5524");
    this.applyWeighted(this.separate(world.vehicles, RACE.carGap), Car.separationWeight, "#3a86ff");
  }

  update() {
    super.update();
    this.steps++;
    const minSpeed = 0.05; // à l'arrêt, on garde le dernier cap
    if (this.vel.mag() > minSpeed) this.heading = this.vel.heading();
    this.measureProgress();
  }

  measureProgress() {
    const { index, along } = this.track.project(this.pos, this.index);
    const count = this.track.count;
    let passed = index - this.index;
    if (passed > count / 2) passed -= count;
    if (passed < -count / 2) passed += count;
    this.distance += passed * this.track.spacing + along - this.along;
    this.index = index;
    this.along = along;
    this.bestDistance = Math.max(this.bestDistance, this.distance);
    if (this.bestDistance > this.progressDistance + EVOLUTION.stalledDistance) {
      this.progressDistance = this.bestDistance;
      this.progressStep = this.steps;
    }
  }

  // Téléportation explicite (exception de R2) : une voiture bloquée est replacée au milieu de la piste.
  edges() {
    super.edges();
    if (!this.needsReset) return;
    this.needsReset = false;
    this.progressStep = this.steps;
    const index = (this.index + this.resetAhead) % this.track.count;
    this.heading = this.track.headingAt(index);
    this.vel.set(0, 0);
    this.pos.set(this.track.centers[index]);
    this.measureProgress();
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.heading);
    rectMode(CENTER);
    noStroke();
    fill("#3b2f47");
    for (const x of [-6, 6]) {
      rect(x, -7, 6, 4, 1);
      rect(x, 7, 6, 4, 1);
    }
    fill(this.couleur);
    rect(0, 0, 22, 12, 5);
    fill(255, 255, 255, 210);
    rect(2, 0, 6, 8, 2);
    pop();
    if (Vehicle.debug) this.drawDebug();
  }
}
