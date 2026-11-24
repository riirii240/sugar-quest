const params = {
  mode: "base",
  monsterCount: 8,
  monsterSize: 1,
  donutSize: 1,
  maxSpeed: 6,
  maxForce: 0.2,
  fleeRadius: 150
};

let scenery;
let preview;
let monsters = [];
let donuts;
let pointer;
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
  pointer = createVector();
  preview = [new Monster(width * 0.3, height * 0.63), new Donut(width * 0.7, height * 0.47)];
  donuts = Array.from({ length: 12 }, () => new Donut(random(width), random(height)));
  scenery = new Scenery(vertexSource, fragmentSource);
  controls = new ControlPanel(params, setParam, setDebug);
  describe("En mode Seek, les monstres suivent le pointeur. En mode Flee, les donuts s'en éloignent lorsqu'il s'approche.");
}

function setParam(name, value) {
  params[name] = value;
  if (params.mode === "seek" && (name === "mode" || name === "monsterCount")) {
    while (monsters.length < params.monsterCount) {
      monsters.push(new Monster(random(width), random(height)));
    }
    monsters.length = params.monsterCount;
  }
}

function draw() {
  scenery.show();
  pointer.set(mouseX, mouseY);
  const seekMode = params.mode === "seek";
  const fleeMode = params.mode === "flee";
  const agents = seekMode ? monsters : fleeMode ? donuts : preview;

  if (fleeMode && Vehicle.debug) {
    push();
    noFill();
    stroke("#653787");
    drawingContext.setLineDash([6, 5]);
    circle(pointer.x, pointer.y, params.fleeRadius * 2);
    pop();
  }

  for (const agent of agents) {
    agent.setSize(agent instanceof Monster ? params.monsterSize : params.donutSize);
    agent.maxSpeed = params.maxSpeed;
    agent.maxForce = params.maxForce;
    if (seekMode) agent.applyBehaviors(pointer);
    if (fleeMode) agent.applyBehaviors(pointer, params.fleeRadius);
    agent.update();
    agent.edges();
    agent.show();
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
  // Replacer les agents proportionnellement lors du redimensionnement.
  for (const agent of [...preview, ...monsters, ...donuts]) {
    agent.pos.set(agent.pos.x * width / oldWidth, agent.pos.y * height / oldHeight);
  }
  scenery.resize();
}