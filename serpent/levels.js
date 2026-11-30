// Les trois niveaux du jeu. Ce fichier ne contient que des données.

// Taille fixe du monde, en pixels. Le CSS adapte l'affichage à l'écran.
const WORLD_WIDTH = 1200;
const WORLD_HEIGHT = 750;

// Cadence de la simulation
const FRAMES_PER_SECOND = 60;

/*
 * enemies : nombre d'ennemis au départ. waves : instants, en secondes, où un ennemi de plus arrive.
 * Le curseur peut aussi en ajouter. Ils sont pris dans l'ordre de roster (en boucle).
 * zones : où tirer les chemins de patrouille (centre et dimensions). Chaque hérisson de roster donne l'indice de sa zone.
 */
const LEVELS = Object.freeze([
  {
    name: "Jardin",
    goal: 15,
    startRings: 5,
    food: 7,
    enemies: 2,
    waves: [],
    roster: [{ kind: "ladybug", x: 1080, y: 110 }, { kind: "hedgehog", zone: 0 }],
    zones: [{ x: 900, y: 385, w: 480, h: 620 }],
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
    waves: [18],
    roster: [
      { kind: "ladybug", x: 1090, y: 100 }, { kind: "hedgehog", zone: 0 },
      { kind: "ladybug", x: 1090, y: 660 }, { kind: "hedgehog", zone: 1 }
    ],
    zones: [{ x: 900, y: 215, w: 520, h: 330 }, { x: 800, y: 560, w: 640, h: 320 }],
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
    food: 18,
    enemies: 3,
    waves: [30, 60],
    roster: [
      { kind: "ladybug", x: 1090, y: 100 }, { kind: "hedgehog", zone: 0 },
      { kind: "ladybug", x: 1090, y: 660 }, { kind: "hedgehog", zone: 1 },
      { kind: "hedgehog", zone: 2 }, { kind: "hedgehog", zone: 3 }
    ],
    zones: [{ x: 900, y: 200, w: 540, h: 330 }, { x: 880, y: 560, w: 560, h: 330 }, { x: 330, y: 190, w: 480, h: 280 }, { x: 300, y: 590, w: 420, h: 300 }],
    obstacles: [
      { x: 300, y: 180, r: 32, kind: "fleur" },
      { x: 590, y: 300, r: 32, kind: "rocher" },
      { x: 900, y: 190, r: 36, kind: "fleur" },
      { x: 900, y: 570, r: 38, kind: "fleur" },
      { x: 500, y: 560, r: 36, kind: "rocher" },
      { x: 305, y: 585, r: 34, kind: "fleur" },
      { x: 120, y: 480, r: 26, kind: "rocher" },
      { x: 830, y: 385, r: 26, kind: "rocher" },
      { x: 1080, y: 380, r: 26, kind: "rocher" }
    ],
    colors: { ground: "#6f76b8", patch: "#666da9", flowers: ["#c9c5ff", "#ffe9a8"], night: true }
  }
]);
