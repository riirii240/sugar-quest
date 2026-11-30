let track;
let generationCount = 0;
let population = [];
let savedVehicles = [];
let cycles = 1;
let mode = "training";
let player;
let lapTimer;
let telemetryHud;
let brainArchive;
let brainStatus;
let exportBrains;
let raceStatus;
let opponents = [];
let brainImportSequence = 0;
const sessionSectorTimes = new WeakMap();
const drivingKeys = new Set();
const drivingKeyNames = new Set(["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d", " "]);

function setup() {
  const canvas = createCanvas(CANVAS_WIDTH, CANVAS_HEIGHT);
  canvas.parent("track-view");
  canvas.elt.tabIndex = 0;
  tf.setBackend("cpu");

  track = new Track(width, height);
  brainArchive = new BrainArchive();
  for (let i = 0; i < TOTAL; i++) {
    const controller = new NeuralNetwork(AI_CONFIG.inputCount, AI_CONFIG.inputCount * 2, AI_CONFIG.outputs.length);
    population.push(new AICar(track, { controller, training: true }));
  }

  const speedSlider = createSlider(1, MAX_TRAINING_CYCLES, cycles);
  speedSlider.id("training-speed");
  speedSlider.parent("training-controls");
  speedSlider.input(() => {
    cycles = Number(speedSlider.value());
  });

  const modeSelect = document.getElementById("driving-mode");
  const trainingControls = document.getElementById("training-controls");
  const playerHelp = document.getElementById("player-help");
  const resetPlayer = document.getElementById("reset-player");
  raceStatus = document.getElementById("race-status");
  brainStatus = document.getElementById("brain-status");
  exportBrains = document.getElementById("export-brains");
  exportBrains.addEventListener("click", () => saveJSON(brainArchive.export(), "grand-prix-cerveaux.json"));
  const importBrains = document.getElementById("import-brains");
  importBrains.addEventListener("change", () => {
    const file = importBrains.files[0];
    importBrains.value = "";
    if (file) loadBrainFile(file);
  });
  updateBrainStatus();
  telemetryHud = new TelemetryHud(document.getElementById("telemetry"));
  modeSelect.value = mode;
  modeSelect.addEventListener("change", () => {
    mode = modeSelect.value;
    drivingKeys.clear();
    const driving = mode !== "training";
    trainingControls.hidden = driving;
    playerHelp.hidden = !driving;
    resetPlayer.hidden = !driving;
    raceStatus.hidden = mode !== "race";
    if (driving) {
      resetDrivingSession();
      canvas.elt.focus();
    } else {
      releaseOpponents();
      telemetryHud.setVisible(false);
    }
  });
  resetPlayer.addEventListener("click", () => {
    drivingKeys.clear();
    resetDrivingSession();
    canvas.elt.focus();
  });
  window.addEventListener("keydown", handleDrivingKeyDown);
  window.addEventListener("keyup", (event) => drivingKeys.delete(event.key.toLowerCase()));
  window.addEventListener("blur", () => drivingKeys.clear());
  canvas.elt.addEventListener("blur", () => drivingKeys.clear());
}

async function loadBrainFile(file) {
  const sequence = ++brainImportSequence;
  try {
    if (file.size > AI_CONFIG.maxImportBytes) throw new Error("Fichier JSON trop volumineux.");
    const data = JSON.parse(await file.text());
    if (sequence !== brainImportSequence) return;
    brainArchive.import(data);
    updateBrainStatus("Import réussi.");
  } catch (error) {
    if (sequence !== brainImportSequence) return;
    updateBrainStatus(error instanceof SyntaxError ? "JSON illisible." : error.message);
  }
}

function updateBrainStatus(message = "") {
  const count = brainArchive.entries.length;
  exportBrains.disabled = count === 0;
  const summary = count === 0 ? "Aucun cerveau disponible. Terminez une génération ou importez un fichier JSON."
    : count + (count === 1 ? " cerveau disponible" : " cerveaux disponibles") + " pour le prochain départ.";
  brainStatus.textContent = message ? message + " " + summary : summary;
}

function releaseOpponents() {
  for (const opponent of opponents) opponent.dispose();
  opponents = [];
}

function resetDrivingSession() {
  releaseOpponents();
  player = new PlayerCar(track);
  if (mode === "race") {
    for (const [index, { brain }] of brainArchive.entries.entries()) {
      const lateral = 14 * (index % 5 - 2);
      const longitudinal = 22 * (1 + Math.floor(index / 5));
      const start = p5.Vector.fromAngle(track.startHeading + HALF_PI, lateral)
        .add(track.start)
        .sub(p5.Vector.fromAngle(track.startHeading, longitudinal));
      opponents.push(new AICar(track, {
        start,
        controller: NeuralNetwork.fromJSON(brain),
        livery: AI_CONFIG.liveries[index % AI_CONFIG.liveries.length]
      }));
    }
    raceStatus.textContent = opponents.length
      ? opponents.length + (opponents.length === 1 ? " adversaire" : " adversaires") + " avec cerveaux figés."
      : "Aucun adversaire. Terminez une génération ou importez des cerveaux, puis replacez-vous au départ.";
  }
  if (!sessionSectorTimes.has(track)) {
    sessionSectorTimes.set(track, track.sectorEnds.map(() => Infinity));
  }
  const now = millis();
  lapTimer = new LapTimer(track, sessionSectorTimes.get(track), player.pos, now);
  telemetryHud.setVisible(true);
  telemetryHud.render(player, lapTimer, now);
}

function draw() {
  if (mode !== "training") {
    background("#253b30");
    const left = drivingKeys.has("arrowleft") || drivingKeys.has("a");
    const right = drivingKeys.has("arrowright") || drivingKeys.has("d");
    player.applyBehaviors(track, {
      throttle: drivingKeys.has("arrowup") || drivingKeys.has("w"),
      brake: drivingKeys.has("arrowdown") || drivingKeys.has("s"),
      steering: Number(right) - Number(left),
      drs: drivingKeys.has(" ")
    });
    player.update();
    for (const opponent of opponents) {
      opponent.applyBehaviors(track);
      opponent.update(track);
    }
    const now = millis();
    lapTimer.update(player.pos, now);
    track.showDrivingSurface();
    track.show();
    track.showSectorGates();
    for (const opponent of opponents) opponent.show();
    opponents[0]?.showSensors();
    player.show();
    player.showVelocity();
    telemetryHud.render(player, lapTimer, now);
    return;
  }

  background(0);
  for (let step = 0; step < cycles; step++) {
    for (const vehicle of population) {
      vehicle.applyBehaviors(track);
      vehicle.update(track);
    }

    for (let i = population.length - 1; i >= 0; i--) {
      if (population[i].dead || population[i].finished) {
        savedVehicles.push(population.splice(i, 1)[0]);
      }
    }

    if (population.length === 0) {
      brainArchive.capture(savedVehicles);
      updateBrainStatus();
      track = new Track(width, height);
      population = nextGeneration(savedVehicles, track);
      savedVehicles = [];
      generationCount++;
    }
  }

  track.show();
  let bestVehicle = population[0];
  for (const vehicle of population) {
    vehicle.show();
    if (vehicle.fitness > bestVehicle.fitness) bestVehicle = vehicle;
  }
  bestVehicle.showSensors();

  fill(255);
  textSize(24);
  noStroke();
  text("Génération " + generationCount, 10, 50);
  if (Vehicle.debug) text("Fitness " + bestVehicle.fitness.toFixed(2), 10, 80);
}

function handleDrivingKeyDown(event) {
  const name = event.key.toLowerCase();
  if (event.target instanceof Element && event.target.closest("input, select, button, textarea, [contenteditable]")) {
    return;
  }
  if (name === "d" && (mode === "training" || event.shiftKey)) {
    if (!event.repeat) Vehicle.debug = !Vehicle.debug;
    event.preventDefault();
    return;
  }
  if (mode !== "training" && drivingKeyNames.has(name)) {
    drivingKeys.add(name);
    event.preventDefault();
  }
}
