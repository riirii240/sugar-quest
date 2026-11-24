class ControlPanel {
  constructor(params, onChange, onDebug) {
    this.root = createElement("details").addClass("panel");
    this.root.elt.open = true;
    createElement("summary", "Sugar Quest").parent(this.root);

    createElement("label", "Étape / Mode démo").attribute("for", "demo-mode").parent(this.root);
    const mode = createSelect().parent(this.root);
    mode.id("demo-mode");
    mode.option("Base", "base");
    mode.option("Seek", "seek");
    mode.option("Flee", "flee");
    mode.selected(params.mode);

    const seek = createDiv().parent(this.root);
    const demos = createDiv().parent(this.root);
    const flee = createDiv().parent(this.root);
    const displayMode = () => {
      const current = mode.value();
      seek.elt.hidden = current !== "seek";
      demos.elt.hidden = current === "base";
      flee.elt.hidden = current !== "flee";
      onChange("mode", current);
    };
    mode.changed(displayMode);

    const add = (parent, label, name, min, max, step, suffix = "") => {
      this.addSlider(parent, label, name, min, max, params[name], step, suffix, onChange);
    };
    add(seek, "Nombre de monstres", "monsterCount", 1, 200, 1);
    add(demos, "Vitesse max", "maxSpeed", 0, 20, 0.01);
    add(demos, "Force max", "maxForce", 0, 10, 0.01);
    add(flee, "Rayon de fuite", "fleeRadius", 0, 500, 1, " px");
    add(this.root, "Taille des monstres", "monsterSize", 0.5, 2, 0.05, "×");
    add(this.root, "Taille des donuts", "donutSize", 0.5, 2, 0.05, "×");
    this.debug = createCheckbox("Debug (D)", Vehicle.debug).parent(this.root);
    this.debug.changed(() => onDebug(this.debug.checked()));

    const legend = createDiv().addClass("debug-legend").parent(this.root);
    createSpan("Vitesse actuelle").addClass("velocity-current").parent(legend);
    createSpan("Vitesse souhaitée").addClass("velocity-desired").parent(legend);
    this.legend = legend;
    this.setDebug(Vehicle.debug);
    displayMode();
  }

  addSlider(parent, label, name, min, max, initial, step, suffix, onChange) {
    const row = createDiv().addClass("size").parent(parent);
    createElement("label", label).attribute("for", name).parent(row);
    const slider = createSlider(min, max, initial, step).parent(row);
    slider.id(name);
    const decimals = step < 1 ? 2 : 0;
    const format = (value) => value.toFixed(decimals).replace(".", ",") + suffix;
    const output = createElement("output", format(initial)).attribute("for", name).parent(row);
    slider.input(() => {
      const value = slider.value();
      output.html(format(value));
      onChange(name, value);
    });
  }

  setDebug(enabled) {
    this.debug.checked(enabled);
    this.legend.elt.hidden = !enabled;
  }
}