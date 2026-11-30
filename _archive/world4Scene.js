class World4Scene extends World1Scene {
  static pillars = [[0.21, 0.35, 0.053, "chocolate"], [0.78, 0.34, 0.050, "chocolate"],
    [0.31, 0.73, 0.047, "cake"], [0.72, 0.73, 0.046, "cake"], [0.52, 0.57, 0.034, "rolling"]];

  constructor(scenery, progress, exitToMap, showVictory) {
    super(scenery, progress, exitToMap);
    this.showVictory = showVictory;
  }

  skyMood() { return 3; }

  campaignOptions() {
    return [["playerSpeed","Vitesse du serpent (u/s)",14,42,.5,Tuning.profiles.player[0]], ["playerForce","Agilité du serpent (s⁻¹)",3,16,.1,Tuning.profiles.player[1]],
      ["minions", "Nombre de sbires", 1, 12, 1, 7], ["bossSpeed", "Vitesse de la Reine (×)", .6, 1.5, .05, 1],
      ["columns", "Piliers temporaires", 0, 5, 1, 4]];
  }

  checkpointData() { return { health: [...this.queen.health], phase: this.queen.phase }; }

  restoreCheckpoint(saved) {
    this.queen.health = saved.health;
    this.queen.phase = saved.phase;
  }

  moveAlly(monster) {
    monster.clearSteeringDebug();
    const minion = this.dangers.find(actor => actor.pos.dist(monster.pos) < 145);
    monster.applyForce(minion ? monster.evade(minion, 5) : this.queen.pos.dist(monster.pos) > 185
      ? monster.pursue(this.queen, 8) : monster.wander(.39));
  }

  roundGoal() {
    return AcidQueen.healthBars.reduce((sum, value) => sum + value, 0);
  }

  populate() {
    this.field = new ObstacleField(World4Scene.pillars);
    this.temporary = [];
    for (let i = 1; i < 3; i++) {
      const { x, y } = this.party[i].pos;
      const ally = new CloudAlly(x, y, i === 1 ? "driver" : "glutton");
      ally.ribbon = new Ribbon(ally, 2);
      this.party[i] = ally;
    }
    this.player.serpentStyle = true;
    this.player.prairieStyle = true;
    this.player.ribbon.setLength(5);
    this.babySeparation = .24;
    this.projectiles = [];
    this.nextShot = 2800;
    this.nextMeringue = 9000;
    for (const head of this.party) {
      this.field.place(head);
      for (const baby of head.ribbon.babies) this.field.place(baby);
    }
    this.queen = new AcidQueen(arenaWidth() * 0.52, arenaHeight() * 0.22);
    this.field.place(this.queen);
    this.addBatch("minion", 2 + (this.difficulty ?? 0));
    this.addBatch("candy", 4);
    this.collectBodies();
  }

  spawn(type) {
    if (type === "meringue") {
      const actor = new Meringue(this.queen.pos, floor(random(4)));
      actor.spawnType = type;
      this.field.place(actor);
      this.dangers.push(actor);
      return actor;
    }
    if (type !== "minion") {
      const actor = super.spawn(type);
      if (actor) this.field.place(actor);
      return actor;
    }
    const x = constrain(this.queen.pos.x + random(-145, 145), 25, arenaWidth() - 25);
    const y = constrain(this.queen.pos.y + random(-100, 100), 25, arenaHeight() - 25);
    const minion = this.reuseEnemy(type, x, y, (sx, sy) => new AcidMinion(sx, sy));
    minion.spawnType = "minion";
    this.field.place(minion);
    this.dangers.push(minion);
    return minion;
  }

  collectBodies() {
    this.field.actors.length = 0;
    this.field.actors.push(...this.party,...this.prey,...this.dangers,...this.pickups,...this.projectiles);
    for (const head of this.party) {
      for (let i = 0; i < head.ribbon.activeCount; i++) this.field.actors.push(head.ribbon.babies[i]);
    }
    if (this.queen) this.field.actors.push(this.queen);
  }

  moveWorld() {
    for (let i = this.temporary.length - 1; i >= 0; i--) {
      if (this.temporary[i].expires <= this.worldTime) this.temporary.splice(i,1);
    }
    this.field.obstacles.length = World4Scene.pillars.length;
    for (const item of this.temporary) this.field.obstacles.push(item.obstacle);
    this.collectBodies();
    for (const obstacle of this.field.obstacles) obstacle.advance();
    super.moveWorld();
    this.queen.hunt(this.player,this.worldTime,this);
    if (this.worldTime >= this.nextShot && !this.queen.defeated) {
      const shot = new AcidShot(this.queen);
      this.field.place(shot);
      this.projectiles.push(shot);
      this.nextShot = this.worldTime + 3200 - this.queen.phase * 550;
    }
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      if (!this.projectiles[i].advance(this)) this.projectiles.splice(i,1);
    }
    if (this.field.obstacles.some(o => o.rolling && this.queen.pos.dist(o.pos) <= this.queen.r + o.r + 4)) {
      this.hitQueen(millis());
    }
    const margin = Math.min(this.queen.r, arenaWidth() / 2);
    this.queen.pos.set(constrain(this.queen.pos.x, margin, arenaWidth() - margin),
      constrain(this.queen.pos.y, Math.min(this.queen.r, arenaHeight() / 2), arenaHeight() - Math.min(this.queen.r, arenaHeight() / 2)));
    this.field.clearOverlap(this.queen);
    if (this.queen.phase > 0 && this.worldTime >= this.nextMeringue) {
      if (this.dangers.filter(actor => actor instanceof Meringue).length < this.queen.phase + 1) this.spawn("meringue");
      this.nextMeringue = this.worldTime + 7500 - this.queen.phase * 1100;
    }
    if (this.worldTime >= this.queen.nextSummon) {
      const waiting = this.pending.filter(item => item.type === "minion").length;
      if (this.dangers.length + waiting < min(this.tuning?.minions ?? 7, 3 + this.queen.phase + (this.difficulty ?? 0))) this.spawn("minion");
      this.queen.nextSummon = this.worldTime + 4200 - this.queen.phase * 750;
    }
    if (this.worldTime >= this.queen.nextPillar) {
      this.createTemporaryPillar();
      this.queen.nextPillar = this.worldTime + 5700 - this.queen.phase * 1000;
    }
  }

  createTemporaryPillar() {
    if (this.temporary.length >= (this.tuning?.columns ?? 4)) return;
    const radius = Math.min(38, min(width, height) * 0.06);
    for (let trial = 0; trial < 10; trial++) {
      const x = constrain(this.player.pos.x + random(-190, 190), radius + 18, arenaWidth() - radius - 18);
      const y = constrain(this.player.pos.y + random(-160, 160), radius + 18, arenaHeight() - radius - 18);
      if ([...this.field.actors, ...this.field.obstacles].some(actor =>
        (actor.pos.x - x) ** 2 + (actor.pos.y - y) ** 2 < (actor.r + radius + 19) ** 2)) continue;
      const obstacle = new CakeObstacle(x, y, radius, "lollipop");
      this.temporary.push({ obstacle, expires: this.worldTime + 4900 });
      this.field.obstacles.push(obstacle);
      break;
    }
  }

  hitQueen(now) {
    const queen = this.queen;
    if (queen.hit(this.worldTime)) {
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
      || this.worldTime < this.queen.hitUntil || !this.touches(this.player, this.queen, .78)) return;
    if (this.bonusShield) this.bonusShield = false;
    else this.lives--;
    this.player.ribbon.setLength(Math.floor(this.player.ribbon.length / 2));
    this.invulnerableUntil = this.elapsed + 1500;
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
    this.field.show(this.camera);
    this.queen.show(this.worldTime);
    for (const shot of this.projectiles) shot.show();
  }

  resize(sx, sy) {
    super.resize(sx, sy);
    for (const actor of [this.queen, ...this.projectiles]) actor.pos.set(actor.pos.x * sx, actor.pos.y * sy);
    this.collectBodies();
    this.field.resize(sx, sy);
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
