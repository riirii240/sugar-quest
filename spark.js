class Spark extends Vehicle {
  constructor(x, y, tint = "#ff91bb", heart = false) {
    super(x, y);
    this.vel = p5.Vector.random2D().setMag(random(2, 6));
    this.maxSpeed = 6;
    this.maxForce = 0.2;
    this.age = 0;
    this.duration = random(220, 520);
    this.tint = tint;
    this.heart = heart;
  }

  // EXERCICE ARRIVE 4 — Freiner une étincelle lancée au moment du choc.
  applyBehaviors() {
    const desired = this.vel.copy().mult(0.94);
    this.applyForce(this.steer(desired));
  }

  update(dt) {
    super.update();
    this.age += dt;
  }

  show() {
    push();
    drawingContext.globalAlpha = 1 - this.age / this.duration;
    stroke(this.tint);
    strokeWeight(2);
    line(this.pos.x, this.pos.y, this.pos.x - 3 * this.vel.x, this.pos.y - 3 * this.vel.y);
    translate(this.pos.x, this.pos.y);
    noStroke();
    fill(this.tint);
    if (this.heart) {
      Candy.drawHeart(4);
    } else {
      stroke(this.tint);
      strokeWeight(1.2);
      line(-3, 0, 3, 0);
      line(0, -3, 0, 3);
    }
    pop();
  }
}
