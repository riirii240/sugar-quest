// Les trois niveaux du jeu. Ce fichier ne contient que des données.

// Taille fixe du monde, en pixels. Le CSS adapte l'affichage à l'écran.
const WORLD_WIDTH = 1200;
const WORLD_HEIGHT = 750;

// Cadence de la simulation, sert à convertir les secondes en images.
const FRAMES_PER_SECOND = 60;

// L'enclos est le même partout : sa porte est sur le côté gauche.
const PEN = Object.freeze({ x: 950, y: 265, w: 200, h: 220, wing: 170 });

const LEVELS = Object.freeze([
  {
    name: "Prairie",
    sheep: 25,
    goal: 0.8,
    seconds: 120,
    wolves: 0,
    groups: [{ x: 380, y: 375, radius: 170 }],
    obstacles: [],
    colors: { ground: "#cdeec1", patch: "#bfe6b4", flowers: ["#ffb3cf", "#fff3b0", "#ffffff"], night: false }
  },
  {
    name: "Forêt",
    sheep: 30,
    goal: 0.75,
    seconds: 150,
    wolves: 1,
    groups: [{ x: 250, y: 560, radius: 110 }, { x: 380, y: 250, radius: 110 }],
    obstacles: [
      { x: 560, y: 190, r: 38, kind: "arbre" },
      { x: 690, y: 470, r: 34, kind: "arbre" },
      { x: 560, y: 610, r: 40, kind: "arbre" },
      { x: 730, y: 140, r: 32, kind: "arbre" },
      { x: 170, y: 160, r: 36, kind: "arbre" },
      { x: 730, y: 660, r: 30, kind: "rocher" },
      { x: 330, y: 640, r: 26, kind: "rocher" }
    ],
    colors: { ground: "#b5dfb9", patch: "#a6d4ac", flowers: ["#ffd0e0", "#e0f7d4"], night: false }
  },
  {
    name: "Nuit",
    sheep: 40,
    goal: 0.7,
    seconds: 180,
    wolves: 3,
    groups: [{ x: 180, y: 180, radius: 100 }, { x: 220, y: 600, radius: 100 }, { x: 560, y: 390, radius: 100 }],
    obstacles: [
      { x: 620, y: 230, r: 34, kind: "arbre" },
      { x: 640, y: 560, r: 36, kind: "arbre" },
      { x: 160, y: 620, r: 32, kind: "arbre" },
      { x: 740, y: 120, r: 28, kind: "rocher" },
      { x: 740, y: 640, r: 28, kind: "rocher" }
    ],
    colors: { ground: "#6f76b8", patch: "#666da9", flowers: ["#c9c5ff", "#ffe9a8"], night: true }
  }
]);
