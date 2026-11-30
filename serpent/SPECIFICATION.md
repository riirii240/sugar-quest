# Serpent Gourmand : spécification

Le joueur dirige un serpent qui mange des bonbons pour grandir. Base : TP 3-Arrival du cours (la tête suit la souris
avec `arrive`, chaque anneau fait `arrive` sur le précédent avec un paramètre `d`).

Ouvrir `index.html` avec un serveur statique (Live Server) ou sur GitHub Pages.

## Règles communes

- Les règles R1 à R9 de `docs-cours/ARCHITECTURE.md` s'appliquent à tout le dossier.
- Le monde mesure 1200 × 750 unités, le temps compte les pas de simulation (60 par seconde).
- `vehicle.js` est celui de `berger/`, plus deux comportements du cours : `d` dans `arrive`, et `follow`.

## Comportements par personnage

| Personnage | Comportements | TP |
|---|---|---|
| `CursorTarget` | `arrive` vers la souris, ou vers un point devant la tête au clavier ; `brake` | 3 |
| `SnakeHead` | `arriveTurning` (`arrive` dans une direction proche du cap), `avoid` | 3, 6 |
| `SnakeRing` en file | `arrive` sur le précédent avec `d`, `separate`, `avoid` | 3, 6, 7 |
| `SnakeRing` en V | `arrive` sur sa place du V, `separate`, `avoid` | 3, 6, 7 |
| `Food` | `wander`, `flee` de la tête, `avoid`, `boundaries` | 1, 4, 6, 7 |
| `Ladybug` | `wander`, puis `pursue` de la tête ; `avoid`, `boundaries`, `separate` | 2, 4, 6, 7 |
| `Hedgehog` | `follow` d'un chemin, `avoid`, `boundaries`, `separate` | 5, 6, 7 |
| `Obstacle` | aucun : véhicule avec `maxSpeed = 0` | 6 |
| `Particle` | gravité et `brake` | |

`Snake` et `PatrolPath` sont des structures de données : elles ne calculent aucun mouvement.

## Tâche 1 — Tête et cible [DONE]

La tête arrive vers la souris. Aux flèches, à ZQSD ou à WASD (lus par `event.code`), une cible avance devant elle.
Les pupilles regardent toujours dans la direction du cap. L'écart entre le cap et la direction visée est limité :
la tête tourne large au lieu de repartir dans son propre corps.

**Validation** : la tête s'arrête sur la souris. Les quatre directions marchent avec les trois jeux de touches.

## Tâche 2 — Anneaux [DONE]

`arrive(précédent, slowRadius, d)` : la vitesse désirée est nulle à la distance `d` et négative plus près. Tailles
dégressives. Le corps est une courbe lisse. Des lignes semi-transparentes, de la largeur de l'anneau et aux bords
arrondis, relient les anneaux.

**Validation** : à l'arrêt, chaque anneau est à `d` du précédent (25 % près), pour `d` = 12, 16 et 30.

## Tâche 3 — Bonbons [DONE]

Les bonbons se promènent, et fuient la tête dans le rayon réglable. En manger un ajoute un anneau.

**Validation** : le bonbon ne fuit qu'à l'intérieur du rayon. Un bonbon mangé est remplacé.

## Tâche 4 — Obstacles et ennemis [DONE]

- **Coccinelle** : se promène, poursuit la tête si elle la voit, puis se repose.
- **Hérisson** : patrouille et pique. Le serpent est coupé à l'anneau touché. Un anneau perdu sur deux redevient un
  bonbon.
- **Rochers et fleurs géantes** : évités par la tête, les anneaux, les bonbons et les ennemis.

**Validation** : chaque hérisson fait le tour de son chemin, la coupe tombe sur l'anneau touché.

## Tâche 5 — Formation en V [DONE]

F fait quitter la file : les anneaux arrivent sur des points placés en V derrière la tête, et mangent aussi. En V,
le serpent ne peut pas se mordre, mais ses anneaux sont plus exposés aux hérissons. F reforme la file.

**Validation** : tous les anneaux rejoignent leur place, puis la file se reforme sans mort.

## Tâche 6 — Niveaux et parties [DONE]

| Niveau | Longueur à atteindre | Au départ | Ennemis | Obstacles |
|---|---|---|---|---|
| Jardin | 15 | 5 | 2 | 3 |
| Verger | 25 | 8 | 3 | 6 |
| Clair de lune | 40 | 18 | 5 | 9 |

La longueur compte les anneaux. **Mort** : la tête touche un ennemi, ou sa queue au-delà de l'anneau 8. Les ennemis
sont sans effet pendant les deux premières secondes.

**Validation** : les deux morts et la victoire s'affichent. L'anneau 8 ne tue pas, l'anneau 9 tue.

## Tâche 7 — Panneau, debug, apparence [DONE]

`ControlPanel` : `d`, vitesse et force de la tête et des anneaux, rayon de fuite, nombre d'ennemis. Debug : zones de
freinage, vecteurs, places du V, rayons, chemins. Décor pré-dessiné.

**Validation** : chaque curseur agit tout de suite, D et la case sont synchronisées, 60 images par seconde.

## Commandes

| Commande | Action |
|---|---|
| Souris | Diriger (un clic redonne la main à la souris) |
| Flèches, ZQSD, WASD | Diriger (passe au clavier) |
| F | Formation en V |
| M | Souris ou clavier |
| D | Debug. Au clavier, D tourne à droite : le debug est sur Maj+D |
| P, R, Échap | Pause, rejouer, menu |

## Mesures

Chrome sans fenêtre, 1440 × 900, ordinateur de développement.

- `node serpent/outils/testRegles.js` : 17 tests sur 17.
- `node serpent/outils/testNavigateur.js 30` : 12 tests de commandes sur 12 (vraies touches, vraie souris), 60 images
  par seconde avec plus de 40 anneaux et 5 ennemis, et aussi avec plus de 60 anneaux en V et le debug. Aucune erreur
  de console.

Parties gagnées sur 30 par un robot qui joue à la souris :

| Niveau | Toujours en file | Toujours en V | V si aucun hérisson n'est proche |
|---|---|---|---|
| Jardin | 28 | 30 | 30 |
| Verger | 19 | 29 | 28 |
| Clair de lune | 0 | 20 | 4 |

Le robot joue mal en file (il se mord). Ces chiffres ne disent pas la difficulté pour un vrai joueur, mais ils
montrent que la formation en V est la stratégie la plus sûre.
