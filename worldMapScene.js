class WorldMapScene {
  constructor(scenery, progress, play, back) {
    this.scenery = scenery;
    this.progress = progress;
    this.root = createDiv().addClass("game-overlay campaign-map");
    const card = createDiv().addClass("game-card").parent(this.root);
    createElement("h1", "Carte des mondes").parent(card);
    const names = ["Prairie Sucrée", "Route du Caramel", "Forêt de Gâteaux", "Ciel des Nuées", "Arène génétique", "Château Acide"];
    this.entries = names.map((name, i) => {
      const button = createButton(name).addClass("campaign-button").parent(card);
      button.elt.addEventListener("click", () => play(i + 1));
      return { name, button };
    });
    createButton("Titre").addClass("campaign-button").parent(card).elt.addEventListener("click", back);
    this.leave();
  }

  enter() {
    const ratings = [this.progress.stars, this.progress.caramelStars, this.progress.forestStars, this.progress.skyStars];
    for (const [i, { name, button }] of this.entries.entries()) {
      const available = i + 1 <= this.progress.unlocked;
      const stars = ratings[i] ?? 0;
      const status = !available ? " · Verrouillé" : i >= 4 ? " · Débloqué, bientôt jouable" : stars ? " · " + stars + " ★" : "";
      button.elt.textContent = name + status;
      button.elt.disabled = !available || i >= 4;
    }
    this.root.elt.hidden = false;
    this.entries[0].button.elt.focus({ preventScroll: true });
  }

  leave() {
    this.root.elt.hidden = true;
  }

  frame() {
    this.scenery.show();
  }
}
