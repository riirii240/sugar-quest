class WorldMapScene {
  constructor(scenery, progress, play, back, bonus) {
    this.scenery = scenery;
    this.progress = progress;
    this.root = createDiv().addClass("game-overlay campaign-map");
    const card = createDiv().addClass("game-card campaign-board").parent(this.root);
    createElement("h1", "Carte des niveaux").parent(card);
    const difficulty = this.difficultySelect = createSelect().parent(card).attribute("aria-label", "Difficulté");
    difficulty.option("Facile", "-1");
    difficulty.option("Normal", "0");
    difficulty.option("Difficile", "1");
    difficulty.selected("0");
    this.difficulty = 0;
    difficulty.changed(() => { this.difficulty = Number(difficulty.value()); });
    const route = createDiv().addClass("campaign-route").parent(card);
    this.entries = SceneManager.stages.map(([name], i) => {
      const button = createButton(name).addClass("campaign-button").parent(route);
      button.elt.addEventListener("click", () => play(i + 1));
      let claw;
      if (i < 3) {
        claw = createButton("🕹").addClass("campaign-claw").parent(route).attribute("aria-label", "Machine à pinces");
        claw.elt.addEventListener("click", () => bonus(i + 2));
      }
      return { name, button, claw };
    });
    createButton("Titre").addClass("campaign-button").parent(card).elt.addEventListener("click", back);
    this.leave();
  }

  setDifficulty(value) {
    this.difficulty = value;
    this.difficultySelect.selected(String(value));
  }

  enter() {
    const { stars, caramelStars, forestStars, castleStars, unlocked } = this.progress;
    for (const [i, { name, button, claw }] of this.entries.entries()) {
      const rating = [stars, caramelStars, forestStars, castleStars][i];
      button.elt.textContent = name + (rating ? " · " + "★".repeat(rating) : "");
      button.elt.disabled = i >= unlocked;
      if (claw) claw.elt.disabled = i + 1 >= unlocked;
    }
    this.root.elt.hidden = false;
  }

  leave() { this.root.elt.hidden = true; }
  frame() { this.scenery.show(); }
}
