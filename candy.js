class Candy extends Vehicle {
  static recipes = {
    wrapped: { points: 10, growth: 1, tint: "#db3980", outline: "#74214d" },
    lollipop: { points: 20, growth: 2, tint: "#9160dc", outline: "#4b2581" },
    macaron: { points: 30, growth: 3, tint: "#f89149", outline: "#884122" },
    heart: { points: 100, growth: 3, tint: "#e62d58", outline: "#831b45" },
  };

  constructor(x, y, kind = Candy.randomKind()) {
    super(x, y);
    this.kind = kind;
    Object.assign(this, Candy.recipes[kind]);
    this.r = 12;
    this.maxSpeed = 0.65;
    this.maxForce = 0.12;
    this.driftAngle = random(TWO_PI);
    this.phase = random(TWO_PI);
  }

  static randomKind() {
    const chance = random();
    if (chance < 0.05) return "heart";
    if (chance < 0.23) return "macaron";
    if (chance < 0.55) return "lollipop";
    return "wrapped";
  }

  // Adapter la dérive de Food et l'évasion de Candy au monstre le plus proche.
  applyBehaviors(monsters, detection) {
    let closest = null;
    let distance = detection;
    for (const monster of monsters) {
      const gap = this.pos.dist(monster.pos);
      if (gap < distance) {
        closest = monster;
        distance = gap;
      }
    }
    this.maxSpeed = closest ? 2.45 : 0.7;
    this.debugPrediction = null;
    this.driftAngle += random(-0.12, 0.12);
    const desired = createVector(cos(this.driftAngle), sin(this.driftAngle)).setMag(this.maxSpeed);
    this.applyForce(closest ? this.evade(closest, 8) : this.steer(desired));
  }

  // EXERCICE ARRIVE 4 — Dessiner le bonbon et son reflet.
  show(time) {
    push();
    translate(this.pos.x, this.pos.y);
    // Le cœur rare émet un anneau doré, même sans shader.
    if (this.kind === "heart") {
      const pulse = 0.5 + 0.5 * sin(time * 0.006);
      noFill();
      stroke(142, 70, 22, 125 + 80 * pulse);
      strokeWeight(1.5);
      circle(0, 0, 31 + 6 * pulse);
    }
    rotate(0.35 * sin(this.phase + time * 0.002));
    stroke(this.outline);
    strokeWeight(2);
    fill(this.tint);
    if (this.kind === "wrapped") this.showWrapped();
    else if (this.kind === "lollipop") this.showLollipop();
    else if (this.kind === "macaron") this.showMacaron();
    else Candy.drawHeart(12);
    noFill();
    stroke(255, 252, 248, 205);
    strokeWeight(1.8);
    arc(-2, -1, 10, 9, PI + 0.4, PI + 1.65);
    pop();
  }

  showWrapped() {
    for (const side of [-1, 1]) {
      fill("#f14893");
      quad(side * 6, -2, side * 16, -6, side * 15, 3, side * 7, 2);
      line(side * 8, 0, side * 14, -3);
    }
    fill(this.tint);
    ellipse(0, 0, 20, 16);
  }

  showLollipop() {
    strokeWeight(3);
    line(0, 8, 0, 18);
    strokeWeight(1.3);
    circle(0, 0, 22);
    noFill();
    stroke("#fff6ee");
    beginShape();
    for (let i = 0; i <= 34; i++) {
      const angle = i * 0.33;
      const radius = i * 0.28;
      vertex(radius * cos(angle), radius * sin(angle));
    }
    endShape();
  }

  showMacaron() {
    ellipse(0, -4, 25, 13);
    ellipse(0, 4, 25, 13);
    fill("#fff6ee");
    rect(-11, -2, 22, 4, 2);
  }

  static drawHeart(size) {
    beginShape();
    vertex(0, -size * 0.38);
    bezierVertex(-size, -size * 1.35, -size * 1.33, 0, 0, size * 0.87);
    bezierVertex(size * 1.33, 0, size, -size * 1.35, 0, -size * 0.38);
    endShape(CLOSE);
  }
}
