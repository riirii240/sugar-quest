// La coccinelle : elle se promène, puis poursuit la tête quand elle la voit. Elle se fatigue vite.
class Ladybug extends Enemy {
  static wanderSpeed = 1.3;
  static chaseSpeed = 2.4;
  static sightRadius = 180;
  static chaseFrames = 130;
  static restFrames = 360;

  constructor(x, y) {
    super(x, y, Ladybug.wanderSpeed, 0.12);
    this.distanceCercle = 60;
    this.setState("wander", Ladybug.restFrames);
  }

  setState(state, frames) {
    this.state = state;
    this.stateLeft = frames;
  }

  get isChasing() {
    return this.state === "chase";
  }

  applyBehaviors(world) {
    const { head } = world.snake;
    if (this.stateLeft === 0) this.changeState(head);
    this.maxSpeed = this.isChasing ? Ladybug.chaseSpeed : Ladybug.wanderSpeed;
    if (this.isChasing) this.applyWeighted(this.pursue(head), 1, "#d00000");
    else this.applyWeighted(this.wander(), 1, "#4cc96f");
    this.applySurroundings(world);
  }

  // Reposée, elle attend de voir la tête. Après sa course, elle se repose.
  changeState(head) {
    if (this.isChasing) this.setState("wander", Ladybug.restFrames);
    else if (this.distanceSqTo(head) < Ladybug.sightRadius ** 2) this.setState("chase", Ladybug.chaseFrames);
  }

  update() {
    super.update();
    if (this.stateLeft > 0) this.stateLeft--;
  }

  show() {
    if (this.isChasing) this.showSymbol("!", "#e63946");
    else if (this.stateLeft > 0) this.showSymbol("z", "white");
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.heading);
    this.drawLegs();
    this.drawBody();
    this.drawHead();
    pop();
    if (Vehicle.debug) this.drawDebug();
  }

  drawLegs() {
    const swing = 3 * Math.sin(frameCount * 0.35) * Math.min(1, this.vel.mag());
    stroke("#4a2b3b");
    strokeWeight(3);
    for (const side of [-1, 1]) {
      line(-8, side * 12, -11 - swing, side * 22);
      line(0, side * 14, swing, side * 24);
      line(8, side * 12, 11 - swing, side * 22);
    }
  }

  drawBody() {
    stroke("#4a2b3b");
    strokeWeight(2.5);
    fill(this.isChasing ? "#ff4f6d" : "#ff8a9d");
    ellipse(-2, 0, 38, 35);
    line(-20, 0, 12, 0);
    noStroke();
    fill("#4a2b3b");
    for (const side of [-1, 1]) {
      circle(-10, side * 8, 7);
      circle(2, side * 9, 7);
    }
  }

  drawHead() {
    stroke("#4a2b3b");
    strokeWeight(2);
    for (const side of [-1, 1]) line(19, side * 4, 28, side * 10);
    fill("#6b4356");
    ellipse(16, 0, 18, 24);
    noStroke();
    for (const side of [-1, 1]) {
      fill("white");
      circle(19, side * 6, 8);
      fill("#2b1f36");
      circle(20.5, side * 6, 4.5);
    }
  }

  drawDebug() {
    super.drawDebug();
    this.drawCircle(Ladybug.sightRadius, "rgba(208,0,0,0.5)");
  }
}
