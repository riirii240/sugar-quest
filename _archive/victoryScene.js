class VictoryScene extends TitleScene {
  constructor(font, scenery, progress, back) {
    super(font, scenery, back, "Victoire", "Carte des niveaux");
    this.progress = progress;
    this.root.addClass("campaign-victory");
    this.credits = createDiv().parent(this.root);
    this.credits.elt.insertAdjacentElement("afterend", this.button.elt);
    this.score = createElement("strong").parent(this.credits);
    createP("Sugar Quest · M2 IA2 Marrakech").parent(this.credits);
    createP("Steering d’après Craig Reynolds · TP de Michel Buffa").parent(this.credits);
    this.leave();
  }

  enter() {
    this.resize();
    this.revealAt = millis() + 1450;
    this.credits.elt.hidden = true;
    this.button.elt.hidden = true;
    this.score.elt.textContent = "Score de campagne " + this.progress.totalScore().toLocaleString("fr-FR") + " pts";
    this.root.elt.hidden = false;
  }

  resize() {
    const size = Math.min(175, height * 0.29);
    this.candies = this.makeCandies(this.outline("VICTOIRE", size, height * 0.39), 440, 12 * Math.min(1, width / 850));
  }

  frame(...args) {
    super.frame(...args);
    if (this.credits.elt.hidden && millis() >= this.revealAt) {
      this.credits.elt.hidden = false;
      this.button.elt.hidden = false;
      this.button.elt.focus({ preventScroll: true });
    }
  }
}
