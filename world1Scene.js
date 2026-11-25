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
    }
  }

  enter() {
    this.ui.root.elt.hidden = false;
    this.start();
  }

  start() {
    super.start();
    this.tutorial?.reset();
    if (this.progress.champion) {
      this.player.championInRibbon = true;
      this.player.ribbon.setLength(this.player.ribbon.length + 1);
      this.player.ribbon.babies[0].champion = true;
    }
  }

  leave() {
    this.clearInput();
    this.tutorial?.hide();
    this.ui.root.elt.hidden = true;
    this.explosions?.forEach(explosion => explosion.release());
    this.explosions = [];
  }

  frame(x, y, dt, now) {
    this.update(x, y, dt, now);
    this.tutorial?.update(this);
    this.show();
  }

  onVictory(stars) {
    this.progress.completePrairie(stars, this.score);
  }
}
