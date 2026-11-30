// Orchestration uniquement : création, boucle de dessin, événements (R6).

// Temps de calcul maximal par image : à ×50, l'affichage reste fluide.
const STEP_BUDGET_MS = 11;
const ARROWS = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };

let track;
let training;
let archive;
let panel;
let race = null;
let isPaused = false;
let infoLine;

function setup() {
  const canvas = createCanvas(WORLD_WIDTH, WORLD_HEIGHT);
  canvas.parent("stage");
  frameRate(STEPS_PER_SECOND);
  textFont("Fredoka");
  infoLine = select("#info");

  archive = new BrainArchive();
  restartTraining();
  panel = new ControlPanel("side", settings, {
    restart: restartTraining,
    toggleRace,
    save: () => archive.download(),
    load: loadBrain
  });
}

// Repart de réseaux aléatoires.
function restartTraining() {
  if (track) track.dispose();
  race = null;
  track = new Track(CIRCUITS[settings.circuit]);
  archive.clear();
  training = new TrainingSession(track, settings.seed, settings, archive);
}

function toggleRace() {
  race = race ? null : new Race(track, archive.opponents(RACE.opponents));
  isPaused = false;
  const isWeak = archive.opponents(1).every((entry) => entry.fitness < EVOLUTION.pointsPerLap);
  panel.say(race && isWeak ? "Ces IA n'ont pas encore bouclé un tour : elles vont sans doute caler." : "");
}

function loadBrain(content, fileName) {
  try {
    archive.importText(content);
    panel.say(`${fileName} : chargé. Il court contre toi, sans entrer dans la population.`);
  } catch (error) {
    panel.say(error.message);
  }
}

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
  if (!isPaused) simulateFrame();
  track.show();
  const cars = race ? race.cars : training.vehicles;
  for (const car of cars) car.show();
  if (race) race.showMessage();
  else showLeader();
  panel.refresh(training, archive, race !== null);
  showInfo();
}

function simulateFrame() {
  if (race) {
    if (!race.isOver) simulate(race);
    return;
  }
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
  const { player } = race;
  if (race.isOver) {
    const seconds = (player.finishSteps / STEPS_PER_SECOND).toFixed(1);
    return `Arrivée : tu es ${race.playerRank}e sur ${race.cars.length} en ${seconds} s. Échap pour quitter.`;
  }
  const lap = Math.min(RACE.laps, Math.floor(player.laps) + 1);
  return `Tour ${lap} / ${RACE.laps} · position ${race.playerRank} / ${race.cars.length}`;
}

function keyPressed(event) {
  if (race && ARROWS[event.key]) {
    race.player.press(ARROWS[event.key], true);
    return false; // la page ne défile pas
  }
  if (event.target instanceof HTMLInputElement && event.target.type === "number") return true;
  if (event.key === "Escape" && race) toggleRace();
  else if (event.key.toLowerCase() === "r" && race) race.player.needsReset = true;
  else if (event.key.toLowerCase() === "d") panel.setDebug(!Vehicle.debug);
  else if (event.key.toLowerCase() === "p") isPaused = !isPaused;
  return true;
}

function keyReleased(event) {
  if (race && ARROWS[event.key]) race.player.press(ARROWS[event.key], false);
}
