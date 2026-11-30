// Arbre-sucette ou rocher-guimauve. Un obstacle est un véhicule qui ne bouge pas (R2).
class Obstacle extends Vehicle {
  constructor(x, y, r, kind) {
    super(x, y, 0, 0);
    this.r = r;
    this.kind = kind;
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y);
    if (this.kind === "arbre") this.drawTree();
    else this.drawRock();
    pop();
    if (Vehicle.debug) this.drawCircle(this.r, "#ffd23f");
  }

  drawTree() {
    const r = this.r;
    noStroke();
    fill(40, 60, 50, 50);
    ellipse(6, r * 0.6, r * 2, r * 1.2);
    // Le bâton de la sucette sert de tronc
    stroke("#fff6ee");
    strokeWeight(9);
    line(0, r, 0, r + 16);
    stroke("#d98aa8");
    strokeWeight(3);
    fill("#ffc2d9");
    circle(0, 0, r * 2);
    // Le tourbillon de la sucette
    noFill();
    stroke("white");
    strokeWeight(5);
    arc(0, 0, r * 1.4, r * 1.4, 0, PI * 1.2);
    arc(0, 0, r * 0.9, r * 0.9, PI * 0.7, TWO_PI);
    arc(0, 0, r * 0.4, r * 0.4, 0, PI * 1.3);
  }

  drawRock() {
    const r = this.r;
    noStroke();
    fill(40, 60, 50, 50);
    ellipse(5, r * 0.5, r * 2, r * 1.2);
    stroke("#a3a9bd");
    strokeWeight(3);
    fill("#e4e7f2");
    ellipse(0, 0, r * 2, r * 1.75);
    noStroke();
    fill("white");
    ellipse(-r * 0.3, -r * 0.35, r * 0.7, r * 0.4);
  }
}
