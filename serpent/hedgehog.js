// Le hérisson : il patrouille sur un chemin fermé et pique la queue du serpent, qui est coupée.
class Hedgehog extends Enemy {
  static patrolSpeed = 1.7;
  static restFrames = 180; // temps sans piquer après une piqûre

  constructor(path) {
    const start = path.points[0];
    super(start.x, start.y, Hedgehog.patrolSpeed, 0.16);
    this.path = path;
    this.restLeft = 0;
  }

  applyBehaviors(world) {
    this.applyWeighted(this.follow(this.path), 1, "#d00000");
    this.applySurroundings(world);
  }

  pricks(ring) {
    return this.restLeft === 0 && this.touches(ring);
  }

  rest() {
    this.restLeft = Hedgehog.restFrames;
  }

  update() {
    super.update();
    if (this.restLeft > 0) this.restLeft--;
  }

  show() {
    if (this.restLeft > 0) this.showSymbol("♪", "#e9487b");
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.heading);
    this.drawSpikes();
    this.drawFace();
    pop();
    if (Vehicle.debug) this.drawDebug();
  }

  // Les piquants sont des bâtons de sucre.
  drawSpikes() {
    const spikes = 15;
    const first = 0.75;
    const step = (TWO_PI - 2 * first) / (spikes - 1);
    stroke("#7a5a3d");
    strokeWeight(2);
    strokeJoin(ROUND);
    for (let i = 0; i < spikes; i++) {
      push();
      rotate(first + i * step);
      fill(i % 2 === 0 ? "#c99a6b" : "#e3bd8f");
      triangle(10, -6, 10, 6, 27, 0);
      pop();
    }
    fill("#a87b52");
    circle(-2, 0, 32);
  }

  drawFace() {
    stroke("#7a5a3d");
    strokeWeight(2);
    fill("#ffe3c2");
    beginShape();
    vertex(2, -14);
    quadraticVertex(18, -13, 27, 0);
    quadraticVertex(18, 13, 2, 14);
    quadraticVertex(8, 0, 2, -14);
    endShape();
    noStroke();
    fill("#4a3a2c");
    circle(27, 0, 7);
    circle(14, -6, 5);
    circle(14, 6, 5);
    fill("#ffa9a9");
    circle(9, -10, 5);
    circle(9, 10, 5);
  }

  drawDebug() {
    super.drawDebug();
    this.path.show();
  }
}
