let scenery;
let monster;
let donut;
let controls;
let vertexSource;
let fragmentSource;

function preload() {
  vertexSource = loadStrings("shaders/screen.vert", undefined, () => {});
  fragmentSource = loadStrings("shaders/sugarCloud.frag", undefined, () => {});
}

function setup() {
  pixelDensity(1);
  createCanvas(windowWidth, windowHeight);
  monster = new Monster(width * 0.3, height * 0.63);
  donut = new Donut(width * 0.7, height * 0.47);
  scenery = new Scenery(vertexSource, fragmentSource);
  controls = new ControlPanel(setDebug, (size) => monster.setSize(size), (size) => donut.setSize(size));
  describe("Un monstre violet et un donut ailé au-dessus de collines roses et d'un sol en biscuit.");
}

function draw() {
  scenery.show();
  for (const character of [monster, donut]) {
    character.update();
    character.edges();
    character.show();
  }
}

function setDebug(enabled) {
  Vehicle.debug = enabled;
  controls.setDebug(enabled);
}

function keyPressed(event) {
  if (!event.repeat && (key === "d" || key === "D")) setDebug(!Vehicle.debug);
}

function windowResized() {
  const oldWidth = width;
  const oldHeight = height;
  resizeCanvas(windowWidth, windowHeight, true);
  // Replacer les aperçus proportionnellement lors du redimensionnement.
  for (const character of [monster, donut]) {
    character.pos.set(character.pos.x * width / oldWidth, character.pos.y * height / oldHeight);
  }
  scenery.resize();
}
