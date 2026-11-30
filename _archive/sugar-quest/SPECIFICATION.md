# Sugar Quest : spécification

Deux jeux p5.js, accessibles depuis l'écran titre. À ouvrir avec un serveur statique (Live Server).
Les anciens mondes sont dans `_archive/`.

## Jeu 1 : École de pilotage neuronale

Une population de voitures apprend à boucler un circuit, sans aucun poids réglé à la main.

| Principe | Fichier | TP d'origine |
|---|---|---|
| Capteurs : rayons sur 180°, distances entre 0 et 1 | `pilotRay.js` | 9 |
| Réseau dense, activation tanh | `pilotBrain.js` | 9b |
| Boucle capteurs, réseau, force de pilotage | `neuralCar.js` | 1, 9, 9b |
| Projection et progression sur le chemin | `caramelPath.js`, `raceCar.js` | 5-1, 5-3 |
| Murs et grille de recherche | `roadWalls.js` | 9 |
| Fitness, sélection, croisement, mutation | `pilotEvolution.js`, `neuralCar.js` | 8, 10 |
| Cônes mobiles du circuit Fraise | `pilotCone.js` | 3 |
| Écran, réglages, courbe et course | `pilotSchool.js`, `pilotPanel.js`, `pilotChart.js`, `pilotRace.js` | |

Règles de l'apprentissage :

- **Génération 1** : 100 % de réseaux aléatoires, poids uniformes entre -1 et 1.
- **Essai** : deux tours au plus. La voiture meurt en cas de collision ou sans progrès pendant 2 s.
- **Fitness** : distance projetée (200 points par tour) + 60 par tour + petit bonus de vitesse (5 % au plus).
- **Sélection** : roulette proportionnelle à la fitness au carré. Les deux meilleurs sont conservés.
- **Croisement** : un point de coupe. **Mutation** : gaussienne, écart-type 0,35, taux réglable.
- **Reproductible** : la simulation utilise les coordonnées du modèle, pas celles de la fenêtre.

Options : deux circuits, test sur l'autre circuit, course de trois tours contre les cinq meilleurs cerveaux.
Tant qu'aucune voiture n'a bouclé un tour, la course utilise l'équipe fournie et l'écran le signale.

## Jeu 2 : Collines du Serpent

Cinq vagues de 36 s, puis le Baron Réglisse. Trois contacts au dash le battent. Limite : quatre minutes.

| Agent | Comportements | TP d'origine |
|---|---|---|
| Serpent | arrive, ou force au clavier | 1, 3 |
| Anneaux | arrive à distance fixe, séparation | 3, 7 |
| Alliés | pursue dans un champ de vision, wander | 2, 4 |
| Donuts ailés | wander, evade, hide | 2, 4, 6 |
| Bonbons | wander, flee | 1, 4 |
| Chasseur réglisse | pursue, hide, séparation | 2, 6, 7 |
| Gardien gélatine | seek dans sa zone, arrive vers son poste | 1, 3 |
| Piquants | séparation, alignement, cohésion, seek | 1, 7 |
| Bonbon acide, fantôme | seek, pursue, wander | 1, 2, 4 |
| Baron Réglisse | pursue, arrêt, charge avec seek | 1, 2, 3 |
| Obstacles | évitement avec antennes, balayage des collisions | 6 |

## Commandes

| Touche | Action |
|---|---|
| Flèches, ZQSD (ou souris dans les Collines) | Se déplacer |
| Espace | Dash |
| F | Formation en V |
| Tab | Réglages des Collines |
| ² ou F3 | Debug : capteurs, forces et FPS |
| P ou Échap | Pause des Collines, retour dans l'école |

## Mesures

- `node tools/mesureApprentissage.js` : générations nécessaires pour un premier tour, sur cinq graines.
- `node tools/regenererCerveau.js 1 10` : regénère le cerveau fourni (graine 1, dix générations).
