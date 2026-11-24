// Chaque entrée fixe la mise en scène et partage les mêmes agents et comportements.
const CHASE_MODES = {
  pursue: {
    label: "Pursue",
    description: "Le monstre vise la future position du donut. Le point vert indique son avance.",
    monsters: 1, donuts: 1, bouncing: 0, cruise: true
  },
  evade: {
    label: "Evade",
    description: "Approche le monstre à la souris. Le donut fuit sa position future, indiquée en rouge.",
    monsters: 1, donuts: 1, bouncing: 0, pilot: true, evade: true
  },
  "pursue-evade": {
    label: "Pursue vs Evade (chat et souris)",
    description: "Le monstre anticipe le donut, qui anticipe à son tour le monstre.",
    monsters: 1, donuts: 1, bouncing: 0, evade: true, respawn: true
  },
  bouncing: {
    label: "BouncingDonut + plus proche",
    description: "Les monstres visent la cible la plus proche, avec ou sans ailes.",
    monsters: 2, donuts: 2, bouncing: 3, evade: true
  },
  vision: {
    label: "Champ de vision",
    description: "Le cône limite la chasse. Le cercle du donut déclenche la fuite et le halo mémorise le lock.",
    monsters: 2, donuts: 3, bouncing: 1, evade: true, vision: true
  },
  game: {
    label: "Jeu étape 2",
    description: "Croque tous les donuts. Clic ou Maj+clic pour sélectionner, A pour tous, Tab pour le suivant. Espace sprint, P pause, R rejouer.",
    evade: true, vision: true, game: true
  }
};
