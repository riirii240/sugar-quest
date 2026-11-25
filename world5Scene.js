class World5Scene extends World3Scene {
  static pillars = [[0.21, 0.35, 0.053, "chocolate"], [0.78, 0.34, 0.050, "chocolate"],
    [0.31, 0.73, 0.047, "cake"], [0.72, 0.73, 0.046, "cake"]];

  constructor(scenery, progress, exitToMap, showVictory) {
    super(scenery, progress, exitToMap);
    this.showVictory = showVictory;
  }

  roundGoal() {
    return AcidQueen.healthBars.reduce((sum, value) => sum + value, 0);
  }

  populate() {
    this.field = new ObstacleField(World5Scene.pillars);
    this.temporary = [];
    for (const head of this.party) {
      this.field.place(head);
      for (const baby of head.ribbon.babies) this.field.place(baby);
    }
    this.queen = new AcidQueen(width * 0.52, height * 0.22);
    this.field.place(this.queen);
    this.addBatch("minion", 2);
    this.addBatch("candy", 4);
    this.collectBodies();
  }

  spawn(type) {
    if (type !== "minion") return super.spawn(type);
    const minion = new AcidMinion(
      constrain(this.queen.pos.x + random(-145, 145), 25, width - 25),
      constrain(this.queen.pos.y + random(-100, 100), 25, height - 25)
    );
    minion.spawnType = "minion";
    this.field.place(minion);
    this.dangers.push(minion);
    return minion;
  }

  collectBodies() {
    super.collectBodies();
    if (this.queen) this.field.actors.push(this.queen);
  }

  moveWorld() {
    this.temporary = this.temporary.filter(item => item.expires > this.worldTime);
    this.field.obstacles.length = World5Scene.pillars.length;
    for (const item of this.temporary) this.field.obstacles.push(item.obstacle);
    super.moveWorld();
    this.queen.hunt(this.player, this.worldTime);
    const margin = Math.min(this.queen.r, width / 2);
    this.queen.pos.set(constrain(this.queen.pos.x, margin, width - margin),
      constrain(this.queen.pos.y, Math.min(this.queen.r, height / 2), height - Math.min(this.queen.r, height / 2)));
    this.field.clearOverlap(this.queen);
    if (this.worldTime >= this.queen.nextSummon) {
      const waiting = this.pending.filter(item => item.type === "minion").length;
      if (this.dangers.length + waiting < 4 + this.queen.phase) this.spawn("minion");
      this.queen.nextSummon = this.worldTime + 4200 - this.queen.phase * 750;
    }
    if (this.worldTime >= this.queen.nextPillar) {
      this.createTemporaryPillar();
      this.queen.nextPillar = this.worldTime + 5700 - this.queen.phase * 1000;
    }
  }

  createTemporaryPillar() {
    if (this.temporary.length >= 4) return;
    const radius = Math.min(38, min(width, height) * 0.06);
    for (let trial = 0; trial < 10; trial++) {
      const x = constrain(this.player.pos.x + random(-190, 190), radius + 18, width - radius - 18);
      const y = constrain(this.player.pos.y + random(-160, 160), radius + 18, height - radius - 18);
      if ([...this.field.actors, ...this.field.obstacles].some(actor =>
        (actor.pos.x - x) ** 2 + (actor.pos.y - y) ** 2 < (actor.r + radius + 19) ** 2)) continue;
      const obstacle = new CakeObstacle(x, y, radius, "lollipop");
      this.temporary.push({ obstacle, expires: this.worldTime + 4900 });
      this.field.obstacles.push(obstacle);
      break;
    }
  }

  capture(now) {
    super.capture(now);
    const queen = this.queen;
    if (queen.defeated) return;
    const dashHit = this.player.isDashing(this.elapsed) && this.touches(this.player, queen);
    let formationHit = false;
    const ribbon = this.player.ribbon;
    if (ribbon.formation && this.party.some(ally => ally !== this.player && ally.pos.dist(queen.pos) < 185)) {
      formationHit = ribbon.babies.slice(0, ribbon.activeCount).some(baby => this.touches(baby, queen));
    }
    if ((dashHit || formationHit) && queen.hit(this.worldTime)) {
      this.eaten++;
      this.score += 250 * Math.max(1, this.combo);
      this.hitStopUntil = Math.max(this.hitStopUntil, now + 80);
      this.invulnerableUntil = Math.max(this.invulnerableUntil, this.elapsed + 500);
      this.shake = 7;
      this.biteEffects(queen, 250 * Math.max(1, this.combo), "explosion");
    }
  }

  avoidDanger(monster) {
    super.avoidDanger(monster);
    if (!this.active("freeze") && !monster.isDashing(this.elapsed) && monster.pos.dist(this.queen.pos) < this.queen.r + 56) {
      monster.applyForce(monster.flee(this.queen.pos).mult(0.09));
    }
  }

  handleDangers() {
    super.handleDangers();
    if (this.state !== "play" || this.queen.defeated || this.elapsed < this.invulnerableUntil
      || this.worldTime < this.queen.hitUntil || !this.touches(this.player, this.queen)) return;
    this.lives--;
    this.player.ribbon.setLength(Math.floor(this.player.ribbon.length / 2));
    this.invulnerableUntil = this.elapsed + 1150;
    this.shake = 8;
    this.effects?.play("explosion");
    if (!this.lives) this.finish(false);
  }

  canFinishRound() {
    return this.queen.defeated;
  }

  objectiveText() {
    return "Reine Acide · " + this.eaten + " / " + this.goal + " coups";
  }

  bossBars() {
    return this.queen.health;
  }

  showTerrain() {
    super.showTerrain();
    this.queen.show(this.worldTime);
  }

  onVictory(stars) {
    this.progress.completeCastle(stars, this.score);
  }

  resultNextLabel() {
    return "Voir la victoire";
  }

  nextLevel() {
    if (this.state === "victory") this.showVictory();
  }
}
