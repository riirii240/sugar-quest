class SceneManager {
  static stages = [
    ["Collines du Serpent", "Serpent-monstre : mange 20 donuts et atteins 35 anneaux.", "Arrive · separation · evade · hide · avoid"],
    ["Grand Prix du Cœur", "Monstre pilote : trois tours dans le top 3. Haut accélère, gauche et droite tournent. Clique sur le circuit pour piloter à la souris.", "Projection scalaire · path following · separation · avoid"],
    ["Labyrinthe de la Ville Gelée", "Monstre glouton : mange 80 % des perles, puis trouve la sortie.", "BFS · arrive · evade · boids"],
    ["Royaume des Nuages", "Serpent et ses alliés : attire la Reine contre un obstacle mobile ou renvoie ses tirs avec un dash.", "Pursue · seek · wander · avoid"]
  ];

  constructor(scenery, font) {
    this.progress = new ProgressStore();
    const back = () => this.change(this.map);
    this.title = new TitleScene(font, scenery, back);
    this.map = new WorldMapScene(scenery, this.progress, n => this.playWorld(n), () => this.change(this.title), n => this.playBonus(n));
    this.world = new World1Scene(scenery, this.progress, back);
    this.world2 = new World2Scene(scenery, this.progress, back);
    this.world3 = new World3Scene(scenery, this.progress, back);
    this.victory = new VictoryScene(font, scenery, this.progress, back);
    this.world4 = new World4Scene(scenery, this.progress, back, () => this.change(this.victory));
    this.bonus = new ClawScene(scenery, this.progress, back);
    this.arena = new GeneticArenaScene(scenery, this.progress, back);
    this.worlds = [this.world, this.world2, this.world3, this.world4];
    this.school = new PilotSchool(scenery,back);
    const school = createButton("École de pilotage neuronale").addClass("campaign-button").parent(this.map.root.elt.querySelector(".game-card"));
    school.elt.addEventListener("click",()=>this.change(this.school));
    const effects = new SoundEffects(this.world.settings);
    for (const [i, world] of [...this.worlds, this.bonus].entries()) {
      world.stage = min(i + 1, 4);
      world.settings = this.world.settings;
      world.effects = effects;
      world.readDifficulty = () => this.map.difficulty;
      world.setDifficulty = value => {
        this.map.setDifficulty(value);
        world.difficulty = value;
      };
      world.advance = () => this.playBonus(i + 2);
    }
    this.title.configureMenu(this.world, this.progress);
    this.activeWorld = this.world;
    this.transition = createDiv().addClass("scene-transition").attribute("aria-hidden", "true");
    this.intro = createDiv().addClass("game-overlay campaign-intro");
    this.introCard = createDiv().addClass("game-card").parent(this.intro);
    this.gear = createButton("⚙").addClass("campaign-gear").attribute("aria-label", "Réglages");
    this.gear.elt.addEventListener("click", () => this.openSettings());
    this.change(this.title);
  }

  openSettings() {
    const world = this.current instanceof SugarGame ? this.current : this.world;
    if (world.practicePanel && this.current === world && this.intro.elt.hidden) {
      world.practicePanel.toggle();
      return;
    }
    if (this.settingsWorld) return;
    this.settingsWorld = world;
    const hidden = world.ui.root.elt.hidden;
    const state = world.state;
    if (state === "play" && this.current === world) world.pause();
    world.ui.root.elt.hidden = false;
    world.ui.settings(() => {
      this.settingsWorld = null;
      world.ui.root.elt.hidden = hidden;
      if (state === "play" && this.current === world) world.resume();
      else if (state === "pause" && this.current === world) world.ui.pause();
      else if ((state === "victory" || state === "over") && this.current === world) world.ui.result(state === "victory", world.rating);
      else world.ui.playing();
    });
  }

  playWorld(number) {
    const scene = this.worlds[number - 1];
    if (!scene || number > this.progress.unlocked) return;
    scene.difficulty = this.map.difficulty;
    this.showIntro(SceneManager.stages[number - 1], () => {
      this.change(scene);
      scene.bonusShield = Boolean(this.bonusLife);
      this.bonusLife = false;
    });
  }

  playBonus(next) {
    if (next > 4 || next > this.progress.unlocked) return;
    this.bonus.difficulty = this.map.difficulty;
    this.bonus.advance = gold => {
      this.bonusLife = gold;
      this.progress.rewardBonus(this.bonus.score);
      this.change(this.map);
      this.playWorld(next);
    };
    this.showIntro(["Machine à pinces", "Attrape des peluches en 30 s. Espace fait descendre la pince.",
      "Arrive · wander · separation · evade"], () => this.change(this.bonus));
  }

  showIntro([name, goal, steering], start) {
    this.introCard.elt.replaceChildren();
    createElement("h1", name).parent(this.introCard);
    for (const copy of [goal, steering]) createP(copy).parent(this.introCard);
    const begin = createButton("Commencer").addClass("campaign-button").parent(this.introCard);
    begin.elt.addEventListener("click", start);
    createButton("Retour").addClass("campaign-button").parent(this.introCard).elt.addEventListener("click", () => {
      this.intro.elt.hidden = true;
      this.gear.elt.hidden = Boolean(this.current.practicePanel);
    });
    this.intro.elt.hidden = false;
    this.gear.elt.hidden = false;
    begin.elt.focus();
  }

  change(scene) {
    this.intro.elt.hidden = true;
    this.current?.leave();
    this.current = scene;
    arenaFactor = this.worlds.includes(scene) && scene !== this.world2 ? 3 : 1;
    if (scene instanceof SugarGame) this.activeWorld = game = scene;
    scene.enter();
    if (scene.camera) scene.cameraNeedsSnap = true;
    this.gear.elt.hidden = Boolean(scene.practicePanel) || scene === this.school;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      this.fade?.cancel();
      this.zoom?.cancel();
      this.zoom = document.querySelector("main canvas")?.animate(
        [{ transform: "scale(1.045)" }, { transform: "scale(1)" }], { duration: 380, easing: "ease-out" });
      this.fade = this.transition.elt.animate([{ opacity: .8, transform: "scale(1.08)" },
        { opacity: 0, transform: "scale(1)" }], { duration: 340, easing: "ease-out" });
    }
  }

  frame(...args) {
    if (this.current instanceof SugarGame) this.current.frame(...args, !this.intro.elt.hidden);
    else this.current.frame(...args);
  }

  click(x, y) {
    if (this.intro.elt.hidden && !this.settingsWorld) this.current.click?.(this.current.camera?.worldX(x) ?? x, this.current.camera?.worldY(y) ?? y);
  }

  keyDown(event) {
    const key = event.key.toLowerCase();
    if (!event.repeat && key === "u") {
      this.progress.unlocked = 4;
      this.progress.save();
      if (this.current === this.map) this.map.enter();
      return false;
    }
    if (!event.repeat && key === "g" && !this.settingsWorld) {
      this.change(this.current === this.arena ? this.map : this.arena);
      return false;
    }
    if (this.current instanceof SugarGame && this.intro.elt.hidden && !this.settingsWorld &&
      (key !== "d" || this.current.state === "play")) return this.current.keyDown(event);
    if (!event.repeat && key === "d") {
      Vehicle.debug = !Vehicle.debug;
      return false;
    }
    if (!this.intro.elt.hidden || this.settingsWorld) return true;
    return this.current.keyDown?.(event) ?? true;
  }

  resize(scaleX, scaleY) {
    if (this.current !== this.title) this.title.resize();
    this.current.resize?.(scaleX, scaleY);
    if (this.current.camera) this.current.cameraNeedsSnap = true;
  }
}
