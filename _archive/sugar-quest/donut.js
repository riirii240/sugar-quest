class Donut extends Target {
  evadeMonsters(monsters, settings, now) {
    this.clearSteeringDebug();
    this.detectionRadius = settings.detectionRadius;
    let closest = null;
    let best = this.detectionRadius ** 2;
    for (const monster of monsters) {
      const dx = this.pos.x - monster.pos.x;
      const dy = this.pos.y - monster.pos.y;
      const distance = dx * dx + dy * dy;
      if (distance < best) {
        best = distance;
        closest = monster;
      }
    }
    if (closest) this.lastDetection = now;
    this.locked = Boolean(closest) || now - (this.lastDetection ?? -Infinity) < (settings.unlockSeconds ?? 5) * 1000;
    const field = this.obstacleField;
    if (closest) this.hidingFrom = closest;
    else if (!this.locked || !field?.actors.includes(this.hidingFrom)) this.hidingFrom = null;
    const threat = closest ?? (this.hideCover ? this.hidingFrom : null);
    const shelter = threat && field?.hideDonuts ? this.hide(threat, field.obstacles) : null;
    if (!shelter && !closest) this.hideCover = null;
    const profile = closest || shelter ? "wingFlee" : "wing";
    Tuning.ease(this, profile, settings.game, settings.game.practice?.preySpeed);
    const force = shelter ?? (closest ? this.evade(closest, 10) : this.wander(settings.jitter, 55, 30));
    this.applyForce(force);
  }

  show() {
    if (this.locked || Vehicle.debug) {
      push();
      noFill();
      if (Vehicle.debug && this.detectionRadius) {
        drawingContext.setLineDash([5, 5]);
        stroke("#78529888");
        circle(this.pos.x, this.pos.y, this.detectionRadius * 2);
        drawingContext.setLineDash([]);
      }
      stroke(this.locked ? "#e7415c" : "#2b9d70");
      strokeWeight(3);
      circle(this.pos.x, this.pos.y, this.r * 2.25);
      pop();
    }
    super.show();
  }
}
