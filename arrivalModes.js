const ARRIVAL_MODES = {
  arrive: {
    label: "Arrive (souris)",
    description: "Approche la souris. Le cercle montre où le monstre commence à freiner."
  },
  pair: {
    label: "2 véhicules",
    description: "Le chef rejoint la souris et le bébé rejoint le chef avec la distance d'arrêt choisie.",
    length: 1
  },
  snake: {
    label: "Serpent n véhicules",
    description: "Chaque bébé rejoint le précédent. Les anneaux et leurs liens s'affinent vers la queue."
  },
  spacing: {
    label: "Paramètre d (0 vs 25)",
    description: "Déplace la souris puis immobilise-la. Les deux bandes comparent d = 0 et d = 25, affichés sous leurs chefs.",
    length: 1,
    compare: true
  },
  formation: {
    label: "Formation V",
    description: "Les cinq bébés rejoignent des étoiles qui tournent avec le cap du chef. F bascule la formation.",
    formation: true
  },
  "ribbon-game": {
    label: "Jeu étape 3",
    description: "Croque donuts et bonbons pour grandir. F bascule Serpent / Escadrille. A sélectionne tout, Espace sprinte, P suspend et R rejoue.",
    game: true, evade: true, vision: true
  }
};
