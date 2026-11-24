class Donut extends Target {
  applyBehaviors(threat, radius) {
    const dx = this.pos.x - threat.x;
    const dy = this.pos.y - threat.y;
    const force = dx * dx + dy * dy < radius * radius ? this.flee(threat) : this.steer(createVector());
    this.applyForce(force);
  }

  evadeMonsters(monsters, settings, now) {
    this.detectionRadius = settings.detectionRadius;
    const inRange = monsters.filter(monster => this.pos.dist(monster.pos) < this.detectionRadius);
    if (inRange.length) this.lastDetection = now;
    this.locked = inRange.length > 0 || now - (this.lastDetection ?? -Infinity) < settings.unlockSeconds * 1000;

    if (!inRange.length) {
      // Le halo garde la mémoire du lock pendant que le donut freine.
      this.applyForce(this.steer(createVector()));
    } else if (settings.nearestOnly || inRange.length === 1) {
      const closest = inRange.reduce((a, b) => this.pos.dist(a.pos) <= this.pos.dist(b.pos) ? a : b);
      this.applyForce(this.evade(closest, settings.predictionFrames));
    } else {
      // La moyenne des vitesses d'évasion tient compte de toutes les menaces à portée.
      const predictions = inRange.map(monster => this.predictPosition(monster, settings.predictionFrames));
      const desired = createVector();
      for (const point of predictions) desired.add(p5.Vector.sub(this.pos, point).setMag(this.maxSpeed));
      if (Vehicle.debug) this.debugThreats = predictions;
      this.applyForce(this.steer(desired.div(predictions.length)));
    }
  }

  show() {
    if (this.detectionRadius !== undefined) {
      push();
      noFill();
      if (Vehicle.debug) {
        drawingContext.setLineDash([5, 5]);
        stroke("#78529888");
        circle(this.pos.x, this.pos.y, this.detectionRadius * 2);
        drawingContext.setLineDash([]);
      }
      stroke(this.locked ? "#e7415c" : "#2b9d70");
      strokeWeight(4);
      drawingContext.shadowBlur = 12;
      drawingContext.shadowColor = this.locked ? "#ff8298" : "#86eac2";
      circle(this.pos.x, this.pos.y, this.r * 2.25);
      pop();
    }
    super.show();
    if (Vehicle.debug && this.debugThreats) {
      push();
      stroke("#c52142");
      strokeWeight(1);
      fill("#c52142");
      for (const point of this.debugThreats) {
        line(this.pos.x, this.pos.y, point.x, point.y);
        circle(point.x, point.y, 8);
      }
      pop();
    }
  }
}
