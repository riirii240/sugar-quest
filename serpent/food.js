// Un bonbon : il se promène lentement et fuit la tête quand elle approche.
class Food extends Vehicle {
  static calmSpeed = 0.7;
  static scaredSpeed = 2;
  static avoidWeight = 2;
  static boundariesWeight = 3;
  static colors = ["#ff8fb3", "#ffc94d", "#8fd3f0", "#c4a3f5", "#ff9f6b"];

  constructor(x, y) {
    super(x, y, Food.calmSpeed, 0.12);
    this.r = 12;
    this.aheadFrames = 20;
    this.distanceCercle = 30;
    this.wanderRadius = 20;
    this.couleur = random(Food.colors);
    this.kind = random(["berlingot", "sucette", "etoile"]);
    this.isScared = false;
    this.fleeRadius = 0;
  }

  applyBehaviors(world) {
    this.fleeRadius = world.settings.fleeRadius;
    this.isScared = this.distanceSqTo(world.snake.head) < this.fleeRadius ** 2;
    this.maxSpeed = this.isScared ? Food.scaredSpeed : Food.calmSpeed;
    if (this.isScared) this.applyWeighted(this.flee(world.snake.head, this.fleeRadius), 1, "#ff7b00");
    else this.applyWeighted(this.wander(), 1, "#4cc96f");
    this.applyWeighted(this.avoid(world.obstacles), Food.avoidWeight, "#ffd23f");
    this.applyWeighted(this.boundaries(0, 0, width, height, this.r + 20), Food.boundariesWeight, "#222222");
  }

  touches(vehicle) {
    const reach = this.r + vehicle.r;
    return this.distanceSqTo(vehicle) < reach * reach;
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y);
    rotate(0.15 * Math.sin(frameCount * 0.08 + this.wanderTheta));
    stroke("white");
    strokeWeight(2.5);
    fill(this.couleur);
    if (this.kind === "berlingot") this.drawWrapped();
    else if (this.kind === "sucette") this.drawLollipop();
    else this.drawStar();
    this.drawEyes();
    pop();
    if (Vehicle.debug) this.drawDebug();
  }

  drawWrapped() {
    triangle(-9, 0, -19, -8, -19, 8);
    triangle(9, 0, 19, -8, 19, 8);
    circle(0, 0, this.r * 2);
  }

  drawLollipop() {
    line(0, this.r, 0, this.r + 13);
    circle(0, 0, this.r * 2);
    noFill();
    arc(0, 0, this.r, this.r, 0, PI * 1.4);
  }

  drawStar() {
    const branches = 5;
    strokeJoin(ROUND);
    beginShape();
    for (let i = 0; i < branches * 2; i++) {
      const radius = i % 2 === 0 ? this.r * 1.35 : this.r * 0.75;
      const angle = -HALF_PI + i * PI / branches;
      vertex(Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
    endShape(CLOSE);
  }

  // Les yeux s'agrandissent quand le bonbon a peur.
  drawEyes() {
    const size = this.isScared ? 5.5 : 3.5;
    noStroke();
    fill("#4a3a5c");
    circle(-4, -1, size);
    circle(4, -1, size);
    fill("#4a3a5c");
    if (this.isScared) circle(0, 6, 4);
    else arc(0, 3, 6, 5, 0, PI);
  }

  drawDebug() {
    super.drawDebug();
    this.drawCircle(this.fleeRadius, "rgba(255,123,0,0.5)");
  }
}
