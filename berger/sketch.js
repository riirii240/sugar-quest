// Orchestration uniquement : création, boucle de dessin, événements (R6).

let game;
let hud;
let panel;

function setup() {
  const canvas = createCanvas(WORLD_WIDTH, WORLD_HEIGHT);
  canvas.parent("stage");
  frameRate(FRAMES_PER_SECOND);
  textFont("Fredoka");

  game = new Game(settings);
  panel = new ControlPanel("side", settings);
  hud = new Hud({
    play: playLevel,
    resume: () => game.togglePause(),
    menu: () => loadLevel(game.levelIndex)
  });
}

function loadLevel(index) {
  game.load(index);
  panel.refresh();
}

function playLevel(index) {
  loadLevel(index);
  game.target.aimAt(mouseX, mouseY);
  game.start();
}

function draw() {
  game.scenery.show();
  if (game.isAnimated) game.beginStep();

  // Boucle canonique du cours
  for (const vehicle of game.vehicles) {
    if (game.isAnimated) {
      vehicle.applyBehaviors(game);
      vehicle.update();
      vehicle.edges();
    }
    vehicle.show();
  }

  if (game.isAnimated) game.endStep();
  hud.refresh(game);
}

function mouseMoved() {
  if (game) game.target.aimAt(mouseX, mouseY);
}

function mouseDragged() {
  mouseMoved();
}

function keyPressed() {
  if (key === " ") {
    if (game.isPlaying) game.shepherd.dash();
    return false; // la page ne défile pas
  }
  const letter = key.toLowerCase();
  if (letter === "d") panel.setDebug(!Vehicle.debug);
  else if (letter === "p") game.togglePause();
  else if (letter === "r" && game.state !== "menu") playLevel(game.levelIndex);
  return true;
}

// Le jeu se met en pause quand on quitte l'onglet.
function windowBlurred() {
  if (game && game.isPlaying) game.togglePause();
}

window.addEventListener("blur", windowBlurred);
