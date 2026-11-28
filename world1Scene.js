class World1Scene extends SugarGame {
  constructor(scenery, progress, exitToMap) {
    super(scenery);
    this.progress = progress;
    this.exitToMap = exitToMap;
    this.finishOnQuota = true;
    this.ui.enablePrairieHud();
    if (new.target === World1Scene) {
      this.comboWindow = 2000;
      this.playerComboOnly = true;
      this.babySeparation = 0.24;
      this.tutorial = new PrairieTutorial(progress, this.ui.hud);
      this.tailBudget = 56;
      this.practice = { ...PrairieSettings.defaults(), pauseSettings: false };
      this.changedRoster = new Set();
      this.swarmGrid = new SpatialHash(62);
      this.practicePanel = new PrairieSettings(this);
    }
  }

  roundGoal() { return 20; }

  checkpointData() { return this.player.ribbon.length; }
  restoreCheckpoint(length) { this.player.ribbon.setLength(length); }

  canFinishRound() {
    return this.eaten >= this.goal && this.player.ribbon.length >= 35;
  }

  checkpointProgress() {
    return min(this.eaten / this.goal, this.player.ribbon.length / 35);
  }

  objectiveText() {
    return this.eaten + " / 20 donuts · " + this.player.ribbon.length + " / 35 anneaux";
  }

  enter() {
    this.ui.root.elt.hidden = false;
    this.start();
    this.practicePanel?.show();
  }

  start() {
    super.start();
    this.tutorial?.reset();
    if (this.progress.champion) {
      this.player.championInRibbon = true;
      this.player.ribbon.setLength(this.player.ribbon.length + 1);
      if (this.player.ribbon.babies.length) this.player.ribbon.babies[0].champion = true;
    }
  }

  leave() {
    this.clearInput();
    this.tutorial?.hide();
    this.practicePanel?.hide();
    this.ui.root.elt.hidden = true;
    this.explosions?.forEach(explosion => explosion.release());
    this.explosions = [];
  }

  simulate(x, y, dt, now) {
    if (!this.practicePanel?.open || !this.practice.pauseSettings) {
      if (this.sPressedAt !== undefined && now - this.sPressedAt >= 160) {
        this.input.add("KeyS");
        this.keyboard = true;
      }
      const pointer = this.practicePanel?.pointerInside ? this.practicePanel.lastPointer : null;
      this.update(pointer?.x ?? x, pointer?.y ?? y, dt, now);
      this.tutorial?.update(this);
    }
  }

  static enemyTypes = ["acid", "ghost", "licorice", "gelatin", "swarm"];
  static roster = ["wing", "bounce", "candy", "butterfly", ...World1Scene.enemyTypes];

  populate() {
    if (!this.practice) {
      super.populate();
      return;
    }
    this.field = null;
    this.applyLevelRoster();
    this.resizePracticeAllies();
    this.waveTimes = [30000, 70000, 120000];
    this.waveAt = this.waveTimes[0];
    this.wave = 0;
    this.practiceStarts = this.party.map(head => ({ x: head.pos.x / arenaWidth(), y: head.pos.y / arenaHeight() }));
    this.field = new PrairieObstacleField(this.practice);
    this.rebuildPracticeObstacles();
    for (const key of World1Scene.roster) this.resizePracticeRoster(key);
    this.practicePanel.sync();
    this.secret = new Candy(arenaWidth() * .77, arenaHeight() * .29);
    this.secret.points = 350;
    this.secret.growth = 3;
    this.field.place(this.secret);
  }

  capture(now) {
    super.capture(now);
    if (!this.practice || !this.secret || !this.touches(this.player, this.secret, 1.12)) return;
    this.score += this.secret.points + this.grow(this.player.ribbon, this.secret.growth);
    this.biteEffects(this.secret, this.secret.points, "power");
    this.secret = null;
    this.ui.announce("Cachette sucrée · +350");
  }

  applyLevelRoster() {
    const extra = this.difficulty ?? 0;
    if (!this.changedRoster.has("obstacles")) this.practice.obstacleCount = 7 + extra;
    const defaults = {
      wing: min(12, 5 + this.level), bounce: min(7, 2 + this.level),
      candy: min(9, 4 + this.level), butterfly: min(3, 1 + floor(this.level / 3)),
      acid: min(7, 1 + this.level + extra), ghost: this.level >= 7 ? 2 : Number(this.level >= 3),
      licorice: min(4, 1 + floor(this.level / 2)), gelatin: min(5, 1 + floor(this.level / 3)),
      swarm: this.level >= 4 ? min(12, 4 + (this.level - 4) * 2) : 0
    };
    for (const [key, count] of Object.entries(defaults)) {
      if (!this.changedRoster.has(key)) this.practice[key] = count;
    }
  }

  resizePracticeAllies() {
    const wanted = this.practice.allies + 1;
    while (this.party.length > wanted) {
      const lastAlly = this.party.findLastIndex(monster => monster !== this.player);
      this.party.splice(lastAlly, 1);
    }
    while (this.party.length < wanted) {
      const head = new Monster(random(arenaWidth() * 0.2, arenaWidth() * 0.8), random(arenaHeight() * 0.27, arenaHeight() * 0.74));
      this.field?.place(head);
      head.ribbon = new Ribbon(head, min(1, Ribbon.totalLimit - this.babyCount()));
      this.party.push(head);
    }
    this.refreshPracticeParty();
  }

  takeControl(monster) {
    super.takeControl(monster);
    if (this.practice) {
      for (const head of this.party) {
        head.serpentStyle = head === monster;
        // La longueur gagnée suit le joueur lors d'un changement de chef.
        if (head !== monster && head.ribbon.length > monster.ribbon.length) {
          const length = head.ribbon.length;
          head.ribbon.setLength(monster.ribbon.length);
          monster.ribbon.lengthLimit = this.practice.tailLimit;
          monster.ribbon.setLength(length);
        }
      }
      this.refreshPracticeParty();
    }
  }

  refreshPracticeParty() {
    for (const monster of this.party) {
      monster.wanderSettings = this.practice;
      monster.prairieStyle = true;
      monster.serpentStyle = monster === this.player;
      monster.ribbon.babies.forEach((baby, index) => { baby.expression = index % 3; });
      monster.ribbon.lengthLimit = monster === this.player ? this.practice.tailLimit : min(3, this.practice.tailLimit);
      if (monster.ribbon.length > this.practice.tailLimit) monster.ribbon.setLength(this.practice.tailLimit);
    }
  }

  resizePracticeRoster(type) {
    const group = World1Scene.enemyTypes.includes(type) ? this.dangers : this.prey;
    const locked = (type === "ghost" && this.level < 3) || (type === "swarm" && this.level < 4);
    const wanted = locked ? 0 : this.practice[type];
    const pending = item => item.type === type;
    const present = actor => actor.spawnType === type;
    let count = group.filter(present).length + this.pending.filter(pending).length;
    while (count > wanted) {
      const index = this.pending.findLastIndex(pending);
      if (index >= 0) this.pending.splice(index, 1);
      else {
        const [actor] = group.splice(group.findLastIndex(present), 1);
        if (group === this.dangers) this.recycleEnemy(actor);
      }
      count--;
    }
    for (; count < wanted; count++) this.spawn(type);
  }

  spawn(type) {
    if (!this.practice) return super.spawn(type);
    let actor;
    if (["licorice", "gelatin", "swarm"].includes(type)) {
      const x = type === "swarm" ? arenaWidth() * random(0.72, 0.83)
        : constrain(this.player.pos.x + (random() < 0.5 ? -1 : 1) * arenaWidth() * 0.26, arenaWidth() * 0.12, arenaWidth() * 0.88);
      const y = type === "swarm" ? arenaHeight() * random(0.38, 0.55) : arenaHeight() * random(0.28, 0.72);
      actor = this.reuseEnemy(type, x, y, (sx, sy) => new PrairieEnemy(sx, sy, type));
      this.dangers.push(actor);
    } else {
      actor = super.spawn(type);
    }
    actor.prairieEnemy = World1Scene.enemyTypes.includes(type);
    actor.wanderSettings = this.practice;
    this.field?.place(actor);
    if (actor.anchor) actor.anchor.set(actor.pos);
    return actor;
  }

  readPracticeSetting(key) {
    if (key === "debug") return Vehicle.debug;
    if (key === "difficulty") return String(this.readDifficulty?.() ?? 0);
    if (key === "scale" || key === "quality") return this.settings[key];
    return Tuning.read(key,this.practice[key]);
  }

  changePracticeSetting(key, value) {
    if (key === "debug") Vehicle.debug = value;
    else if (key === "difficulty") {
      this.setDifficulty?.(Number(value));
      this.applyLevelRoster();
      for (const type of World1Scene.roster) this.resizePracticeRoster(type);
      this.rebuildPracticeObstacles();
      this.practicePanel.sync();
    }
    else if (key === "scale" || key === "quality") {
      this.settings[key] = value;
      if (key === "quality") applyRenderQuality();
      if (key === "scale") this.applyPracticeScale();
    } else {
      this.practice[key] = value;
      Tuning.write(key,value);
      if (World1Scene.roster.includes(key)) {
        this.changedRoster.add(key);
        this.resizePracticeRoster(key);
      }
      if (key === "allies") this.resizePracticeAllies();
      if (key === "tailLimit") this.refreshPracticeParty();
      if (key === "obstacleCount") this.changedRoster.add("obstacles");
      if (["obstacleCount", "obstacleScale", "mobileObstacles"].includes(key)) this.rebuildPracticeObstacles();
    }
    this.practicePanel.write(key, value);
  }

  applyPracticeScale() {
    const scale = this.settings.scale;
    for (const head of this.party) head.setSize(scale * 0.78);
    for (const actor of [...this.prey, ...this.dangers, ...this.pickups]) {
      if (actor instanceof Target) actor.setSize(scale * 0.7);
      else actor.r = (actor.baseRadius ?? 12) * scale;
    }
  }

  resetPracticeSettings() {
    Object.assign(this.practice, PrairieSettings.defaults(), { pauseSettings: false });
    for (const key of ["playerSpeed","playerForce","allySpeed"]) {
      const [profile,option] = Tuning.shared[key];
      delete Tuning.overrides[profile]?.[option];
    }
    this.changedRoster.clear();
    this.applyLevelRoster();
    this.resizePracticeAllies();
    for (const key of World1Scene.roster) this.resizePracticeRoster(key);
    this.changePracticeSetting("debug", false);
    this.changePracticeSetting("scale", 1);
    this.changePracticeSetting("quality", "standard");
    this.rebuildPracticeObstacles();
    this.practicePanel.sync();
  }

  keyDown(event) {
    if (this.practicePanel && this.keyName(event) === "KeyS" && this.state === "play"
      && !event.target?.closest?.("input, select, textarea")) {
      if (!event.repeat) {
        if (this.practicePanel.open) this.practicePanel.toggle(false);
        else {
          this.sPressedAt = millis();
          if (this.input.size) this.input.add("KeyS");
        }
      }
      return false;
    }
    const result = super.keyDown(event);
    if (this.practicePanel && this.keyName(event) === "KeyD") this.practicePanel.write("debug", Vehicle.debug);
    return result;
  }

  keyUp(event) {
    if (this.practicePanel && this.keyName(event) === "KeyS" && this.sPressedAt !== undefined) {
      const tap = millis() - this.sPressedAt < 160 && !this.input.has("KeyS");
      this.sPressedAt = undefined;
      if (tap && this.state === "play") this.practicePanel.toggle();
    }
    super.keyUp(event);
    if (this.practicePanel && this.keyName(event) === "KeyD") this.practicePanel.write("debug", Vehicle.debug);
  }

  clearInput() {
    super.clearInput();
    this.sPressedAt = undefined;
  }

  practiceBodies() {
    this.practiceActors ??= [];
    const actors = this.practiceActors;
    actors.length = 0;
    actors.push(...this.party,...this.prey,...this.dangers,...this.pickups);
    for (const head of this.party) {
      for (let i = 0; i < head.ribbon.activeCount; i++) actors.push(head.ribbon.babies[i]);
    }
    return actors;
  }

  rebuildPracticeObstacles() {
    if (!this.field) return;
    this.field.rebuild(this.practiceBodies(), this.practiceStarts);
  }

  moveWorld() {
    if (this.practice && this.field) {
      this.field.time = this.elapsed;
      this.field.actors = this.practiceBodies();
      this.swarmActors ??= [];
      this.swarmActors.length = 0;
      for (const actor of this.dangers) if (actor.kind === "swarm") this.swarmActors.push(actor);
      this.swarmGrid.rebuild(this.swarmActors);
      for (const obstacle of this.field.obstacles) obstacle.advance();
      if (this.elapsed >= this.waveAt && this.wave < 3) {
        this.wave++;
        this.waveAt = this.waveTimes[this.wave] ?? Infinity;
        this.spawn(this.wave % 2 ? "licorice" : "acid");
        if ((this.difficulty ?? 0) > 0) {
          this.spawn("acid");
          if (this.wave === 3) this.spawn("ghost");
        }
        this.ui.announce("Vague " + (this.wave + 1));
      }
    }
    super.moveWorld();
  }

  isStunned(agent) {
    return Boolean(this.practice && agent.prairieEnemy && (agent.stunnedUntil ?? 0) > this.elapsed);
  }

  handleDangers() {
    if (!this.practice) {
      super.handleDangers();
      return;
    }
    if (this.elapsed < this.invulnerableUntil) return;
    const index = this.dangers.findIndex(enemy => !this.isStunned(enemy) && this.touches(this.player, enemy, .78));
    const selfBite = !this.player.ribbon.formation && this.player.ribbon.babies.slice(8).some(baby =>
      baby.pos.dist(this.player.pos) < this.player.r * 0.65);
    if (index < 0 && !selfBite) return;
    const enemy = this.dangers[index];
    if (this.bonusShield) this.bonusShield = false;
    else this.lives--;
    this.player.ribbon.setLength(floor(this.player.ribbon.length / 2));
    if (enemy) {
      this.dangers.splice(index, 1);
      this.recycleEnemy(enemy);
      this.pending.push({ type: enemy.spawnType, at: this.elapsed + 2100 });
    }
    this.invulnerableUntil = this.elapsed + 1500;
    this.shake = 7;
    this.ui.flashDamage();
    this.effects?.play("explosion");
    if (!this.lives) this.finish(false);
  }

  blinkingPlayer(monster) {
    return Boolean(this.practice && monster === this.player && this.elapsed < this.invulnerableUntil
      && floor(this.elapsed / 105) % 2 === 0);
  }

  showEnemyState(enemy) {
    if (!this.isStunned(enemy)) return;
    push();
    noFill();
    stroke("#ffdb6a");
    strokeWeight(3);
    ellipse(enemy.pos.x, enemy.pos.y - enemy.r, enemy.r * 2, 9);
    noStroke();
    fill("#fff5a5");
    const cx = enemy.pos.x + cos(this.elapsed * 0.012) * enemy.r;
    circle(cx, enemy.pos.y - enemy.r - 7, 6);
    pop();
  }

  skyMood() { return this.practice ? 4 : 0; }

  showTerrain() {
    if (this.practice) {
      this.field?.show(this.camera);
      this.secret?.show(this.elapsed);
    }
  }

  resize(scaleX, scaleY) {
    super.resize(scaleX, scaleY);
    if (this.practice) {
      if (this.secret) this.secret.pos.set(this.secret.pos.x * scaleX, this.secret.pos.y * scaleY);
      for (const enemy of this.dangers) if (enemy.anchor) enemy.anchor.set(enemy.anchor.x * scaleX, enemy.anchor.y * scaleY);
      this.rebuildPracticeObstacles();
    }
  }

  nextLevel() {
    if (this.state === "victory") this.advance?.();
  }

  onVictory(stars) {
    this.progress.completePrairie(stars, this.score);
  }
}
