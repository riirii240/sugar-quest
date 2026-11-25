class FlockDonut extends Target {
  static sprite;
  static perception = 25;

  constructor(x, y) {
    super(x, y);
    this.spawnType = "flock";
    this.baseRadius = 9;
    this.r = this.baseRadius;
    this.vel.set(p5.Vector.random2D().setMag(random(2, 4)));
    this.avoidWeight = 15;
    this.debugTracked = false;
    this.setFlockSpeed();
    if (!FlockDonut.sprite) {
      const pg = createGraphics(38, 23);
      pg.pixelDensity(1);
      pg.image(Target.sprites[1], 0, 0, 38, 23);
      FlockDonut.sprite = pg;
    }
  }

  setFlockSpeed() {
    this.maxSpeed = 5;
    this.maxForce = 0.2;
  }

  // TP: 7-Boids — Poids séparation 2, alignement 1,5, cohésion 1, confinement 10.
  flockBehavior(neighbors, player) {
    this.setFlockSpeed();
    this.clearSteeringDebug();
    const forces = this.flockForces(neighbors, FlockDonut.perception);
    this.acc.x += forces.separation.x * 2 + forces.alignment.x * 1.5 + forces.cohesion.x;
    this.acc.y += forces.separation.y * 2 + forces.alignment.y * 1.5 + forces.cohesion.y;
    const containment = this.flockBoundary(25);
    if (containment) this.applyForce(containment.mult(10));
    const dx = this.pos.x - player.pos.x;
    const dy = this.pos.y - player.pos.y;
    if (dx * dx + dy * dy < 124 ** 2) this.applyForce(this.evade(player, 10).mult(4.2));
  }

  show() {
    const w = this.r * 4;
    const h = w * 23 / 38;
    image(FlockDonut.sprite, this.pos.x - w / 2, this.pos.y - h / 2, w, h);
    if (Vehicle.debug && this.debugTracked) this.showFlockDebug();
  }

  showFlockDebug() {
    this.showDebug();
    push();
    noFill();
    stroke("#533677");
    circle(this.pos.x, this.pos.y, 2 * FlockDonut.perception);
    stroke("#8859a9a0");
    drawingContext.setLineDash([3, 4]);
    circle(this.pos.x, this.pos.y, 4 * FlockDonut.perception);
    drawingContext.setLineDash([]);
    if (this.flock) {
      translate(this.pos.x, this.pos.y);
      const colors = { separation: "#d83461", alignment: "#5574d8", cohesion: "#0e9470" };
      for (const [name, tint] of Object.entries(colors)) {
        const force = this.flock[name];
        stroke(tint);
        strokeWeight(2);
        line(0, 0, force.x * 170, force.y * 170);
        fill(tint);
        circle(force.x * 170, force.y * 170, 5);
      }
    }
    pop();
  }
}
