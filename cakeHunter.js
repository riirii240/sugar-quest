class CakeHunter extends SugarActor {
  constructor(x, y) {
    super(x, y, "ghost");
    this.kind = "hunter";
    this.r = this.baseRadius = 22;
  }

  move(game) {
    this.clearSteeringDebug();
    this.maxSpeed = 4.4;
    this.maxForce = 0.26;
    const player = game.player;
    const alert = this.pos.dist(player.pos) < 210;
    if (alert && !this.alert) game.effects?.play("alert");
    this.alert = alert;
    this.applyForce(this.alert ? this.pursue(player, 10) : this.wander(game.jitter, 46, 20));
    this.update();
    this.edges();
  }

  show() {
    const size = this.r * 2.2;
    image(SugarActor.sprites.get("ghost"), this.pos.x - size / 2, this.pos.y - size / 2, size, size);
    if (this.alert) {
      push();
      textAlign(CENTER, CENTER);
      stroke("#fff9ff");
      strokeWeight(3);
      fill("#b23c59");
      text("!", this.pos.x, this.pos.y - this.r);
      pop();
    }
    this.showDebug();
  }
}
