// La tête du serpent : elle arrive vers la cible, en tournant large pour ne pas se mordre.
class SnakeHead extends Vehicle {
  static avoidWeight = 3;

  constructor(x, y) {
    super(x, y);
    this.r = 19;
    this.rayonZoneDeFreinage = 45;
    this.maxTurn = 1;                  // écart maximal entre le cap et la direction visée
    this.aheadFrames = 14;
    this.largeurZoneEvitementDevantVaisseau = this.r + 4;
    this.heading = 0;
    this.formationHeading = 0;         // cap lissé : les bras du V ne sautent pas
    this.isMouthOpen = false;
  }

  applyBehaviors(world) {
    this.maxSpeed = world.settings.headSpeed;
    this.maxForce = world.settings.headForce;
    this.isMouthOpen = world.food.some((food) => this.distanceSqTo(food) < (this.r * 4) ** 2);
    this.applyWeighted(this.arriveTurning(world.target), 1, "#2f9e6e");
    this.applyWeighted(this.avoid(world.obstacles), SnakeHead.avoidWeight, "#ffd23f");
  }

  // Comportement propre à la tête : arrive vers la cible, dans une direction proche de son cap.
  arriveTurning(target) {
    const toTarget = p5.Vector.sub(this.positionOf(target), this.pos);
    const distance = toTarget.mag();
    const gap = this.angleBetween(this.heading, toTarget.heading());
    if (distance < this.r || Math.abs(gap) < this.maxTurn) return this.arrive(target);
    const turn = this.heading + Math.sign(gap) * this.maxTurn;
    return this.arrive(p5.Vector.fromAngle(turn, distance).add(this.pos));
  }

  // Écart entre deux angles, entre -PI et PI.
  angleBetween(from, to) {
    return Math.atan2(Math.sin(to - from), Math.cos(to - from));
  }

  update() {
    super.update();
    const minSpeed = 0.3; // à l'arrêt, on garde le dernier cap
    const smoothing = 0.08;
    if (this.vel.mag() > minSpeed) this.heading = this.vel.heading();
    this.formationHeading += smoothing * this.angleBetween(this.formationHeading, this.heading);
  }

  // =========================================================================
  // Dessin
  // =========================================================================
  show() {
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.heading);
    this.drawTongue();
    stroke("#2f7d62");
    strokeWeight(3);
    fill("#8fe0b8");
    ellipse(0, 0, this.r * 2.3, this.r * 2);
    this.drawFace();
    pop();
    if (Vehicle.debug) this.drawDebug();
  }

  // Langue en ruban de réglisse, qui sort quand un bonbon est proche
  drawTongue() {
    if (!this.isMouthOpen) return;
    const reach = this.r + 13 + 4 * Math.sin(frameCount * 0.3);
    noFill();
    stroke("#ff5d8f");
    strokeWeight(4);
    line(this.r * 0.8, 0, reach, 0);
    strokeWeight(3);
    line(reach, 0, reach + 6, -5);
    line(reach, 0, reach + 6, 5);
  }

  // Les yeux sont tournés avec la tête : les pupilles regardent toujours devant.
  drawFace() {
    noStroke();
    fill("#c8f5dc");
    ellipse(-7, 0, 17, 20);
    for (const side of [-1, 1]) {
      fill("#ffa9c6");
      ellipse(2, side * 16, 9, 6);
      fill("white");
      stroke("#2f7d62");
      strokeWeight(1.5);
      circle(7, side * 8.5, 14);
      noStroke();
      fill("#2b3d4f");
      circle(10, side * 8, 8);
      fill("white");
      circle(11.5, side * 8 - 1.5, 2.8);
    }
    // Une petite pousse entre les yeux
    noFill();
    stroke("#4a9c5d");
    strokeWeight(2.5);
    line(-9, 0, -16, 0);
    noStroke();
    fill("#6cc56f");
    ellipse(-18, -4, 11, 6);
    ellipse(-18, 4, 11, 6);
  }

  drawDebug() {
    super.drawDebug();
    this.drawCircle(this.rayonZoneDeFreinage, "#2f9e6e");
    this.drawCircle(this.r, "#e63946");
  }
}
