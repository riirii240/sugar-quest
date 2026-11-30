class AcidMinion extends CakeHunter {
  // TP: 4-Wander / 1-Seek — Errance hors de portée, charge en ligne à proximité.
  move(game) {
    this.clearSteeringDebug();
    Tuning.set(this,"hunter",game,.85 + game.queen.phase * .075);
    const player = game.player;
    const alert = this.pos.dist(player.pos) < 165;
    if (alert && !this.alert) game.effects?.play("alert");
    this.alert = alert;
    this.applyForce(this.alert ? this.seek(player.pos) : this.wander(0.43, 41, 17));
    this.update();
    this.edges();
  }
}
