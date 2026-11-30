// La cible du berger. Elle rejoint la souris avec une force, comme tout véhicule (R2).
class MouseTarget extends Vehicle {
  constructor(x, y) {
    super(x, y, 40, 12);
    this.r = 7;
    this.rayonZoneDeFreinage = 60;
    this.mouse = createVector(x, y);
  }

  // Appelé par sketch.js quand la souris bouge.
  aimAt(x, y) {
    this.mouse.set(constrain(x, 0, width), constrain(y, 0, height));
  }

  applyBehaviors() {
    this.applyForce(this.arrive(this.mouse));
  }

  show() {
    push();
    noFill();
    stroke(255, 220);
    strokeWeight(2);
    circle(this.pos.x, this.pos.y, this.r * 2);
    pop();
  }
}
