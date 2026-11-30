# ARCHITECTURE.md — Règles d'architecture du projet

> Document de référence **obligatoire** pour tout humain ou assistant IA (Claude, Codex, Gemini, Copilot…)
> qui écrit du code dans ce dépôt. En cas de conflit avec une autre consigne de code, **ce fichier gagne**.

Source théorique : Craig W. Reynolds, *Steering Behaviors For Autonomous Characters*, GDC 1999
(copie locale : [article_craig_reynolds/steering_behaviors_gdc99.html](article_craig_reynolds/steering_behaviors_gdc99.html),
en ligne : https://www.red3d.com/cwr/steer/gdc99/).
Bonnes pratiques p5.js : [docs/P5_BEST_PRACTICES.md](docs/P5_BEST_PRACTICES.md).

---

## 1. Organisation du dépôt

```
<racine>/
├── ARCHITECTURE.md          ← ce fichier (règles)
├── README.md                ← présentation, section auto-générée par tools/update-readme.mjs
├── HANDOFF.md               ← état courant du travail, pour passer d'un assistant IA à un autre
├── CLAUDE.md / AGENTS.md / GEMINI.md / .github/copilot-instructions.md  ← consignes par assistant
├── docs/                    ← bonnes pratiques p5.js (guides officiels téléchargés + synthèse)
├── article_craig_reynolds/  ← article de référence
├── tools/                   ← scripts de maintenance (mise à jour du README…)
├── .githooks/               ← hooks git (pre-commit → mise à jour du README)
└── N-NomDuProjet/           ← un dossier autonome par exercice / application p5
    ├── index.html           ← charge p5 puis les scripts, **classe mère avant sous-classes**, sketch.js en dernier
    ├── N-Specification.md   ← (optionnel) cahier des charges de l'exercice
    ├── style.css
    ├── libraries/           ← p5.min.js (v1.7.0), p5.sound.min.js
    ├── assets/              ← images, polices, sons
    ├── vehicle.js           ← classe Vehicle (classe mère de tout élément animé)
    ├── <sousClasse>.js      ← une sous-classe de Vehicle par fichier
    └── sketch.js            ← setup()/draw()/événements : orchestration uniquement
```

Chaque dossier `N-…` est **autonome** (on l'ouvre avec Live Server / un serveur statique, sans build).
Pas de bundler, pas de modules ES : les classes sont des globales chargées par des `<script>` ordonnés.

## 2. Règles de code (impératives)

### R1 — Une classe maximum par fichier
- Un fichier `.js` contient **au plus une classe** de premier niveau.
- Exception : une **classe interne** (utilisée uniquement par la classe principale du fichier, non référencée ailleurs).
- Nom du fichier = nom de la classe en lowerCamelCase : `class SpaceShip` → `spaceShip.js`.
  (La classe mère est `Vehicle` dans `vehicle.js`, nom historique du cours.)

### R2 — Tout élément graphique animé est un `Vehicle`
- Tout ce qui est dessiné **et** peut bouger dans le canvas est une instance de `Vehicle` ou d'une sous-classe :
  véhicules, cibles, joueur, ennemis, missiles, particules, score animé, dégradé qui suit la souris…
- **Même les éléments fixes qui pourraient se déplacer** (obstacles, murs, bonus, cibles immobiles) sont des `Vehicle`
  (avec `maxSpeed = 0` ou une vitesse nulle s'ils ne bougent pas pour l'instant).
- Leur mouvement est **toujours** produit par des steering behaviors : on calcule une force, on l'applique avec
  `applyForce()`, et `update()` intègre. **On ne modifie jamais `pos` directement** pour animer
  (seule exception : téléportation explicite, ex. `edges()` qui fait réapparaître de l'autre côté).
- Les particules (étincelles, fusées de feu d'artifice…) sont aussi des `Vehicle` : gravité, frottement, seek… sont des forces.
- Ce qui n'est pas un `Vehicle` : l'interface DOM (panneaux, curseurs, checkbox), l'audio (`SoundFx`), le fond statique,
  les structures de données (chemin, flow field, grille), les utilitaires purs.

### R3 — Spécialisation par sous-classe
- Un objet spécialisé (Player, Enemy, SpaceShip, Missile, AnimatedScore, Obstacle…) est une **sous-classe de `Vehicle`**
  (`class Missile extends Vehicle`), dans son propre fichier.
- La sous-classe **redéfinit** typiquement :
  - `applyBehaviors(...)` : choix et pondération des comportements (couche *action selection*),
  - `show()` : apparence,
  - éventuellement `update()` (en appelant `super.update()`).
- Les **comportements standards** (seek, flee, arrive, pursue, evade, wander, separation…) sont implémentés
  **dans `Vehicle`**, pas dupliqués dans les sous-classes. Une sous-classe peut ajouter un comportement spécifique.

### R4 — Contrat d'un steering behavior
Chaque comportement est une méthode qui **retourne une force** (`p5.Vector`) et **n'a pas d'effet de bord** sur le mouvement :

```js
seek(target) {
  const desired = p5.Vector.sub(target, this.pos).setMag(this.maxSpeed); // vitesse désirée
  return p5.Vector.sub(desired, this.vel).limit(this.maxForce);          // force = désirée − actuelle
}
```

- Formule de Reynolds : **`steering = desired_velocity − velocity`**, tronquée à `maxForce`.
- Les forces sont **combinées** dans `applyBehaviors()` par somme pondérée (`force.mult(poids)`) ou par priorité.
- Le dessin de debug d'un comportement est autorisé dans la méthode, uniquement sous `if (Vehicle.debug)`.

### R5 — Modèle physique (locomotion)
Modèle « point massique » de Reynolds, intégration d'Euler explicite, une fois par frame :

```
acc  = Σ forces / mass          (applyForce)
vel  = limit(vel + acc, maxSpeed)
pos  = pos + vel
acc  = 0
orientation = vel.heading()
```

Propriétés minimales de `Vehicle` : `pos`, `vel`, `acc`, `mass`, `maxSpeed`, `maxForce`, `r` (rayon / taille).

### R6 — Boucle de `draw()`
Ordre canonique pour chaque véhicule, à chaque frame :

```js
vehicle.applyBehaviors(...); // 1. calcule et applique les forces
vehicle.update();            // 2. intègre la physique
vehicle.edges();             // 3. (optionnel) gestion des bords
vehicle.show();              // 4. dessin
```

`sketch.js` orchestre (création, tableaux de véhicules, UI, événements) : **aucune logique de comportement dans sketch.js**.

### R7 — Mode debug
- Drapeau global unique : `Vehicle.debug` (propriété statique).
- Bascule avec la touche **D** ; si une checkbox de debug existe, elle doit rester **synchronisée** avec la touche.
- En debug : vecteurs vitesse (rouge), cercles de wander, rayons de perception, points prédits, etc.

### R8 — Interface utilisateur
- Réglages via les éléments DOM de p5 (`createSlider`, `createCheckbox`…), regroupés dans un panneau
  (classe `ControlPanel` dans `controlPanel.js` quand il y en a un).
- Les valeurs des curseurs sont lues dans un objet de paramètres / via callbacks, pas recalculées dans les classes métier.

### R9 — Style
- `let`/`const` (pas de `var`), `===`, point-virgule, indentation 2 espaces, guillemets doubles.
- Commentaires **en français**, pédagogiques (projet de cours M2).
- Pas de nombres magiques dispersés : propriétés nommées dans le constructeur ou constantes en tête de `sketch.js`.
- Voir [docs/P5_BEST_PRACTICES.md](docs/P5_BEST_PRACTICES.md) pour le détail.

## 3. Catalogue des steering behaviors (Reynolds 1999)

Notation : `P` position, `V` vitesse, `Vd` vitesse désirée, `F` force de pilotage (= `Vd − V`, tronquée à `maxForce`).

| Comportement | Méthode `Vehicle` | Principe |
|---|---|---|
| Seek | `seek(target)` | `Vd` = vers la cible à `maxSpeed`. |
| Flee | `flee(target)` | `Vd` = à l'opposé de la cible. |
| Pursuit | `pursue(vehicle)` | Seek de la position **prédite** `P_c + V_c·T`, `T` ∝ distance. |
| Evasion | `evade(vehicle)` | Flee de la position prédite. |
| Offset pursuit | `offsetPursue(vehicle, offset)` | Seek d'un point décalé autour de la position prédite. |
| Arrival | `arrive(target, slowRadius)` | Comme seek, mais vitesse `= maxSpeed · d / slowRadius` dans le rayon de freinage. |
| Obstacle avoidance | `avoid(obstacles)` | Cylindre devant le véhicule ; force latérale opposée à l'obstacle le plus proche qui l'intersecte. |
| Wander | `wander()` | Point sur un cercle placé devant ; petit déplacement aléatoire de l'angle à chaque frame. |
| Random walk (variante de wander) | `randomWalk(intervalMs)` | Direction aléatoire, changée toutes les `intervalMs` ms (via `millis()`, pas de `setInterval`). |
| Brake | `brake()` | `Vd` = 0 : s'arrêter en douceur. |
| Path following | `follow(path)` | Projeter la position future sur le chemin ; si hors du rayon, seek du point projeté (un peu en avant). |
| Wall following | `followWall(wall, offset)` | Maintenir un décalage constant à une paroi. |
| Containment | `boundaries(...)` | Si la position future sort de la zone, seek vers l'intérieur. |
| Flow field following | `followFlowField(field)` | `Vd` = vecteur du champ à la position future. |
| Unaligned collision avoidance | `avoidCollisions(vehicles)` | Prédire le point de plus proche approche ; tourner/accélérer pour l'éviter. |
| Separation | `separate(vehicles)` | Somme de répulsions des voisins pondérées en `1/d`. |
| Cohesion | `cohesion(vehicles)` | Seek du barycentre des voisins. |
| Alignment | `align(vehicles)` | `Vd` = vitesse moyenne des voisins. |
| Flocking | `flock(vehicles)` | Separation + cohesion + alignment pondérés (poids, distance, angle de vision). |
| Leader following | `followLeader(leader, vehicles)` | Arrive derrière le leader, s'écarter de sa trajectoire, + separation. |
| Interpose / Hide / Shadow | `interpose`, `hide`, `shadow` | Seek du milieu prédit de deux agents / d'un point caché derrière un obstacle / copier vitesse et cap. |

**Perception** (utilitaires de `Vehicle`, sans force) : `canSee(other)` (cône de vision `visionRadius` / `visionAngle`),
`nearestVisible(others)`, `nearestWithin(others, radius)`, `drawVisionCone()` (debug).

**Combinaison** (Reynolds §« Combining behaviors ») :
- *Commutation* (action selection) : changer de comportement selon l'état (ex. wander → flee quand un prédateur approche).
- *Somme pondérée* : `F = w1·F1 + w2·F2 + …` (la plus utilisée ici).
- *Priorités* : le premier comportement non nul l'emporte (ex. avoid > separate > seek).

Les méthodes de ce tableau sont ajoutées à `Vehicle` **au fur et à mesure des besoins** ; le nom de méthode indiqué est
le nom à utiliser pour garder une API homogène d'un exercice à l'autre.

## 4. Gabarit d'une sous-classe

```js
// missile.js — une seule classe dans ce fichier
class Missile extends Vehicle {
  constructor(x, y, target) {
    super(x, y);
    this.target = target;     // un Vehicle
    this.maxSpeed = 8;
    this.maxForce = 0.3;
    this.r = 6;
  }

  // couche "action selection" : quels comportements, avec quels poids
  applyBehaviors(obstacles) {
    const pursueForce = this.pursue(this.target);
    const avoidForce = this.avoid(obstacles).mult(3);
    this.applyForce(pursueForce);
    this.applyForce(avoidForce);
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.vel.heading());
    fill("orange");
    noStroke();
    rect(-this.r, -this.r / 3, this.r * 2, this.r * 2 / 3);
    pop();
    if (Vehicle.debug) this.drawVelocityVector();
  }
}
```
