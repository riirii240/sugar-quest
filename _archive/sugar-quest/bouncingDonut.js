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
    const x = min(this.r, arenaWidth() / 2);
    const y = min(this.r, arenaHeight() / 2);
    // La collision réfléchit la vitesse et la direction de déplacement.
    if ((this.pos.x <= x && this.vel.x < 0) || (this.pos.x >= arenaWidth() - x && this.vel.x > 0)) {
      this.direction.x *= -1;
      this.vel.x *= -1;
    }
    if ((this.pos.y <= y && this.vel.y < 0) || (this.pos.y >= arenaHeight() - y && this.vel.y > 0)) {
      this.direction.y *= -1;
      this.vel.y *= -1;
    }
    this.pos.x = constrain(this.pos.x, x, arenaWidth() - x);
    this.pos.y = constrain(this.pos.y, y, arenaHeight() - y);
    this.obstacleField?.clearOverlap(this);
  }
}
