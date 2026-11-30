// Le joueur : un petit monstre-berger. Il arrive vers la cible de la souris.
class Shepherd extends Vehicle {
  // Dash : 0,5 s d'effet, puis 1,5 s de recharge (en images).
  static dashFrames = 30;
  static rechargeFrames = 90;
  static dashFearScale = 1.7;
  static dashSpeedScale = 1.5;

  constructor(x, y) {
    super(x, y, 5, 0.6);
    this.r = 22;
    this.rayonZoneDeFreinage = 70;
    this.fearRadius = 0;
    this.dashLeft = 0;
    this.rechargeLeft = 0;
    this.facing = 1;
  }

  get isDashing() {
    return this.dashLeft > 0;
  }

  // Retourne vrai si le dash est parti, faux s'il se recharge encore.
  dash() {
    if (this.dashLeft > 0 || this.rechargeLeft > 0) return false;
    this.dashLeft = Shepherd.dashFrames;
    this.rechargeLeft = Shepherd.rechargeFrames;
    return true;
  }

  // Un véhicule est visé si le berger dashe, qu'il est proche et qu'il est devant (angle de 60°).
  isDashingTowards(vehicle) {
    if (!this.isDashing) return false;
    const toVehicle = p5.Vector.sub(vehicle.pos, this.pos);
    if (toVehicle.mag() > this.fearRadius) return false;
    const minCosine = 0.5;
    return this.vel.copy().normalize().dot(toVehicle.normalize()) > minCosine;
  }

  applyBehaviors(world) {
    const { fearRadius, shepherdSpeed } = world.settings;
    this.maxSpeed = shepherdSpeed * (this.isDashing ? Shepherd.dashSpeedScale : 1);
    this.fearRadius = fearRadius * (this.isDashing ? Shepherd.dashFearScale : 1);
    this.applyWeighted(this.arrive(world.target), 1, "#7b5cd6");
  }

  update() {
    super.update();
    if (this.dashLeft > 0) this.dashLeft--;
    else if (this.rechargeLeft > 0) this.rechargeLeft--;
    if (Math.abs(this.vel.x) > 0.3) this.facing = Math.sign(this.vel.x);
  }

  show() {
    this.showFearZone();
    this.showRecharge();
    push();
    translate(this.pos.x, this.pos.y);
    scale(this.facing, 1);
    // Un petit rebond quand il marche
    translate(0, -Math.abs(Math.sin(frameCount * 0.25)) * Math.min(4, this.vel.mag()));
    this.drawBody();
    this.drawFace();
    this.drawStick();
    pop();
    if (Vehicle.debug) this.drawDebug();
  }

  // La zone de peur est toujours visible : c'est l'information principale du joueur.
  showFearZone() {
    push();
    stroke(255, 255, 255, this.isDashing ? 230 : 110);
    strokeWeight(this.isDashing ? 3 : 1.5);
    fill(255, 255, 255, this.isDashing ? 50 : 22);
    circle(this.pos.x, this.pos.y, this.fearRadius * 2);
    pop();
  }

  showRecharge() {
    if (this.rechargeLeft === 0) return;
    const ready = 1 - this.rechargeLeft / Shepherd.rechargeFrames;
    push();
    noFill();
    stroke("#ffd166");
    strokeWeight(4);
    arc(this.pos.x, this.pos.y, this.r * 2.9, this.r * 2.9, -HALF_PI, -HALF_PI + Math.max(0.01, ready) * TWO_PI);
    pop();
  }

  drawBody() {
    stroke("#5a4296");
    strokeWeight(2.5);
    fill("#b79cf0");
    // Cornes, pieds puis corps
    triangle(-13, -15, -8, -31, -3, -18);
    triangle(13, -15, 8, -31, 3, -18);
    ellipse(-8, 21, 14, 9);
    ellipse(8, 21, 14, 9);
    ellipse(0, 0, this.r * 2, this.r * 2.05);
    noStroke();
    fill("#e8dcff");
    ellipse(2, 9, 24, 18);
  }

  drawFace() {
    noStroke();
    fill("white");
    circle(-4, -6, 13);
    circle(10, -6, 13);
    fill("#3b2a66");
    circle(-2, -6, 6.5);
    circle(12, -6, 6.5);
    fill("#ff9fbf");
    ellipse(-10, 3, 8, 5);
    ellipse(17, 3, 7, 5);
    noFill();
    stroke("#3b2a66");
    strokeWeight(2);
    arc(4, 2, 10, 8, 0.2, PI - 0.2);
  }

  // Sa houlette est un sucre d'orge.
  drawStick() {
    noFill();
    stroke("white");
    strokeWeight(6);
    line(25, 22, 25, -16);
    arc(19, -16, 12, 14, PI, TWO_PI);
    stroke("#ff6f9c");
    strokeWeight(3);
    for (let y = 18; y >= -14; y -= 8) line(22.5, y, 27.5, y - 4);
  }

  drawDebug() {
    super.drawDebug();
    this.drawCircle(this.rayonZoneDeFreinage, "#7b5cd6");
  }
}
