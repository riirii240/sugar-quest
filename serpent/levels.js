// Les trois niveaux du jeu. Ce fichier ne contient que des données.

// Taille fixe du monde, en pixels. Le CSS adapte l'affichage à l'écran.
const WORLD_WIDTH = 1200;
const WORLD_HEIGHT = 750;

// Cadence de la simulation
const FRAMES_PER_SECOND = 60;

/*
 * enemies : nombre d'ennemis au départ. Le curseur peut en ajouter, pris dans l'ordre de roster (en boucle).
 * paths : boucles de patrouille des hérissons. Chaque hérisson de roster donne l'indice de la sienne.
 */
const LEVELS = Object.freeze([
  {
    name: "Jardin",
    goal: 15,
    startRings: 5,
    food: 9,
    enemies: 2,
    roster: [{ kind: "ladybug", x: 1080, y: 110 }, { kind: "hedgehog", path: 0 }],
    paths: [[[760, 110], [1090, 250], [1060, 620], [740, 650]]],
    obstacles: [
      { x: 420, y: 190, r: 40, kind: "fleur" },
      { x: 590, y: 480, r: 34, kind: "rocher" },
      { x: 910, y: 400, r: 44, kind: "fleur" }
    ],
    colors: { ground: "#cdeec1", patch: "#bfe6b4", flowers: ["#ffb3cf", "#fff3b0", "#ffffff"], night: false }
  },
  {
    name: "Verger",
    goal: 25,
    startRings: 8,
    food: 12,
    enemies: 3,
    roster: [
      { kind: "ladybug", x: 1090, y: 100 }, { kind: "hedgehog", path: 0 },
      { kind: "ladybug", x: 1090, y: 660 }, { kind: "hedgehog", path: 1 }
    ],
    paths: [
      [[720, 90], [1120, 130], [1100, 330], [760, 320]],
      [[560, 460], [1080, 450], [1110, 640], [600, 670]]
    ],
    obstacles: [
      { x: 330, y: 170, r: 38, kind: "fleur" },
      { x: 560, y: 230, r: 32, kind: "rocher" },
      { x: 930, y: 220, r: 36, kind: "fleur" },
      { x: 840, y: 555, r: 34, kind: "rocher" },
      { x: 400, y: 590, r: 42, kind: "fleur" },
      { x: 170, y: 420, r: 28, kind: "rocher" }
    ],
    colors: { ground: "#ffe9d2", patch: "#ffdfc0", flowers: ["#ffb3a7", "#fff6c9", "#e4c8ff"], night: false }
  },
  {
    name: "Clair de lune",
    goal: 40,
    startRings: 18,
    food: 15,
    enemies: 5,
    roster: [
      { kind: "ladybug", x: 1090, y: 100 }, { kind: "hedgehog", path: 0 },
      { kind: "ladybug", x: 1090, y: 660 }, { kind: "hedgehog", path: 1 },
      { kind: "hedgehog", path: 2 }, { kind: "hedgehog", path: 3 }
    ],
    paths: [
      [[700, 80], [1120, 110], [1120, 300], [720, 290]],
      [[700, 480], [1110, 450], [1120, 660], [680, 670]],
      [[130, 90], [520, 90], [470, 270], [140, 260]],
      [[180, 480], [430, 470], [430, 690], [170, 700]]
    ],
    obstacles: [
      { x: 300, y: 180, r: 32, kind: "fleur" },
      { x: 590, y: 300, r: 32, kind: "rocher" },
      { x: 900, y: 190, r: 36, kind: "fleur" },
      { x: 900, y: 570, r: 38, kind: "fleur" },
      { x: 500, y: 560, r: 36, kind: "rocher" },
      { x: 305, y: 585, r: 34, kind: "fleur" },
      { x: 130, y: 400, r: 26, kind: "rocher" },
      { x: 830, y: 385, r: 26, kind: "rocher" },
      { x: 1080, y: 380, r: 26, kind: "rocher" }
    ],
    colors: { ground: "#6f76b8", patch: "#666da9", flowers: ["#c9c5ff", "#ffe9a8"], night: true }
  }
]);
