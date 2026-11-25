class AcidMinion extends CakeHunter {
  // TP: 4-Wander / 1-Seek — Errance hors de portée, charge en ligne à proximité.
  move(game) {
    this.clearSteeringDebug();
    this.maxSpeed = 3.5 + game.queen.phase * 0.42;
    this.maxForce = 0.24;
    const player = game.player;
    const alert = this.pos.dist(player.pos) < 165;
    if (alert && !this.alert) game.effects?.play("alert");
    this.alert = alert;
    this.applyForce(this.alert ? this.seek(player.pos) : this.wander(0.43, 41, 17));
    this.update();
    this.edges();
  }
}
