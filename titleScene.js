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

  configureMenu(world, progress) {
    const menu = createDiv().addClass("title-actions").parent(this.root);
    menu.elt.append(this.button.elt);
    const info = createDiv().addClass("title-info").parent(this.root);
    info.elt.hidden = true;
    const openInfo = (title, lines) => {
      menu.elt.hidden = true;
      info.elt.hidden = false;
      info.elt.replaceChildren();
      createElement("h2", title).parent(info);
      for (const line of lines) createP(line).parent(info);
      const back = createButton("Retour").addClass("campaign-button").parent(info);
      back.elt.addEventListener("click", () => {
        info.elt.hidden = true;
        menu.elt.hidden = false;
        this.button.elt.focus();
      });
      back.elt.focus();
    };
    const action = (label, callback) => createButton(label).addClass("campaign-button").parent(menu)
      .elt.addEventListener("click", callback);
    action("Réglages", () => {
      this.root.elt.hidden = true;
      world.ui.root.elt.hidden = false;
      world.ui.hud.elt.hidden = true;
      world.ui.settings(() => {
        world.ui.root.elt.hidden = true;
        this.enter();
      });
    });
    action("Comment jouer", () => openInfo("Comment jouer", [
      "Dirige le monstre à la souris, aux flèches ou avec ZQSD et attrape les donuts avant la fin du chrono.",
      "Espace : dash · F : formation V · clic : changer d’allié · S : réglages de la Prairie.",
      "P ou Échap : pause · D brièvement : debug."
    ]));
    action("Meilleurs scores", () => openInfo("Meilleurs scores", [
      "Record d’une partie · " + Math.max(world.bestScore, world.readBest()).toLocaleString("fr-FR") + " pts",
      "Total de campagne · " + progress.totalScore().toLocaleString("fr-FR") + " pts",
      ...[["Collines", 0], ["Grand Prix", 1], ["Ville Gelée", 2], ["Royaume", 4]]
        .map(([name, i]) => name + " · " + progress.scores[i].toLocaleString("fr-FR") + " pts")
    ]));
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
