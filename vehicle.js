class Vehicle {
  static debug = false;

  constructor(x, y) {
    this.pos = createVector(x, y);
    this.vel = createVector();
    this.acc = createVector();
    this.mass = 1;
    this.maxSpeed = 6;
    this.maxForce = 0.2;
    this.r = 16;
  }

  // La force de pilotage corrige l'écart entre les deux vitesses.
  steer(desired) {
    return p5.Vector.sub(desired, this.vel).limit(this.maxForce);
  }

  applyForce(force) {
    this.acc.add(p5.Vector.div(force, this.mass));
  }

  update() {
    this.vel.add(this.acc).limit(this.maxSpeed);
    this.pos.add(this.vel);
    this.acc.set(0, 0);
  }

  edges() {
    // Réapparition explicite une fois le véhicule entièrement sorti.
    if (this.pos.x > width + this.r) this.pos.x = -this.r;
    else if (this.pos.x < -this.r) this.pos.x = width + this.r;
    if (this.pos.y > height + this.r) this.pos.y = -this.r;
    else if (this.pos.y < -this.r) this.pos.y = height + this.r;
  }

  show() {
    push();
    noStroke();
    fill("#9a62d4");
    circle(this.pos.x, this.pos.y, this.r * 2);
    pop();
    this.showDebug();
  }

  showDebug() {
    if (!Vehicle.debug) return;
    push();
    translate(this.pos.x, this.pos.y);
    noFill();
    stroke("#653787");
    circle(0, 0, this.r * 2);
    stroke("#c52142");
    strokeWeight(2);
    line(0, 0, this.vel.x * 10, this.vel.y * 10);
    pop();
  }
}
