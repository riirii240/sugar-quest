class CandyGuard extends Target {
  static sprite;
  static visionRange = 155;
  static visionAngle = Math.PI * 0.74;

  constructor(segment, offset) {
    super(lerp(segment.a.x, segment.b.x, offset), lerp(segment.a.y, segment.b.y, offset));
    this.vel.set(segment.direction).mult(3);
    this.heading = this.vel.heading();
    this.status = "patrol";
    if (!CandyGuard.sprite) CandyGuard.sprite = CandyGuard.paintGuard();
  }

  static paintGuard() {
    const pg = createGraphics(112, 112);
    pg.pixelDensity(1);
    pg.translate(56, 56);
    pg.stroke("#fff3dc");
    pg.strokeWeight(3);
    pg.fill("#884958");
    pg.ellipse(0, 0, 81, 64);
    pg.fill("#a66adc");
    pg.ellipse(-5, -5, 67, 57);
    pg.fill("#ffda9c");
    pg.arc(-10, -8, 52, 44, PI, TWO_PI, CHORD);
    pg.fill("#fff");
    pg.ellipse(5, -1, 24, 18);
    pg.noStroke();
    pg.fill("#61354f");
    pg.circle(9, -1, 8);
    pg.image(Target.sprites[0], -52, 6, 102, 58);
    return pg;
  }

  canSee(player) {
    const dx = player.pos.x - this.pos.x;
    const dy = player.pos.y - this.pos.y;
    const distance = dx * dx + dy * dy;
    return distance < CandyGuard.visionRange ** 2
      && dx * cos(this.heading) + dy * sin(this.heading) >= Math.sqrt(distance) * cos(CandyGuard.visionAngle / 2);
  }

  // TP: 5-3-PathFollowingComplex / 6-PursuitEvasion — Patrouille, alerte, retour.
  patrol(path, player, offTrack = true) {
    this.clearSteeringDebug();
    if (offTrack && this.canSee(player)) {
      this.status = "alert";
      this.maxSpeed = 5.9;
      this.maxForce = 0.43;
      this.applyForce(this.pursue(player, 10));
    } else {
      if (this.status === "alert") this.status = "return";
      this.maxSpeed = 3.7;
      this.maxForce = 0.33;
      const nearest = path.project(this.pos, this);
      if (this.status === "return" && nearest.distanceSq > (path.radius * 0.6) ** 2) {
        this.applyForce(this.seek(nearest.point));
      } else {
        this.status = "patrol";
        const correction = this.follow(path);
        this.applyForce(correction.magSq() ? correction : this.steer(nearest.segment.direction.copy().mult(this.maxSpeed)));
      }
    }
  }

  update() {
    super.update();
    if (this.vel.magSq() > 0.001) this.heading = this.vel.heading();
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y);
    if (Vehicle.debug) {
      noFill();
      stroke("#82568b8c");
      arc(0, 0, CandyGuard.visionRange * 2, CandyGuard.visionRange * 2,
        this.heading - CandyGuard.visionAngle / 2, this.heading + CandyGuard.visionAngle / 2, PIE);
    }
    rotate(this.heading);
    const size = this.r * 3.2;
    image(CandyGuard.sprite, -size / 2, -size / 2, size, size);
    pop();
    if (this.status === "alert") {
      push();
      textAlign(CENTER, CENTER);
      textSize(23);
      stroke("#fff8ee");
      strokeWeight(4);
      fill("#b23c59");
      text("!", this.pos.x, this.pos.y - this.r - 12);
      pop();
    }
    this.showDebug();
  }
}
