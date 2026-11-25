class World1Scene extends SugarGame {
  constructor(scenery, progress, exitToMap) {
    super(scenery);
    this.progress = progress;
    this.exitToMap = exitToMap;
    if (new.target === World1Scene) {
      this.finishOnQuota = true;
      this.comboWindow = 2000;
      this.playerComboOnly = true;
      this.babySeparation = 0.24;
      this.tutorial = new PrairieTutorial(progress, this.ui.hud);
      this.practice = { ...PrairieSettings.defaults(), pauseSettings: false };
      this.changedRoster = new Set();
      this.practicePanel = new PrairieSettings(this);
    }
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

  frame(x, y, dt, now) {
    if (!this.practicePanel?.open || !this.practice.pauseSettings) {
      if (this.sPressedAt !== undefined && now - this.sPressedAt >= 160) {
        this.input.add("KeyS");
        this.keyboard = true;
      }
      const pointer = this.practicePanel?.pointerInside ? this.practicePanel.lastPointer : null;
      this.update(pointer?.x ?? x, pointer?.y ?? y, dt, now);
      this.tutorial?.update(this);
    }
    this.show();
  }

  static roster = ["wing", "bounce", "candy", "butterfly", "acid", "ghost"];

  populate() {
    if (!this.practice) {
      super.populate();
      return;
    }
    this.field = null;
    this.applyLevelRoster();
    this.resizePracticeAllies();
    this.practiceStarts = this.party.map(head => ({ x: head.pos.x / width, y: head.pos.y / height }));
    this.field = new PrairieObstacleField(this.practice);
    this.rebuildPracticeObstacles();
    for (const key of World1Scene.roster) this.resizePracticeRoster(key);
    this.practicePanel.sync();
  }

  applyLevelRoster() {
    const defaults = {
      wing: min(12, 5 + this.level), bounce: min(7, 2 + this.level),
      candy: min(9, 4 + this.level), butterfly: min(3, 1 + floor(this.level / 3)),
      acid: min(7, 1 + this.level), ghost: this.level >= 7 ? 2 : Number(this.level >= 3)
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
      const head = new Monster(random(width * 0.2, width * 0.8), random(height * 0.27, height * 0.74));
      this.field?.place(head);
      head.ribbon = new Ribbon(head, min(1, Ribbon.totalLimit - this.babyCount()));
      this.party.push(head);
    }
    this.refreshPracticeParty();
  }

  refreshPracticeParty() {
    for (const monster of this.party) {
      monster.wanderSettings = this.practice;
      monster.ribbon.lengthLimit = this.practice.tailLimit;
      if (monster.ribbon.length > this.practice.tailLimit) monster.ribbon.setLength(this.practice.tailLimit);
    }
  }

  resizePracticeRoster(type) {
    const group = type === "acid" || type === "ghost" ? this.dangers : this.prey;
    const pending = item => item.type === type;
    const present = actor => actor.spawnType === type;
    let count = group.filter(present).length + this.pending.filter(pending).length;
    while (count > this.practice[type]) {
      const index = this.pending.findLastIndex(pending);
      if (index >= 0) this.pending.splice(index, 1);
      else group.splice(group.findLastIndex(present), 1);
      count--;
    }
    for (; count < this.practice[type]; count++) this.spawn(type);
  }

  spawn(type) {
    const actor = super.spawn(type);
    if (this.practice) {
      actor.wanderSettings = this.practice;
      this.field?.place(actor);
    }
    return actor;
  }

  readPracticeSetting(key) {
    if (key === "debug") return Vehicle.debug;
    if (key === "scale" || key === "quality") return this.settings[key];
    return this.practice[key];
  }

  changePracticeSetting(key, value) {
    if (key === "debug") Vehicle.debug = value;
    else if (key === "scale" || key === "quality") {
      this.settings[key] = value;
      if (key === "quality") applyRenderQuality();
      if (key === "scale") this.applyPracticeScale();
    } else {
      this.practice[key] = value;
      if (World1Scene.roster.includes(key)) {
        this.changedRoster.add(key);
        this.resizePracticeRoster(key);
      }
      if (key === "allies") this.resizePracticeAllies();
      if (key === "tailLimit") this.refreshPracticeParty();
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
    const actors = [...this.party, ...this.prey, ...this.dangers, ...this.pickups];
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
      this.field.actors = this.practiceBodies();
      for (const obstacle of this.field.obstacles) obstacle.advance();
    }
    super.moveWorld();
  }

  showTerrain() {
    if (this.practice) this.field?.show();
  }

  resize(scaleX, scaleY) {
    super.resize(scaleX, scaleY);
    if (this.practice) this.rebuildPracticeObstacles();
  }

  onVictory(stars) {
    this.progress.completePrairie(stars, this.score);
  }
}
