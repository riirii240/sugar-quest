class BouncingDonut extends Target {
  constructor(x, y) {
    super(x, y);
    this.hasWings = false;
    this.direction = p5.Vector.random2D();
  }

  applyBehaviors() {
    this.applyForce(this.steer(this.direction.copy().setMag(this.maxSpeed)));
  }

  edges() {
    const x = min(this.r, width / 2);
    const y = min(this.r, height / 2);
    // La collision réfléchit la vitesse et la direction de déplacement.
    if ((this.pos.x <= x && this.vel.x < 0) || (this.pos.x >= width - x && this.vel.x > 0)) {
      this.direction.x *= -1;
      this.vel.x *= -1;
    }
    if ((this.pos.y <= y && this.vel.y < 0) || (this.pos.y >= height - y && this.vel.y > 0)) {
      this.direction.y *= -1;
      this.vel.y *= -1;
    }
    this.pos.x = constrain(this.pos.x, x, width - x);
    this.pos.y = constrain(this.pos.y, y, height - y);
    this.obstacleField?.clearOverlap(this);
  }
}
