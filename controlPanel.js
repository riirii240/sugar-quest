class ControlPanel {
  constructor(onDebug, onMonsterSize, onDonutSize) {
    this.root = createElement("details").addClass("panel");
    this.root.elt.open = true;
    createElement("summary", "Sugar Quest").parent(this.root);

    const modeLabel = createElement("label", "Étape / Mode démo").parent(this.root);
    const mode = createSelect().parent(this.root);
    mode.id("demo-mode");
    modeLabel.attribute("for", "demo-mode");
    mode.elt.disabled = true;

    this.addSize("Taille du monstre", "monster-size", onMonsterSize);
    this.addSize("Taille du donut", "donut-size", onDonutSize);
    this.debug = createCheckbox("Debug (D)", Vehicle.debug).parent(this.root);
    this.debug.changed(() => onDebug(this.debug.checked()));
  }

  addSize(label, id, onChange) {
    const row = createDiv().addClass("size").parent(this.root);
    createElement("label", label).attribute("for", id).parent(row);
    const slider = createSlider(0.5, 2, 1, 0.05).parent(row);
    slider.id(id);
    const value = createElement("output", "1,00×").attribute("for", id).parent(row);
    slider.input(() => {
      const scale = slider.value();
      value.html(scale.toFixed(2).replace(".", ",") + "×");
      onChange(scale);
    });
  }

  setDebug(enabled) {
    this.debug.checked(enabled);
  }
}
