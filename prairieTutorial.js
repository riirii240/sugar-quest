class PrairieTutorial {
  static steps = [
    { id: "move", at: 0, text: "Déplace la souris ou utilise les flèches. Mange 20 donuts et fais grandir le serpent jusqu’à 35 anneaux." },
    { id: "dash", at: 4400, text: "Espace déclenche le dash. La jauge se recharge en deux secondes." },
    { id: "formation", at: 8900, text: "F alterne entre le serpent et l’escadrille en V. Les bébés attrapent aussi les donuts." },
    { id: "ally", at: 13500, text: "Clique sur un allié pour le piloter. Appuie brièvement sur D pour voir les forces." }
  ];

  constructor(progress, hud) {
    this.progress = progress;
    this.bubble = createDiv().addClass("prairie-hint").attribute("role", "status").parent(hud);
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
    const next = PrairieTutorial.steps.find(step => game.elapsed >= step.at && !this.progress.tutorialSeen.has(step.id));
    if (!next) {
      this.hide();
      return;
    }
    this.bubble.elt.textContent = next.text;
    this.bubble.elt.hidden = false;
    this.until = game.elapsed + 3600;
    this.progress.showedTutorial(next.id);
  }
}
