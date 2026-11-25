class World3Scene extends World1Scene {
  roundGoal() {
    return 12;
  }

  populate() {
    this.field = new ObstacleField();
    this.donutIndex = 0;
    for (const monster of this.party) {
      this.field.place(monster);
      for (const baby of monster.ribbon.babies) this.field.place(baby);
    }
    this.addBatch("wing", 7);
    this.addBatch("bounce", 3);
    this.addBatch("candy", 4);
    this.addBatch("hunter", 3);
    this.collectBodies();
  }

  spawn(type) {
    if (!this.field) return super.spawn(type);
    if (type === "hunter") {
      const hunter = new CakeHunter(random(width * 0.05, width * 0.28), random(height * 0.24, height * 0.80));
      hunter.spawnType = type;
      this.dangers.push(hunter);
      this.field.place(hunter);
      return hunter;
    }
    const actor = super.spawn(type);
    if (actor instanceof Target) {
      const pillars = this.field.obstacles;
      const obstacle = pillars[this.donutIndex++ % 6];
      const shadow = p5.Vector.sub(obstacle.pos, this.player.pos).setMag(obstacle.r + actor.r + 8);
      actor.pos.set(obstacle.pos).add(shadow);
      actor.pos.x = constrain(actor.pos.x, actor.r, width - actor.r);
      actor.pos.y = constrain(actor.pos.y, actor.r, height - actor.r);
    }
    this.field.place(actor);
    return actor;
  }

  collectBodies() {
    this.field.actors = [...this.party, ...this.prey, ...this.dangers, ...this.pickups];
    for (const monster of this.party) {
      const ribbon = monster.ribbon;
      for (let i = 0; i < ribbon.activeCount; i++) this.field.actors.push(ribbon.babies[i]);
    }
  }

  moveWorld() {
    this.collectBodies();
    for (const obstacle of this.field.obstacles) obstacle.advance();
    super.moveWorld();
  }

  showTerrain() {
    this.field.show();
  }

  update(x, y, dt, now) {
    super.update(x, y, dt, now);
    if (this.state === "play" && this.canFinishRound()) this.finish(true);
  }

  onVictory(stars) {
    this.progress.completeForest(stars, this.score);
  }

  nextLevel() {
    if (this.state === "victory") this.exitToMap();
  }

  resize(scaleX, scaleY) {
    super.resize(scaleX, scaleY);
    if (!this.field) return;
    this.collectBodies();
    this.field.resize(scaleX, scaleY);
  }
}
