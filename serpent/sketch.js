// Orchestration uniquement : création, boucle de dessin, événements (R6).

// Touches de direction, par position physique : KeyW, KeyA, KeyS et KeyD sont Z, Q, S et D sur un clavier AZERTY.
const DIRECTION_KEYS = {
  ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down",
  KeyA: "left", KeyD: "right", KeyW: "up", KeyS: "down"
};

let game;
let hud;
let panel;

function setup() {
  const canvas = createCanvas(WORLD_WIDTH, WORLD_HEIGHT);
  canvas.parent("stage");
  canvas.mousePressed(useMouse);
  frameRate(FRAMES_PER_SECOND);
  textFont("Fredoka");

  game = new Game(settings);
  panel = new ControlPanel("side", settings, { setControls });
  hud = new Hud({
    play: playLevel,
    resume: () => game.togglePause(),
    menu: () => loadLevel(game.levelIndex)
  });
  panel.refresh();
}

function loadLevel(index) {
  game.load(index);
  panel.refresh();
}

function playLevel(index) {
  loadLevel(index);
  game.target.aimAt(mouseX, mouseY);
  game.start();
  releaseFocus();
}

function setControls(mode) {
  panel.setControls(mode);
  game.target.releaseAll();
}

// Cliquer dans le jeu redonne la main à la souris, et retire le focus du panneau.
function useMouse() {
  releaseFocus();
  if (game.isPlaying) setControls("mouse");
}

function releaseFocus() {
  if (document.activeElement) document.activeElement.blur();
}

function draw() {
  game.scenery.show();
  game.beginStep();
  panel.follow("enemyCount"); // une vague a pu arriver

  // Boucle canonique du cours. Le dessin vient après tous les déplacements : le corps relie des positions à jour.
  const { vehicles } = game;
  for (const vehicle of vehicles) {
    if (!game.canMove(vehicle)) continue;
    vehicle.applyBehaviors(game);
    vehicle.update();
    vehicle.edges();
  }
  game.snake.showOutline();
  for (const vehicle of vehicles) vehicle.show();

  game.endStep();
  hud.refresh(game);
}

// =========================================================================
// Événements
// =========================================================================
function mouseMoved() {
  if (game) game.target.aimAt(mouseX, mouseY);
}

function mouseDragged() {
  mouseMoved();
}

// Direction d'une touche, ou null. En mode souris, D reste la touche de debug (R7) ; au clavier, c'est Maj+D.
function directionOf(event) {
  if (!game || !game.isPlaying) return null;
  if (event.code === "KeyD" && (event.shiftKey || settings.controls === "mouse")) return null;
  return DIRECTION_KEYS[event.code] || null;
}

function keyPressed(event) {
  const direction = directionOf(event);
  if (direction) {
    if (settings.controls === "mouse") setControls("keyboard"); // toucher le clavier suffit pour prendre la main
    game.target.press(direction, true);
    return false; // la page ne défile pas
  }
  const letter = event.key.toLowerCase();
  if (letter === "d") panel.setDebug(!Vehicle.debug);
  else if (letter === "f" && game.isPlaying) game.snake.toggleV();
  else if (letter === "p") game.togglePause();
  else if (letter === "m") setControls(settings.controls === "mouse" ? "keyboard" : "mouse");
  else if (letter === "r" && game.state !== "menu") playLevel(game.levelIndex);
  else if (event.key === "Escape") loadLevel(game.levelIndex);
  return true;
}

// Une touche relâchée est toujours oubliée, même si le mode a changé entre-temps.
function keyReleased(event) {
  const name = DIRECTION_KEYS[event.code];
  if (!game || !name) return true;
  game.target.press(name, false);
  return !game.isPlaying;
}

// p5 ignore les répétitions d'une touche maintenue : sans ceci, elles feraient défiler la page ou bouger un curseur.
function blockDefaultAction(event) {
  if (directionOf(event)) event.preventDefault();
}

// Le jeu se met en pause et oublie les touches quand on quitte la fenêtre.
function windowBlurred() {
  if (!game) return;
  game.target.releaseAll();
  if (game.isPlaying) game.togglePause();
}

window.addEventListener("keydown", blockDefaultAction);
window.addEventListener("blur", windowBlurred);
