class SugarGame {
  constructor(scenery) {
    this.scenery = scenery;
    this.state = "title";
    this.settings = { quality: "standard", scale: 1, volume: 0.35, effectsEnabled: true };
    this.playerGrid = new SpatialHash();
    this.preyGrid = new SpatialHash();
    this.captureGrid = new SpatialHash();
    this.dangerGrid = new SpatialHash();
    this.bestScore = this.readBest();
    this.pointer = createVector();
    this.direction = createVector();
    // Une touche très brève reste prise en compte pendant 80 ms.
    this.directionBuffer = new Map();
    this.input = new Set();
    this.trail = [];
    this.renderFrame = () => this.show();
    this.stepMs = Tuning.dt * 1000;
    this.drawActors = [this.prey, this.dangers, this.pickups];
    this.ribbonSettings = {};
    this.enemyPool = new Map();
    this.captureActors = [];
    this.donutActors = [];
    this.ui = new GameInterface(this);
  }

  readBest() {
    try { return Math.max(0, Number(localStorage.getItem("sugar-quest-best")) || 0); }
    catch { return 0; }
  }

  saveBest() {
    if (this.score <= this.bestScore) return;
    this.bestScore = this.score;
    try { localStorage.setItem("sugar-quest-best", String(this.bestScore)); }
    catch { /* Le record reste disponible pour cette session. */ }
  }

  start() {
    this.bestScore = Math.max(this.bestScore, this.readBest());
    this.camera ??= new CampaignCamera();
    this.cameraNeedsSnap = true;
    this.lastScreenX = undefined;
    this.lastScreenY = undefined;
    this.accumulator = 0;
    this.tickTime = millis();
    Vehicle.moving.length = 0;
    this.level = 1;
    this.lives = 3;
    this.score = 0;
    this.party = Array.from({ length: 3 }, (_, i) => {
      const monster = new Monster(arenaWidth() * 0.48, arenaHeight() * (0.49 + (i - 1) * 0.16));
      monster.ribbon = new Ribbon(monster, 1);
      return monster;
    });
    this.takeControl(this.party[0]);
    this.beginLevel();
    this.effects?.unlock();
    this.effects?.setTheme(0);
  }

  beginLevel() {
    for (const explosion of this.explosions ?? []) explosion.release();
    this.explosions = [];
    this.popups = [];
    this.waves = [];
    this.pending = [];
    this.powers = {};
    this.prey = [];
    for (const enemy of this.dangers ?? []) this.recycleEnemy(enemy);
    this.dangers = [];
    this.pickups = [];
    this.drawActors = [this.prey, this.dangers, this.pickups];
    this.trail.length = 0;
    this.elapsed = 0;
    this.simulationTick = 0;
    this.readyUntil = millis() + 3000;
    this.dashQueuedUntil = -Infinity;
    this.worldTime = 0;
    this.eaten = 0;
    this.combo = 1;
    this.bestCombo = 1;
    this.lastBite = -Infinity;
    this.hitStopUntil = 0;
    this.slowUntil = 0;
    this.invulnerableUntil = 0;
    this.shake = 0;
    this.nextPickup = 5500;
    this.pickupIndex = floor(random(3));
    this.jitter = min(0.61, 0.30 + (this.level - 1) * 0.04);
    this.state = "play";
    this.keyboard = false;
    this.hudAt = 0;
    this.input.clear();
    for (const monster of this.party) monster.sprintStart = -Infinity;
    this.populate();
    this.ui.playing();
    this.ui.renderHud();
  }

  recycleEnemy(enemy) {
    const type = enemy.spawnType;
    if (!type) return;
    if (!this.enemyPool.has(type)) this.enemyPool.set(type, []);
    const stack = this.enemyPool.get(type);
    if (stack.length < 16) stack.push(enemy);
  }

  reuseEnemy(type, x, y, create) {
    const actor = this.enemyPool.get(type)?.pop() ?? create(x, y);
    actor.pos.set(x, y);
    actor.vel.set(0, 0);
    actor.acc.set(0, 0);
    actor.motionStep = -1;
    actor.clearSteeringDebug();
    actor.wanderAngle = random(TWO_PI);
    actor.alert = false;
    actor.phase = "wander";
    actor.phaseUntil = 0;
    actor.nextCharge = this.worldTime + 1700;
    actor.stunnedUntil = 0;
    actor.blockedSteps = 0;
    actor.escapeSide = undefined;
    actor.obstacleField = null;
    return actor;
  }

  spawn(type) {
    const side = random() < 0.5 ? -1 : 1;
    const offsetX = side * random(width * 0.14, width * 0.48);
    const x = constrain(this.player.pos.x + offsetX, arenaWidth() * 0.08, arenaWidth() * 0.92);
    const y = constrain(this.player.pos.y + random(-height * 0.42, height * 0.42), 40, arenaHeight() - 40);
    let agent;
    if (type === "wing") agent = new Donut(x, y);
    else if (type === "bounce") agent = new BouncingDonut(x, y);
    else if (type === "candy") agent = new Candy(x, y);
    else if (SugarActor.pickupKinds.includes(type)) {
      const pickupX = constrain(this.player.pos.x + random(-width * 0.32, width * 0.32), 24, arenaWidth() - 24);
      agent = new SugarActor(pickupX, this.player.pos.y - height * 0.43, type);
      this.pickups.push(agent);
    } else {
      agent = type === "acid" || type === "ghost"
        ? this.reuseEnemy(type, x, y, (sx, sy) => new SugarActor(sx, sy, type))
        : new SugarActor(x, y, type);
    }
    agent.spawnType = type;
    if (type === "acid" || type === "ghost") this.dangers.push(agent);
    else if (!SugarActor.pickupKinds.includes(type)) this.prey.push(agent);
    return agent;
  }

  active(power) {
    return (this.powers[power] ?? -Infinity) > this.elapsed;
  }

  takeControl(monster) {
    for (const ally of this.party) ally.selected = ally === monster;
    this.player = monster;
    this.trail.length = 0;
  }

  click(x, y) {
    if (this.state !== "play") return;
    const ally = this.party.find(monster => monster !== this.player && monster.contains(x, y));
    if (ally) this.takeControl(ally);
  }

  keyName(event) {
    return /^[a-z]$/i.test(event.key) ? "Key" + event.key.toUpperCase() : event.code;
  }

  keyDown(event) {
    const code = this.keyName(event);
    const direction = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "KeyQ", "KeyD", "KeyZ", "KeyS"];
    if (direction.includes(code) && this.state === "play") {
      this.input.add(code);
      if (!event.repeat) this.directionBuffer.set(code, this.elapsed + 80);
      this.keyboard = true;
      return false;
    }
    if (event.repeat) return true;
    if (code === "Escape" || code === "KeyP") {
      if (this.state === "pause") this.resume();
      else if (this.state === "play") this.pause();
      return false;
    }
    if (this.state !== "play") return true;
    if (code === "KeyF") {
      const ribbon = this.player.ribbon;
      const extraBabies = max(0, 5 - ribbon.babies.length);
      if (ribbon.formation || this.babyCount() + extraBabies <= (this.tailBudget ?? Ribbon.totalLimit)) {
        ribbon.toggleFormation();
      }
      return false;
    }
    if (code === "Space" && !event.target?.closest?.("button")) {
      this.dashQueuedUntil = this.elapsed + 150;
      return false;
    }
    return true;
  }

  keyUp(event) {
    this.input.delete(this.keyName(event));
  }

  clearInput() {
    this.input.clear();
    this.directionBuffer.clear();
    this.dashQueuedUntil = -Infinity;
  }

  pause() {
    this.readyRemaining = max(0, this.readyUntil - millis());
    this.state = "pause";
    this.clearInput();
    this.ui.pause();
  }

  resume() {
    if (this.state !== "pause") return;
    this.state = "play";
    this.readyUntil = millis() + (this.readyRemaining ?? 0);
    this.ui.playing();
  }

  update(x, y, dt, now) {
    if (this.state !== "play") return;
    this.effects?.tickTheme();
    this.ui.countdown(now < this.readyUntil ? ceil((this.readyUntil - now) / 1000) : 0);
    if (now < this.readyUntil) return;
    this.elapsed += dt;
    this.simulationTick++;
    if (this.elapsed <= this.dashQueuedUntil && this.player.trySprint(this.elapsed)) {
      this.invulnerableUntil = max(this.invulnerableUntil, this.elapsed + 230);
      this.dashQueuedUntil = -Infinity;
    }
    if (this.elapsed - this.lastBite >= (this.comboWindow ?? 1350)) this.combo = 1;
    this.updateRound();
    if (this.state !== "play") return;
    if (now >= this.hitStopUntil && (now >= this.slowUntil || this.simulationTick % 3 === 0)) {
      const frozen = this.active("freeze");
      if (!frozen) this.worldTime += min(dt, 100);
      this.updateInput(x, y);
      this.moveParty();
      if (!frozen) this.moveWorld();
      if (this.state !== "play") return;
      this.capture(now);
      if (!frozen) this.handleDangers();
      if (this.state !== "play") return;
      this.handlePickups();
      this.restock();
      this.updateEffects(dt);
    }
    this.shake *= 0.79;
    if (this.elapsed >= this.hudAt && this.state === "play") {
      this.hudAt = this.elapsed + 70;
      this.ui.renderHud();
    }
  }

  // À chaque pas : la scène fait avancer ses vagues et décide de la fin de partie.
  updateRound() {}

  frame(x, y, dt, now) {
    const camera = this.camera;
    const mouseMoved = this.lastScreenX !== undefined && (x !== this.lastScreenX || y !== this.lastScreenY);
    if (mouseMoved && !this.input.size && !this.directionBuffer.size) this.keyboard = false;
    this.lastScreenX = x;
    this.lastScreenY = y;
    if (this.cameraNeedsSnap) camera.follow(this.player, 1, dt, this.combo, true);
    this.cameraNeedsSnap = false;
    if (this.state === "play") {
      this.accumulator += min(dt, this.stepMs * 6);
      while (this.accumulator + 0.001 >= this.stepMs) {
        this.accumulator = max(0, this.accumulator - this.stepMs);
        this.tickTime += this.stepMs;
        Vehicle.beginStep();
        try {
          this.simulate(camera.worldX(x), camera.worldY(y), this.stepMs, this.tickTime);
        } finally { Vehicle.recording = false; }
      }
    } else {
      this.accumulator = 0;
      this.tickTime = now;
    }
    const alpha = this.state === "play" ? this.accumulator / this.stepMs : 1;
    camera.follow(this.player, alpha, dt, this.combo);
    Vehicle.render(alpha, this.renderFrame);
    camera.map(this, this.player);
  }

  updateInput(x, y) {
    const movement = this.input;
    this.pointer.set(x, y);
    const axis = (one, two) => Number(movement.has(one) || movement.has(two) ||
      (this.directionBuffer.get(one) ?? -Infinity) >= this.elapsed ||
      (this.directionBuffer.get(two) ?? -Infinity) >= this.elapsed);
    this.direction.set(axis("ArrowRight", "KeyD") - axis("ArrowLeft", "KeyQ"),
      axis("ArrowDown", "KeyS") - axis("ArrowUp", "KeyZ"));
    this.directionBuffer.clear();
  }

  moveParty() {
    const { scale } = this.settings;
    const practice = this.practice;
    const donuts = this.donutActors;
    donuts.length = 0;
    for (const agent of this.prey) if (agent instanceof Target) donuts.push(agent);
    this.preyGrid.rebuild(donuts);
    this.dangerGrid.rebuild(this.dangers);
    for (const monster of this.party) {
      monster.clearSteeringDebug();
      monster.setSize(scale * 0.78);
      Tuning.set(monster,monster === this.player ? "player" : "ally",this,
        monster === this.player && this.active("speed") ? 1.45 : 1);
      if (monster === this.player) {
        monster.vision = null;

        monster.slowRadius = practice?.playerSlow ?? 78;
        monster.pilot(this.pointer, this.keyboard ? this.direction : null, this.elapsed);
        this.avoidDanger(monster);
      } else {
        this.moveAlly(monster);
      }
      monster.update();
      monster.constrainEdges();
      const ribbon = this.ribbonSettings;
      ribbon.game = this;
      ribbon.slowRadius = 70;
      ribbon.tailSpacing = practice?.spacing ?? 25;
      ribbon.babySeparation = this.babySeparation;
      monster.ribbon.update(ribbon, undefined, Vehicle.debug && monster.selected);
    }
    if (this.player.isDashing(this.elapsed)) {
      this.trail.push({ x: this.player.pos.x, y: this.player.pos.y, at: this.elapsed });
    }
    while (this.trail.length && this.elapsed - this.trail[0].at > 205) this.trail.shift();
  }

  moveAlly(monster) {
    const range = this.practice?.allyRange ?? 350;
    const angle = this.practice ? radians(this.practice.allyAngle) : PI * 1.15;
    monster.pursueNearest(this.preyGrid.near(monster.pos, range), 10, range, angle, this.jitter);
  }

  avoidDanger(monster) {
    if (this.active("freeze")) return;
    for (const danger of this.dangerGrid.near(monster.pos, 76)) {
      if (monster.pos.dist(danger.pos) >= 76) continue;
      monster.applyForce(monster.flee(danger.pos).mult(0.12));
      break;
    }
  }

  moveWorld() {
    this.playerGrid.rebuild(this.party);
    const scale = this.settings.scale;
    for (const agent of this.prey) {
      if (agent instanceof Target) {
        agent.setSize(scale * 0.7);
        this.moveTarget(agent);
      } else if (agent instanceof Candy) {
        agent.r = 12 * scale;
        const magnet = this.active("magnet") && agent.pos.dist(this.player.pos) < 240 ? this.player : null;
        agent.applyBehaviors(this.playerGrid.near(agent.pos,100),100,magnet,this);
      } else {
        agent.r = agent.baseRadius * scale;
        agent.move(this);
        continue;
      }
      agent.update();
      agent.edges();
    }
    for (let i = 1; i < this.drawActors.length; i++) for (const agent of this.drawActors[i]) {
      agent.r = agent.baseRadius * scale;
      if (!this.isStunned?.(agent)) agent.move(this);
    }
  }

  moveTarget(agent) {
    if (agent instanceof Donut) {
      const detectionRadius = this.practice?.detectionRadius ?? 126;
      agent.evadeMonsters(this.playerGrid.near(agent.pos, detectionRadius),
        { detectionRadius, jitter: this.jitter, unlockSeconds: this.practice?.unlockSeconds, game: this },
        this.worldTime);
    } else {
      Tuning.set(agent, "bounce", this, this.practice?.preySpeed);
      agent.applyBehaviors();
    }
  }

  indexCaptures() {
    const agents = this.captureActors;
    agents.length = 0;
    for (const head of this.party) agents.push(head);
    for (const monster of this.party) {
      const ribbon = monster.ribbon;
      for (let i = 0; i < ribbon.activeCount; i++) agents.push(ribbon.babies[i]);
    }
    this.captureGrid.rebuild(agents);
  }

  touches(a, b, hitScale = 1) {
    const dx = a.pos.x - b.pos.x;
    const dy = a.pos.y - b.pos.y;
    return dx * dx + dy * dy < ((a.r + b.r) * hitScale) ** 2;
  }

  findBiter(agent) {
    let baby = null;
    for (const candidate of this.captureGrid.near(agent.pos, agent.r + 60)) {
      if (!this.touches(candidate, agent, 1.09)) continue;
      if (!candidate.owner) return candidate;
      baby ??= candidate;
    }
    return baby;
  }

  babyCount() {
    return this.party.reduce((count, monster) => count + monster.ribbon.babies.length, 0);
  }

  grow(ribbon, amount) {
    const before = ribbon.length;
    const freePlaces = (this.tailBudget ?? Ribbon.totalLimit) - this.babyCount();
    ribbon.setLength(min(before + amount, ribbon.babies.length + freePlaces));
    return (amount - (ribbon.length - before)) * 25;
  }

  capture(now) {
    this.indexCaptures();
    for (let i = this.prey.length - 1; i >= 0; i--) {
      const prey = this.prey[i];
      const biter = this.findBiter(prey);
      if (!biter) continue;
      const owner = biter.owner ?? biter;
      const donut = prey instanceof Target;
      if (donut) this.eaten++;
      const previousCombo = this.combo;
      let multiplier = 1;
      if (!this.playerComboOnly || owner === this.player) {
        this.combo = this.elapsed - this.lastBite < (this.comboWindow ?? 1350) ? min(4, this.combo + 1) : 1;
        this.lastBite = this.elapsed;
        this.bestCombo = max(this.bestCombo, this.combo);
        multiplier = this.combo;
      }
      const points = (donut ? (biter.owner ? 50 : 100) : prey.points) * multiplier
        + this.grow(owner.ribbon, donut ? 1 : prey.growth ?? 0);
      this.score += points;
      this.prey.splice(i, 1);
      this.pending.push({ type: prey.spawnType, at: this.elapsed + 680 });
      // Court arrêt sur image réservé aux bouchées du chef : pas de saccade quand la queue mange.
      if (biter === this.player) this.hitStopUntil = max(this.hitStopUntil, now + 50);
      if (this.practice) {
        owner.capturePoseUntil = millis() + 190;
        if (multiplier === 4 && previousCombo < 4) this.slowUntil = now + 300;
      }
      this.biteEffects(prey, points, multiplier > 1 ? "combo" : "bite");
    }
  }

  biteEffects(prey, points, sound = this.combo > 1 ? "combo" : "bite") {
    const low = this.settings.quality === "low" || adaptiveQuality;
    if (this.explosions.length < 12) {
      this.explosions.push(new Explosion(prey.pos.x, prey.pos.y,
        { particles: low ? 6 : 13, boom: false, flash: 0 }));
    }
    this.popups.push(new FloatingPoints({ pos: prey.pos, points }));
    if (prey instanceof Candy && this.waves.length < 4) this.waves.push(new LightWave(prey));
    this.effects?.play(sound, this.combo);
  }

  handleDangers() {
    if (this.elapsed < this.invulnerableUntil) return;
    for (let i = this.dangers.length - 1; i >= 0; i--) {
      const hazard = this.dangers[i];
      if (!this.touches(this.player, hazard, .78)) continue;
      const ribbon = this.player.ribbon;
      if (hazard.kind === "ghost") {
        if (hazard.phase !== "charge") continue;
        ribbon.setLength(max(0, ribbon.length - 3));
        hazard.cooldown(this.worldTime);
      } else {
        this.lives--;
        ribbon.setLength(floor(ribbon.length / 2));
        this.dangers.splice(i, 1);
        this.recycleEnemy(hazard);
        this.pending.push({ type: hazard.spawnType ?? "acid", at: this.elapsed + 2100 });
      }
      this.invulnerableUntil = this.elapsed + 1500;
      this.shake = 7;
      this.effects?.play("explosion");
      if (!this.lives) this.finish(false);
      break;
    }
  }

  handlePickups() {
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pickup = this.pickups[i];
      if (this.touches(this.player, pickup, 1.09)) {
        this.powers[pickup.kind] = this.elapsed + (pickup.kind === "freeze" ? 3000 : 5500);
        this.effects?.play("power");
        this.pickups.splice(i, 1);
      } else if (pickup.pos.y > arenaHeight() + pickup.r) this.pickups.splice(i, 1);
    }
  }

  restock() {
    for (let i = this.pending.length - 1; i >= 0; i--) {
      if (this.pending[i].at > this.elapsed) continue;
      this.spawn(this.pending[i].type);
      this.pending.splice(i, 1);
    }
    if (this.elapsed >= this.nextPickup) {
      const types = SugarActor.pickupKinds;
      this.spawn(types[this.pickupIndex++ % types.length]);
      this.nextPickup = this.elapsed + 6800;
    }
  }

  updateEffects(dt) {
    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const explosion = this.explosions[i];
      explosion.update();
      if (explosion.isDone()) this.explosions.splice(i,1);
    }
    for (const popup of this.popups) {
      popup.applyBehaviors();
      popup.update(dt);
    }
    this.removeExpired(this.popups);
    for (const wave of this.waves) wave.update(dt);
    this.removeExpired(this.waves);
  }

  removeExpired(effects) {
    for (let i = effects.length - 1; i >= 0; i--) {
      if (effects[i].age >= effects[i].duration) effects.splice(i, 1);
    }
  }


  finish(passed) {
    this.state = passed ? "victory" : "over";
    this.clearInput();
    if (passed) this.score += max(0, floor((this.timeLimit - this.elapsed) / 100));
    this.saveBest();
    this.ui.renderHud();
    this.ui.result(passed, this.resultStars(passed));
  }

  show() {
    const quality = this.settings.quality;
    const skyInterval = quality === "high" ? 80 : 180;
    this.scenery.show(this.waves, skyInterval, quality !== "low", this.skyMood?.() ?? 0);
    this.camera.begin(this.shake);
    this.showTerrain?.();
    noStroke();
    for (const point of this.trail) {
      fill(165, 91, 255, 105 * (1 - (this.elapsed - point.at) / 205));
      circle(point.x, point.y, this.player.r * 1.75);
      if (this.practice) {
        const size = 4 + (point.at % 7);
        fill(255, 246, 207, 190 * (1 - (this.elapsed - point.at) / 205));
        quad(point.x, point.y - size, point.x + size / 2, point.y,
          point.x, point.y + size, point.x - size / 2, point.y);
      }
    }
    for (const group of this.drawActors) for (const actor of group) {
      if (!this.camera.visible(actor)) continue;
      actor.show(this.elapsed);
      this.showEnemyState?.(actor);
    }
    for (const monster of this.party) monster.ribbon.show(Vehicle.debug && monster === this.player);
    for (const monster of this.party) {
      if (this.blinkingPlayer?.(monster)) {
        push();
        drawingContext.globalAlpha = 0.3;
        monster.show();
        pop();
      } else monster.show();
    }
    for (const effect of this.explosions) effect.show();
    for (const popup of this.popups) popup.show();
    for (const wave of this.waves) wave.show();
    pop();
    if (this.shake > 0.7 && quality !== "low") {
      push();
      noStroke();
      fill(255, 111, 177, this.shake * 3);
      rect(0, 0, width, height);
      pop();
    }
  }

  resize(scaleX, scaleY) {
    const movable = [this.party, this.prey, this.dangers, this.pickups, this.waves, this.popups].flat();
    for (const actor of movable) {
      actor.pos.set(actor.pos.x * scaleX, actor.pos.y * scaleY);
    }
    this.party.forEach(monster => monster.ribbon.resize(scaleX, scaleY));
    this.trail.length = 0;
  }
}
