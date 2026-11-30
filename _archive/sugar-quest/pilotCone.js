/**
 * Un cône du circuit Fraise expert : il traverse la piste de gauche à droite.
 *
 * TP d'origine : 3-Arrival. La vitesse désirée est proportionnelle à l'écart avec le point visé.
 */
class PilotCone extends Vehicle {
  constructor(path, index, phase) {
    super(path.points[index].x, path.points[index].y);
    this.anchor = path.points[index];
    this.axis = path.segments[index].direction;
    this.phase = phase;
    this.sway = path.radius * 0.49;
    this.r = path.radius * 0.15;
    this.maxSpeed = 60;
    this.maxForce = 400;
    this.desired = createVector();
  }

  // Chaque génération retrouve les cônes au même endroit : les essais sont comparables.
  reset() {
    this.pos.set(this.anchor);
    this.vel.set(0, 0);
    this.hasDesired = false;
  }

  step(elapsed) {
    const offset = sin(elapsed * 1.25 + this.phase) * this.sway;
    const targetX = this.anchor.x - this.axis.y * offset;
    const targetY = this.anchor.y + this.axis.x * offset;
    this.desired.set(targetX - this.pos.x, targetY - this.pos.y).mult(5).limit(this.maxSpeed);
    this.applyForce(this.steer(this.desired));
    this.update();
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y);
    scale(1.5);
    noStroke();
    fill("#c25a85");
    ellipse(0, this.r * 0.65, this.r * 2, this.r * 0.8);
    fill("#ff9558");
    triangle(-this.r * 0.75, this.r * 0.6, 0, -this.r * 1.1, this.r * 0.75, this.r * 0.6);
    fill("#fff3d5");
    rect(-this.r * 0.4, -this.r * 0.1, this.r * 0.8, this.r * 0.3);
    pop();
  }
}
