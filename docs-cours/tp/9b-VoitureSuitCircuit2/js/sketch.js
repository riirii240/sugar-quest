const settings = {
  maxSpeed: CAR_CONFIG.speed,
  difficulty: TRACK_CONFIG.difficulty,
  roadWidth: TRACK_CONFIG.width,
  cycles: 1,
  laps: RACE.laps,
  circuit: "procedural"
};
let training;
let mode = "training";
let player;
let race = null;
let raceBoard;
let camera;
let hud;
let debugToggle;
let accumulator = 0; // temps de simulation en attente (ms), voir draw()
let opponents = [];
let archive;
let brainSelect;
let exportBrain;
let brainStatus;
let raceStatus;
let importSequence = 0;
const drivingKeys = new Set();
const drivingKeyNames = new Set(["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d", " "]);

function setup() {
  pixelDensity(Math.min(window.devicePixelRatio || 1, RENDER.maxPixelDensity));
  const canvas = createCanvas(windowWidth, windowHeight);
  canvas.parent("canvas-container");
  tf.setBackend("cpu");
  Vehicle.debug = false;
  camera = new Camera();
  hud = new Hud();
  archive = new BrainArchive();
  training = new TrainingSession(newTrack(), settings.maxSpeed, archive);

  bindRange("speedSlider", "speedVal", "maxSpeed");
  // Générer un circuit est coûteux : on attend la fin du glissement du curseur.
  const regenerateLater = debounce(regenerateTrack, 160);
  bindRange("diffSlider", "diffVal", "difficulty", regenerateLater);
  bindRange("widthSlider", "widthVal", "roadWidth", regenerateLater);
  bindRange("cycleSlider", "cycleVal", "cycles");
  bindRange("lapSlider", "lapVal", "laps", () => { if (mode === "race") resetPlayer(); });
  document.getElementById("lapSlider").max = RACE.maxLaps;
  raceBoard = new RaceBoard();
  const lapControl = document.getElementById("lap-control");
  setupPanel();
  const circuitSelect = document.getElementById("circuit");
  circuitSelect.append(...Object.entries(CIRCUITS).map(([id, circuit]) => new Option(circuit.name, id)));
  circuitSelect.addEventListener("change", () => {
    settings.circuit = circuitSelect.value;
    document.getElementById("diffSlider").disabled = settings.circuit !== "procedural";
    regenerateTrack();
  });
  document.getElementById("new-circuit").addEventListener("click", () => {
    // « Nouveau circuit » régénère toujours un tracé procédural.
    circuitSelect.value = settings.circuit = "procedural";
    document.getElementById("diffSlider").disabled = false;
    regenerateTrack();
  });

  const modeSelect = document.getElementById("mode");
  const playerControls = document.getElementById("player-controls");
  const resetButton = document.getElementById("reset-player");
  const speedSlider = document.getElementById("speedSlider");
  const cycleSlider = document.getElementById("cycleSlider");
  cycleSlider.max = AI.maxCycles;
  raceStatus = document.getElementById("race-status");
  setupBrainControls();
  canvas.elt.tabIndex = 0;
  modeSelect.value = mode;
  modeSelect.addEventListener("change", () => {
    mode = modeSelect.value;
    drivingKeys.clear();
    playerControls.hidden = mode === "training";
    speedSlider.disabled = mode !== "training";
    cycleSlider.disabled = mode !== "training";
    raceStatus.hidden = mode !== "race";
    lapControl.hidden = mode !== "race";
    if (mode !== "training") {
      resetPlayer();
      canvas.elt.focus();
    } else {
      releaseOpponents();
      race = null;
      raceBoard.hide();
    }
  });
  resetButton.addEventListener("click", () => {
    resetPlayer();
    canvas.elt.focus();
  });
  window.addEventListener("keydown", handleDrivingKeyDown);
  window.addEventListener("keyup", (event) => drivingKeys.delete(event.key.toLowerCase()));
  window.addEventListener("blur", () => drivingKeys.clear());
  canvas.elt.addEventListener("blur", () => drivingKeys.clear());
}

// Panneau de réglages repliable et case « Debug » synchronisée avec les raccourcis D / Maj+D.
function setupPanel() {
  const panel = document.getElementById("ui");
  const toggle = document.getElementById("ui-toggle");
  toggle.addEventListener("click", () => {
    const collapsed = panel.classList.toggle("collapsed");
    toggle.setAttribute("aria-expanded", String(!collapsed));
    toggle.textContent = collapsed ? "Réglages ▸" : "Réglages ▾";
  });
  debugToggle = document.getElementById("debug-toggle");
  debugToggle.checked = Vehicle.debug;
  debugToggle.addEventListener("change", () => { Vehicle.debug = debugToggle.checked; });
}

function setupBrainControls() {
  brainSelect = document.getElementById("brain-select");
  exportBrain = document.getElementById("export-brain");
  brainStatus = document.getElementById("brain-status");
  const importBrain = document.getElementById("import-brain");
  exportBrain.addEventListener("click", async () => {
    const entry = archive.entries[Number(brainSelect.value)];
    if (!entry) return;
    try {
      await archive.download(entry);
      brainStatus.textContent = "Les fichiers .json et .bin sont prêts.";
    } catch (error) {
      brainStatus.textContent = error.message;
    }
  });
  importBrain.addEventListener("change", () => {
    const files = Array.from(importBrain.files);
    importBrain.value = "";
    if (files.length) loadBrainFiles(files);
  });
  updateBrainControls();
}

async function loadBrainFiles(files) {
  const sequence = ++importSequence;
  try {
    const entry = await archive.read(files);
    if (sequence !== importSequence) return;
    archive.imported = entry;
    updateBrainControls("Cerveau importé. Il sera utilisé au prochain départ.");
  } catch (error) {
    if (sequence === importSequence) brainStatus.textContent = error.message;
  }
}

function updateBrainControls(message) {
  const entries = archive.entries;
  const options = entries.map((entry, index) => new Option(entry.name ?? "Fitness " + entry.score.toFixed(1), index));
  brainSelect.replaceChildren(...options);
  brainSelect.disabled = exportBrain.disabled = entries.length === 0;
  brainStatus.textContent = message ?? (entries.length
    ? entries.length + " cerveau(x) disponible(s)." : "Terminez une génération ou importez un modèle.");
}

function bindRange(sliderId, valueId, parameter, onChange) {
  const slider = document.getElementById(sliderId);
  const display = document.getElementById(valueId);
  slider.value = settings[parameter];
  display.textContent = settings[parameter];
  slider.addEventListener("input", () => {
    settings[parameter] = Number(slider.value);
    display.textContent = settings[parameter];
    onChange?.();
  });
}

function newTrack() {
  return new Track(settings.difficulty, settings.roadWidth, settings.circuit === "procedural" ? null : settings.circuit);
}

function regenerateTrack() {
  training.reset(newTrack(), settings.maxSpeed);
  if (mode !== "training") resetPlayer();
}

function releaseOpponents() {
  for (const opponent of opponents) opponent.dispose();
  opponents = [];
}

function resetPlayer() {
  drivingKeys.clear();
  releaseOpponents();
  const track = training.track;
  race = null;
  raceBoard.hide();
  if (mode !== "race") {
    player = new PlayerCar(track);
    return;
  }
  // Grille de départ : le joueur en pole, les adversaires derrière lui.
  const pole = track.gridSlot(0);
  player = new PlayerCar(track, pole);
  player.heading = pole.angle;
  for (const [index, entry] of archive.entries.entries()) {
    const slot = track.gridSlot(index + 1);
    const opponent = AICar.fromArchive(track, archive, entry, { start: slot, livery: AI.colors[index % AI.colors.length] });
    opponent.heading = slot.angle;
    opponents.push(opponent);
  }
  race = new Race(track, player, opponents, settings.laps);
  raceStatus.textContent = opponents.length
    ? opponents.length + " adversaire(s) à poids figés."
    : "Aucun adversaire. Entraînez ou importez un cerveau, puis replacez-vous au départ.";
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

function handleDrivingKeyDown(event) {
  if (event.target instanceof Element && event.target.closest("input, select, button, textarea, [contenteditable]")) return;
  const key = event.key.toLowerCase();
  if (key === "d" && (mode === "training" || event.shiftKey)) {
    if (!event.repeat) {
      Vehicle.debug = !Vehicle.debug;
      debugToggle.checked = Vehicle.debug;
    }
    event.preventDefault();
  } else if (key === "c" && mode !== "training") {
    if (!event.repeat) camera.toggle();
    event.preventDefault();
  } else if (mode !== "training" && drivingKeyNames.has(key)) {
    drivingKeys.add(key);
    event.preventDefault();
  }
}

function playerControls() {
  const pressed = (first, second) => Number(drivingKeys.has(first) || drivingKeys.has(second));
  return {
    throttle: pressed("arrowup", "w"),
    brake: pressed("arrowdown", "s"),
    steering: pressed("arrowright", "d") - pressed("arrowleft", "a"),
    drs: drivingKeys.has(" ")
  };
}

// Boucle à pas fixe : on rattrape le temps écoulé par pas de 1/60 s, puis on dessine en interpolant
// entre les deux derniers pas (alpha). Le jeu garde la même vitesse sur un écran 60, 120 ou 144 Hz et reste fluide.
function draw() {
  accumulator += Math.min(deltaTime, SIM.maxFrameMs);
  let steps = 0;
  while (accumulator >= SIM.stepMs && steps < SIM.maxSteps) {
    simulate();
    accumulator -= SIM.stepMs;
    steps++;
  }
  if (steps === SIM.maxSteps) accumulator = 0; // trop de retard (onglet en pause…) : on abandonne le surplus
  render(accumulator / SIM.stepMs);
}

// Un pas de simulation (physique, course, entraînement).
function simulate() {
  const track = training.track;
  if (race) {
    race.step(playerControls());
    player.leaveSkidMarks(track);
  } else if (mode !== "training") {
    player.applyBehaviors(track, playerControls());
    player.update();
    player.leaveSkidMarks(track);
  } else {
    const generation = training.generation;
    for (let cycle = 0; cycle < settings.cycles; cycle++) training.step(settings.maxSpeed);
    if (generation !== training.generation) updateBrainControls();
  }
}

function render(alpha) {
  const track = training.track;
  const driving = mode !== "training";
  background("#2b5839");
  if (driving) {
    player.interpolate(alpha);
    for (const opponent of opponents) opponent.interpolate(alpha);
  } else {
    for (const car of training.cars) car.interpolate(alpha);
  }
  if (race && frameCount % 6 === 0) raceBoard.update(race);
  camera.update(track, driving ? player : null);
  push();
  camera.apply();
  track.showDrivingSurface();
  if (driving) {
    if (Vehicle.debug) track.show();
    for (const opponent of opponents) opponent.show(false);
    player.show();
  } else {
    if (Vehicle.debug) {
      track.showTiles();
      track.show();
    }
    for (const car of training.cars) {
      if (car !== training.leader) car.show(false);
    }
    if (training.leader) training.leader.show(true);
  }
  pop();

  hud.update({ mode, player, track, training, camera, cars: minimapCars() });
}

// Voitures affichées sur la mini-carte : le joueur et les adversaires encore en course.
function minimapCars() {
  if (mode === "training") return [];
  return [{ pos: player.pos, color: "#ff4355", isPlayer: true },
    ...opponents.filter((car) => !car.dead).map((car) => ({ pos: car.pos, color: car.livery, isPlayer: false }))];
}
