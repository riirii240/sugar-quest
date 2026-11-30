// Cible du mode souris : elle rejoint, par une force, un point du circuit situé devant la souris.
class MouseTarget extends Vehicle {
  static lead = 2;      // points de la ligne centrale devant la souris
  static nearest = 3;   // fenêtre de recherche devant la voiture, en points
  static farthest = 6;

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

  // Le point du circuit le plus proche de la souris, cherché seulement devant la voiture.
  roadPoint() {
    const { centers, count } = this.track;
    let best = MouseTarget.nearest;
    let bestSq = Infinity;
    for (let offset = MouseTarget.nearest; offset <= MouseTarget.farthest; offset++) {
      const center = centers[(this.car.index + offset) % count];
      const distanceSq = (center.x - this.mouse.x) ** 2 + (center.y - this.mouse.y) ** 2;
      if (distanceSq >= bestSq) continue;
      bestSq = distanceSq;
      best = offset;
    }
    return centers[(this.car.index + best + MouseTarget.lead) % count];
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
