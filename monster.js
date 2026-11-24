class Monster extends Vehicle {
  constructor(x, y) {
    super(x, y);
    this.baseRadius = 43;
    this.setSize(1);
    this.heading = 0;
    this.sprintStart = -Infinity;
  }

  applyBehaviors(target) {
    this.applyForce(this.seek(target));
  }

  // Sélection, sprint et pilotage repris de Monstres vs Donuts.
  trySprint(now) {
    if (now - this.sprintStart >= 4000) this.sprintStart = now;
  }

  pilot(pointer, direction, now) {
    if (now - this.sprintStart < 1000) {
      this.maxSpeed *= 1.6;
      this.maxForce *= 1.6;
    }
    this.arrivalDebug = null;
    const force = direction
      ? this.steer(direction.copy().setMag(this.maxSpeed))
      : this.arrive(pointer, this.stopDistance ?? 0);
    this.applyForce(force);
  }

  pursueNearest(targets, frames, range, angle) {
    this.arrivalDebug = null;
    this.vision = Number.isFinite(range) ? { range, angle } : null;
    let nearest = null;
    let best = range ** 2;
    for (const target of targets) {
      const offset = p5.Vector.sub(target.pos, this.pos);
      const distance = offset.magSq();
      const angleToTarget = offset.heading() - this.heading;
      if (distance < best && (distance === 0 || cos(angleToTarget) >= cos(angle / 2) - 1e-9)) {
        nearest = target;
        best = distance;
      }
    }
    if (nearest) {
      this.applyForce(this.pursue(nearest, frames));
    } else {
      // Balayage sur place pendant que le monstre freine, en attendant l'étape Wander.
      const force = this.steer(createVector());
      this.applyForce(force);
      if (this.vel.magSq() < 0.0001) this.heading += 0.025;
    }
    return nearest;
  }

  update() {
    super.update();
    if (this.vel.magSq() > 0.0001) this.heading = this.vel.heading();
  }

  constrainEdges() {
    // Le monstre bute sur le bord et perd seulement la composante sortante.
    const x = min(this.r, width / 2);
    const y = min(this.r, height / 2);
    if ((this.pos.x <= x && this.vel.x < 0) || (this.pos.x >= width - x && this.vel.x > 0)) this.vel.x = 0;
    if ((this.pos.y <= y && this.vel.y < 0) || (this.pos.y >= height - y && this.vel.y > 0)) this.vel.y = 0;
    this.pos.x = constrain(this.pos.x, x, width - x);
    this.pos.y = constrain(this.pos.y, y, height - y);
  }

  contains(x, y) {
    return dist(this.pos.x, this.pos.y, x, y) <= max(this.r, 24);
  }

  setSize(scale) {
    this.r = this.baseRadius * scale;
  }

  show() {
    // Le corps ondule autour de sa position physique.
    const squash = 1 + 0.045 * sin(millis() * 0.004);
    push();
    translate(this.pos.x, this.pos.y);
    if (this.selected) {
      noFill();
      stroke("#ffffff");
      strokeWeight(4);
      ellipse(0, 0, this.r * 2.3, this.r * 2.1);
    }
    scale(this.r / this.baseRadius);
    const r = this.baseRadius;

    for (const side of [-1, 1]) {
      push();
      translate(side * r * 0.55, -r * 0.8);
      rotate(side * 0.35);
      stroke("#ffffff");
      strokeWeight(2);
      fill("#ffe3ee");
      rect(-6, -18, 12, 23, 6);
      noStroke();
      fill("#ffc2d9");
      rect(-5, -17, 10, 6, 4);
      pop();
    }

    scale(1 / squash, squash);
    stroke("#fff7ff");
    strokeWeight(3);
    fill(168, 100, 255, 225);
    ellipse(0, 0, r * 2.1, r * 1.9);
    noStroke();
    fill(255, 255, 255, 120);
    ellipse(-21, -21, 20, 10);
    stroke("#754aa1");
    strokeWeight(2);
    fill("#ffffff");
    circle(0, -8, 36);
    noStroke();
    const look = this.vel.copy().normalize().mult(7);
    fill("#3b1d5a");
    circle(look.x, -8 + look.y, 17);
    fill("#ffffff");
    circle(look.x - 3, -11 + look.y, 5);
    fill("#6b1030");
    rect(-16, 15, 32, 14, 6);
    fill("#ffffff");
    triangle(-11, 15, -4, 15, -7, 21);
    triangle(4, 15, 11, 15, 7, 21);
    pop();
    if (Vehicle.debug && this.vision) {
      const { range, angle } = this.vision;
      push();
      fill(130, 71, 160, 26);
      stroke("#8554a788");
      arc(this.pos.x, this.pos.y, range * 2, range * 2, this.heading - angle / 2, this.heading + angle / 2, PIE);
      pop();
    }
    this.showArrivalDebug();
    this.showDebug();
  }
}
