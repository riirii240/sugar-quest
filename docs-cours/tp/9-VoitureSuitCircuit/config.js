// Paramètres historiques de l'entraînement.
const TOTAL = 100;
const MUTATION_RATE = 0.1;
const LIFESPAN = 25;
const SIGHT = 50;
const MAX_SPEED = 5;
const MAX_FORCE = 0.2;
const WALL_DISTANCE = 5;
const CHECKPOINT_DISTANCE = 5;
const SENSOR_FIRST_ANGLE = -45;
const SENSOR_END_ANGLE = 45;
const SENSOR_ANGLE_STEP = 15;

const CANVAS_WIDTH = 1200;
const CANVAS_HEIGHT = 800;
const TRACK_CHECKPOINT_COUNT = 60;
const TRACK_HALF_WIDTH = 60;
const TRACK_MIN_RADIUS = 100;
const TRACK_NOISE_SCALE = 4;
const TRACK_NOISE_OFFSET = 1000;
const MAX_TRAINING_CYCLES = 10;
const RACE_CONFIG = Object.freeze({
  defaultLaps: 3,
  minLaps: 1,
  maxLaps: 20,
  lights: 5,
  lightIntervalMs: 500,
  lightsHoldMs: 750,
  aiIdleMs: 12000,
  finishWindowMs: 45000,
  firstRowDistance: 13,
  rowSpacing: 24,
  laneOffset: 15
});
const AI_CONFIG = Object.freeze({
  inputCount: (SENSOR_END_ANGLE - SENSOR_FIRST_ANGLE) / SENSOR_ANGLE_STEP,
  outputs: Object.freeze(["accelerateur", "frein", "direction"]),
  brakeThreshold: 0.5,
  noProgressSteps: 150,
  episodeSteps: 1600,
  archiveSize: 10,
  maxImportBytes: 256_000,
  liveries: Object.freeze(["#7bbdff", "#ffc65b", "#69edac", "#cfadff", "#ff90bc"])
});

const PLAYER_CONFIG = Object.freeze({
  maxSpeed: 9,
  drsSpeed: 10.5,
  maxForce: 0.9,
  acceleration: 0.2,
  brakeForce: 0.43,
  pedalResponse: 0.15,
  drag: 0.018,
  drsDrag: 0.012,
  steeringRate: 0.08,
  gravelWidth: 12,
  gravelSpeed: 4.5,
  grassSpeed: 3,
  offTrackDeceleration: 0.3,
  asphaltGrip: 0.7,
  gravelGrip: 0.39,
  grassGrip: 0.25,
  speedScale: 33,
  gearSpeeds: Object.freeze([40, 75, 110, 145, 180, 220, 265, 330]),
  idleRpm: 1800,
  upshiftRpm: 10500,
  redlineRpm: 12000,
  downshiftMargin: 8
});
