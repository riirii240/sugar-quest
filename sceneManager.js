class SceneManager {
  constructor(scenery, font) {
    this.progress = new ProgressStore();
    this.title = new TitleScene(font, scenery, () => this.change(this.map));
    this.map = new WorldMapScene(scenery, this.progress, () => this.change(this.world), () => this.change(this.title));
    this.world = new World1Scene(scenery, this.progress, () => this.change(this.map));
    this.change(this.title);
  }

  change(scene) {
    this.current?.leave();
    this.current = scene;
    scene.enter();
  }

  frame(...args) {
    this.current.frame(...args);
  }

  click(x, y) {
    this.current.click?.(x, y);
  }

  keyDown(event) {
    if (this.current === this.world) return this.world.keyDown(event);
    if (!event.repeat && event.key.toLowerCase() === "d") {
      Vehicle.debug = !Vehicle.debug;
      return false;
    }
    return true;
  }

  resize(scaleX, scaleY) {
    this.title.resize();
    if (this.current === this.world) this.world.resize(scaleX, scaleY);
  }
}
