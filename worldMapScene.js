class WorldMapScene {
  constructor(scenery, progress, play, back) {
    this.scenery = scenery;
    this.progress = progress;
    this.root = createDiv().addClass("game-overlay campaign-map");
    const card = createDiv().addClass("game-card").parent(this.root);
    createElement("h1", "Carte des mondes").parent(card);
    const names = ["Prairie Sucrée", "Route du Caramel", "Forêt de Gâteaux", "Ciel des Nuées", "Château Acide"];
    this.entries = names.map((name, i) => {
      const button = createButton(name).addClass("campaign-button").parent(card);
      button.elt.addEventListener("click", () => play(i + 1));
      return { name, button };
    });
    createButton("Titre").addClass("campaign-button").parent(card).elt.addEventListener("click", back);
    this.leave();
  }

  enter() {
    for (const [i, { name, button }] of this.entries.entries()) {
      const available = i + 1 <= this.progress.unlocked;
      const stars = i === 0 ? this.progress.stars : i === 1 ? this.progress.caramelStars : i === 2 ? this.progress.forestStars : 0;
      const status = !available ? " · Verrouillé" : i >= 3 ? " · Débloqué, bientôt jouable" : stars ? " · " + stars + " ★" : "";
      button.elt.textContent = name + status;
      button.elt.disabled = !available || i >= 3;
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
