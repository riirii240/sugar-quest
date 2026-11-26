class SceneManager {
  constructor(scenery, font) {
    this.progress = new ProgressStore();
    this.title = new TitleScene(font, scenery, () => this.change(this.map));
    this.map = new WorldMapScene(scenery, this.progress, number => this.playWorld(number), () => this.change(this.title));
    this.world = new World1Scene(scenery, this.progress, () => this.change(this.map));
    this.world2 = new World2Scene(scenery, this.progress, () => this.change(this.map));
    this.world3 = new World3Scene(scenery, this.progress, () => this.change(this.map));
    this.world4 = new World4Scene(scenery, this.progress, () => this.change(this.map));
    this.world2.settings = this.world3.settings = this.world4.settings = this.world.settings;
    this.arena = new GeneticArenaScene(scenery, this.progress, () => this.change(this.map));
    this.victory = new VictoryScene(font, scenery, this.progress, () => this.change(this.map));
    this.world5 = new World5Scene(scenery, this.progress, () => this.change(this.map), () => this.change(this.victory));
    this.world5.settings = this.world.settings;
    const effects = new SoundEffects(this.world.settings);
    for (const world of [this.world, this.world2, this.world3, this.world4, this.world5]) world.effects = effects;
    this.title.configureMenu(this.world, this.progress);
    this.activeWorld = this.world;
    this.transition = createDiv().addClass("scene-transition").attribute("aria-hidden", "true");
    this.change(this.title);
  }

  playWorld(number) {
    const scene = [this.world, this.world2, this.world3, this.world4, this.arena, this.world5][number - 1];
    if (scene && number <= this.progress.unlocked) this.change(scene);
  }

  change(scene) {
    this.current?.leave();
    this.current = scene;
    if (scene instanceof SugarGame) this.activeWorld = scene;
    scene.enter();
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      this.fade?.cancel();
      this.fade = this.transition.elt.animate([{ opacity: .8, transform: "scale(1.08)" },
        { opacity: 0, transform: "scale(1)" }], { duration: 340, easing: "ease-out" });
      const canvas = document.querySelector("main canvas");
      this.zoom?.cancel();
      this.zoom = canvas?.animate([{ transform: "scale(1.035)" }, { transform: "scale(1)" }],
        { duration: 340, easing: "ease-out" });
    }
  }

  frame(...args) {
    this.current.frame(...args);
  }

  click(x, y) {
    this.current.click?.(x, y);
  }

  keyDown(event) {
    if (this.current instanceof SugarGame) return this.current.keyDown(event);
    if (!event.repeat && event.key.toLowerCase() === "d") {
      Vehicle.debug = !Vehicle.debug;
      return false;
    }
    return this.current.keyDown?.(event) ?? true;
  }

  resize(scaleX, scaleY) {
    if (this.current !== this.title) this.title.resize();
    if (this.current instanceof SugarGame) this.current.resize(scaleX, scaleY);
    else {
      this.current.resize?.();
      this.world2.path?.resize();
    }
  }
}
