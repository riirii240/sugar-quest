/**
 * L'écran titre : le titre est formé par des bonbons, les deux jeux sont accessibles par deux boutons.
 *
 * TP d'origine : 5-TextToPoints (contour du texte) et 3-Arrival (chaque bonbon rejoint son point).
 */
class TitleScene {
  constructor(font, scenery, world, { openSchool, openHills }) {
    this.font = font;
    this.scenery = scenery;
    this.root = createDiv().addClass("campaign-title");
    createElement("h1", "Sugar Quest").addClass("visually-hidden").parent(this.root);
    const menu = createDiv().addClass("title-actions").parent(this.root);
    this.mainButton = this.button(menu, "École de pilotage neuronale", openSchool);
    this.button(menu, "Collines du Serpent", openHills);
    this.button(menu, "Réglages", () => this.openSettings(world));
    this.resize();
    this.leave();
  }

  button(parent, label, action) {
    const button = createButton(label).addClass("campaign-button").parent(parent);
    button.elt.addEventListener("click", action);
    return button;
  }

  openSettings(world) {
    this.leave();
    world.ui.root.elt.hidden = false;
    world.ui.hud.elt.hidden = true;
    world.ui.settings(() => {
      world.ui.root.elt.hidden = true;
      this.enter();
    });
  }

  enter() {
    this.root.elt.hidden = false;
    this.mainButton.elt.focus({ preventScroll: true });
  }

  leave() {
    this.root.elt.hidden = true;
  }

  // TP: 5-TextToPoints — Centrer le texte par les dimensions réelles des glyphes.
  outline(label, size, y) {
    let box = this.font.textBounds(label, 0, 0, size);
    size *= Math.min(1, width * 0.88 / Math.max(1, box.w));
    box = this.font.textBounds(label, 0, 0, size);
    const x = (width - box.w) / 2 - box.x;
    const options = { sampleFactor: 0.18, simplifyThreshold: 0 };
    return this.font.textToPoints(label, x, y - box.h / 2 - box.y, size, options);
  }

  resize() {
    const title = this.outline("SUGAR QUEST", Math.min(132, height * 0.22), height * 0.36);
    const scale = Math.min(1, width / 850);
    this.candies = this.makeCandies(title, 365, 11 * scale);
  }

  makeCandies(points, limit, radius) {
    const count = Math.min(limit, points.length);
    return Array.from({ length: count }, (_, i) => {
      const point = points[Math.floor(i * points.length / count)];
      return new TextCandy(point, i, radius);
    });
  }

  frame() {
    this.scenery.show();
    for (const [index, candy] of this.candies.entries()) {
      candy.step(index === 0);
      candy.show(index === 0);
    }
  }
}
