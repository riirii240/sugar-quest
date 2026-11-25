class TitleScene {
  constructor(font, scenery, proceed, title = "Sugar Quest — La Reine des Monstres", action = "Jouer") {
    this.font = font;
    this.scenery = scenery;
    this.root = createDiv().addClass("campaign-title");
    createElement("h1", title).addClass("visually-hidden").parent(this.root);
    this.button = createButton(action).addClass("campaign-button").parent(this.root);
    this.button.elt.addEventListener("click", proceed);
    this.resize();
  }

  enter() {
    this.root.elt.hidden = false;
    this.button.elt.focus({ preventScroll: true });
  }

  leave() {
    this.root.elt.hidden = true;
  }

  // TP: 5-TextToPoints — Centrer le texte par les dimensions réelles des glyphes.
  outline(label, size, y) {
    let box = this.font.textBounds(label, 0, 0, size);
    size *= Math.min(1, width * 0.88 / Math.max(1, box.w));
    box = this.font.textBounds(label, 0, 0, size);
    return this.font.textToPoints(label, (width - box.w) / 2 - box.x, y - box.h / 2 - box.y, size,
      { sampleFactor: 0.18, simplifyThreshold: 0 });
  }

  resize() {
    const title = this.outline("SUGAR QUEST", Math.min(132, height * 0.22), height * 0.36);
    const subtitle = this.outline("LA REINE DES MONSTRES", Math.min(51, height * 0.09), height * 0.55);
    const scale = Math.min(1, width / 850);
    this.candies = [
      ...this.makeCandies(title, 365, 11 * scale),
      ...this.makeCandies(subtitle, 275, 7 * scale)
    ];
  }

  makeCandies(points, limit, radius) {
    const count = Math.min(limit, points.length);
    return Array.from({ length: count }, (_, i) =>
      new TextCandy(points[Math.floor(i * points.length / count)], i, radius));
  }

  frame() {
    this.scenery.show();
    for (const [index, candy] of this.candies.entries()) {
      candy.step(index === 0);
      candy.show(index === 0);
    }
  }
}
