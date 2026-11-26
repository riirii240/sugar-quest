class World2Scene extends World1Scene {
  enter() {
    if (this.path) this.path.resize();
    else this.path = new CaramelPath();
    super.enter();
  }

  roundGoal() { return 3; }
  canFinishRound() { return this.eaten >= 3 && this.place <= 3; }
  skyMood() { return 1; }

  campaignOptions() {
    return [["speed", "Vitesse du pilote", 4, 13, .1, 8.7], ["force", "Force de braquage", .2, 1.2, .05, .57],
      ["rivals", "Nombre de rivaux", 3, 6, 1, 6], ["obstacles", "Obstacles", 0, 3, 1, 3]];
  }

  applyCampaignOptions() {
    this.field.obstacles = this.allObstacles.slice(0, this.tuning?.obstacles ?? 3);
    const wanted = this.tuning?.rivals ?? 6;
    this.cars = this.allCars.slice(0, wanted + 1);
    this.finishers = this.finishers.filter(car => this.cars.includes(car));
    if (this.raceDrawGroups) this.raceDrawGroups[2] = this.cars;
  }

  checkpointData() {
    return { gates: this.car.gates, nextGate: this.car.nextGate, x: this.car.pos.x, y: this.car.pos.y,
      heading: this.car.heading };
  }

  restoreCheckpoint(saved) {
    const { x, y, ...race } = saved;
    Object.assign(this.car, race);
    this.car.pos.set(x, y);
    this.field.clearOverlap(this.car);
  }

  populate() {
    const start = this.path.points[0];
    this.cars = ["#ff8cae", "#9be2e9", "#c3e995", "#ffd594", "#c4a9f9", "#a0f1d7", "#fff18d"]
      .map((paint, i) => new RaceCar(start.copy().add((i % 2) * 24 - 12, floor(i / 2) * 22 - 25), paint));
    this.allCars = this.cars;
    this.car = this.cars[0];
    this.car.heading = this.path.segments[0].direction.heading();
    this.finishers = [];
    this.field = new ObstacleField([[.50,.50,.045,"chocolate"],[.93,.47,.034,"lollipop"],[.44,.22,.028,"cake"]]);
    this.allObstacles = [...this.field.obstacles];
    this.cars.forEach(car => this.field.place(car));
    this.applyCampaignOptions();
    this.trackDonuts = this.path.points.filter((_, i) => i % 2).map(p => new BouncingDonut(p.x, p.y));
    this.caramel = [3, 7, 14, 19].map(i => this.path.points[i]);
    this.boost = this.path.points[5];
    this.guardPosts = [2, 6, 12, 17, 23];
    this.guards = this.guardPosts.map(i => new CandyGuard(this.path.segments[i], 0.45));
    for (const guard of this.guards) this.field.place(guard);
    this.place = 1;
    this.trackBoostUntil = 0;
    this.petals = Array.from({ length: 26 }, () => new CherryPetal(random(arenaWidth()), random(arenaHeight())));
    this.raceDrawGroups = [this.trackDonuts, this.guards, this.cars, this.petals];
  }

  moveParty() {
    for (const car of this.cars) {
      if (this.finishers.includes(car)) continue;
      const human = car === this.car;
      car.drive(this.path, human ? this.direction : null, this.cars,
        human ? (this.elapsed < this.trackBoostUntil ? 12 : this.tuning?.speed ?? 8.7) : 3.8 + (this.difficulty ?? 0) * 0.65 + this.cars.indexOf(car) * .20,
        this.caramel.some(p => car.pos.dist(p) < 25), human ? this.tuning?.force : undefined);
      const gate = this.path.points[car.nextGate];
      if (car.pos.dist(gate) < this.path.radius * 2.1) {
        car.gates++;
        car.nextGate = (car.nextGate + 1) % this.path.points.length;
        if (!((car.gates) % this.path.points.length)) car.lapStarted = this.elapsed;
        if (car.gates >= this.path.points.length * 3) this.finishers.push(car);
      }
    }
    this.eaten = floor(this.car.gates / this.path.points.length);
    this.place = this.finishers.includes(this.car) ? this.finishers.indexOf(this.car) + 1
      : 1 + this.cars.slice(1).filter(car => car.gates > this.car.gates ||
        car.gates === this.car.gates && car.pos.dist(this.path.points[car.nextGate]) <
          this.car.pos.dist(this.path.points[this.car.nextGate])).length;
  }

  moveWorld() {
    for (const petal of this.petals) petal.drift();
    for (const guard of this.guards) {
      guard.patrol(this.path, this.car, this.path.project(this.car.pos, this.car).distanceSq > this.path.radius ** 2);
      guard.update();
      guard.edges();
    }
    if (this.car.pos.dist(this.boost) < 18) this.trackBoostUntil = this.elapsed + 950;
  }

  capture(now) {
    this.trackDonuts = this.trackDonuts.filter(donut => {
      if (!this.touches(this.car, donut, 1.09)) return true;
      this.score += 100;
      this.biteEffects(donut, 100);
      return false;
    });
    this.raceDrawGroups[0] = this.trackDonuts;
    if (this.eaten === 3 && this.place > 3) {
      const lives = this.lives - 1;
      if (!lives) {
        this.lives = 0;
        this.finish(false);
      } else {
        this.beginLevel();
        this.cameraNeedsSnap = true;
        this.lives = lives;
        this.ui.renderHud();
        this.ui.announce("Hors du top 3 · une vie perdue");
      }
    }
  }

  handleDangers() {
    if (this.elapsed < this.invulnerableUntil || !this.guards.some(guard => this.touches(this.car, guard, .78))) return;
    this.invulnerableUntil = this.elapsed + 1500;
    if (this.bonusShield) this.bonusShield = false;
    else this.lives--;
    this.ui.flashDamage();
    if (!this.lives) this.finish(false);
  }

  show() {
    this.scenery.show([], 100, false, this.skyMood());
    if (this.camera) this.camera.begin(this.shake);
    else push();
    this.path.show(this.camera);
    this.field.show(this.camera);
    push();
    noStroke();
    fill("#9e582e91");
    for (const p of this.caramel) ellipse(p.x, p.y, 51, 28);
    fill("#ffe982");
    circle(this.boost.x, this.boost.y, 28);
    const gate = this.path.points[this.car.nextGate];
    noFill();
    stroke("#fff9cb");
    strokeWeight(4);
    circle(gate.x, gate.y, 31);
    pop();
    for (const group of this.raceDrawGroups) for (const actor of group) {
      if (!this.camera || this.camera.visible(actor)) actor.show(this.elapsed);
    }
    for (const effect of this.explosions) effect.show();
    for (const popup of this.popups) popup.show();
    pop();
  }

  objectiveText() {
    return "Tour " + min(3, this.eaten + 1) + "/3 · " + this.place + "ᵉ/" + this.cars.length + " · " +
      ((this.elapsed - this.car.lapStarted) / 1000).toFixed(1) + " s";
  }

  handlePickups() {}
  restock() {}
  click() {}
  onVictory(stars) { this.progress.completeCaramel(stars, this.score); }
  nextLevel() { if (this.state === "victory") this.advance?.(); }

  resize(sx, sy) {
    this.path.resize();
    for (const actor of [...this.allCars, ...this.guards, ...this.trackDonuts, ...this.petals]) actor.pos.set(actor.pos.x * sx, actor.pos.y * sy);
    this.caramel = [3, 7, 14, 19].map(i => this.path.points[i]);
    this.boost = this.path.points[5];
    this.guards.forEach((guard, i) => { guard.segment = this.path.segments[this.guardPosts[i]]; });
    this.field.obstacles = this.allObstacles;
    this.field.resize(sx, sy);
    for (const actor of [...this.allCars, ...this.guards]) this.field.clearOverlap(actor);
    this.applyCampaignOptions();
  }
}
