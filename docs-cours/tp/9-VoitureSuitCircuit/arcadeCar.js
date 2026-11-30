class ArcadeCar extends Vehicle {
  constructor(track, start, livery) {
    super(start, null, { autonomous: false });
    this.livery = livery;
    this.heading = track.startHeading;
    this.maxSpeed = PLAYER_CONFIG.drsSpeed;
    this.maxForce = PLAYER_CONFIG.maxForce;
    this.throttle = 0;
    this.brake = 0;
    this.drs = false;
    this.gear = 1;
    this.rpm = PLAYER_CONFIG.idleRpm;
    this.speedKmh = 0;
  }

  applyBehaviors(track, controls) {
    const config = PLAYER_CONFIG;
    const surface = track.surfaceAt(this.pos);
    const speed = this.vel.mag();
    this.throttle += (Number(controls.throttle) - this.throttle) * config.pedalResponse;
    this.brake += (Number(controls.brake) - this.brake) * config.pedalResponse;
    this.drs = controls.drs && controls.throttle && !controls.brake && surface === "asphalt";

    // À l'arrêt, braquer ne fait pas pivoter la voiture sur place.
    const steering = controls.steering * config.steeringRate * Math.min(1, speed / 1.5);
    this.heading += steering;
    const grip = surface === "asphalt" ? config.asphaltGrip
      : surface === "gravel" ? config.gravelGrip : config.grassGrip;
    const turnGrip = grip / (1 + Math.abs(steering) * speed);
    const direction = p5.Vector.fromAngle(this.heading);
    const longitudinalSpeed = this.vel.dot(direction);
    const forwardSpeed = Math.max(0, longitudinalSpeed);
    const drag = this.drs ? config.drsDrag : config.drag;
    const limit = surface === "asphalt" ? (this.drs ? config.drsSpeed : config.maxSpeed)
      : surface === "gravel" ? config.gravelSpeed : config.grassSpeed;
    const drivenSpeed = forwardSpeed + this.throttle * config.acceleration
      - this.brake * config.brakeForce - speed * drag;
    // En quittant l'asphalte, le véhicule perd sa vitesse progressivement.
    const rollingLimit = Math.max(limit, forwardSpeed - config.offTrackDeceleration);
    const targetSpeed = Math.max(0, Math.min(drivenSpeed, rollingLimit));
    const lateralVelocity = p5.Vector.sub(this.vel, direction.copy().mult(longitudinalSpeed));
    const desired = direction.mult(targetSpeed).add(lateralVelocity.mult(1 - turnGrip));
    this.applyForce(desired.sub(this.vel).limit(this.maxForce));
  }

  update() {
    super.update();
    const config = PLAYER_CONFIG;
    this.speedKmh = this.vel.mag() * config.speedScale;
    const limits = config.gearSpeeds;
    while (this.gear < limits.length && this.speedKmh >= limits[this.gear - 1]) {
      this.gear++;
    }
    while (this.gear > 1 && this.speedKmh < limits[this.gear - 2] - config.downshiftMargin) {
      this.gear--;
    }
    const ratioRpm = this.speedKmh / limits[this.gear - 1] * config.upshiftRpm;
    this.rpm = Math.round(constrain(ratioRpm, config.idleRpm, config.redlineRpm));
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.heading);
    rectMode(CENTER);
    noStroke();
    fill("#121318");
    for (const x of [-7, 6]) {
      rect(x, -5, 5, 3, 1);
      rect(x, 5, 5, 3, 1);
    }
    fill(this.livery);
    rect(-8, 0, 3, 13, 1);
    rect(9, 0, 2, 12, 1);
    rect(0, 0, 17, 6, 2);
    fill(this.drs ? "#65fa9c" : "#fff1ed");
    rect(1, 0, 6, 3, 1);
    pop();
  }

  showVelocity() {
    if (Vehicle.debug) {
      push();
      stroke("#fa5252");
      line(this.pos.x, this.pos.y, this.pos.x + this.vel.x * 8, this.pos.y + this.vel.y * 8);
      pop();
    }
  }
}
