// Classe mère des ennemis : éviter les obstacles, rester dans le monde, s'écarter des autres.
class Enemy extends Vehicle {
  static avoidWeight = 3;
  static boundariesWeight = 3;
  static separationWeight = 0.8;
  static touchScale = 0.68; // part des rayons qui doit se chevaucher

  constructor(x, y, maxSpeed, maxForce) {
    super(x, y, maxSpeed, maxForce);
    this.r = 19;
    this.aheadFrames = 24;
    this.largeurZoneEvitementDevantVaisseau = this.r + 5;
    this.heading = random(TWO_PI);
  }

  applySurroundings(world) {
    this.applyWeighted(this.avoid(world.obstacles), Enemy.avoidWeight, "#ffd23f");
    this.applyWeighted(this.boundaries(0, 0, width, height, this.r + 12), Enemy.boundariesWeight, "#222222");
    this.applyWeighted(this.separate(world.enemies, this.r * 3), Enemy.separationWeight, "#3a86ff");
  }

  touches(vehicle) {
    const reach = (this.r + vehicle.r) * Enemy.touchScale;
    return this.distanceSqTo(vehicle) < reach * reach;
  }

  // Seul le hérisson pique les anneaux.
  pricks() {
    return false;
  }

  update() {
    super.update();
    const minSpeed = 0.15;
    if (this.vel.mag() > minSpeed) this.heading = this.vel.heading();
  }

  showSymbol(symbol, couleur) {
    push();
    noStroke();
    fill(couleur);
    textSize(24);
    textStyle(BOLD);
    textAlign(CENTER, CENTER);
    text(symbol, this.pos.x, this.pos.y - this.r - 16);
    pop();
  }
}
