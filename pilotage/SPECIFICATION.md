# École de pilotage neuronale : spécification

Une population de voitures apprend à boucler un circuit. Chaque voiture est un `Vehicle` piloté par un réseau
de neurones. Personne ne règle les poids : ils viennent du hasard puis de l'évolution.

Ouvrir `index.html` avec un serveur statique (Live Server) ou sur GitHub Pages.

## Règles communes

- Les règles R1 à R9 de `docs-cours/ARCHITECTURE.md` s'appliquent à tout le dossier.
- Base : TP 9 et 9b. Le réseau est en JavaScript pur, avec le calcul de l'inférence du 9b et l'activation tanh.
- Le monde mesure 1200 × 750 unités. Le temps compte les pas de simulation (60 par seconde).

## Reprise des TP

| Classe | Origine | Adaptation |
|---|---|---|
| `NeuralNetwork` | 9, 9b | poids dans un seul tableau, sans TensorFlow.js, crossover ajouté |
| `Ray` | 9b | identique, sans allocation pendant le tir |
| `Boundary` | 9b | identique, réduite aux murs |
| `Track` | 9b | circuits fixes originaux, lissage et index spatial repris, progression ajoutée |
| `Car`, `AICar`, `PlayerCar` | 9b | sous-classes de `Vehicle`, cap égal à `vel.heading()` (R5) |
| `GeneticAlgorithm` | `genetic.js` 9b, `ga.js` 9 | tournoi repris, élitisme et crossover ajoutés |
| `TrainingSession`, `BrainArchive` | 9b | simplifiées |
| `Race` | 9b | compte à rebours, trois tours, classement |

## Tâche 1 — Circuit et capteurs [DONE]

Deux circuits fermés : murs, ligne centrale régulière, index spatial des murs. Sept rayons sur 180° mesurent la
distance aux murs, entre 0 (loin) et 1 (contre le mur). La vitesse est la huitième entrée.

**Validation** : le tracé est fermé, aucune voiture ne part dans un mur, un rayon face à un mur donne sa distance.

## Tâche 2 — Réseau et force de pilotage [DONE]

8 entrées, 8 neurones cachés, 2 sorties entre -1 et 1 : direction et vitesse voulue. Les sorties définissent une
vitesse désirée, puis la force `désirée − vitesse`, limitée à `maxForce` (R4). Une voiture rapide tourne donc
moins court : elle doit apprendre à ralentir.

**Validation** : la force retournée ne dépasse jamais `maxForce`, et le réseau ne touche ni `pos` ni `vel`.

## Tâche 3 — Évolution [DONE]

- **Génération 1** : poids uniformes entre -1 et 1. Aucun poids réglé à la main, aucune aide au démarrage.
- **Essai** : deux tours au plus. La voiture est éliminée si elle touche un mur ou n'avance plus pendant 1,5 s.
- **Fitness** : 100 points par tour, en progression le long du circuit. Les deux tours bouclés donnent un bonus
  de vitesse de 100 points au plus.
- **Nouvelle génération** : 2 élites conservées, puis tournoi à 5, crossover par poids et mutation gaussienne.

**Validation** : même graine, même résultat. La meilleure fitness ne baisse pas d'une génération à l'autre.

## Tâche 4 — Interface [DONE]

Génération, voitures vivantes, meilleure fitness, cadence ×1 / ×10 / ×50, courbe de fitness (meilleure et
moyenne), schéma du réseau de la meilleure voiture, choix du circuit, graine, taux de mutation, population.
Debug D : rayons, vecteurs, ligne centrale.

**Validation** : la touche D et la case sont synchronisées. La cadence change sans saut d'affichage.

## Tâche 5 — Sauvegarde et course [DONE]

Sauvegarder le champion en JSON et le recharger. Un cerveau chargé court contre le joueur mais n'entre jamais
dans la population. La course oppose le joueur (flèches) aux trois meilleurs cerveaux sur trois tours.
Une IA bloquée 2 s est remise au milieu de la piste, 60 px plus loin, dans `edges()`. Les voitures de l'entraînement ne le sont jamais.

**Validation** : un fichier invalide est refusé avec un message. Un cerveau rechargé donne les mêmes sorties.

## Tâche 6 — Mesure sur cinq graines [DONE]

`node pilotage/outils/mesureGenerations.js` entraîne cinq populations avec le code du jeu et note la génération
du premier tour bouclé.

## Tâche 7 — Conduite du joueur [DONE]

- **Accueil** : deux gros boutons, « Entraîner les IA » et « Course contre l'IA ». La voiture rose porte un halo et
  une flèche « TOI ».
- **Clavier** : flèches, ZQSD et WASD, lus par position physique (`event.code`). Volant et pédale progressifs,
  virage plus doux à haute vitesse.
- **Souris** : la voiture fait un `seek` vers `MouseTarget`, un point du circuit placé devant la souris.
- **Bordures** : `stayOnTrack` est une force qui retire l'excès de vitesse vers l'extérieur. Elle est appliquée en
  dernier, aux voitures du joueur et des IA. `pos` n'est jamais modifiée.
- **Touches** : un clic sur le canvas et un début de course retirent le focus du panneau. Perdre la fenêtre relâche
  les touches.
- **D** tourne à droite pendant une course au clavier : le debug y est sur Maj+D. Ailleurs, D reste le debug (R7).
- **Cerveau fourni** : si aucune IA n'a bouclé un tour, le jeu propose `providedBrains.js`, fait par
  `outils/exporteCerveaux.js` (champions de 40 générations, aucun poids réglé à la main).

**Validation** : `node pilotage/outils/testConduite.js` conduit avec de vraies touches et une vraie souris.

## Commandes

| Commande | Action |
|---|---|
| Flèches, ZQSD, WASD | Conduire pendant la course |
| M | Clavier ou souris |
| R | Remise en piste pendant la course |
| D | Debug (Maj+D pendant une course au clavier) |
| P | Pause |
| Échap | Accueil du jeu |

## Mesures

Réglages par défaut : population 60, taux de mutation 0,1. Génération du premier tour bouclé, puis entre
parenthèses génération des deux tours (essai complet), avec `node pilotage/outils/mesureGenerations.js` :

| Circuit | Graine 1 | Graine 2 | Graine 3 | Graine 4 | Graine 5 | Médiane |
|---|---|---|---|---|---|---|
| Berlingot | 3 (4) | 8 (8) | 4 (6) | 9 (9) | 7 (7) | 7 (7) |
| Réglisse | 5 (5) | 4 (6) | 3 (3) | 2 (2) | 7 (7) | 4 (5) |

Les graines 1 à 5 ont servi à choisir la largeur de la piste : 70 px donnait un premier tour en 2 à 4 générations,
trop rapide pour voir l'apprentissage. Vérification sur cinq graines neuves :

| Circuit | Graine 11 | Graine 12 | Graine 13 | Graine 14 | Graine 15 | Médiane |
|---|---|---|---|---|---|---|
| Berlingot | 3 (3) | 2 (4) | 3 (6) | 13 (15) | 3 (4) | 3 (4) |
| Réglisse | 3 (3) | 2 (6) | 3 (3) | 6 (6) | 5 (5) | 3 (5) |

Une graine donne toujours le même apprentissage, sauf si on lance une course pendant l'entraînement : elle
consomme aussi des nombres aléatoires.

`node pilotage/outils/testRegles.js` (Chrome sans fenêtre, 1440 × 900) : 12 tests sur 12, 60 images par seconde à
×1, ×10 et ×50. À ×50, 48 pas par image en moyenne : le calcul est limité à 11 ms par image.

`node pilotage/outils/testConduite.js` : 19 tests sur 19. Le robot boucle un tour du Berlingot en 11,8 s avec
les flèches, ZQSD et WASD, et en 12,0 s à la souris. Sur 320 000 positions de voitures jetées contre les bordures,
le centre n'est jamais passé à moins de 5,9 px d'un bord (rayon de la voiture : 8 px). Course entière du robot :
34,5 s, contre 33,7 s pour la meilleure IA entraînée.
