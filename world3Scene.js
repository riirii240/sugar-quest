class World3Scene extends World1Scene {
  campaignOptions() {
    return [["speed", "Vitesse du glouton", 3, 9, .1, 6], ["force", "Force du glouton", .2, 1.5, .05, .83],
      ["enemies", "Nombre de meringues", 1, 4, 1, 4], ["enemySpeed", "Vitesse des meringues (×)", .5, 1.5, .05, 1]];
  }

  applyCampaignOptions() {
    this.meringues = this.allMeringues.filter(actor => !actor.eaten).slice(0, this.tuning?.enemies ?? 4);
  }

  checkpointData() {
    return { cell: this.maze.cell(this.player.pos),
      pearls: this.perles.map(p => this.maze.cell(p)),
      sugar: this.superSugar && this.maze.cell(this.superSugar) };
  }

  restoreCheckpoint(saved) {
    this.player.pos.set(this.maze.center(saved.cell));
    this.waypoint = null;
    this.perles = saved.pearls.map(cell => this.maze.center(cell));
    this.superSugar = saved.sugar && this.maze.center(saved.sugar);
  }

  populate() {
    this.maze ??= new JellyMaze();
    const start = this.maze.center({ x: 1, y: 1 });
    this.player.pos.set(start);
    this.waypoint = start;
    this.player.setSize(.47);
    this.player.obstacleField = this.maze;
    this.party = [this.player];
    this.exit = this.maze.center({ x: 13, y: 9 });
    this.perles = [];
    for (let y = 1; y < 10; y++) for (let x = 1; x < 14; x++) {
      if (this.maze.open(x, y)) this.perles.push(this.maze.center({ x, y }));
    }
    this.goal = ceil(this.perles.length * .8);
    this.superSugar = this.maze.center({ x: 7, y: 5 });
    this.superUntil = 0;
    this.allMeringues = [[13,1], [1,9], [7,7], [11,7]].map(([x,y], i) => {
      const actor = new Meringue(this.maze.center({ x, y }), i);
      actor.obstacleField = this.maze;
      actor.route = [];
      return actor;
    });
    this.applyCampaignOptions();
    this.guimauves = Array.from({ length: 8 }, (_, i) => {
      const candy = new FlockDonut(this.maze.w * (i % 3 + 4.5), this.maze.top + this.maze.h * 9.5);
      candy.r = 8;
      candy.obstacleField = this.maze;
      return candy;
    });
  }

  moveParty() {
    const player = this.player;
    player.slowRadius = 27;
    player.clearSteeringDebug();
    player.maxSpeed = (this.tuning?.speed ?? 6) * (this.guimauves.some(actor => this.touches(actor, player)) ? .5 : 1);
    player.maxForce = this.tuning?.force ?? .83;
    if (!this.keyboard) {
      const cell = this.maze.cell(this.pointer);
      const from = this.maze.cell(player.pos);
      if (!this.waypoint || player.pos.dist(this.waypoint) < 8) {
        const route = this.maze.open(cell.x, cell.y) ? this.maze.route(from, cell) : [from];
        this.waypoint = this.maze.center(route[1] ?? from);
      }
      player.pilot(this.waypoint, null, this.elapsed);
    } else player.pilot(this.pointer, this.direction, this.elapsed);
    player.update();
  }

  moveWorld() {
    for (const actor of this.meringues) actor.chase(this);
    for (const actor of this.guimauves) {
      actor.maxSpeed = 1.3;
      actor.flockBehavior(this.guimauves, this.player);
      actor.maxSpeed = 1.3;
      actor.applyForce(actor.wander(.20).mult(.5));
      actor.update();
    }
  }

  capture() {
    this.perles = this.perles.filter(point => {
      if (this.player.pos.dist(point) > this.player.r + 4) return true;
      this.eaten++;
      this.score += 15;
      this.effects?.play("bite");
      return false;
    });
    if (this.superSugar && this.player.pos.dist(this.superSugar) < this.player.r + 9) {
      this.superSugar = null;
      this.superUntil = this.elapsed + 6000;
      this.effects?.play("power");
    }
    if (this.elapsed < this.superUntil) this.meringues = this.meringues.filter(actor => {
      if (!this.touches(this.player, actor)) return true;
      actor.eaten = true;
      this.score += 200;
      this.biteEffects(actor, 200);
      return false;
    });
  }

  handleDangers() {
    if (this.elapsed < max(this.invulnerableUntil, this.superUntil) ||
      !this.meringues.some(actor => this.touches(this.player, actor))) return;
    if (this.bonusShield) this.bonusShield = false;
    else this.lives--;
    this.invulnerableUntil = this.elapsed + 1500;
    this.ui.flashDamage();
    if (!this.lives) this.finish(false);
  }

  canFinishRound() { return this.eaten >= this.goal && this.player.pos.dist(this.exit) < this.player.r + 9; }
  checkpointProgress() { return this.eaten / this.goal; }
  objectiveText() { return this.eaten + " / " + this.goal + " perles · " + (this.eaten >= this.goal ? "Rejoins la sortie" : "Sortie fermée"); }
  handlePickups() {}
  restock() {}
  click() {}

  show() {
    this.scenery.show([], 100, false, 2);
    this.maze.show();
    push();
    noStroke();
    fill("#fff8de");
    for (const p of this.perles) circle(p.x, p.y, 7);
    fill(this.eaten >= this.goal ? "#68bb98" : "#b880ab");
    circle(this.exit.x, this.exit.y, 28);
    fill("white");
    textAlign(CENTER, CENTER);
    textSize(22);
    text("➜", this.exit.x, this.exit.y);
    if (this.superSugar) {
      fill("#ed75ad");
      circle(this.superSugar.x, this.superSugar.y, 18);
    }
    pop();
    for (const actor of this.guimauves) actor.show();
    for (const actor of this.meringues) actor.show(this.elapsed < this.superUntil);
    if (this.elapsed >= this.invulnerableUntil || floor(this.elapsed / 105) % 2) this.player.show();
    for (const effect of this.explosions) effect.show();
  }

  resize() {
    const actors = [this.player, ...this.allMeringues, ...this.guimauves];
    const cells = actors.map(actor => this.maze.cell(actor.pos));
    const homes = this.meringues.map(actor => this.maze.cell(actor.home));
    const pearls = this.perles.map(p => this.maze.cell(p));
    const sugar = this.superSugar && this.maze.cell(this.superSugar);
    this.maze.resize();
    this.waypoint = null;
    actors.forEach((actor, i) => actor.pos.set(this.maze.center(cells[i])));
    this.meringues.forEach((actor, i) => { actor.home = this.maze.center(homes[i]); actor.route = []; });
    this.perles = pearls.map(cell => this.maze.center(cell));
    this.superSugar = sugar && this.maze.center(sugar);
    this.exit = this.maze.center({ x: 13, y: 9 });
  }

  onVictory(stars) { this.progress.completeForest(stars, this.score); }
  nextLevel() { if (this.state === "victory") this.advance?.(); }
}
