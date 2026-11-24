class ControlPanel {
  constructor(params, onChange, onDebug) {
    this.root = createElement("details").addClass("panel");
    this.root.elt.open = windowWidth >= 580;
    createElement("summary", "Sugar Quest").parent(this.root);

    createElement("label", "Étape / Mode démo").attribute("for", "demo-mode").parent(this.root);
    const mode = createSelect().parent(this.root);
    mode.id("demo-mode");
    mode.option("Base", "base");
    mode.option("Seek", "seek");
    mode.option("Flee", "flee");
    for (const [value, scenario] of Object.entries(CHASE_MODES)) mode.option(scenario.label, value);
    for (const [value, scenario] of Object.entries(ARRIVAL_MODES)) mode.option(scenario.label, value);
    mode.selected(params.mode);

    const seek = createDiv().parent(this.root);
    const demos = createDiv().parent(this.root);
    const flee = createDiv().parent(this.root);
    const chase = createDiv().parent(this.root);
    const detection = createDiv().parent(chase);
    const vision = createDiv().parent(chase);
    const game = createDiv().parent(chase);
    const arrival = createDiv().parent(this.root);
    const snake = createDiv().parent(arrival);
    const spacing = createDiv().parent(arrival);
    const candy = createDiv().parent(arrival);
    const head = createDiv().parent(this.root);
    const displayMode = () => {
      const current = mode.value();
      seek.elt.hidden = current !== "seek";
      demos.elt.hidden = current !== "seek" && current !== "flee";
      flee.elt.hidden = current !== "flee";
      const arrivalMode = ARRIVAL_MODES[current];
      const scenario = CHASE_MODES[current] ?? arrivalMode;
      chase.elt.hidden = !scenario || (arrivalMode && !arrivalMode.game);
      arrival.elt.hidden = !arrivalMode;
      snake.elt.hidden = !["snake", "formation", "ribbon-game"].includes(current);
      spacing.elt.hidden = !["pair", "snake", "formation", "ribbon-game"].includes(current);
      candy.elt.hidden = current !== "ribbon-game";
      head.elt.hidden = !scenario;
      detection.elt.hidden = !scenario?.evade;
      vision.elt.hidden = !scenario?.vision;
      game.elt.hidden = !scenario?.game;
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
    add(chase, "Prédiction (frames)", "predictionFrames", 2, 30, 1);
    add(chase, "Vitesse max des donuts", "donutSpeed", 0, 20, 0.01);
    add(chase, "Force max des donuts", "donutForce", 0, 10, 0.01);
    add(chase, "Taille des donuts rebonds", "bouncingSize", 0.5, 2, 0.05, "×");
    add(detection, "Rayon de détection", "detectionRadius", 20, 600, 1, " px");
    add(detection, "Délai de délock", "unlockSeconds", 0, 15, 0.5, " s");
    this.addCheckbox(detection, "Fuir seulement le monstre le plus proche", "nearestOnly", params, onChange);
    add(vision, "Portée de vision des monstres", "visionRange", 50, 800, 1, " px");
    add(vision, "Angle de vision des monstres", "visionAngle", 10, 360, 1, "°");
    add(game, "Nombre de monstres", "chaseMonsterCount", 1, 30, 1);
    add(game, "Nombre de donuts ailés", "donutCount", 0, 30, 1);
    add(game, "Nombre de donuts rebonds", "bouncingCount", 0, 30, 1);
    this.addCheckbox(game, "Piloter au clavier (flèches)", "keyboard", params, onChange);
    add(arrival, "Rayon de freinage", "slowRadius", 10, 250, 1, " px");
    add(arrival, "Distance d'arrêt d", "stopDistance", 0, 100, 1, " px");
    add(head, "Vitesse max du chef", "monsterSpeed", 0, 20, 0.01);
    add(head, "Force max du chef", "monsterForce", 0, 10, 0.01);
    add(snake, "Longueur du serpent", "snakeLength", 0, 30, 1);
    add(spacing, "Espacement d", "tailSpacing", 0, 100, 1, " px");
    add(spacing, "Vitesse max des bébés", "babySpeed", 0, 25, 0.01);
    add(spacing, "Force max des bébés", "babyForce", 0, 10, 0.01);
    add(candy, "Rayon de détection des bonbons", "candyDetection", 0, 300, 1, " px");
    this.debug = createCheckbox("Debug (D)", Vehicle.debug).parent(this.root);
    this.debug.changed(() => onDebug(this.debug.checked()));

    const legend = createDiv().addClass("debug-legend").parent(this.root);
    createSpan("Vitesse actuelle").addClass("velocity-current").parent(legend);
    createSpan("Vitesse souhaitée").addClass("velocity-desired").parent(legend);
    this.legend = legend;
    this.setDebug(Vehicle.debug);
    displayMode();
  }

  addCheckbox(parent, label, name, params, onChange) {
    const checkbox = createCheckbox(label, params[name]).parent(parent);
    checkbox.changed(() => onChange(name, checkbox.checked()));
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
