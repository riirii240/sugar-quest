// Panneau de réglages, en haut à droite (R8). Chaque curseur écrit dans l'objet settings.
class ControlPanel {
  static sliders = [
    { key: "ringGap", label: "Distance d entre anneaux", min: 8, max: 34, step: 1 },
    { key: "headSpeed", label: "Vitesse de la tête", min: 2, max: 9, step: 0.1 },
    { key: "headForce", label: "Force de la tête", min: 0.1, max: 1.2, step: 0.02 },
    { key: "ringSpeed", label: "Vitesse des anneaux", min: 4, max: 16, step: 0.5 },
    { key: "ringForce", label: "Force des anneaux", min: 0.4, max: 4, step: 0.1 },
    { key: "fleeRadius", label: "Rayon de fuite des bonbons", min: 0, max: 240, step: 5 },
    { key: "enemyCount", label: "Nombre d'ennemis", min: 0, max: 10, step: 1 }
  ];

  constructor(parentId, gameSettings, actions) {
    this.settings = gameSettings;
    this.defaults = { ...gameSettings };
    this.rows = new Map();
    this.root = createDiv().parent(parentId).class("panel");
    createElement("h2", "Réglages").parent(this.root);
    this.createControls(actions);
    for (const slider of ControlPanel.sliders) this.addSlider(slider);

    this.debugBox = createCheckbox("Debug (touche D)", Vehicle.debug).parent(this.root).class("debug-box");
    this.debugBox.changed(() => {
      this.setDebug(this.debugBox.checked());
      this.debugBox.elt.querySelector("input").blur();
    });
    this.resetButton = createButton("Valeurs par défaut").parent(this.root);
    this.resetButton.mousePressed(() => this.reset());
    this.legend = this.createLegend();
    this.setDebug(Vehicle.debug);
  }

  createControls(actions) {
    const row = createElement("label").parent(this.root).class("row");
    createSpan("Diriger (touche M)").parent(row);
    this.controls = createSelect().parent(row);
    this.controls.option("souris", "mouse");
    this.controls.option("clavier", "keyboard");
    this.controls.changed(() => {
      this.controls.elt.blur();
      actions.setControls(this.controls.value());
    });
  }

  addSlider({ key, label, min, max, step }) {
    const row = createDiv().parent(this.root).class("slider-row");
    createElement("label", label).parent(row).attribute("for", key);
    const value = createSpan().parent(row).class("slider-value");
    const slider = createSlider(min, max, this.settings[key], step).parent(row).id(key);
    slider.input(() => {
      this.settings[key] = slider.value();
      value.html(this.settings[key]);
    });
    value.html(this.settings[key]);
    this.rows.set(key, { slider, value });
  }

  // Explique les couleurs du mode debug.
  createLegend() {
    const entries = [
      ["#e63946", "vitesse"], ["#2f9e6e", "arrive et slowRadius"], ["#3a86ff", "separate"], ["#4cc96f", "wander"],
      ["#ff7b00", "flee, places du V"], ["#d00000", "pursue, follow"], ["#ffd23f", "avoid"]
    ];
    const items = entries.map(([couleur, texte]) => `<li><i style="background:${couleur}"></i>${texte}</li>`);
    return createElement("ul", items.join("")).parent(this.root).class("legend");
  }

  // Remet les curseurs d'accord avec les valeurs (nouveau niveau, remise à zéro).
  refresh() {
    for (const [key, { slider, value }] of this.rows) {
      slider.value(this.settings[key]);
      value.html(this.settings[key]);
    }
  }

  // Met un curseur d'accord avec sa valeur si le jeu l'a changée.
  follow(key) {
    if (this.rows.get(key).slider.value() === this.settings[key]) return;
    this.refresh();
  }

  reset() {
    const { enemyCount, controls } = this.settings;
    Object.assign(this.settings, this.defaults, { enemyCount, controls });
    this.refresh();
  }

  // La touche M et la liste passent par ici : elles restent synchronisées.
  setControls(mode) {
    this.settings.controls = mode;
    this.controls.selected(mode);
  }

  // La touche D et la case passent toutes les deux par ici : elles restent synchronisées (R7).
  setDebug(isOn) {
    Vehicle.debug = isOn;
    this.debugBox.checked(isOn);
    if (isOn) this.legend.show();
    else this.legend.hide();
  }
}
