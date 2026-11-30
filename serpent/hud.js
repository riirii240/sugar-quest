// Bandeau d'informations et écrans (menu, pause, fin). Uniquement du DOM.
class Hud {
  constructor(actions) {
    this.actions = actions;
    this.level = select("#hud-level");
    this.length = select("#hud-length");
    this.formation = select("#hud-formation");
    this.wave = select("#hud-wave");
    this.fps = select("#hud-fps");
    this.bar = select("#hud-bar");
    this.overlay = select("#overlay");
    this.shown = {};
    this.screen = "";
  }

  refresh(game) {
    const { snake, level } = game;
    this.write(this.level, `${game.levelIndex + 1}. ${level.name}`);
    this.write(this.length, `${snake.length} / ${level.goal}`);
    this.write(this.formation, this.formationText(snake));
    this.write(this.wave, this.waveText(game));
    this.write(this.fps, Vehicle.debug ? `${Math.round(frameRate())} FPS` : "");
    const progress = Math.min(100, Math.round(100 * snake.length / level.goal));
    if (this.shown.progress !== progress) {
      this.shown.progress = progress;
      this.bar.style("width", `${progress}%`);
    }
    this.refreshScreen(game);
  }

  formationText(snake) {
    if (snake.isV) return `<b>V</b> : ${Math.ceil(snake.vLeft / FRAMES_PER_SECOND)} s`;
    const { rechargeLeft } = snake;
    return rechargeLeft > 0 ? `V dans ${Math.ceil(rechargeLeft / FRAMES_PER_SECOND)} s` : "V prêt (<b>F</b>)";
  }

  waveText({ level, wave }) {
    return level.waves.length > 0 ? `Vague <b>${wave + 1} / ${level.waves.length + 1}</b>` : "";
  }

  // On ne touche au DOM que si le texte a changé.
  write(element, value) {
    if (this.shown[element.id()] === value) return;
    this.shown[element.id()] = value;
    element.html(value);
  }

  refreshScreen(game) {
    const screen = `${game.state}-${game.levelIndex}`;
    if (screen === this.screen) return;
    this.screen = screen;
    this.overlay.html("");
    this.overlay.elt.className = game.state;
    if (game.state === "menu") this.showMenu(game);
    else if (game.state === "paused") this.showPause();
    else if (game.state === "won") this.showWon(game);
    else if (game.state === "lost") this.showLost(game);
  }

  addText(tag, content) {
    createElement(tag, content).parent(this.overlay);
  }

  addButton(label, action, parent = this.overlay, className = "") {
    const button = createButton(label).parent(parent).class(className);
    button.elt.addEventListener("click", () => {
      button.elt.blur(); // les touches restent pour le jeu
      action();
    });
  }

  showMenu(game) {
    this.addText("h1", "Serpent Gourmand");
    this.addText("p", "Mange les bonbons pour grandir. Évite les coccinelles, et garde ta queue loin des hérissons.");
    this.addText("p", "<kbd>Souris</kbd>, <kbd>Flèches</kbd> ou <kbd>ZQSD</kbd> diriger · <kbd>F</kbd> V de 4 s : tous les anneaux mangent, mais un anneau touché est perdu");
    const cards = createDiv().parent(this.overlay).class("cards");
    LEVELS.forEach((level, index) => {
      const label = `<b>${index + 1}. ${level.name}</b><span>longueur ${level.goal}</span>` +
        `<span>${level.enemies} ennemis${level.waves.length > 0 ? ` puis ${level.enemies + level.waves.length}` : ""} · ${level.obstacles.length} obstacles</span>`;
      const className = index === game.levelIndex ? "card chosen" : "card";
      this.addButton(label, () => this.actions.play(index), cards, className);
    });
  }

  showPause() {
    this.addText("h1", "Pause");
    this.addButton("Reprendre", this.actions.resume, this.overlay, "main");
    this.addButton("Menu", this.actions.menu);
  }

  showWon(game) {
    this.addText("h1", "Quel appétit !");
    this.addText("p", game.reason);
    if (game.hasNextLevel) {
      this.addButton(`Niveau suivant : ${LEVELS[game.levelIndex + 1].name}`,
        () => this.actions.play(game.levelIndex + 1), this.overlay, "main");
    } else {
      this.addText("p", "Tu as terminé les trois niveaux. Bravo !");
    }
    this.addButton("Rejouer", () => this.actions.play(game.levelIndex));
    this.addButton("Menu", this.actions.menu);
  }

  showLost(game) {
    this.addText("h1", "Aïe !");
    this.addText("p", game.reason);
    this.addButton("Rejouer", () => this.actions.play(game.levelIndex), this.overlay, "main");
    this.addButton("Menu", this.actions.menu);
  }
}
