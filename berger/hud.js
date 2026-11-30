// Bandeau d'informations et écrans (menu, pause, fin). Uniquement du DOM.
class Hud {
  constructor(actions) {
    this.actions = actions;
    this.level = select("#hud-level");
    this.penned = select("#hud-penned");
    this.eaten = select("#hud-eaten");
    this.time = select("#hud-time");
    this.fps = select("#hud-fps");
    this.bar = select("#hud-bar");
    this.overlay = select("#overlay");
    this.shown = {};
    this.screen = "";
  }

  refresh(game) {
    this.write(this.level, `${game.levelIndex + 1}. ${game.level.name}`);
    this.write(this.penned, `${game.penned} / ${game.goal}`);
    this.write(this.eaten, String(game.eaten));
    this.write(this.time, this.formatTime(game.secondsLeft));
    this.write(this.fps, Vehicle.debug ? `${Math.round(frameRate())} FPS` : "");
    this.bar.style("width", `${Math.min(100, 100 * game.penned / game.goal)}%`);
    this.time.elt.classList.toggle("urgent", game.isUrgent);
    this.refreshScreen(game);
  }

  // On ne touche au DOM que si le texte a changé.
  write(element, value) {
    if (this.shown[element.id()] === value) return;
    this.shown[element.id()] = value;
    element.html(value);
  }

  formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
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
      button.elt.blur(); // sinon Espace cliquerait de nouveau au lieu de dasher
      action();
    });
  }

  showMenu(game) {
    this.addText("h1", "Berger de Bonbons");
    this.addText("p", "Les moutons ont peur de toi. Place-toi <b>derrière eux</b> pour les pousser vers l'enclos.");
    this.addText("p", "<kbd>Souris</kbd> se déplacer · <kbd>Espace</kbd> dash : effraie plus loin et chasse les loups");
    const cards = createDiv().parent(this.overlay).class("cards");
    LEVELS.forEach((level, index) => {
      const goal = Math.ceil(level.sheep * level.goal);
      const wolves = level.wolves === 0 ? "aucun loup" : `${level.wolves} loup${level.wolves > 1 ? "s" : ""}`;
      const label = `<b>${index + 1}. ${level.name}</b><span>${goal} moutons sur ${level.sheep}</span>` +
        `<span>${wolves} · ${this.formatTime(level.seconds)}</span>`;
      const className = index === game.levelIndex ? "card chosen" : "card";
      this.addButton(label, () => this.actions.play(index), cards, className);
    });
  }

  showPause() {
    this.addText("h1", "Pause");
    this.addButton("Reprendre", this.actions.resume);
    this.addButton("Menu", this.actions.menu);
  }

  showWon(game) {
    this.addText("h1", "Troupeau rentré !");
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
    this.addText("h1", "Perdu");
    this.addText("p", game.reason);
    this.addButton("Rejouer", () => this.actions.play(game.levelIndex), this.overlay, "main");
    this.addButton("Menu", this.actions.menu);
  }
}
