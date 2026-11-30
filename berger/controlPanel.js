// Panneau de réglages, en haut à droite (R8). Chaque curseur écrit dans l'objet settings.
class ControlPanel {
  static sliders = [
    { key: "fearRadius", label: "Rayon de peur", min: 60, max: 220, step: 5 },
    { key: "separationWeight", label: "Poids séparation", min: 0, max: 4, step: 0.1 },
    { key: "alignWeight", label: "Poids alignement", min: 0, max: 4, step: 0.1 },
    { key: "cohesionWeight", label: "Poids cohésion", min: 0, max: 4, step: 0.1 },
    { key: "shepherdSpeed", label: "Vitesse du berger", min: 2, max: 9, step: 0.1 },
    { key: "sheepSpeed", label: "Vitesse des moutons", min: 1, max: 5, step: 0.1 },
    { key: "wolfSpeed", label: "Vitesse des loups", min: 1, max: 5, step: 0.1 },
    { key: "wolfCount", label: "Nombre de loups", min: 0, max: 6, step: 1 }
  ];

  constructor(parentId, gameSettings) {
    this.settings = gameSettings;
    this.defaults = { ...gameSettings };
    this.rows = new Map();
    this.root = createDiv().parent(parentId).class("panel");
    createElement("h2", "Réglages").parent(this.root);
    for (const slider of ControlPanel.sliders) this.addSlider(slider);

    this.debugBox = createCheckbox("Debug (touche D)", Vehicle.debug).parent(this.root).class("debug-box");
    this.debugBox.changed(() => this.setDebug(this.debugBox.checked()));
    this.resetButton = createButton("Valeurs par défaut").parent(this.root);
    this.resetButton.mousePressed(() => this.reset());
    this.legend = this.createLegend();
    this.setDebug(Vehicle.debug);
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
      ["#e63946", "vitesse"], ["#3a86ff", "flocking et voisinage"], ["#4cc96f", "wander"],
      ["#ff7b00", "flee"], ["#d00000", "evade, pursue"], ["#ffd23f", "avoid"],
      ["#8d5524", "clôtures"], ["#2f9e6e", "arrive"]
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

  reset() {
    const { wolfCount } = this.settings;
    Object.assign(this.settings, this.defaults, { wolfCount });
    this.refresh();
  }

  // La touche D et la case passent toutes les deux par ici : elles restent synchronisées (R7).
  setDebug(isOn) {
    Vehicle.debug = isOn;
    this.debugBox.checked(isOn);
    if (isOn) this.legend.show();
    else this.legend.hide();
  }
}
