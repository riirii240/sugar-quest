class RaceCar extends Vehicle {
  constructor(pos, color) {
    super(pos.x, pos.y);
    this.paint = color;
    this.r = 14;
    this.heading = 0;
    this.nextGate = 1;
    this.gates = 0;
    this.lapStarted = 0;
    this.maxForce = 0.6;
  }

  drive(path, input, cars, speed, slippery, force = .57) {
    this.rememberMotion();
    this.clearSteeringDebug();
    this.maxSpeed = speed;
    this.maxForce = slippery ? force * .26 : force;
    if (input) {
      this.heading += input.x * 0.052;
      const throttle = -input.y;
      this.driveVelocity ??= createVector();
      const desired = this.driveVelocity.set(cos(this.heading), sin(this.heading)).mult(speed * throttle);
      if (!throttle) desired.set(this.vel).mult(0.965);
      this.applyForce(this.steer(desired));
    } else {
      const segment = path.segments[(this.nextGate + path.segments.length - 1) % path.segments.length];
      const correction = this.followSegment(segment, path.radius * 0.56);
      this.applyForce(correction.magSq() ? correction : this.steer(segment.direction.copy().mult(speed)));
      this.applyForce(this.seek(path.points[this.nextGate]).mult(0.55));
      const social = this.flockForces(cars, this.r * 2.1);
      this.applyForce(social.separation.mult(0.48));
      this.smoothHeading();
    }
    this.update();
    this.pos.x = constrain(this.pos.x, this.r, arenaWidth() - this.r);
    this.pos.y = constrain(this.pos.y, this.r, arenaHeight() - this.r);
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.heading);
    noStroke();
    fill("#63385345");
    rect(-17, -8, 37, 24, 9);
    fill("#4e3e59");
    for (const x of [-12, 8]) for (const y of [-12, 8]) rect(x, y, 9, 5, 2);
    fill(this.paint);
    rect(-18, -10, 36, 20, 7);
    fill("#fffcf0");
    rect(6, -8, 7, 16, 3);
    fill("#ad70c5");
    ellipse(-5, 0, 15, 14);
    fill("white");
    circle(-2, -2, 5);
    fill("#50304d");
    circle(-1, -2, 2);
    pop();
    this.showDebug();
  }
}
