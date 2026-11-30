# Serpent Gourmand : spécification

Le joueur dirige un serpent qui mange des bonbons pour grandir. Base : TP 3-Arrival du cours (la tête suit la souris
avec `arrive`, chaque anneau fait `arrive` sur le précédent avec un paramètre `d`).

Ouvrir `index.html` avec un serveur statique (Live Server) ou sur GitHub Pages.

## Règles communes

- Les règles R1 à R9 de `docs-cours/ARCHITECTURE.md` s'appliquent à tout le dossier.
- Le monde mesure 1200 × 750 unités, le temps compte les pas de simulation (60 par seconde).
- `vehicle.js` est celui de `berger/`, plus `d` dans `arrive`, `follow` et `keepOut`.

## Comportements par personnage

| Personnage | Comportements | TP |
|---|---|---|
| `CursorTarget` | `arrive` vers la souris, ou vers un point devant la tête au clavier ; `brake` | 3 |
| `SnakeHead` | `arriveTurning` (`arrive` dans une direction proche du cap), `avoid`, `keepOut` | 3, 6 |
| `SnakeRing` en file | `arrive` sur le précédent avec `d`, `separate`, `avoid` (poids 0,8), `keepOut` | 3, 6, 7 |
| `SnakeRing` en V | `arrive` sur sa place du V, `separate`, `avoid` (poids 0,8), `keepOut` | 3, 6, 7 |
| `Food` | `wander`, `flee` de la tête, `avoid`, `boundaries` | 1, 4, 6, 7 |
| `Ladybug` | `wander`, puis `pursue` de la tête ; `avoid`, `boundaries`, `separate` | 2, 4, 6, 7 |
| `Hedgehog` | `follow` d'un chemin, `avoid`, `boundaries`, `separate` | 5, 6, 7 |
| `Obstacle` | aucun : véhicule avec `maxSpeed = 0` | 6 |
| `Particle` | gravité et `brake` | |

`keepOut` est hors catalogue : une force de contact qui retire la vitesse dirigée vers l'obstacle. `avoid`, plus faible
que `arrive`, ne suffisait pas à empêcher les anneaux d'entrer dans un obstacle.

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
- **Hérisson** : patrouille sur un chemin généré, et pique. Le serpent est coupé à l'anneau touché. Un anneau perdu sur deux redevient un
  bonbon.
- **Rochers et fleurs géantes** : évités par la tête, les anneaux, les bonbons et les ennemis.

**Validation** : chaque hérisson fait le tour de son chemin, la coupe tombe sur l'anneau touché.

## Tâche 5 — Formation en V [DONE]

F fait quitter la file : les anneaux arrivent sur des points placés en V derrière la tête, et mangent aussi.
Le V a un prix : 4 s au maximum, 6 s de recharge après toute sortie (jauge sous la tête), tête 25 % plus lente, et
chaque anneau touché par un ennemi est perdu (lui seul). En V, le serpent ne peut pas se mordre.

**Validation** : durée, recharge et vitesse mesurées ; un anneau touché est perdu seul ; la file se reforme.

## Tâche 6 — Niveaux et parties [DONE]

| Niveau | Longueur à atteindre | Au départ | Ennemis | Obstacles | Bonbons |
|---|---|---|---|---|---|
| Jardin | 15 | 5 | 2 | 3 | 7 |
| Verger | 25 | 8 | 3, puis 4 à 18 s | 6 | 12 |
| Clair de lune | 40 | 18 | 3, puis 4 à 30 s et 5 à 60 s | 9 | 18 |

La longueur compte les anneaux. **Mort** : la tête touche un ennemi, ou sa queue au-delà de l'anneau 8. Les ennemis
sont sans effet pendant les deux premières secondes.

Les chemins des hérissons sont tirés au hasard à chaque chargement. `PatrolPath.generate` refuse tout chemin qui
passe à moins de 46 px du bord d'un obstacle.

**Validation** : les deux morts et la victoire s'affichent. L'anneau 8 ne tue pas, l'anneau 9 tue. Sur 200
chargements par niveau, aucun chemin ne traverse un obstacle.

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

- `node serpent/outils/testRegles.js` : 21 tests sur 21.
- `node serpent/outils/testNavigateur.js 30` : 12 tests de commandes sur 12 (vraies touches, vraie souris), 60 images
  par seconde avec plus de 40 anneaux et 5 ennemis, et aussi avec plus de 60 anneaux en V et le debug. Aucune erreur
  de console.

Parties gagnées par un robot qui joue à la souris. Mesure de 30 parties, et entre parenthèses moyenne ramenée à 30
sur 120 parties (la mesure de 30 parties varie de 2 à 5 victoires d'un essai à l'autre) :

| Niveau | Toujours en file | V dès que possible | V si aucun hérisson n'est proche |
|---|---|---|---|
| Jardin | 24 (27,5) | 30 (29) | 30 (26,5) |
| Verger | 19 (18,8) | 21 (22,3) | 21 (20,3) |
| Clair de lune | 16 (12,3) | 14 (15,5) | 13 (14,8) |

Aucun disque d'anneau ni la tête n'a recouvert un obstacle pendant les 120 parties de chaque case (plus de 300
millions de positions). Ces chiffres viennent d'un robot, pas de vrais joueurs.
