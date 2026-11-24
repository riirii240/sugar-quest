class Monster extends Vehicle {
  constructor(x, y) {
    super(x, y);
    this.baseRadius = 43;
    this.setSize(1);
  }

  applyBehaviors(target) {
    this.applyForce(this.seek(target));
  }

  setSize(scale) {
    this.r = this.baseRadius * scale;
  }

  show() {
    // Le corps ondule autour de sa position physique.
    const squash = 1 + 0.045 * sin(millis() * 0.004);
    push();
    translate(this.pos.x, this.pos.y);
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
    this.showDebug();
  }
}
