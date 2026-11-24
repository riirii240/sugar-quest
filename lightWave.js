class LightWave extends Vehicle {
  constructor(candy) {
    super(candy.pos.x, candy.pos.y);
    this.maxSpeed = 0;
    this.r = candy.r;
    this.tint = candy.tint;
    this.age = 0;
    this.duration = 850;
  }

  update(dt) {
    this.age += dt;
  }

  // EXERCICE ARRIVE 4 — L’onde s’étend et s’estompe sur le lieu de la collecte.
  show() {
    const progress = this.age / this.duration;
    push();
    drawingContext.globalAlpha = 1 - progress;
    stroke(this.tint);
    noFill();
    circle(this.pos.x, this.pos.y, 2 * this.r + 65 * progress);
    pop();
  }
}
