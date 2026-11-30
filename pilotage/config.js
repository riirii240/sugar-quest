// Constantes du jeu. Ce fichier ne contient que des données, et aucun poids de réseau.

const WORLD_WIDTH = 1200;
const WORLD_HEIGHT = 750;
const STEPS_PER_SECOND = 60;

// Voitures : vitesses en pixels par pas, angles en radians.
const CAR = Object.freeze({
  maxSpeed: 5,
  maxForce: 0.22,
  acceleration: 0.09,
  braking: 0.2,
  maxTurn: 0.9,
  radius: 8
});

// Voiture du joueur : volant et pédale progressifs, angles tournés par pas.
const PLAYER = Object.freeze({
  maxForce: 0.45,
  acceleration: 0.11,
  topSpeedFade: 0.6,    // l'accélération faiblit avec la vitesse
  coasting: 0.988,      // sans pédale, la voiture ralentit doucement
  slowYaw: 0.1,
  fastYaw: 0.062,       // virage plus doux à haute vitesse
  wheelEase: 0.22,
  pedalEase: 0.06,
  mouseFullSpeedDistance: 75,
  cornerSlowdown: 0.5,
  cornerMinSpeed: 0.5,
  sightMargin: 4,
  creepSpeed: 0.3
});

// Capteurs : rayons répartis sur 180° devant la voiture.
const SENSORS = Object.freeze({ count: 7, range: 170, spread: Math.PI });

// Réseau : les rayons et la vitesse en entrée ; direction et vitesse voulue en sortie.
const NETWORK = Object.freeze({ inputs: SENSORS.count + 1, hidden: 8, outputs: 2, initialWeight: 1 });

// Algorithme génétique et essais.
const EVOLUTION = Object.freeze({
  elites: 2,
  tournamentSize: 5,
  crossoverRate: 0.7,
  mutationSigma: 0.4,
  lapsPerTrial: 2,
  maxSteps: 2600,
  stalledSteps: 90,
  stalledDistance: 20,
  pointsPerLap: 100,
  speedBonus: 100
});

const RACE = Object.freeze({ laps: 3, opponents: 3, countdownSteps: 180, rowGap: 30, laneOffset: 9, carGap: 24, resetAhead: 6,
  stalledSteps: 90, reverseSteps: 50, resetSteps: 240, reverseSpeed: 1.4, // blocage : marche arrière, puis remise en piste
  wallForce: 6, wallSoftness: 0.2, wallRoom: 1.5, wallFriction: 0.95 });

const TRACK = Object.freeze({
  width: 52,
  spacing: 10,        // distance entre deux points de la ligne centrale
  smoothing: 4,       // passes de lissage
  interpolation: 15,  // points par segment de la courbe de Catmull-Rom
  searchBehind: 4,    // fenêtre de recherche de la projection, en points
  searchAhead: 7,
  kerbAngle: 0.1
});

// Circuits originaux. Le premier point est la ligne de départ.
const CIRCUITS = Object.freeze({
  berlingot: Object.freeze({
    name: "Berlingot",
    points: [[300, 630], [500, 640], [660, 610], [760, 520], [890, 560], [1030, 620], [1110, 500], [1050, 350],
      [1090, 200], [970, 100], [800, 130], [720, 260], [570, 310], [470, 190], [330, 100], [170, 140],
      [110, 290], [230, 400], [130, 530]]
  }),
  reglisse: Object.freeze({
    name: "Réglisse",
    points: [[330, 650], [620, 660], [960, 650], [1110, 560], [1030, 440], [840, 420], [800, 310], [940, 260],
      [1100, 210], [1040, 90], [820, 80], [650, 150], [570, 300], [430, 370], [330, 280], [350, 140],
      [220, 80], [100, 190], [130, 420], [110, 570]]
  })
});

// Réglages modifiables depuis le panneau (R8).
const settings = {
  circuit: "berlingot",
  seed: 1,
  population: 60,
  mutationRate: 0.1,
  speed: 1,
  controls: "keyboard" // ou "mouse"
};
