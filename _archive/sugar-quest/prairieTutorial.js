/**
 * Les conseils affichés au début de la première partie.
 */
class PrairieTutorial {
  static steps = [
    { at: 0, text: "Déplace-toi à la souris, aux flèches ou avec ZQSD. Mange des donuts pour grandir." },
    { at: 4400, text: "Espace déclenche le dash. La jauge se recharge en deux secondes." },
    { at: 8900, text: "F alterne entre le serpent et l’escadrille en V." },
    { at: 13500, text: "Clique sur un allié pour le piloter. Tab ouvre les réglages, ² ou F3 le debug." }
  ];

  constructor(hud) {
    this.bubble = createDiv().addClass("prairie-hint").attribute("role", "status").parent(hud);
    this.nextStep = 0;
    this.reset();
  }

  reset() {
    this.until = -1;
    this.hide();
  }

  hide() {
    this.bubble.elt.hidden = true;
  }

  update(game) {
    if (game.state !== "play") {
      this.hide();
      return;
    }
    if (game.elapsed < this.until) {
      this.bubble.elt.hidden = false;
      return;
    }
    const step = PrairieTutorial.steps[this.nextStep];
    if (!step || game.elapsed < step.at) {
      this.hide();
      return;
    }
    this.nextStep++;
    this.bubble.elt.textContent = step.text;
    this.bubble.elt.hidden = false;
    this.until = game.elapsed + 3600;
  }
}
