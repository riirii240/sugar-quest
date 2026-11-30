// Rocher ou fleur géante. Un obstacle est un véhicule qui ne bouge pas (R2).
class Obstacle extends Vehicle {
  static petalColors = ["#ffb3d1", "#ffe08a", "#c9b6ff"];

  constructor(x, y, r, kind) {
    super(x, y, 0, 0);
    this.r = r;
    this.kind = kind;
    this.petals = random(Obstacle.petalColors);
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y);
    noStroke();
    fill(40, 60, 50, 45);
    ellipse(5, this.r * 0.45, this.r * 2.1, this.r * 1.5);
    if (this.kind === "fleur") this.drawFlower();
    else this.drawRock();
    pop();
    if (Vehicle.debug) this.drawCircle(this.r, "#ffd23f");
  }

  drawFlower() {
    const petals = 8;
    const r = this.r;
    stroke("white");
    strokeWeight(2.5);
    fill(this.petals);
    for (let i = 0; i < petals; i++) {
      push();
      rotate(i * TWO_PI / petals + 0.04 * Math.sin(frameCount * 0.03));
      ellipse(r * 0.62, 0, r * 0.78, r * 0.55);
      pop();
    }
    fill("#fff4c4");
    circle(0, 0, r * 1.05);
    this.drawSmile(r * 0.2);
  }

  drawRock() {
    const r = this.r;
    stroke("#a3a9bd");
    strokeWeight(3);
    fill("#dfe3ef");
    ellipse(0, 0, r * 2, r * 1.8);
    noStroke();
    fill("white");
    ellipse(-r * 0.3, -r * 0.4, r * 0.7, r * 0.35);
    this.drawSmile(r * 0.22);
  }

  drawSmile(gap) {
    noStroke();
    fill("#5c4a5c");
    circle(-gap, 0, 5);
    circle(gap, 0, 5);
    noFill();
    stroke("#5c4a5c");
    strokeWeight(2);
    arc(0, gap * 0.6, gap * 1.1, gap, 0.2, PI - 0.2);
  }
}
