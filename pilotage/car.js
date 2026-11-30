// Une voiture : véhicule qui sait transformer des commandes en force et mesurer sa progression.
class Car extends Vehicle {
  // Poids de l'écart entre voitures pendant une course
  static separationWeight = 1.2;

  constructor(track, { x, y, heading, index }, couleur) {
    super(x, y, CAR.maxSpeed, CAR.maxForce);
    this.r = CAR.radius;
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
    this.keepsNose = false; // vrai pendant une marche arrière : le cap ne se retourne pas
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

  // En course, les voitures s'écartent les unes des autres. Les bordures les repoussent, en dernier.
  applyContacts(world) {
    this.applyWeighted(this.separate(world.running, RACE.carGap), Car.separationWeight, "#3a86ff");
    this.applyWeighted(this.stayOnTrack(), 1, "#8d5524");
  }

  /**
   * Répulsion des bordures. Plus la voiture est près du bord, moins elle a le droit d'aller vers lui :
   * vitesse désirée = vitesse sans l'excès vers l'extérieur. Force = désirée − vitesse (R4).
   * La vitesse tient compte des forces déjà reçues : aucune poussée ne peut donc faire traverser le bord.
   */
  stayOnTrack() {
    const { outward, room } = this.roomToEdge();
    const velocity = p5.Vector.add(this.vel, this.acc).limit(this.maxSpeed);
    const excess = velocity.dot(outward) - room * RACE.wallSoftness;
    if (excess <= 0) return createVector(0, 0);
    const friction = room < RACE.wallRoom ? RACE.wallFriction : 1;
    const desired = p5.Vector.sub(velocity, p5.Vector.mult(outward, excess)).mult(friction);
    return desired.sub(this.vel).sub(this.acc).limit(RACE.wallForce);
  }

  // Direction de la bordure la plus proche, et place qui reste avant de la toucher.
  roomToEdge() {
    const normal = p5.Vector.fromAngle(this.track.headingAt(this.index) + HALF_PI);
    const offset = p5.Vector.sub(this.pos, this.track.centers[this.index]).dot(normal);
    const outward = offset < 0 ? normal.mult(-1) : normal;
    return { outward, room: TRACK.width / 2 - this.r - Math.abs(offset) };
  }

  update() {
    super.update();
    this.steps++;
    const minSpeed = 0.05; // à l'arrêt, on garde le dernier cap
    if (this.vel.mag() > minSpeed) this.heading = this.vel.heading() + (this.isMovingBackwards ? PI : 0);
    this.measureProgress();
  }

  get isMovingBackwards() {
    return this.keepsNose && Math.cos(this.vel.heading() - this.heading) < 0;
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
