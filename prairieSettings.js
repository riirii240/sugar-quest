class PrairieSettings {
  static groups = [
    ["Partie", [["difficulty", "Difficulté", [["Facile", "-1"], ["Normal", "0"], ["Difficile", "1"]], "0"]]],
    ["Joueur", [
      ["playerSpeed", "Vitesse maximale (u/s)", 14, 42, .5, Tuning.profiles.player[0]],
      ["playerForce", "Agilité (s⁻¹)", 3, 16, .1, Tuning.profiles.player[1]],
      ["tailLimit", "Longueur max. de la queue (objectif : 35)", 35, 40, 1, 35],
      ["spacing", "Espacement d (px)", 0, 100, 1, 25],
      ["playerSlow", "Rayon de freinage (px)", 10, 250, 1, 78]
    ]],
    ["Alliés", [
      ["allies", "Nombre d’alliés", 0, 6, 1, 2],
      ["allySpeed", "Vitesse des alliés (u/s)", 10, 38, .5, Tuning.profiles.ally[0]],
      ["allyRange", "Portée de vision (px)", 25, 700, 1, 350],
      ["allyAngle", "Angle de vision (°)", 10, 360, 1, 207]
    ]],
    ["Proies", [
      ["wing", "Donuts ailés", 0, 24, 1, 6], ["bounce", "Donuts rebondissants", 0, 18, 1, 3],
      ["candy", "Bonbons", 0, 22, 1, 5], ["butterfly", "Papillons", 0, 12, 1, 1],
      ["preySpeed", "Vitesse des proies (×)", 0.25, 2.5, 0.05, 1],
      ["detectionRadius", "Rayon de détection (px)", 0, 450, 1, 126],
      ["unlockSeconds", "Temps de délock (s)", 0, 15, 0.5, 5]
    ]],
    ["Ennemis", [
      ["acid", "Bonbons acides", 0, 14, 1, 2],
      ["ghost", "Fantômes de sucre (niveau 3+)", 0, 8, 1, 0],
      ["licorice", "Chasseurs réglisse", 0, 10, 1, 1],
      ["gelatin", "Gardiens gélatine", 0, 10, 1, 1],
      ["swarm", "Piquants (niveau 4+)", 0, 16, 1, 0],
      ["enemySpeed", "Vitesse des ennemis (×)", 0.25, 2.5, 0.05, 1]
    ]],
    ["Obstacles", [
      ["obstacleCount", "Nombre d’obstacles", 0, 14, 1, 7],
      ["obstacleScale", "Taille (×)", 0.5, 1.45, 0.05, 1],
      ["mobileObstacles", "Obstacles mobiles", true],
      ["antenna", "Longueur de l’antenne (frames)", 5, 60, 1, 30],
      ["avoidWeight", "Poids de l’évitement", 0, 12, 0.25, 3]
    ]],
    ["Wander", [
      ["wanderDistance", "Distance du cercle (px)", 0, 220, 1, 65],
      ["wanderRadius", "Rayon du cercle (px)", 0, 120, 1, 24],
      ["wanderJitter", "Variation d’angle (rad)", 0, 1.5, 0.01, 0.3]
    ]],
    ["Affichage", [
      ["scale", "Taille des personnages (×)", 0.65, 1.3, 0.05, 1],
      ["quality", "Qualité graphique", [["Haute", "high"], ["Standard", "standard"], ["Légère", "low"]], "standard"],
      ["debug", "Afficher le debug", false]
    ]]
  ];

  static defaults() {
    return Object.fromEntries(this.groups.flatMap(([, rows]) => rows.map(([id, , ...values]) => [id, values.at(-1)])));
  }

  constructor(world) {
    this.world = world;
    this.inputs = new Map();
    this.root = createDiv().addClass("prairie-settings");
    const toggle = this.button = createButton("⚙").addClass("prairie-settings-toggle").parent(this.root);
    toggle.attribute("aria-label", "Réglages des Collines").attribute("title", "Réglages (S)");
    toggle.attribute("aria-controls", "prairie-settings-panel").attribute("aria-expanded", "false");
    toggle.elt.addEventListener("click", () => this.toggle());
    this.panel = createElement("aside").id("prairie-settings-panel").parent(this.root);
    this.panel.attribute("aria-label", "Réglages des Collines");
    this.panel.elt.hidden = true;
    this.panel.elt.addEventListener("pointerenter", () => {
      this.pointerInside = true;
      this.lastPointer = this.world.pointer.copy();
    });
    this.panel.elt.addEventListener("pointerleave", () => { this.pointerInside = false; });
    createElement("h2", "Réglages").parent(this.panel);
    this.addRow(this.panel, ["pauseSettings", "Mettre en pause pendant les réglages", false]);
    for (const [title, rows] of PrairieSettings.groups) {
      const section = createElement("details").parent(this.panel);
      section.elt.open = title === "Joueur";
      createElement("summary", title).parent(section);
      if (title === "Obstacles") createP("D affiche les antennes, les obstacles détectés et les abris des donuts.").parent(section);
      for (const row of rows) this.addRow(section, row);
    }
    const reset = createButton("Réinitialiser").parent(this.panel);
    reset.elt.addEventListener("click", () => this.world.resetPracticeSettings());
    this.root.elt.hidden = true;
  }

  addRow(parent, [id, label, ...values]) {
    const row = createElement("label").addClass("prairie-setting-row").parent(parent);
    createSpan(label).parent(row);
    let input;
    let output;
    if (typeof values[0] === "boolean") {
      input = createElement("input").attribute("type", "checkbox").parent(row);
      input.changed(() => this.world.changePracticeSetting(id, input.elt.checked));
    } else if (Array.isArray(values[0])) {
      input = createSelect().parent(row);
      for (const [name, value] of values[0]) input.option(name, value);
      input.changed(() => this.world.changePracticeSetting(id, input.value()));
    } else {
      const [min, max, step, value] = values;
      input = createSlider(min, max, value, step).parent(row);
      output = createElement("output").parent(row);
      input.input(() => this.world.changePracticeSetting(id, Number(input.value())));
    }
    input.id("prairie-" + id);
    this.inputs.set(id, { input, output });
  }

  write(id, value) {
    const { input, output } = this.inputs.get(id);
    if (typeof value === "boolean") input.elt.checked = value;
    else input.value(value);
    if (output) output.elt.textContent = value.toLocaleString("fr-FR");
    if (id === "pauseSettings") this.panel.elt.dataset.freeze = String(value);
  }

  sync() {
    for (const id of this.inputs.keys()) this.write(id, this.world.readPracticeSetting(id));
  }

  get open() {
    return !this.panel.elt.hidden;
  }

  toggle(force = !this.open) {
    this.panel.elt.hidden = !force;
    this.button.attribute("aria-expanded", String(force));
    this.pointerInside = false;
    if (force) {
      this.lastPointer = this.world.pointer.copy();
      this.sync();
    }
    this.world.clearInput();
  }

  show() {
    this.root.elt.hidden = false;
    this.sync();
  }

  hide() {
    this.toggle(false);
    this.root.elt.hidden = true;
  }
}
