/**
 * Cible du mode souris : elle rejoint, par une force, le point de piste le plus proche de la souris,
 * projeté 15 à 25 points plus loin selon la vitesse.
 */
class MouseTarget extends Vehicle {
  static minLead = 15;   // points de la ligne centrale entre la souris et la cible, à l'arrêt
  static maxLead = 25;   // et à pleine vitesse
  static brakeLead = 3;  // la souris est derrière : la cible reste juste devant la voiture

  constructor(track, car) {
    super(car.pos.x, car.pos.y, 30, 10);
    this.r = 6;
    this.rayonZoneDeFreinage = 50;
    this.track = track;
    this.car = car;
    this.mouse = createVector(car.pos.x, car.pos.y);
  }

  // Appelé par sketch.js quand la souris bouge.
  aimAt(x, y) {
    this.mouse.set(x, y);
  }

  // Indice du point de la ligne centrale le plus proche de la souris.
  nearestIndex() {
    let best = 0;
    let bestSq = Infinity;
    this.track.centers.forEach((center, i) => {
      const distanceSq = (center.x - this.mouse.x) ** 2 + (center.y - this.mouse.y) ** 2;
      if (distanceSq >= bestSq) return;
      bestSq = distanceSq;
      best = i;
    });
    return best;
  }

  // Nombre de points entre la voiture et la cible, vers l'avant.
  get pointsAhead() {
    const { count } = this.track;
    const lead = Math.round(lerp(MouseTarget.minLead, MouseTarget.maxLead, this.car.vel.mag() / this.car.maxSpeed));
    const ahead = (this.nearestIndex() + lead - this.car.index + 2 * count) % count;
    return ahead > count / 2 ? MouseTarget.brakeLead : ahead;
  }

  roadPoint() {
    return this.track.centers[(this.car.index + this.pointsAhead) % this.track.count];
  }

  applyBehaviors() {
    this.applyForce(this.arrive(this.roadPoint()));
  }

  show() {
    push();
    noFill();
    stroke("#e9487b");
    strokeWeight(3);
    circle(this.pos.x, this.pos.y, this.r * 2.4);
    line(this.pos.x - 4, this.pos.y, this.pos.x + 4, this.pos.y);
    line(this.pos.x, this.pos.y - 4, this.pos.x, this.pos.y + 4);
    pop();
    if (Vehicle.debug) this.drawDebug();
  }
}
