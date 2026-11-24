class ChaseScene {
  constructor(mode, settings, rules = CHASE_MODES[mode]) {
    this.rules = rules;
    this.settings = settings;
    this.banner = createDiv(this.rules.description).addClass("chase-banner");
    this.hud = createDiv().addClass("chase-hud");
    this.hud.elt.hidden = !this.rules.game;
    this.message = createDiv().addClass("chase-message");
    this.message.attribute("role", "status");
    this.restart();
  }

  restart() {
    this.elapsed = 0;
    this.score = 0;
    this.paused = false;
    this.finished = false;
    this.shake = 0;
    this.explosions = [];
    this.monsters = [];
    this.donuts = [];
    this.bouncing = [];
    this.syncCounts("chaseMonsterCount", this.count("chaseMonsterCount", "monsters"));
    this.syncCounts("donutCount", this.count("donutCount", "donuts"));
    this.syncCounts("bouncingCount", this.count("bouncingCount", "bouncing"));
    if (this.rules.game) this.selectOnly(this.monsters[0]);
    this.message.elt.hidden = true;
    this.updateHud();
  }

  count(name, defaultName) {
    return this.rules.game ? this.settings[name] : this.rules[defaultName];
  }

  syncCounts(name, count, previous) {
    // En partie, changer un curseur ajoute ou retire sa différence sans ressusciter les prises.
    const groups = {
      chaseMonsterCount: [this.monsters, Monster],
      donutCount: [this.donuts, Donut],
      bouncingCount: [this.bouncing, BouncingDonut]
    };
    const group = groups[name];
    if (!group || this.finished) return;
    const [agents, Agent] = group;
    const next = name === "chaseMonsterCount" || previous === undefined || !this.rules.game
      ? count : max(0, agents.length + count - previous);
    while (agents.length < next) {
      const agent = new Agent(random(width * 0.12, width * 0.88), random(height * 0.25, height * 0.79));
      if (Agent === Monster) agent.heading = random(TWO_PI);
      agents.push(agent);
    }
    agents.length = next;
    if (name === "chaseMonsterCount" && this.rules.game && !agents.some(agent => agent.selected)) {
      this.selectOnly(agents[0]);
    }
  }

  step(pointer) {
    if (!this.paused) {
      if (!this.finished) {
        this.elapsed += deltaTime;
        this.moveAgents(pointer);
        if (this.rules.game || this.rules.respawn) this.captureDonuts();
      }
      for (const explosion of this.explosions) explosion.update();
      this.explosions = this.explosions.filter(explosion => !explosion.isDone());
      this.shake *= 0.78;
    }
    this.updateHud();
  }

  moveAgents(pointer) {
    const settings = this.settings;
    const donuts = [...this.donuts, ...this.bouncing];
    const targets = this.pursuitTargets(donuts);
    const direction = settings.keyboard ? createVector(
      Number(keyIsDown(RIGHT_ARROW)) - Number(keyIsDown(LEFT_ARROW)),
      Number(keyIsDown(DOWN_ARROW)) - Number(keyIsDown(UP_ARROW))
    ) : null;
    for (const monster of this.monsters) {
      monster.maxSpeed = settings.monsterSpeed;
      monster.maxForce = settings.monsterForce;
      monster.setSize(settings.monsterSize);
      monster.debugPrediction = null;
      if (this.rules.pilot || (this.rules.game && monster.selected)) {
        monster.vision = null;
        monster.pilot(pointer, this.rules.game ? direction : null, this.elapsed);
      } else {
        monster.pursueNearest(targets, settings.predictionFrames,
          this.rules.vision ? settings.visionRange : Infinity,
          this.rules.vision ? radians(settings.visionAngle) : TWO_PI);
      }
    }
    for (const target of donuts) {
      target.maxSpeed = settings.donutSpeed;
      target.maxForce = settings.donutForce;
      target.setSize(target.hasWings ? settings.donutSize : settings.bouncingSize);
      target.debugPrediction = null;
      target.debugThreats = null;
      if (target instanceof BouncingDonut) target.applyBehaviors();
      else if (this.rules.evade) target.evadeMonsters(this.monsters, settings, this.elapsed);
      else if (this.rules.cruise) target.applyForce(target.steer(createVector(target.maxSpeed, 0)));
    }
    for (const agent of [...this.monsters, ...donuts]) {
      agent.update();
      if (agent instanceof Monster) agent.constrainEdges();
      else agent.edges();
    }
  }

  pursuitTargets(donuts) {
    return donuts;
  }

  captureDonuts() {
    // Comme dans Monstres vs Donuts, retirer chaque cible une seule fois, à rebours.
    for (const group of [this.donuts, this.bouncing]) {
      for (let i = group.length - 1; i >= 0; i--) {
        const donut = group[i];
        const capture = this.findCapture(donut);
        if (!capture) continue;
        this.explosions.push(new Explosion(donut.pos.x, donut.pos.y));
        this.shake = 8;
        if (this.rules.respawn) {
          // Réapparition explicite à l'écart, comme dans la démo du TP 6.
          const origin = this.monsters[0].pos;
          const x = origin.x < width / 2 ? width * 0.85 : width * 0.15;
          const y = origin.y < height / 2 ? height * 0.80 : height * 0.23;
          group[i] = new Donut(x, y);
        } else {
          group.splice(i, 1);
          this.rewardDonut(capture);
        }
      }
    }
    this.checkVictory();
  }

  findCapture(target) {
    const leader = this.monsters.find(monster => monster.pos.dist(target.pos) < monster.r + target.r);
    return leader ? { leader, points: 100 } : null;
  }

  rewardDonut(capture) {
    this.score += capture.points;
  }

  checkVictory() {
    if (!this.donuts.length && !this.bouncing.length) {
      this.finished = true;
      this.message.html(this.victoryMessage());
      this.message.elt.hidden = false;
    }
  }

  victoryMessage() {
    return "<strong>Bravo !</strong><br>Tous les donuts sont mangés.<br>R pour rejouer";
  }

  show(scenery) {
    push();
    const shake = this.shake;
    if (shake > 0.25) {
      background("#f9d8eb");
      translate(random(-shake, shake), random(-shake, shake));
    }
    this.showScenery(scenery);
    this.showAgents(scenery);
    for (const explosion of this.explosions) explosion.show();
    pop();
    for (const explosion of this.explosions) explosion.showFlash();
  }

  showScenery(scenery) {
    scenery.show();
  }

  showAgents() {
    for (const agent of [...this.donuts, ...this.bouncing, ...this.monsters]) agent.show();
  }

  updateHud() {
    if (!this.rules.game) return;
    const label = this.hudText();
    if (this.hud.elt.textContent !== label) this.hud.elt.textContent = label;
  }

  hudText() {
    const seconds = floor(this.elapsed / 1000);
    const time = floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
    return "Score " + this.score + " · " + time;
  }

  selectOnly(monster) {
    this.monsters.forEach(agent => { agent.selected = agent === monster; });
  }

  selectAt(x, y, extend) {
    if (!this.rules.game || this.paused || this.finished) return;
    const hit = this.monsters.findLast(agent => agent.contains(x, y));
    if (!hit) return;
    if (extend) hit.selected = true;
    else this.selectOnly(hit);
  }

  keyPressed(event) {
    if (!this.rules.game || event.repeat) return true;
    switch (event.key.toLowerCase()) {
      case "r":
        this.restart();
        break;
      case "p":
        if (!this.finished) {
          this.paused = !this.paused;
          this.message.html("<strong>Pause</strong><br>P pour reprendre");
          this.message.elt.hidden = !this.paused;
        }
        break;
      case "a":
        this.monsters.forEach(agent => { agent.selected = true; });
        break;
      case "tab": {
        const index = this.monsters.findIndex(agent => agent.selected);
        this.selectOnly(this.monsters[(index + 1) % this.monsters.length]);
        break;
      }
      case " ":
        if (!this.paused && !this.finished) {
          this.monsters.filter(agent => agent.selected).forEach(agent => agent.trySprint(this.elapsed));
        }
        break;
      default:
        return true;
    }
    return false;
  }

  resize(scaleX, scaleY) {
    for (const agent of [...this.monsters, ...this.donuts, ...this.bouncing]) {
      agent.pos.set(agent.pos.x * scaleX, agent.pos.y * scaleY);
    }
  }

  remove() {
    this.banner.remove();
    this.hud.remove();
    this.message.remove();
  }
}
