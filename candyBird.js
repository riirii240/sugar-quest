class CandyBird extends Vehicle {
  static sprite;

  constructor(x, y) {
    super(x, y);
    this.r = this.baseRadius = 19;
    this.maxSpeed = 6.3;
    this.maxForce = 0.27;
    this.lastCatch = -Infinity;
    if (!CandyBird.sprite) CandyBird.sprite = CandyBird.paint();
  }

  static paint() {
    const pg = createGraphics(76, 60);
    pg.pixelDensity(1);
    pg.translate(36, 30);
    pg.stroke("#fff4f6");
    pg.strokeWeight(2);
    pg.fill("#648de1");
    pg.triangle(-8, -3, -21, -25, 13, -12);
    pg.triangle(-8, 3, -21, 25, 13, 12);
    pg.fill("#8ed6e7");
    pg.ellipse(0, 0, 54, 25);
    pg.fill("#ffca71");
    pg.triangle(23, -5, 37, 0, 23, 6);
    pg.fill("#4a3170");
    pg.circle(16, -5, 6);
    return pg;
  }

  // TP: 6-PursuitEvasion — Intercepter le donut le plus proche dans la nuée.
  move(game) {
    this.clearSteeringDebug();
    let prey = null;
    let nearest = 235 ** 2;
    for (const donut of game.flockGrid.near(this.pos, 235)) {
      const dx = this.pos.x - donut.pos.x;
      const dy = this.pos.y - donut.pos.y;
      const distance = dx * dx + dy * dy;
      if (distance < nearest) {
        nearest = distance;
        prey = donut;
      }
    }
    this.prey = prey;
    this.applyForce(prey ? this.pursue(prey, 10) : this.wander(0.45));
    this.update();
    this.edges();
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.vel.heading());
    image(CandyBird.sprite, -29, -24, 63, 48);
    pop();
    this.showDebug();
  }
}
