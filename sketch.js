let scenery;
let game;
let scenes;
let titleFont;
let vertexSource;
let fragmentSource;
let fpsBadge;
let fpsAt = 0;
let fpsFrames = 0;
let arenaFactor = 1;
let adaptiveQuality = false;
let lowFpsSince;
let recoveredSince;

function arenaWidth() { return width * arenaFactor; }
function arenaHeight() { return height * arenaFactor; }

function preload() {
  titleFont = loadFont("assets/Fredoka.ttf");
  vertexSource = loadStrings("shaders/screen.vert", undefined, () => {});
  fragmentSource = loadStrings("shaders/sugarCloud.frag", undefined, () => {});
}

function renderDensity(quality, w, h) {
  // La surface CSS et la physique gardent leur taille. Seule la définition de rendu varie.
  const budget = { high: 730000, standard: 365000, low: 210000 }[quality];
  return Math.min(1, Math.sqrt(budget / Math.max(1, w * h)));
}

function applyRenderQuality() {
  const density = renderDensity(game.settings.quality, width, height);
  if (density === pixelDensity()) return;
  pixelDensity(density);
  scenery.resize();
  scenes.activeWorld.path?.paint();
  scenes.activeWorld.maze?.resize();
}

function setup() {
  pixelDensity(renderDensity("standard", windowWidth, windowHeight));
  const canvas = createCanvas(windowWidth, windowHeight);
  frameRate(60);
  scenery = new Scenery(vertexSource, fragmentSource);
  scenes = new SceneManager(scenery, titleFont);
  game = scenes.activeWorld;
  fpsBadge = createDiv().addClass("fps-badge");
  fpsBadge.elt.hidden = true;
  canvas.mousePressed(event => scenes.click(event.offsetX, event.offsetY));
  window.addEventListener("blur", () => game.clearInput());
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) { game.tickTime = millis(); game.accumulator = 0; }
  });
  describe("Sugar Quest. Traverse quatre niveaux et affronte la Reine Acide. Dirige le monstre avec la souris ou les flèches. F change la formation, Espace déclenche le dash et P met en pause.");
}

function draw() {
  const now = millis();
  game = scenes.activeWorld;
  scenes.frame(mouseX, mouseY, deltaTime, now);
  showFps(now);
}

function showFps(now) {
  const badge = fpsBadge.elt;
  badge.hidden = !Vehicle.debug;
  fpsFrames++;
  if (now - fpsAt >= 500) {
    const fps = fpsFrames * 1000 / (now - fpsAt);
    if (Vehicle.debug) badge.textContent = Math.round(fps) + " FPS" + (adaptiveQuality ? " · adaptatif" : "");
    adjustQuality(fps, now);
    fpsAt = now;
    fpsFrames = 0;
  }
}

function adjustQuality(fps, now) {
  if (!(scenes.current instanceof SugarGame) || game.state !== "play") {
    lowFpsSince = recoveredSince = undefined;
    return;
  }
  lowFpsSince = fps < 55 ? (lowFpsSince ?? now) : undefined;
  recoveredSince = fps > 58 ? (recoveredSince ?? now) : undefined;
  const enabled = adaptiveQuality ? !(now - (recoveredSince ?? now) >= 7000)
    : now - (lowFpsSince ?? now) >= 2000;
  if (enabled === adaptiveQuality) return;
  adaptiveQuality = enabled;
  scenery.updateSkyResolution();
}

function mouseDragged() {
  if (scenes.current === scenes.arena) {
    scenes.click(mouseX, mouseY);
    return false;
  }
}

function keyPressed(event) {
  return scenes?.keyDown(event);
}

function keyReleased(event) {
  scenes?.activeWorld.keyUp(event);
}

function windowResized() {
  const oldWidth = width;
  const oldHeight = height;
  const density = renderDensity(game.settings.quality, windowWidth, windowHeight);
  if (density !== pixelDensity()) pixelDensity(density);
  resizeCanvas(windowWidth, windowHeight, true);
  scenes.resize(width / oldWidth, height / oldHeight);
  scenery.resize();
}
