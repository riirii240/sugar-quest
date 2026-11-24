class FloatingPoints extends Vehicle {
  constructor(candy, bonus = 0) {
    super(candy.pos.x, candy.pos.y);
    this.points = candy.points + bonus;
    this.age = 0;
    this.duration = 780;
    this.maxSpeed = 0.65;
    this.maxForce = 0.12;
  }

  // EXERCICE ARRIVE 4 — Monter à vitesse douce en se dissipant.
  applyBehaviors() {
    const desired = createVector(0, -this.maxSpeed);
    this.applyForce(this.steer(desired));
  }

  update(dt) {
    super.update();
    this.age += dt;
  }

  show() {
    push();
    drawingContext.globalAlpha = 1 - this.age / this.duration;
    textAlign(CENTER);
    textSize(21);
    stroke("#fff6ee");
    strokeWeight(3);
    fill("#6b3a5c");
    text(`+${this.points}`, this.pos.x, this.pos.y);
    pop();
  }
}
