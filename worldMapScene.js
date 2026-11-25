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
      if (i === 0) button.elt.addEventListener("click", play);
      return { name, button };
    });
    createButton("Titre").addClass("campaign-button").parent(card).elt.addEventListener("click", back);
    this.leave();
  }

  enter() {
    for (const [i, { name, button }] of this.entries.entries()) {
      const available = i + 1 <= this.progress.unlocked;
      const status = i === 0 ? (this.progress.stars ? " · " + this.progress.stars + " ★" : "")
        : available ? " · Débloqué, bientôt jouable" : " · Verrouillé";
      button.elt.textContent = name + status;
      button.elt.disabled = i !== 0;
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
