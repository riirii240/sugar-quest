const WORLD = Object.freeze({ width: 1200, height: 800, margin: 100 });
const TRAINING = Object.freeze({
  population: 50,
  mutationRate: 0.15,
  tournamentSize: 5,
  successRate: 0.6,
  noCheckpointSteps: 1200,
  stalledSteps: 120
});
const CAR_CONFIG = Object.freeze({
  speed: 6,
  force: 0.5,
  rayCount: 5,
  sight: 150,
  fov: Math.PI / 1.5,
  hiddenNodes: 20,
  legacyOutputs: 2
});
const AI = Object.freeze({
  commands: Object.freeze(["accelerateur", "frein", "direction"]),
  archiveSize: 8,
  maxCycles: 10,
  brakeThreshold: 0.5,
  fileBudget: 256000,
  colors: Object.freeze(["#7bbdff", "#ffd06f", "#7ae4af", "#c6aaff"])
});
const TRACK_CONFIG = Object.freeze({
  difficulty: 5,
  width: 100,
  maxAttempts: 50000,
  checkpointStep: 4,
  kerbAngle: 0.3, // virage minimal (radians) à partir duquel on dessine des vibreurs
  surfaceResolution: 1, // carte des surfaces : cases par unité du monde
  skidSegments: 400 // traits de traces de pneus conservés par Path2D (voir TrackRenderer.addSkid)
});

// Circuits fixes originaux, inspirés de Grands Prix réels (points lissés par Catmull-Rom).
// Le premier segment est la ligne droite des stands ; `start` est la fraction de la boucle où se place le départ.
const CIRCUITS = Object.freeze({
  monza: Object.freeze({
    name: "Autodrome rapide (inspiré de Monza)", maxWidth: 90, smooth: 2, start: 0.04,
    points: [[150, 650], [450, 655], [750, 650], [840, 640], [880, 610], [850, 580], [900, 555],
      [1000, 550], [1090, 500], [1100, 400], [1060, 330], [1000, 320], [980, 270], [940, 210],
      [870, 190], [800, 230], [740, 300], [680, 320], [620, 260], [560, 200], [480, 190],
      [430, 230], [470, 280], [400, 320], [300, 330], [220, 300], [160, 340], [130, 420],
      [130, 520], [150, 600]]
  }),
  monaco: Object.freeze({
    name: "Circuit urbain (inspiré de Monaco)", maxWidth: 60, smooth: 2, start: 0.04,
    points: [[200, 560], [420, 570], [640, 560], [820, 540], [900, 480], [960, 400], [940, 320],
      [860, 280], [780, 300], [720, 260], [640, 200], [540, 190], [470, 240], [380, 230],
      [300, 260], [250, 330], [300, 400], [240, 440], [170, 480]]
  })
});

const ARCADE = Object.freeze({
  drsSpeed: 10.5, maxForce: 0.9,
  acceleration: 0.2, braking: 0.43, pedalResponse: 0.15,
  drag: 0.018, drsDrag: 0.012, turnRate: 0.08, steeringMinSpeed: 1.5,
  gravelWidth: 12, offTrackDeceleration: 0.3,
  surfaces: Object.freeze({
    asphalt: Object.freeze({ grip: 0.7, speed: 9 }),
    gravel: Object.freeze({ grip: 0.39, speed: 4.5 }),
    grass: Object.freeze({ grip: 0.25, speed: 3 })
  }),
  kmhPerUnit: 33, idleRpm: 1800, shiftRpm: 10500, redlineRpm: 12000,
  downshiftMargin: 8,
  gears: Object.freeze([40, 75, 110, 145, 180, 220, 265, 330])
});

// Déroulement de la course : feux, tours, grille et fin de manche (durées en pas de simulation, 60 par seconde).
const RACE = Object.freeze({
  laps: 3, maxLaps: 10, fps: 60,
  lightCount: 5, lightInterval: 60, lightsHold: 90,
  gridSlots: 9, gridFirstRow: 10, gridRowGap: 22, gridMaxLane: 15, gridWallMargin: 12,
  stallSeconds: 25, finishGrace: 40, goDisplaySeconds: 2
});

// Caméra de suivi : zoom par rapport à la vue « circuit entier », anticipation selon la vitesse, douceur du glissement.
// responsiveness : vitesse de rattrapage (par seconde, indépendante du framerate) ; speedZoomOut : recul de la caméra à pleine vitesse.
const CAMERA = Object.freeze({ zoom: 2.6, lookAhead: 14, responsiveness: 6, speedZoomOut: 0.22 });

// Boucle de jeu à pas fixe : la simulation avance par pas de 1/60 s quel que soit l'écran (60, 120, 144 Hz) ;
// le dessin interpole entre deux pas. maxSteps évite la « spirale de la mort » après une pause.
const SIM = Object.freeze({ stepMs: 1000 / 60, maxSteps: 5, maxFrameMs: 100 });

// Densité de pixels maximale du canvas (les écrans Retina en demandent 2 à 3 : coûteux sans gain visible ici).
const RENDER = Object.freeze({ maxPixelDensity: 1.5 });

// Noms des surfaces, dans l'ordre de la carte des surfaces de Track (0 herbe, 1 gravier, 2 asphalte).
const SURFACE_NAMES = Object.freeze(["grass", "gravel", "asphalt"]);
