const params = {
  mode: "base",
  monsterCount: 8,
  monsterSize: 1,
  donutSize: 1,
  maxSpeed: 6,
  maxForce: 0.2,
  fleeRadius: 150,
  chaseMonsterCount: 3,
  donutCount: 6,
  bouncingCount: 2,
  bouncingSize: 1,
  monsterSpeed: 5.5,
  monsterForce: 0.38,
  donutSpeed: 3.3,
  donutForce: 0.22,
  predictionFrames: 10,
  detectionRadius: 150,
  unlockSeconds: 5,
  visionRange: 390,
  visionAngle: 170,
  nearestOnly: false,
  keyboard: false,
  slowRadius: 100,
  stopDistance: 0,
  snakeLength: 1,
  tailSpacing: 25,
  babySpeed: 8,
  babyForce: 0.65,
  candyDetection: 115
};

let scenery;
let chase;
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
  const canvas = createCanvas(windowWidth, windowHeight);
  canvas.mousePressed(event => chase?.selectAt?.(mouseX, mouseY, event.shiftKey));
  pointer = createVector();
  preview = [new Monster(width * 0.3, height * 0.63), new Donut(width * 0.7, height * 0.47)];
  donuts = Array.from({ length: 12 }, () => new Donut(random(width), random(height)));
  scenery = new Scenery(vertexSource, fragmentSource);
  controls = new ControlPanel(params, setParam, setDebug);
  describe("En mode Seek, les monstres suivent le pointeur. En mode Flee, les donuts s'en éloignent lorsqu'il s'approche.");
}

function setParam(name, value) {
  const previous = params[name];
  params[name] = value;
  if (name === "mode") {
    chase?.remove();
    if (value === "ribbon-game") chase = new RibbonGame(params);
    else if (ARRIVAL_MODES[value]) chase = new ArrivalScene(value, params);
    else chase = CHASE_MODES[value] ? new ChaseScene(value, params) : null;
    if (chase) setDebug(true);
  } else if (name === "snakeLength") {
    chase?.setLength?.(value);
  } else if (chase?.rules.game) {
    chase.syncCounts(name, value, previous);
  }
  if (params.mode === "seek" && (name === "mode" || name === "monsterCount")) {
    while (monsters.length < params.monsterCount) {
      monsters.push(new Monster(random(width), random(height)));
    }
    monsters.length = params.monsterCount;
  }
}

function draw() {
  pointer.set(mouseX, mouseY);
  if (chase) {
    chase.step(pointer);
    chase.show(scenery);
    return;
  }
  scenery.show();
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
  if (event.target.closest?.("input, select, button, summary")) return;
  return chase?.keyPressed(event);
}

function windowResized() {
  const oldWidth = width;
  const oldHeight = height;
  resizeCanvas(windowWidth, windowHeight, true);
  // Replacer les agents proportionnellement lors du redimensionnement.
  for (const agent of [...preview, ...monsters, ...donuts]) {
    agent.pos.set(agent.pos.x * width / oldWidth, agent.pos.y * height / oldHeight);
  }
  chase?.resize(width / oldWidth, height / oldHeight);
  scenery.resize();
}
