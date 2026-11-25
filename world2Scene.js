class World2Scene extends World1Scene {
  enter() {
    if (this.path) this.path.resize();
    else this.path = new CaramelPath();
    super.enter();
  }

  roundGoal() {
    return 10;
  }

  populate() {
    this.guardIndex = 0;
    this.addBatch("guard", 7);
    this.addBatch("candy", 4);
    this.addBatch("acid", 2);
  }

  spawn(type) {
    if (type !== "guard") return super.spawn(type);
    const segments = this.path.segments;
    const segment = segments[(this.guardIndex++ * 3) % segments.length];
    const guard = new CandyGuard(segment, random(0.15, 0.7));
    guard.spawnType = type;
    this.prey.push(guard);
    return guard;
  }

  moveTarget(agent) {
    if (!(agent instanceof CandyGuard)) {
      super.moveTarget(agent);
      return;
    }
    const previous = agent.status;
    agent.patrol(this.path, this.player);
    if (previous !== "alert" && agent.status === "alert") this.effects?.play("alert");
  }

  moveAlly(monster) {
    const range = 280;
    monster.pursueNearest(this.preyGrid.near(monster.pos, range), 10, range, Math.PI * 1.15, this.jitter, () => {
      const nearest = this.path.project(monster.pos, monster);
      const correction = nearest.distanceSq <= this.path.radius ** 2
        ? monster.followSegment(nearest.segment, this.path.radius) : monster.follow(this.path);
      return correction.magSq() ? correction : monster.steer(nearest.segment.direction.copy().setMag(monster.maxSpeed));
    });
  }

  showTerrain() {
    this.path.show();
  }

  update(x, y, dt, now) {
    super.update(x, y, dt, now);
    if (this.state === "play" && this.eaten >= this.goal) this.finish(true);
  }

  onVictory(stars) {
    this.progress.completeCaramel(stars, this.score);
  }

  nextLevel() {
    if (this.state === "victory") this.exitToMap();
  }

  resize(scaleX, scaleY) {
    super.resize(scaleX, scaleY);
    this.path?.resize();
  }
}
