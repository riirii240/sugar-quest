class World1Scene extends SugarGame {
  constructor(scenery, progress, exitToMap) {
    super(scenery);
    this.progress = progress;
    this.exitToMap = exitToMap;
  }

  enter() {
    this.ui.root.elt.hidden = false;
    this.start();
  }

  start() {
    super.start();
    if (this.progress.champion) {
      this.player.championInRibbon = true;
      this.player.ribbon.setLength(this.player.ribbon.length + 1);
      this.player.ribbon.babies[0].champion = true;
    }
  }

  leave() {
    this.clearInput();
    this.ui.root.elt.hidden = true;
    this.explosions?.forEach(explosion => explosion.release());
    this.explosions = [];
  }

  frame(x, y, dt, now) {
    this.update(x, y, dt, now);
    this.show();
  }

  onVictory(stars) {
    this.progress.completePrairie(stars, this.score);
  }
}
