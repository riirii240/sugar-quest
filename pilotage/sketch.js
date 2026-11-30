// Orchestration uniquement : création, boucle de dessin, événements (R6).

// Temps de calcul maximal par image : à ×50, l'affichage reste fluide.
const STEP_BUDGET_MS = 11;

// Touches de conduite, par position physique : KeyW, KeyA, KeyS et KeyD sont Z, Q, S et D sur un clavier AZERTY.
const DRIVING_KEYS = {
  ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down",
  KeyA: "left", KeyD: "right", KeyW: "up", KeyS: "down"
};

let track;
let training;
let archive;
let panel;
let overlay;
let race = null;
let isPaused = false;
let isTraining = false; // faux sur l'écran d'accueil
let infoLine;

function setup() {
  const canvas = createCanvas(WORLD_WIDTH, WORLD_HEIGHT);
  canvas.parent("stage");
  canvas.mousePressed(releaseFocus);
  frameRate(STEPS_PER_SECOND);
  textFont("Fredoka");
  infoLine = select("#info");

  archive = new BrainArchive();
  restartTraining();
  overlay = new Overlay("stage", {
    train: showTraining,
    race: requestRace,
    raceProvided: () => startRace(BrainArchive.provided(settings.circuit, RACE.opponents)),
    raceAnyway: () => startRace(archive.opponents(RACE.opponents)),
    replay: () => startRace(race.entries),
    home: showHome
  });
  panel = new ControlPanel("side", settings, {
    restart: restartAndTrain,
    toggleRace: () => race ? showTraining() : requestRace(),
    setControls,
    home: showHome,
    save: () => archive.download(),
    load: loadBrain
  });
  showHome();
}

// Repart de réseaux aléatoires.
function restartTraining() {
  if (track) track.dispose();
  race = null;
  track = new Track(CIRCUITS[settings.circuit]);
  archive.clear();
  training = new TrainingSession(track, settings.seed, settings, archive);
}

function restartAndTrain() {
  restartTraining();
  showTraining();
}

// =========================================================================
// Écrans
// =========================================================================
function showHome() {
  race = null;
  isTraining = false;
  overlay.showHome();
}

function showTraining() {
  race = null;
  isTraining = true;
  isPaused = false;
  overlay.hide();
}

function requestRace() {
  if (archive.hasLapChampion) startRace(archive.opponents(RACE.opponents));
  else overlay.showNoChampion(archive.opponents(1).length > 0);
}

function startRace(entries) {
  race = new Race(track, entries, settings);
  isPaused = false;
  overlay.hide();
  releaseFocus();
}

function setControls(mode) {
  panel.setControls(mode);
  if (race) race.player.releaseAll();
}

// Un curseur ou un bouton du panneau ne capture plus les touches.
function releaseFocus() {
  if (document.activeElement) document.activeElement.blur();
}

function loadBrain(content, fileName) {
  try {
    archive.importText(content);
    panel.say(`${fileName} : chargé. Il court contre toi, sans entrer dans la population.`);
  } catch (error) {
    panel.say(error.message);
  }
}

// =========================================================================
// Simulation et dessin
// =========================================================================

// Un pas de simulation : la boucle canonique du cours, sans le dessin.
function simulate(world) {
  for (const vehicle of world.vehicles) {
    vehicle.applyBehaviors(world);
    vehicle.update();
    vehicle.edges();
  }
  world.endStep();
}

function draw() {
  if (!isPaused && !overlay.isVisible) simulateFrame();
  track.show();
  const cars = race ? race.visible : training.vehicles;
  for (const car of cars) car.show();
  if (race) race.showMessage();
  else if (isTraining) showLeader();
  panel.refresh(training, archive, race !== null);
  showInfo();
}

function simulateFrame() {
  if (race) simulateRace();
  else simulateTraining();
}

function simulateRace() {
  simulate(race);
  if (race.isOver) overlay.showResult(race);
}

function simulateTraining() {
  const start = performance.now();
  for (let step = 0; step < settings.speed; step++) {
    simulate(training);
    if (performance.now() - start > STEP_BUDGET_MS) break;
  }
}

// Un cercle autour de la voiture de tête
function showLeader() {
  push();
  noFill();
  stroke("white");
  strokeWeight(2.5);
  circle(training.leader.pos.x, training.leader.pos.y, 34);
  pop();
}

function showInfo() {
  let content = `Entraînement sur ${track.name}, graine ${settings.seed}`;
  if (race) content = raceInfo();
  if (isPaused) content += " · pause";
  if (Vehicle.debug) content += ` · ${Math.round(frameRate())} FPS`;
  if (infoLine.html() !== content) infoLine.html(content);
}

function raceInfo() {
  const lap = Math.min(RACE.laps, Math.floor(race.player.laps) + 1);
  return `Tour ${lap} / ${RACE.laps} · position ${race.playerRank} / ${race.cars.length}`;
}

// =========================================================================
// Événements
// =========================================================================
function mouseMoved() {
  if (race) race.mouseTarget.aimAt(mouseX, mouseY);
}

function mouseDragged() {
  mouseMoved();
}

function isTyping(event) {
  return event.target instanceof HTMLInputElement && event.target.type === "number";
}

// Commande de conduite d'une touche, ou null. Maj+D reste le debug, et D aussi en mode souris.
function drivingCommand(event) {
  if (!race || isTyping(event)) return null;
  if (event.code === "KeyD" && (event.shiftKey || race.isMouse)) return null;
  return DRIVING_KEYS[event.code] || null;
}

function keyPressed(event) {
  const command = drivingCommand(event);
  if (command) {
    if (race.isMouse) setControls("keyboard"); // toucher le clavier suffit pour reprendre la main
    race.player.press(command, true);
    return false; // la page ne défile pas
  }
  if (isTyping(event)) return true;
  const letter = event.key.toLowerCase();
  if (event.key === "Escape") showHome();
  else if (letter === "r" && race) race.player.needsReset = true;
  else if (letter === "d") panel.setDebug(!Vehicle.debug);
  else if (letter === "p") isPaused = !isPaused;
  else if (letter === "m") setControls(settings.controls === "mouse" ? "keyboard" : "mouse");
  return true;
}

// Une touche relâchée est toujours oubliée, même si le mode a changé entre-temps.
function keyReleased(event) {
  const name = DRIVING_KEYS[event.code];
  if (!race || !name || isTyping(event)) return true;
  race.player.press(name, false);
  return false;
}

// p5 ignore les répétitions d'une touche maintenue : sans ceci, elles feraient défiler la page ou bouger un curseur.
function blockDefaultAction(event) {
  if (drivingCommand(event)) event.preventDefault();
}

// Quitter la fenêtre relâche toutes les touches.
function releaseKeys() {
  if (race) race.player.releaseAll();
}

window.addEventListener("keydown", blockDefaultAction);
window.addEventListener("blur", releaseKeys);
