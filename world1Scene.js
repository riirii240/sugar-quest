/**
 * Jeu 2 : les Collines du Serpent. Un seul niveau de trois à quatre minutes.
 *
 * Cinq vagues de difficulté croissante (36 s chacune), puis un boss. Le niveau est gagné quand le Baron
 * Réglisse est vaincu. Il est perdu sans vie ou après quatre minutes.
 *
 * TP d'origine : 1-Seek, 2-PursueEvade, 3-Arrival, 4-Wander, 6-ObstacleAvoidance, 7-Boids.
 */
class World1Scene extends SugarGame {
  static enemyTypes = ["acid", "ghost", "licorice", "gelatin", "swarm"];
  static roster = ["wing", "bounce", "candy", "butterfly", ...World1Scene.enemyTypes];

  static waveMs = 36000;
  static limitMs = 240000;
  static starRings = 35;

  // Effectifs de chaque vague. Les cases absentes valent zéro.
  static waveRosters = [
    { wing: 7, bounce: 3, candy: 6, butterfly: 1, acid: 1 },
    { wing: 8, bounce: 4, candy: 6, butterfly: 1, acid: 2, licorice: 1 },
    { wing: 8, bounce: 4, candy: 7, butterfly: 2, acid: 2, licorice: 1, gelatin: 2 },
    { wing: 9, bounce: 5, candy: 7, butterfly: 2, acid: 3, licorice: 2, gelatin: 2, ghost: 1 },
    { wing: 9, bounce: 5, candy: 8, butterfly: 2, acid: 4, licorice: 2, gelatin: 3, ghost: 2, swarm: 6 }
  ];

  // Pendant le boss : beaucoup de proies et un seul bonbon acide.
  static bossRoster = { wing: 8, bounce: 4, candy: 8, butterfly: 2, acid: 1 };

  constructor(scenery, exitToTitle) {
    super(scenery);
    this.exitToTitle = exitToTitle;
    this.timeLimit = World1Scene.limitMs;
    this.difficulty = 0;
    this.comboWindow = 2000;
    this.playerComboOnly = true;
    this.babySeparation = 0.24;
    this.tailBudget = 56;
    this.swarmGrid = new SpatialHash(62);
    this.changedRoster = new Set();
    this.practice = { ...PrairieSettings.defaults(), pauseSettings: false };
    this.ui.enablePrairieHud();
    this.tutorial = new PrairieTutorial(this.ui.hud);
    this.practicePanel = new PrairieSettings(this);
  }

  enter() {
    this.ui.root.elt.hidden = false;
    this.restart();
    this.practicePanel.show();
  }

  // Nouvelle partie complète, sans point de reprise.
  restart() {
    this.checkpoint = null;
    this.start();
  }

  start() {
    this.boss = null;
    this.waveIndex = 0;
    super.start();
    this.tutorial.reset();
  }

  leave() {
    this.clearInput();
    this.tutorial.hide();
    this.practicePanel.hide();
    this.ui.root.elt.hidden = true;
    this.explosions?.forEach(explosion => explosion.release());
    this.explosions = [];
  }

  // --- Vagues, boss et fin de partie ---

  get bossTime() {
    return World1Scene.waveMs * World1Scene.waveRosters.length;
  }

  updateRound() {
    if (this.boss?.defeated) {
      this.finish(true);
    } else if (this.elapsed >= this.timeLimit) {
      this.finish(false);
    } else if (this.elapsed >= this.bossTime) {
      if (!this.boss) this.startBoss();
    } else {
      const index = floor(this.elapsed / World1Scene.waveMs);
      if (index !== this.waveIndex) this.startWave(index);
    }
  }

  startWave(index) {
    this.waveIndex = index;
    this.applyRoster();
    this.saveCheckpoint();
    this.ui.announce("Vague " + (index + 1) + " / " + World1Scene.waveRosters.length);
    this.effects?.play("alert");
  }

  startBoss() {
    this.waveIndex = World1Scene.waveRosters.length;
    const side = this.player.pos.x < arenaWidth() / 2 ? 1 : -1;
    this.boss = new PrairieBoss(this.player.pos.x + side * width * 0.42, this.player.pos.y);
    this.field.place(this.boss);
    this.applyRoster();
    this.saveCheckpoint();
    this.ui.announce("Le Baron Réglisse arrive !");
    this.effects?.play("alert");
  }

  saveCheckpoint() {
    this.checkpoint = {
      at: this.elapsed,
      eaten: this.eaten,
      score: this.score,
      rings: this.player.ribbon.length
    };
  }

  checkpointLabel() {
    if (this.checkpoint.at >= this.bossTime) return "Reprendre au boss";
    return "Reprendre à la vague " + (floor(this.checkpoint.at / World1Scene.waveMs) + 1);
  }

  restartCheckpoint() {
    const saved = this.checkpoint;
    this.start();
    this.checkpoint = saved;
    this.elapsed = saved.at;
    this.eaten = saved.eaten;
    this.score = saved.score;
    this.nextPickup = saved.at + 5500;
    this.player.ribbon.setLength(saved.rings);
    this.ui.renderHud();
  }

  objectiveText() {
    const rings = this.player.ribbon.length + " anneaux";
    if (this.boss) return "Boss · " + rings;
    const wave = min(floor(this.elapsed / World1Scene.waveMs) + 1, World1Scene.waveRosters.length);
    return "Vague " + wave + " / " + World1Scene.waveRosters.length + " · " + rings;
  }

  roundProgress() {
    return min(1, this.elapsed / this.bossTime);
  }

  resultText(passed) {
    if (passed) return "Le Baron Réglisse est vaincu. Les Collines sont sauvées.";
    return this.lives ? "Les quatre minutes sont écoulées." : "Tu n’as plus de vie.";
  }

  // Une étoile pour la victoire, une sans perdre de vie, une pour 35 anneaux.
  resultStars(passed) {
    if (!passed) return 0;
    return 1 + Number(this.lives === 3) + Number(this.player.ribbon.length >= World1Scene.starRings);
  }

  // --- Simulation ---

  simulate(x, y, dt, now) {
    if (!this.practicePanel.open || !this.practice.pauseSettings) {
      const pointer = this.practicePanel.pointerInside ? this.practicePanel.lastPointer : null;
      this.update(pointer?.x ?? x, pointer?.y ?? y, dt, now);
      this.tutorial.update(this);
    }
  }

  populate() {
    this.field = null;
    this.readRoster();
    this.resizePracticeAllies();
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
    if (!this.secret || !this.touches(this.player, this.secret, 1.12)) return;
    this.score += this.secret.points + this.grow(this.player.ribbon, this.secret.growth);
    this.biteEffects(this.secret, this.secret.points, "power");
    this.secret = null;
    this.ui.announce("Cachette sucrée · +350");
  }

  // Effectifs de la vague en cours, sauf ceux que le joueur a fixés dans les réglages.
  readRoster() {
    const roster = World1Scene.waveRosters[this.waveIndex] ?? World1Scene.bossRoster;
    const extraEnemies = this.difficulty;
    for (const type of World1Scene.roster) {
      if (this.changedRoster.has(type)) continue;
      const count = roster[type] ?? 0;
      const varies = type === "acid" || type === "licorice";
      this.practice[type] = varies && count ? max(1, count + extraEnemies) : count;
    }
    if (!this.changedRoster.has("obstacles")) this.practice.obstacleCount = 7 + extraEnemies;
  }

  applyRoster() {
    this.readRoster();
    for (const type of World1Scene.roster) this.resizePracticeRoster(type);
    this.practicePanel.sync();
  }

  resizePracticeAllies() {
    const wanted = this.practice.allies + 1;
    while (this.party.length > wanted) {
      const lastAlly = this.party.findLastIndex(monster => monster !== this.player);
      this.party.splice(lastAlly, 1);
    }
    while (this.party.length < wanted) {
      const x = random(arenaWidth() * 0.2, arenaWidth() * 0.8);
      const y = random(arenaHeight() * 0.27, arenaHeight() * 0.74);
      const head = new Monster(x, y);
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
    const wanted = this.practice[type];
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
    let actor;
    if (["licorice", "gelatin", "swarm"].includes(type)) {
      const side = random() < 0.5 ? -1 : 1;
      const hunterX = constrain(this.player.pos.x + side * width * 0.78, arenaWidth() * 0.12, arenaWidth() * 0.88);
      const x = type === "swarm" ? arenaWidth() * random(0.72, 0.83) : hunterX;
      const y = type === "swarm" ? arenaHeight() * random(0.38, 0.55) : arenaHeight() * random(0.28, 0.72);
      actor = this.reuseEnemy(type, x, y, (sx, sy) => new PrairieEnemy(sx, sy, type));
      this.dangers.push(actor);
    } else {
      actor = super.spawn(type);
    }
    actor.prairieEnemy = World1Scene.enemyTypes.includes(type);
    actor.wanderSettings = this.practice;
    if (actor.prairieEnemy) this.keepAwayFromPlayer(actor);
    this.field?.place(actor);
    if (actor.anchor) actor.anchor.set(actor.pos);
    return actor;
  }

  // Un ennemi n'apparaît jamais au contact du joueur.
  keepAwayFromPlayer(actor) {
    const offset = p5.Vector.sub(actor.pos, this.player.pos);
    const safeDistance = 320;
    if (offset.mag() >= safeDistance) return;
    if (offset.mag() < 1) offset.set(1, 0);
    offset.setMag(safeDistance);
    if (this.player.pos.x + offset.x < 40 || this.player.pos.x + offset.x > arenaWidth() - 40) offset.x *= -1;
    if (this.player.pos.y + offset.y < 40 || this.player.pos.y + offset.y > arenaHeight() - 40) offset.y *= -1;
    actor.pos.set(this.player.pos.x + offset.x, this.player.pos.y + offset.y);
  }

  setDifficulty(value) {
    this.difficulty = value;
    this.practicePanel.write("difficulty", String(value));
    if (!this.field) return;
    this.applyRoster();
    this.rebuildPracticeObstacles();
  }

  readPracticeSetting(key) {
    if (key === "debug") return Vehicle.debug;
    if (key === "difficulty") return String(this.difficulty);
    if (key === "scale" || key === "quality") return this.settings[key];
    return Tuning.read(key,this.practice[key]);
  }

  changePracticeSetting(key, value) {
    if (key === "debug") Vehicle.debug = value;
    else if (key === "difficulty") this.setDifficulty(Number(value));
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
    this.resizePracticeAllies();
    this.applyRoster();
    this.changePracticeSetting("debug", false);
    this.changePracticeSetting("scale", 1);
    this.changePracticeSetting("quality", "standard");
    this.rebuildPracticeObstacles();
    this.practicePanel.sync();
  }

  // Tab ouvre ou ferme les réglages pendant le jeu. Dans les menus, Tab garde son rôle de navigation.
  keyDown(event) {
    if (event.key === "Tab" && this.state === "play") {
      if (!event.repeat) this.practicePanel.toggle();
      return false;
    }
    return super.keyDown(event);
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
    this.field.time = this.elapsed;
    this.field.actors = this.practiceBodies();
    this.swarmActors ??= [];
    this.swarmActors.length = 0;
    for (const actor of this.dangers) if (actor.kind === "swarm") this.swarmActors.push(actor);
    this.swarmGrid.rebuild(this.swarmActors);
    for (const obstacle of this.field.obstacles) obstacle.advance();
    this.boss?.move(this);
    super.moveWorld();
  }

  isStunned(agent) {
    return Boolean(agent.prairieEnemy && (agent.stunnedUntil ?? 0) > this.elapsed);
  }

  handleDangers() {
    this.handleBoss();
    if (this.elapsed < this.invulnerableUntil) return;
    const index = this.dangers.findIndex(enemy => !this.isStunned(enemy) && this.touches(this.player, enemy, .78));
    const selfBite = !this.player.ribbon.formation && this.player.ribbon.babies.slice(8).some(baby =>
      baby.pos.dist(this.player.pos) < this.player.r * 0.65);
    if (index < 0 && !selfBite) return;
    if (index < 0) {
      // Se mordre la queue coûte la moitié des anneaux, mais pas de vie.
      this.cutTail();
      return;
    }
    const [enemy] = this.dangers.splice(index, 1);
    this.recycleEnemy(enemy);
    this.pending.push({ type: enemy.spawnType, at: this.elapsed + 2100 });
    this.hurtPlayer();
  }

  hurtPlayer() {
    this.lives--;
    this.cutTail();
    if (!this.lives) this.finish(false);
  }

  cutTail() {
    this.player.ribbon.setLength(floor(this.player.ribbon.length / 2));
    this.invulnerableUntil = this.elapsed + 1500;
    this.shake = 7;
    this.ui.flashDamage();
    this.effects?.play("explosion");
  }

  // Un dash blesse le Baron. Sans dash, c'est lui qui blesse, sauf quand il est étourdi.
  handleBoss() {
    const { boss } = this;
    if (!boss || !this.touches(this.player, boss, 0.9)) return;
    if (this.player.isDashing(this.elapsed)) {
      if (!boss.hit(this.elapsed, this.player)) return;
      this.invulnerableUntil = max(this.invulnerableUntil, this.elapsed + 1200);
      this.score += 500;
      this.biteEffects(boss, 500, "power");
    } else if (!boss.isStunned(this.elapsed) && this.elapsed >= this.invulnerableUntil) {
      this.hurtPlayer();
    }
  }

  blinkingPlayer(monster) {
    const isBlinking = monster === this.player && this.elapsed < this.invulnerableUntil;
    return isBlinking && floor(this.elapsed / 105) % 2 === 0;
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

  skyMood() {
    return 4;
  }

  showTerrain() {
    this.field?.show(this.camera);
    this.secret?.show(this.elapsed);
    this.boss?.show(this.elapsed);
  }

  resize(scaleX, scaleY) {
    super.resize(scaleX, scaleY);
    for (const actor of [this.secret, this.boss]) {
      if (actor) actor.pos.set(actor.pos.x * scaleX, actor.pos.y * scaleY);
    }
    for (const enemy of this.dangers) {
      if (enemy.anchor) enemy.anchor.set(enemy.anchor.x * scaleX, enemy.anchor.y * scaleY);
    }
    this.rebuildPracticeObstacles();
  }
}
