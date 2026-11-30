# Berger de Bonbons : spécification

Le joueur est un monstre-berger. Il doit faire rentrer un troupeau de moutons-bonbons dans un enclos.
Les moutons ont peur de lui : pour les pousser, il se place derrière eux.

Ouvrir `index.html` avec un serveur statique (Live Server) ou sur GitHub Pages.

## Règles communes

- Les règles R1 à R9 de `docs-cours/ARCHITECTURE.md` s'appliquent à tout le dossier.
- Le monde mesure 1200 × 750 unités. Le CSS agrandit le canvas : la difficulté est la même sur tous les écrans.
- Le temps de jeu compte les pas de simulation (60 par seconde).
- Les distances sont en pixels du monde, les vitesses en pixels par image.

## Comportements par personnage

| Personnage | Comportements | TP |
|---|---|---|
| `MouseTarget` (cible) | `arrive` vers la souris | 3 |
| `Shepherd` (joueur) | `arrive` vers la cible | 1, 3 |
| `Sheep` libre et calme | `separate`, `align`, `cohesion`, `wander`, `avoid`, `avoidWalls`, `boundaries` | 4, 6, 7 |
| `Sheep` qui a peur | les mêmes sans `wander`, avec `flee` du berger et `evade` des loups | 1, 2, 6, 7 |
| `Sheep` dans l'enclos | `arrive` vers une place de l'enclos, `separate` | 3, 7 |
| `Wolf` qui rôde | `wander`, `stayOnEdge`, `avoid`, `avoidWalls`, `boundaries` | 4, 6 |
| `Wolf` qui chasse | `pursue` du mouton le plus isolé (celui qui a le moins de voisins), `avoid`, `avoidWalls`, `boundaries` | 2, 6 |
| `Wolf` effrayé | `flee` du berger, `avoid`, `avoidWalls`, `boundaries` | 1, 6 |
| `Obstacle`, `Pen` | aucun : véhicules avec `maxSpeed = 0` | 6 |
| `Particle` | gravité et `brake` | |

## Tâche 1 — Base et classe Vehicle [DONE]

Créer `vehicle.js` à partir de `docs-cours/vehicle-du-cours.js`, limité aux comportements utiles.
Cinq corrections rendent la classe conforme à ARCHITECTURE.md, qui est prioritaire :

1. `flee` et `evade` calculent `vitesse désirée − vitesse` (la classe du cours renvoie l'opposé de `seek`).
2. `flock` retourne une force. Elle n'est plus appliquée dans la méthode.
3. `mass` existe, et `applyForce` divise la force par la masse.
4. `avoid` utilise le rayon réel d'un obstacle qui est un `Vehicle`.
5. `applyBehaviors` est redéfini par chaque sous-classe, sans test sur le type des arguments.

**Validation** : chaque comportement retourne un `p5.Vector` et ne modifie ni `pos`, ni `vel`, ni `acc`.

## Tâche 2 — Berger et souris [DONE]

Le berger arrive vers `MouseTarget`, un véhicule qui suit la souris. Espace déclenche un dash : rayon de peur
agrandi et vitesse plus grande pendant 0,5 s, puis 1,5 s de recharge visible autour du berger.

**Validation** : le berger s'arrête sur la souris. Un appui pendant la recharge n'a aucun effet.

## Tâche 3 — Moutons [DONE]

Flocking du TP 7, peur du berger et des loups, errance lente au calme. La peur est une jauge entre 0 et 1 qui
redescend doucement : elle règle la vitesse maximale et le visage. Une grille spatiale donne les voisins.

**Validation** : au calme, le troupeau reste groupé. Approché par la gauche, il part vers la droite.

## Tâche 4 — Enclos et obstacles [DONE]

`Pen` décrit les clôtures (segments) et la porte, avec deux barrières en entonnoir jusqu'aux bords du monde. Les moutons longent les
clôtures grâce à `avoidWalls`. Un mouton entré reçoit une place et ne sort plus.

**Validation** : les moutons entrent par la porte et n'ont plus peur une fois dedans.

## Tâche 5 — Loups [DONE]

Quatre états : rôder, chasser, fuir, digérer. Le loup choisit le mouton qui a le moins de voisins. Il fuit quand
le berger dashe vers lui. Un mouton attrapé est perdu, puis le loup digère.

**Validation** : un dash en direction du loup le fait fuir, un dash dans l'autre sens ne change rien.

## Tâche 6 — Niveaux et parties [DONE]

| Niveau | Moutons | Objectif | Loups | Temps |
|---|---|---|---|---|
| Prairie | 25 | 80 % (20) | 0 | 120 s |
| Forêt | 30 | 75 % (23) | 1 | 150 s |
| Nuit | 40 | 70 % (28) | 3 | 180 s |

- **Victoire** : l'objectif est atteint avant la fin du chrono.
- **Défaite** : le chrono est à zéro, ou il reste trop peu de moutons pour atteindre l'objectif.
- L'écran de fin donne le résultat, la raison, et permet de rejouer ou de passer au niveau suivant.

**Validation** : les deux défaites et la victoire s'affichent. Rejouer remet tout à zéro.

## Tâche 7 — Panneau et debug [DONE]

`ControlPanel`, en haut à droite : rayon de peur, poids des trois forces de flocking, vitesses, nombre de loups,
case debug synchronisée avec D. En debug : rayons, voisinage, vecteurs vitesse, forces et zone d'évitement.

**Validation** : chaque curseur agit tout de suite. La touche D et la case restent synchronisées.

## Tâche 8 — Apparence et performance [DONE]

Style pastel, décor pré-dessiné, moutons en images mises en cache.

**Validation** : 60 images par seconde avec 40 moutons et 3 loups, sans erreur dans la console.

## Commandes

| Commande | Action |
|---|---|
| Souris | Diriger le berger |
| Espace | Dash |
| D | Debug |
| P | Pause |
| R | Recommencer le niveau |

## Mesures

Chrome sans fenêtre, 1440 × 900, ordinateur de développement.

- `node berger/outils/testRegles.js` : les points de validation ci-dessus, 11 tests sur 11.
- `node berger/outils/testNavigateur.js 15` : 60 images par seconde avec 40 moutons et 3 loups,
  95 % des images en 16,9 ms ou moins, environ 1,7 ms de travail JavaScript par image, aucune erreur de console.

Le robot joue avec la souris et Espace. Parties gagnées sur 15 :

| Niveau | Robot normal (réaction 0,1 s) | Robot maladroit (réaction 0,4 s, visée imprécise) |
|---|---|---|
| Prairie | 15 | 15 |
| Forêt | 15 | 15 |
| Nuit | 14 | 8 |

Ces chiffres viennent d'un robot, pas de vrais joueurs.
