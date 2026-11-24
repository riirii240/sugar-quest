class RibbonGame extends ChaseScene {
  constructor(settings) {
    super("ribbon-game", settings, ARRIVAL_MODES["ribbon-game"]);
  }

  restart() {
    super.restart();
    // Les espèces courantes sont présentes à chaque partie. Le cœur reste rare.
    this.candies = ["wrapped", "lollipop", "macaron", ...Array.from({ length: 7 }, () => Candy.randomKind())]
      .map(kind => new Candy(random(width * 0.12, width * 0.88), random(height * 0.25, height * 0.8), kind));
    this.candyEffects = [];
    this.waves = [];
    this.averageFrameMs = 1000 / 60;
    this.renderStride = 1;
  }

  syncCounts(name, count, previous) {
    super.syncCounts(name, count, previous);
    if (name !== "chaseMonsterCount") return;
    for (const monster of this.monsters) {
      monster.ribbon ??= new Ribbon(monster, this.settings.snakeLength);
    }
  }

  setLength(length) {
    for (const monster of this.monsters) monster.ribbon.setLength(length);
  }

  moveAgents(pointer) {
    for (const monster of this.monsters) {
      monster.slowRadius = this.settings.slowRadius;
      monster.stopDistance = this.settings.stopDistance;
    }
    super.moveAgents(pointer);
    for (const monster of this.monsters) {
      monster.ribbon.update(this.settings, this.settings.tailSpacing, Vehicle.debug && monster.selected);
    }
    for (const candy of this.candies) {
      candy.applyBehaviors(this.monsters, this.settings.candyDetection);
      candy.update();
      candy.edges();
    }
    this.captureCandies();
  }

  findCapture(target) {
    const direct = super.findCapture(target);
    if (direct) return direct;
    const leader = this.monsters.find(monster => monster.ribbon.touches(target));
    return leader ? { leader, points: 50 } : null;
  }

  rewardDonut(capture) {
    super.rewardDonut(capture);
    const ribbon = capture.leader.ribbon;
    ribbon.setLength(ribbon.length + 1);
  }

  captureCandies() {
    for (let i = this.candies.length - 1; i >= 0; i--) {
      const candy = this.candies[i];
      const capture = this.findCapture(candy);
      if (!capture) continue;
      this.score += candy.points;
      const ribbon = capture.leader.ribbon;
      ribbon.setLength(ribbon.length + candy.growth);
      this.candies.splice(i, 1);
      this.waves.push(new LightWave(candy));
      this.candyEffects.push(new FloatingPoints(candy));
      for (let j = 0; j < 9; j++) {
        this.candyEffects.push(new Spark(candy.pos.x, candy.pos.y, candy.tint, candy.kind === "heart" && j % 3 === 0));
      }
    }
  }

  checkVictory() {
    if (!this.candies.length) super.checkVictory();
  }

  victoryMessage() {
    return "<strong>Bravo !</strong><br>Tous les donuts et les bonbons sont mangés.<br>R pour rejouer";
  }

  step(pointer) {
    super.step(pointer);
    this.updateRenderDetail();
    if (this.paused) return;
    for (const effect of this.candyEffects) {
      effect.applyBehaviors();
      effect.update(deltaTime);
    }
    for (const wave of this.waves) wave.update(deltaTime);
    this.candyEffects = this.candyEffects.filter(effect => effect.age < effect.duration);
    this.waves = this.waves.filter(wave => wave.age < wave.duration);
  }

  pursuitTargets(donuts) {
    return [...donuts, ...this.candies];
  }

  updateRenderDetail() {
    const count = this.monsters.reduce((total, monster) => total + monster.ribbon.activeCount, 0);
    this.averageFrameMs += (min(deltaTime, 90) - this.averageFrameMs) * 0.08;
    this.denseScene = count >= 200;
    // En cas de ralentissement durable, limiter le dessin du ruban. Les collisions
    // et le déplacement utilisent toujours l'intégralité des bébés.
    if (!this.denseScene || this.averageFrameMs < 23) this.renderStride = 1;
    else if (this.averageFrameMs > 36) this.renderStride = ceil(count / 120);
  }

  showScenery(scenery) {
    scenery.show(this.waves, this.denseScene ? 100 : 0);
  }

  showAgents(scenery) {
    for (const candy of this.candies) candy.show(this.elapsed);
    for (const monster of this.monsters) monster.ribbon.show(Vehicle.debug && monster.selected, this.renderStride);
    super.showAgents();
    if (!scenery.sky) for (const wave of this.waves) wave.show();
    for (const effect of this.candyEffects) effect.show();
  }

  hudText() {
    const label = super.hudText();
    const active = this.monsters.find(monster => monster.selected);
    if (!active) return label;
    return label + (active.ribbon.formation ? " · Escadrille" : " · " + active.ribbon.length + " bébés");
  }

  keyPressed(event) {
    if (!event.repeat && event.key.toLowerCase() === "f") {
      this.monsters.filter(monster => monster.selected).forEach(monster => monster.ribbon.toggleFormation());
      this.updateHud();
      return false;
    }
    return super.keyPressed(event);
  }

  resize(scaleX, scaleY) {
    super.resize(scaleX, scaleY);
    for (const item of [...this.candies, ...this.waves, ...this.candyEffects]) {
      item.pos.set(item.pos.x * scaleX, item.pos.y * scaleY);
    }
    for (const monster of this.monsters) monster.ribbon.resize(scaleX, scaleY);
  }
}
