class Donut extends Vehicle {
  constructor(x, y) {
    super(x, y);
    this.baseRadius = 34;
    this.setSize(1);
    const colors = ["#fff1af", "#e5dcff", "#a8efe4", "#fff9fd"];
    // Les vermicelles gardent les mêmes positions d'une image à l'autre.
    this.sprinkles = Array.from({ length: 16 }, (_, i) => ({
      angle: i * TWO_PI / 16 + random(-0.12, 0.12),
      distance: random(0.47, 0.78),
      rotation: random(TWO_PI),
      color: colors[i % colors.length]
    }));
  }

  applyBehaviors(threat, radius) {
    const dx = this.pos.x - threat.x;
    const dy = this.pos.y - threat.y;
    // Hors du rayon, la vitesse souhaitée est nulle : le donut freine.
    const force = dx * dx + dy * dy < radius * radius
      ? this.flee(threat)
      : this.steer(createVector());
    this.applyForce(force);
  }

  setSize(scale) {
    this.r = this.baseRadius * scale;
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y);
    scale(this.r / this.baseRadius);
    const r = this.baseRadius;
    const flap = sin(millis() * 0.012) * 0.45;

    for (const side of [-1, 1]) {
      push();
      translate(side * r * 0.85, -r * 0.15);
      rotate(side * (-0.5 + flap));
      stroke("#d2e1f5");
      strokeWeight(2);
      fill("#ffffff");
      ellipse(side * r * 0.45, -r * 0.15, r * 1.15, r * 0.55);
      pop();
    }

    stroke("#c98a44");
    strokeWeight(2.5);
    fill("#e0a060");
    circle(0, 0, r * 2);
    noStroke();
    fill("#ff6fa5");
    beginShape();
    for (let a = 0; a < TWO_PI; a += 0.12) {
      const radius = r * (0.84 + 0.055 * sin(7 * a));
      vertex(cos(a) * radius, sin(a) * radius);
    }
    endShape(CLOSE);

    for (const sprinkle of this.sprinkles) {
      push();
      translate(cos(sprinkle.angle) * sprinkle.distance * r, sin(sprinkle.angle) * sprinkle.distance * r);
      rotate(sprinkle.rotation);
      fill(sprinkle.color);
      rect(-3.5, -1, 7, 2, 1);
      pop();
    }

    stroke("#c98a44");
    strokeWeight(2);
    fill("#fff4d6");
    circle(0, 0, r * 0.62);
    for (const side of [-1, 1]) {
      stroke("#87546c");
      strokeWeight(1);
      fill("#ffffff");
      circle(side * r * 0.36, -r * 0.55, 9);
      noStroke();
      fill("#3b2415");
      circle(side * r * 0.36, -r * 0.55, 4);
    }
    pop();
    this.showDebug();
  }
}
