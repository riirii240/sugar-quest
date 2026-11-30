/**
 * L'interface HTML de l'école : barre du haut, panneau de réglages, bouton de course et podium.
 * Elle ne contient aucune règle d'apprentissage : chaque action appelle une méthode de PilotSchool.
 */
class PilotPanel {
  constructor(school) {
    this.school = school;
    this.root = createDiv().addClass("pilot-school");
    this.buildBar();
    this.buildSettings();
    this.buildActions();
    this.buildPodium();
    this.chart = new PilotChart(this.root);
    this.hide();
  }

  // --- Barre du haut ---

  buildBar() {
    const bar = createDiv().addClass("pilot-bar").parent(this.root);
    this.button(bar, "Menu", () => this.school.back());
    this.stats = createDiv().addClass("pilot-stats").parent(bar);
    this.generation = this.stat("Génération");
    this.alive = this.stat("Vivantes");
    this.best = this.stat("Meilleure fitness");
    this.record = this.stat("Record");
    this.speeds = createDiv().addClass("pilot-speeds").parent(bar);
    this.speedButtons = new Map();
    for (const speed of [1, 10, 50]) {
      const button = this.button(this.speeds, "×" + speed, () => this.school.setSpeed(speed));
      this.speedButtons.set(speed, button);
    }
    this.pause = this.button(this.speeds, "Pause", () => this.school.togglePause());
    this.gear = this.button(bar, "⚙", () => this.toggleSettings());
    this.gear.attribute("aria-label", "Réglages de l’entraînement");
    this.message = createDiv().addClass("pilot-message").attribute("role", "status").parent(this.root);
  }

  stat(label) {
    const box = createDiv().addClass("pilot-stat").parent(this.stats);
    createSpan(label).parent(box);
    return createElement("strong", "0").parent(box);
  }

  // --- Panneau ⚙ ---

  buildSettings() {
    const { settings } = this.school;
    this.inputs = new Map();
    this.settings = createElement("aside").addClass("pilot-settings").parent(this.root);
    this.settings.attribute("aria-label", "Réglages de l’entraînement");
    this.settings.elt.hidden = true;
    createElement("h2", "Apprentissage").parent(this.settings);
    const circuits = this.row("Circuit", createSelect());
    CaramelPath.circuits.forEach(({ name }, i) => circuits.option(name, String(i)));
    circuits.changed(() => this.school.chooseCircuit(Number(circuits.value())));
    this.slider("population", "Population", 20, 150, 10);
    this.slider("rays", "Rayons", 5, 11, 1);
    this.slider("neurons", "Neurones", 4, 20, 1);
    this.slider("layers", "Couches", 1, 2, 1);
    this.slider("rangeFactor", "Portée", 2, 7, 0.1);
    this.slider("mutation", "Mutation", 0, 0.5, 0.01);
    this.slider("seed", "Graine", 1, 99, 1);
    this.button(this.settings, "Relancer depuis zéro", () => this.school.learnFromScratch(), "primary");
    this.button(this.settings, "Cerveau fourni", () => this.school.useProvidedBrain());
    this.button(this.settings, "Sauvegarder", () => this.school.save());
    this.button(this.settings, "Charger", () => this.file.elt.click());
    this.file = createFileInput(file => this.school.load(file.file)).parent(this.settings);
    this.file.elt.hidden = true;
    createP("Mutation et portée agissent tout de suite. Les autres réglages relancent depuis zéro.")
      .parent(this.settings);
    this.writeSettings(settings);
  }

  row(label, input) {
    const row = createElement("label").addClass("pilot-row").parent(this.settings);
    createSpan(label).parent(row);
    input.parent(row);
    return input;
  }

  slider(key, label, low, high, step) {
    const input = this.row(label, createSlider(low, high, low, step));
    const output = createElement("output").parent(input.elt.parentElement);
    input.input(() => output.elt.textContent = this.format(Number(input.value())));
    input.changed(() => this.school.changeSetting(key, Number(input.value())));
    this.inputs.set(key, { input, output });
  }

  format(value) {
    return value.toLocaleString("fr-FR");
  }

  writeSettings(settings) {
    for (const [key, { input, output }] of this.inputs) {
      input.value(settings[key]);
      output.elt.textContent = this.format(settings[key]);
    }
  }

  toggleSettings(open = this.settings.elt.hidden) {
    this.settings.elt.hidden = !open;
    this.gear.attribute("aria-expanded", String(open));
    this.school.resize();
  }

  // --- Boutons principaux ---

  buildActions() {
    const actions = createDiv().addClass("pilot-actions").parent(this.root);
    this.test = this.button(actions, "Tester sur l’autre circuit", () => this.school.toggleTest());
    this.race = this.button(actions, "Course contre l’IA", () => this.school.toggleRace(), "primary");
    this.actions = actions;
  }

  button(parent, label, action, kind = "") {
    const button = createButton(label).parent(parent);
    if (kind) {
      button.addClass(kind);
    }
    button.elt.addEventListener("click", () => {
      action();
      // Sans cela, la barre d'espace ou les flèches agiraient encore sur le bouton pendant la course.
      button.elt.blur();
    });
    return button;
  }

  // --- Podium ---

  buildPodium() {
    this.podium = createDiv().addClass("game-overlay pilot-result").parent(this.root);
    this.podium.elt.hidden = true;
  }

  // « ranking » contient les voitures de la première à la dernière.
  showPodium(ranking, player) {
    this.podium.elt.replaceChildren();
    const card = createDiv().addClass("game-card").parent(this.podium);
    const place = ranking.indexOf(player) + 1;
    createElement("h1", place === 1 ? "Victoire !" : "Arrivée : " + place + "ᵉ sur " + ranking.length).parent(card);
    const steps = createDiv().addClass("race-podium").parent(card);
    for (const rank of [2, 1, 3]) {
      const car = ranking[rank - 1];
      const step = createDiv().addClass("race-podium-step").parent(steps);
      step.elt.dataset.rank = rank;
      step.elt.style.setProperty("--car", car.paint);
      createElement("strong", rank === 1 ? "1ᵉʳ" : rank + "ᵉ").parent(step);
      createSpan(car === player ? "Toi" : car.name).parent(step);
    }
    const choices = createDiv().addClass("game-actions").parent(card);
    this.button(choices, "Recommencer la course", () => this.school.startRace());
    this.button(choices, "Retour à l’entraînement", () => this.school.backToTraining());
    this.podium.elt.hidden = false;
    choices.elt.querySelector("button").focus();
  }

  hidePodium() {
    this.podium.elt.hidden = true;
  }

  // --- Mise à jour ---

  say(message) {
    this.setText(this.message, message);
  }

  setText(element, text) {
    const value = String(text);
    if (element.elt.textContent !== value) {
      element.elt.textContent = value;
    }
  }

  update() {
    const { evolution, mode, speed, paused } = this.school;
    this.setText(this.generation, evolution.generation);
    this.setText(this.alive, evolution.aliveCount + " / " + evolution.cars.length);
    this.setText(this.best, evolution.bestFitness.toFixed(1));
    this.setText(this.record, evolution.record.toFixed(1));
    for (const [value, button] of this.speedButtons) {
      button.attribute("aria-pressed", String(value === speed));
      button.elt.disabled = mode !== "train";
    }
    this.setText(this.pause, paused ? "Reprendre" : "Pause");
    this.setText(this.race, mode === "race" ? "Quitter la course" : "Course contre l’IA");
    this.setText(this.test, mode === "test" ? "Retour à l’entraînement" : "Tester sur l’autre circuit");
    this.test.elt.hidden = mode === "race";
  }

  /**
   * Zone libre pour le circuit : sous la barre, à côté ou au-dessus de la carte, et à gauche du panneau.
   * On garde la disposition qui donne le plus grand circuit.
   */
  freeArea(path) {
    const top = 98;
    const right = this.settings.elt.hidden || width < 760 ? 12 : this.settings.elt.offsetWidth + 24;
    const actions = 62;
    const card = this.chart.canvas.getBoundingClientRect();
    const beside = {
      x: card.width + 24,
      y: top,
      width: max(80, width - card.width - 24 - right),
      height: max(80, height - top - actions)
    };
    const above = {
      x: 12,
      y: top,
      width: max(80, width - 12 - right),
      height: max(80, height - top - max(actions, card.height + 24))
    };
    const scaleOf = area => min(
      area.width / (path.right - path.left),
      area.height / (path.bottom - path.top)
    );
    return scaleOf(beside) >= scaleOf(above) ? beside : above;
  }

  show() {
    this.root.elt.hidden = false;
  }

  hide() {
    this.root.elt.hidden = true;
  }
}
