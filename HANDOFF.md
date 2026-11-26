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
