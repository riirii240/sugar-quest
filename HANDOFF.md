# Passage de relais — Sugar Quest

La campagne comporte quatre niveaux. L'Arène génétique reste accessible avec **G**, indépendamment de la progression. La carte ouvre une fiche d'introduction par niveau et la machine à pinces entre deux étapes.

- `SceneManager` gère la carte, les introductions, les interruptions et les transitions. `ProgressStore` conserve les scores et les étoiles dans le navigateur.
- `SugarGame` gère le compte à rebours, le bonus chronométré et la reprise au checkpoint. Les scènes spécialisées définissent leurs objectifs et l'état à reprendre.
- `World1Scene` réutilise les réglages, les obstacles et les ennemis de la Prairie. Le plafond du chef passe à 35 anneaux pour permettre l'objectif.
- `World2Scene` gère les portes et les tours. `RaceCar` applique les forces de pilotage ou de suivi de piste.
- `World3Scene` utilise les routes BFS de `JellyMaze` et des contraintes de collision par axe.
- `World4Scene` gère les phases et les renforts. `AcidShot` passe de la poursuite du joueur à celle de la Reine lors d'un renvoi.
- `ClawScene` fait jouer la manche de 30 secondes et transmet le bonus doré à l'étape suivante.

Les anciennes phases de construction restent consultables dans l'historique Git.

Validation Chrome : les quatre objectifs et le bonus atteignent leur écran de résultat avec des entrées scriptées et des placements contrôlés. Les mesures Standard vont de 59,4 à 59,9 FPS dans les niveaux et le bonus. L’Arène a été mesurée sur son écran de préparation. Voir SPECIFICATION.md pour les chiffres par scène.

Itération fluidité : accumulateur 60 Hz, interpolation, caméra et mini-carte dans les quatre niveaux, mondes à l’échelle 3 × 3 et qualité adaptative. Le circuit compte 27 portes par tour. Les minima Difficile mesurés dans Chrome vont de 59,3 à 59,7 FPS sur des fenêtres d’une seconde. Les parcours et essais ciblés sont résumés dans SPECIFICATION.md. Le nombre d’essais et la durée d’une partie humaine restent à mesurer.

Grand Prix refait : vue fixe, Catmull-Rom en 200 échantillons, dimensionnement sur la boîte englobante, voitures dimensionnées selon la largeur de piste, positions par projection signée et podium après la dernière arrivée. En test Chrome, sept voitures ont terminé trois tours et le pilote scripté a changé de place puis terminé deuxième.

Révision suivante : caméra à 92 % et dégagement du HUD dans les trois scènes à défilement. Façades du labyrinthe et caisse de la pince précalculées. Les cinq minima, le resize du Grand Prix, les objectifs Chrome et les limites de la vérification figurent dans SPECIFICATION.md.

Harmonisation : les vitesses de référence sont en u/s dans config/tuning.js. Vehicle intègre en px/s et px/s² à pas fixe. Les projections, la caméra et les balayages utilisent des durées. Le Royaume utilise trois buffers parallaxes et un ciel aquarelle précalculé en qualité Standard. Voir RAPPORT-HARMONISATION.md pour les comparatifs avant/après, la charge en Difficile et les cinq captures.

École de pilotage : PilotSchool orchestre quatre tracés, dont le labyrinthe avec murs dessinables. PilotBrain reprend l’inférence dense de 9b en tableaux typés, PilotRay adapte le raycasting de 9 et RoadWalls indexe les rails et les murs ajoutés. Le chromosome du tour validé au Cœur est dans assets/brains/coeurneuronal.json. SPECIFICATION.md fait le lien avec les exercices du professeur.

Validation Chrome : G12 sur le Cœur, G3 sur Fraise expert, G2 sur Nuit des Néons, G1 sur le labyrinthe de base. Un tour du cerveau fourni a été revérifié dans une nouvelle page en 22,17 s simulées. Mesure ×1 avec 100 actives : 59,6 FPS minimum. Voir RAPPORT-NEURO-EVOLUTION.md pour les limites.
