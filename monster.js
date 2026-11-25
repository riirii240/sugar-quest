class Monster extends Vehicle {
  constructor(x, y) {
    super(x, y);
    Monster.sprite ??= Monster.createSprite();
    this.baseRadius = 43;
    this.setSize(1);
    this.heading = 0;
    this.sprintStart = -Infinity;
  }

  // Sélection, sprint et pilotage repris de Monstres vs Donuts.
  trySprint(now) {
    if (now - this.sprintStart >= 2000) this.sprintStart = now;
  }

  isDashing(now) {
    return now - this.sprintStart < 220;
  }

  pilot(pointer, direction, now) {
    if (this.isDashing(now)) {
      this.maxSpeed *= 2.15;
      this.maxForce *= 3;
    }
    this.arrivalDebug = null;
    const force = direction
      ? this.steer(direction.copy().setMag(this.maxSpeed))
      : this.arrive(pointer, this.stopDistance ?? 0);
    this.applyForce(force);
  }

  pursueNearest(targets, frames, range, angle, jitter = 0.3, patrol) {
    this.arrivalDebug = null;
    this.vision = Number.isFinite(range) ? { range, angle } : null;
    let nearest = null;
    let best = range ** 2;
    const forwardX = cos(this.heading);
    const forwardY = sin(this.heading);
    const threshold = cos(angle / 2) - 1e-9;
    for (const target of targets) {
      const dx = target.pos.x - this.pos.x;
      const dy = target.pos.y - this.pos.y;
      const distance = dx * dx + dy * dy;
      if (distance < best && dx * forwardX + dy * forwardY >= threshold * sqrt(distance)) {
        nearest = target;
        best = distance;
      }
    }
    if (nearest) {
      this.applyForce(this.pursue(nearest, frames));
    } else if (patrol) {
      this.applyForce(patrol());
    } else {
      const margin = this.r + 35;
      const nextX = this.pos.x + 15 * this.vel.x;
      const nextY = this.pos.y + 15 * this.vel.y;
      const close = nextX < margin || nextX > width - margin || nextY < margin || nextY > height - margin;
      const force = close ? this.seek(createVector(width / 2, height / 2)) : this.wander(jitter);
      this.applyForce(force);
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
    this.obstacleField?.clearOverlap(this);
  }

  contains(x, y) {
    return dist(this.pos.x, this.pos.y, x, y) <= max(this.r, 24);
  }

  setSize(scale) {
    this.r = this.baseRadius * scale;
  }

  static sprite;

  static createSprite() {
    const pg = createGraphics(104, 120);
    pg.pixelDensity(1);
    pg.translate(52, 65);
    const r = 43;
    for (const side of [-1, 1]) {
      pg.push();
      pg.translate(side * r * 0.55, -r * 0.8);
      pg.rotate(side * 0.35);
      pg.stroke("#ffffff");
      pg.strokeWeight(2);
      pg.fill("#ffe3ee");
      pg.rect(-6, -18, 12, 23, 6);
      pg.noStroke();
      pg.fill("#ffc2d9");
      pg.rect(-5, -17, 10, 6, 4);
      pg.pop();
    }

    pg.stroke("#fff7ff");
    pg.strokeWeight(3);
    pg.fill(168, 100, 255, 225);
    pg.ellipse(0, 0, r * 2.1, r * 1.9);
    pg.noStroke();
    pg.fill(255, 255, 255, 120);
    pg.ellipse(-21, -21, 20, 10);
    pg.stroke("#754aa1");
    pg.strokeWeight(2);
    pg.fill("#ffffff");
    pg.circle(0, -8, 36);
    pg.noStroke();
    pg.fill("#3b1d5a");
    pg.circle(0, -8, 17);
    pg.fill("#ffffff");
    pg.circle(-3, -11, 5);
    pg.fill("#6b1030");
    pg.rect(-16, 15, 32, 14, 6);
    pg.fill("#ffffff");
    pg.triangle(-11, 15, -4, 15, -7, 21);
    pg.triangle(4, 15, 11, 15, 7, 21);
    return pg;
  }

  show() {
    const squash = 1 + 0.045 * sin(millis() * 0.004);
    if (this.selected) {
      push();
      noFill();
      stroke("#ffffff");
      strokeWeight(4);
      ellipse(this.pos.x, this.pos.y, this.r * 2.3, this.r * 2.1);
      pop();
    }
    const sprite = Monster.sprite;
    const scale = this.r / this.baseRadius;
    image(sprite, this.pos.x - 52 * scale / squash, this.pos.y - 65 * scale * squash,
      sprite.width * scale / squash, sprite.height * scale * squash);
    if (Vehicle.debug && this.vision) {
      const { range, angle } = this.vision;
      push();
      noFill();
      stroke("#8554a788");
      arc(this.pos.x, this.pos.y, range * 2, range * 2, this.heading - angle / 2, this.heading + angle / 2, PIE);
      pop();
    }
    this.showArrivalDebug();
    this.showDebug();
  }
}
