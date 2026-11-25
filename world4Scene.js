class World4Scene extends World3Scene {
  static roosts = [[0.2, 0.28], [0.79, 0.25], [0.24, 0.72], [0.77, 0.73]];
  static clouds = [[0.29, 0.34, 0.053, "cloud"], [0.73, 0.33, 0.055, "cloud"],
    [0.51, 0.60, 0.065, "cloud"], [0.18, 0.72, 0.041, "cloud"], [0.84, 0.70, 0.046, "cloud"]];

  roundGoal() {
    return 24;
  }

  canFinishRound() {
    return this.eaten >= this.goal && this.eaten > this.rivalCatches;
  }

  populate() {
    this.field = new ObstacleField(World4Scene.clouds);
    this.flockGrid = new SpatialHash(50);
    this.rivalCatches = 0;
    this.selectedBoid = null;
    this.spawnIndex = 0;
    this.birds = [];
    for (const monster of this.party) {
      monster.flockBiteAt = -Infinity;
      this.field.place(monster);
      for (const baby of monster.ribbon.babies) this.field.place(baby);
    }
    this.addBatch("flock", 200);
    for (let i = 0; i < 3; i++) {
      const bird = new CandyBird(width * (0.13 + i * 0.35), height * 0.15);
      this.field.place(bird);
      this.birds.push(bird);
    }
  }

  spawn(type) {
    if (type !== "flock") return super.spawn(type);
    const roosts = World4Scene.roosts;
    const [x, y] = roosts[this.spawnIndex++ % roosts.length];
    const angle = random(TWO_PI);
    const radius = Math.sqrt(random()) * min(width * 0.12, height * 0.15);
    const donut = new FlockDonut(width * x + cos(angle) * radius, height * y + sin(angle) * radius);
    this.field.place(donut);
    this.prey.push(donut);
    return donut;
  }

  moveWorld() {
    this.flockGrid.rebuild(this.prey);
    this.selectedBoid ??= this.prey[0];
    for (const donut of this.prey) {
      donut.debugTracked = donut === this.selectedBoid;
      donut.flockBehavior(this.flockGrid.near(donut.pos, 2 * FlockDonut.perception), this.player);
    }
    super.moveWorld();
    this.flockGrid.rebuild(this.prey);
    for (const bird of this.birds) bird.move(this);
  }

  moveTarget(agent) {
    agent.setFlockSpeed();
  }

  findBiter(donut) {
    const biter = super.findBiter(donut);
    if (!biter) return null;
    const owner = biter.owner ?? biter;
    if (this.elapsed < owner.flockBiteAt) return null;
    const packed = (donut.flock?.count ?? 0) >= 3;
    if (packed && !owner.isDashing(this.elapsed) && biter.pos.dist(donut.pos) >= biter.r * 0.55 + donut.r) return null;
    owner.flockBiteAt = this.elapsed + 165;
    return biter;
  }

  capture(now) {
    super.capture(now);
    if (!this.active("freeze")) {
      for (const bird of this.birds) {
        if (!bird.prey || this.worldTime - bird.lastCatch < 950) continue;
        const index = this.prey.indexOf(bird.prey);
        if (index < 0 || !this.touches(bird, bird.prey)) continue;
        this.prey.splice(index, 1);
        bird.lastCatch = this.worldTime;
        this.rivalCatches++;
        this.spawn("flock");
      }
    }
    if (!this.prey.includes(this.selectedBoid)) this.selectedBoid = null;
  }

  restock() {
    for (const pending of this.pending) if (pending.type === "flock") pending.at = this.elapsed;
    super.restock();
  }

  click(x, y) {
    super.click(x, y);
    if (!Vehicle.debug || this.state !== "play") return;
    let best = 26 ** 2;
    for (const donut of this.prey) {
      const distance = (donut.pos.x - x) ** 2 + (donut.pos.y - y) ** 2;
      if (distance < best) { best = distance; this.selectedBoid = donut; }
    }
  }

  objectiveText() {
    return this.eaten + " / " + this.goal + " donuts · Oiseaux " + this.rivalCatches;
  }

  showTerrain() {
    super.showTerrain();
    for (const bird of this.birds) bird.show();
  }

  onVictory(stars) {
    this.progress.completeSky(stars, this.score);
  }

  resize(scaleX, scaleY) {
    super.resize(scaleX, scaleY);
    for (const bird of this.birds) {
      bird.pos.set(bird.pos.x * scaleX, bird.pos.y * scaleY);
      this.field.clearOverlap(bird);
    }
  }
}
