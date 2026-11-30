// Panneau de droite (R8) : état de l'entraînement, réglages, courbe, réseau, cerveaux et course.
class ControlPanel {
  static speeds = [1, 10, 50];

  constructor(parentId, panelSettings, actions) {
    this.settings = panelSettings;
    this.actions = actions;
    this.root = createDiv().parent(parentId).class("panel");
    this.shown = new Map();
    this.createStatus();
    this.createSpeedButtons();
    this.createCharts();
    this.createBrainButtons();
    this.createSettings();
    this.setDebug(Vehicle.debug);
  }

  // =========================================================================
  // Construction
  // =========================================================================
  createStatus() {
    const list = createElement("dl").parent(this.root).class("status");
    const add = (label) => {
      createElement("dt", label).parent(list);
      return createElement("dd", "").parent(list);
    };
    this.generation = add("Génération");
    this.alive = add("Vivantes");
    this.best = add("Meilleure fitness");
    this.firstLap = add("Premier tour bouclé");
  }

  createSpeedButtons() {
    const row = createDiv().parent(this.root).class("buttons");
    this.speedButtons = ControlPanel.speeds.map((speed) => {
      const button = this.createAction(`×${speed}`, () => this.setSpeed(speed), row);
      return { speed, button };
    });
    this.raceButton = this.createAction("Course contre l'IA", () => this.actions.toggleRace(), this.root);
    this.raceButton.class("main");
    this.createAction("Accueil du jeu", () => this.actions.home(), this.root).class("wide");
    this.controls = createSelect().parent(this.createRow(this.root, "Conduire (touche M)"));
    this.controls.option("clavier", "keyboard");
    this.controls.option("souris", "mouse");
    this.controls.changed(() => {
      this.controls.elt.blur();
      this.actions.setControls(this.controls.value());
    });
    this.setSpeed(this.settings.speed);
  }

  createCharts() {
    const legend = FitnessChart.series.map(({ label, color: couleur }) =>
      `<span><i style="background:${couleur}"></i>${label}</span>`).join("");
    createElement("h2", "Fitness par génération").parent(this.root);
    createDiv(legend).parent(this.root).class("legend");
    this.chart = new FitnessChart(this.createCanvas(252, 130));
    this.chart.draw();
    createElement("h2", "Réseau de la voiture de tête").parent(this.root);
    this.network = new NetworkView(this.createCanvas(252, 170));
  }

  createCanvas(canvasWidth, canvasHeight) {
    const canvas = createElement("canvas").parent(this.root).elt;
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
    return canvas;
  }

  createBrainButtons() {
    const row = createDiv().parent(this.root).class("buttons");
    this.saveButton = this.createAction("Sauvegarder", () => this.actions.save(), row);
    this.createAction("Charger", () => this.fileInput.elt.click(), row);
    this.fileInput = createInput("", "file").parent(this.root).attribute("accept", ".json").hide();
    this.fileInput.elt.addEventListener("change", () => this.readFile(this.fileInput.elt.files[0]));
    this.message = createP("").parent(this.root).class("message").attribute("role", "status");
  }

  createSettings() {
    this.debugBox = createCheckbox("Debug (touche D)", Vehicle.debug).parent(this.root).class("debug-box");
    this.debugBox.changed(() => this.setDebug(this.debugBox.checked()));
    const details = createElement("details").parent(this.root);
    createElement("summary", "Réglages").parent(details);
    this.circuit = createSelect().parent(this.createRow(details, "Circuit"));
    for (const [id, { name }] of Object.entries(CIRCUITS)) this.circuit.option(name, id);
    this.circuit.changed(() => {
      this.settings.circuit = this.circuit.value();
      this.actions.restart();
    });
    this.createSlider(details, "mutationRate", "Taux de mutation", 0, 0.5, 0.01);
    this.createSlider(details, "population", "Population (gén. suivante)", 20, 120, 10);
    this.seed = createInput(String(this.settings.seed), "number").parent(this.createRow(details, "Graine"));
    const row = createDiv().parent(details).class("buttons");
    this.createAction("Recommencer à zéro", () => this.restart(), row);
    this.createAction("Graine au hasard", () => this.restartAtRandom(), row);
  }

  createRow(parent, label) {
    const row = createElement("label").parent(parent).class("row");
    createSpan(label).parent(row);
    return row;
  }

  createSlider(parent, key, label, min, max, step) {
    const row = this.createRow(parent, label);
    const value = createSpan(String(this.settings[key])).parent(row).class("value");
    const slider = createSlider(min, max, this.settings[key], step).parent(row);
    slider.input(() => {
      this.settings[key] = slider.value();
      value.html(String(slider.value()));
    });
  }

  createAction(label, action, parent) {
    const button = createButton(label).parent(parent);
    button.elt.addEventListener("click", () => {
      button.elt.blur(); // les flèches et Espace restent pour la course
      action();
    });
    return button;
  }

  // =========================================================================
  // Actions
  // =========================================================================
  setSpeed(speed) {
    this.settings.speed = speed;
    for (const entry of this.speedButtons) entry.button.elt.classList.toggle("active", entry.speed === speed);
  }

  // La touche M et la liste passent par ici : elles restent synchronisées.
  setControls(mode) {
    this.settings.controls = mode;
    this.controls.selected(mode);
  }

  restart() {
    this.settings.seed = Math.floor(Number(this.seed.value())) || 1;
    this.seed.value(String(this.settings.seed));
    this.actions.restart();
  }

  restartAtRandom() {
    const seedLimit = 100000;
    this.seed.value(String(1 + Math.floor(Math.random() * seedLimit)));
    this.restart();
  }

  async readFile(file) {
    if (!file) return;
    const isTooBig = file.size > BrainArchive.maxFileBytes;
    this.actions.load(isTooBig ? "" : await file.text(), file.name);
    this.fileInput.elt.value = ""; // permet de recharger le même fichier
  }

  // La touche D et la case passent par ici : elles restent synchronisées (R7).
  setDebug(isOn) {
    Vehicle.debug = isOn;
    this.debugBox.checked(isOn);
  }

  // =========================================================================
  // Affichage
  // =========================================================================
  refresh(training, archive, isRacing) {
    this.write(this.generation, String(training.generation));
    this.write(this.alive, `${training.alive} / ${training.cars.length}`);
    this.write(this.best, this.bestText(training));
    const firstLap = training.firstLapGeneration;
    this.write(this.firstLap, firstLap === null ? "pas encore" : `génération ${firstLap}`);
    this.write(this.raceButton, isRacing ? "Quitter la course" : "Course contre l'IA");
    this.saveButton.elt.disabled = archive.champion === null;
    if (this.chartLength !== training.history.length || this.chartSource !== training) {
      this.chartLength = training.history.length;
      this.chartSource = training;
      this.chart.update(training.history);
    }
    this.network.update(training.leader.brain);
  }

  bestText(training) {
    const record = Math.max(0, ...training.history.map((point) => point.best));
    return `${training.bestFitness.toFixed(0)} (record ${Math.max(record, training.bestFitness).toFixed(0)})`;
  }

  // On ne touche au DOM que si le texte a changé.
  write(element, value) {
    if (this.shown.get(element) === value) return;
    this.shown.set(element, value);
    element.html(value);
  }

  say(content) {
    this.message.html("");
    this.message.elt.textContent = content;
  }
}
