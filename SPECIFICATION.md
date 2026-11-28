# Sugar Quest · La Reine des Monstres

La campagne p5.js se joue dans [index.html](index.html) depuis un serveur statique. Choisir **Jouer**, la difficulté, puis un niveau. Les étoiles, les meilleurs scores et le champion sont enregistrés dans le navigateur.

| Niveau | Objectif et comportements | TP du prof |
|---|---|---|
| 1 · Collines du Serpent | 20 donuts **et** 35 anneaux. `Monster.pilot` utilise arrive ou les forces au clavier. `Ribbon.update` fait suivre chaque anneau à distance `d` avec séparation. Les alliés errent et poursuivent. Les donuts errent, anticipent et cherchent un abri. Les chasseurs prédisent, se séparent et se placent près des abris. Les bonbons acides utilisent seek. | 1-Seek, 2-PursueEvade, 3-Arrival, 4-Wander, 6-ObstacleAvoidance, 6-PursuitEvasion, 7-Boids |
| 2 · Grand Prix du Cœur | Trois tours et top 3 parmi sept voitures. `CaramelPath` échantillonne une boucle Catmull-Rom en 200 points à intervalles réguliers. `RaceCar.drive` projette son point prédit sur les segments et combine correction, séparation et avoid. Les donuts accélèrent, le caramel fait déraper et l’herbe réduit la vitesse. Le podium apparaît après la dernière arrivée. | 1-Seek, 2-PursueEvade, 5-1-ScalarProjection, 5-3-PathFollowingComplex, 6-ObstacleAvoidance, 7-Boids |
| 3 · Labyrinthe de la Ville Gelée | 58 des 72 perles puis la sortie. `JellyMaze.route` calcule les chemins BFS sur la grille. `Meringue.chase` suit les points de passage et choisit entre poursuite, anticipation, patrouille et interception. Le freinage anticipé et la collision par axe bloquent les murs. Le super sucre déclenche evade pendant 6 s. Les guimauves se déplacent en boids. | 2-PursueEvade, 3-Arrival, 5-2-PathFollowing, 6-ObstacleAvoidance, 7-Boids |
| 4 · Royaume des Nuages | La Reine utilise pursue et invoque des sbires, des meringues et des piliers temporaires. Un obstacle mobile ou un tir renvoyé avec un dash lui enlève un point. Trois phases de 3, 4 et 5 coups. Le texte de victoire utilise `textToPoints` et arrive. | 1-Seek, 2-PursueEvade, 3-Arrival, 4-Wander, 5-TextToPoints, 6-ObstacleAvoidance |
| Bonus · Machine à pinces | 30 secondes. `ClawScene.moveParty` déplace la pince avec arrive. Les peluches utilisent wander, séparation, evade et hide. La peluche dorée absorbe le prochain coup au niveau suivant. | 2-PursueEvade, 3-Arrival, 4-Wander, 6-ObstacleAvoidance, 7-Boids |
| Bonus caché · Arène génétique | G ouvre la simulation génétique et son épreuve de survie. Le champion peut rejoindre le serpent. | 8-EvolutionarySteeringBehavior, 10-missiles genetic algo |

## Progression et commandes

- La carte propose les niveaux, trois accès à la pince et la difficulté. **U** débloque les quatre niveaux. Chaque étape commence par une fiche et un compte à rebours.
- Trois vies au départ. Un coup donne 1,5 s d’invincibilité. Le Grand Prix classe le joueur à la fin des trois tours. Les autres niveaux se terminent sur succès ou perte des vies. Le chrono rapporte un bonus décroissant jusqu’à 60 s. La pince se termine à 30 s.
- Le checkpoint se déclenche à mi-objectif et permet de reprendre après une défaite. Chaque résultat affiche jusqu’à trois étoiles.
- Souris ou flèches/ZQSD pour le serpent et le glouton. **F** change la formation. **Espace** déclenche le dash ou actionne la pince.
- Sur la piste, **haut/Z** accélère, **bas/S** freine ou recule, **gauche/Q** et **droite/D** braquent. Cliquer sur le circuit active le pilotage à la souris. Le HUD indique le tour, le classement, le temps total et le meilleur tour.
- **D** brièvement ou **Maj+D** affiche les vecteurs, prédictions, repères de suivi et FPS. **P** ou **Échap** ouvre la pause. **⚙** ouvre les réglages.

## Implémentation

- Les agents mobiles utilisent les forces de `Vehicle`. Les décors utilisent des buffers graphiques. Les sprites récurrents sont mis en cache, et le shader fonctionne à demi-résolution.
- Les anneaux du serpent long vérifient l’écart avec leur prédécesseur pour éviter de se regrouper près de la tête. Les autres rubans gardent la récupération autour du chef.
- Les quatre niveaux et le bonus ont une mélodie Web Audio distincte dans `SoundEffects`.


## Validation Chrome · campagne initiale

Chrome headless, fenêtre demandée 1440 × 900, qualité Standard, debug désactivé. Moyennes sur 4,2 s en jeu, en comptant les images p5.

| Scène | FPS moyens | Charge |
|---|---:|---|
| Collines du Serpent | 59,5 | 35 anneaux |
| Grand Prix du Cœur | 59,9 | 7 voitures |
| Labyrinthe de la Ville Gelée | 59,7 | 72 perles initiales, 4 meringues |
| Royaume des Nuages | 59,4 | troisième phase, 12 anneaux |
| Machine à pinces | 59,9 | 15 peluches |
| Arène génétique | 58,7 | écran de préparation |

Le parcours automatisé utilise des entrées scriptées et des placements contrôlés. Il couvre les captures jusqu’à 35 anneaux après 60 s, la transition vers le bonus, la pince jusqu’au résultat, trois tours pilotés par les forces, le trajet BFS jusqu’à la sortie avec 58 perles, puis 12 projectiles renvoyés et le passage à l’écran de victoire. Aucune exception JavaScript détectée.

## Fluidité et grands niveaux

Les Collines, la Ville Gelée et le Royaume utilisent un espace trois fois plus large et trois fois plus haut que le viewport. Leur caméra interpolée anticipe le mouvement et ménage le HUD. Le Grand Prix et la pince utilisent une vue fixe. Le Grand Prix recalcule sa boîte englobante au redimensionnement avec une marge de 5 % dans la zone de jeu et un espace réservé au HUD. Les Collines ont des passages fixes, trois vagues et une cachette. La Ville Gelée contient aussi une réserve cachée.

La simulation avance par pas de 16,67 ms. Le rendu interpole les coordonnées et les angles entre deux états. Jusqu’à six pas sont rattrapés par image. Les touches brèves sont mémorisées et le dash donne une invincibilité de 230 ms. Les collisions avec les obstacles utilisent la taille physique. Les contacts avec ennemis et objets utilisent des marges distinctes.

Sous 55 FPS pendant 2 s, le jeu réduit les nouvelles particules et la résolution du shader. Il restaure la qualité après 7 s au-dessus de 58 FPS. Le niveau de qualité sélectionné reste la référence.

### Minima en difficulté Difficile · avant la refonte du Grand Prix

Chrome headless, fenêtre 1440 × 900, qualité Standard, six fenêtres d’environ une seconde par niveau après préchauffage. Les chiffres indiquent le minimum des six débits, pas le plus long temps entre deux images.

| Niveau | FPS minimum | Charge |
|---|---:|---|
| Collines du Serpent | 59,6 | 35 anneaux et 24 ennemis, troisième vague |
| Grand Prix du Cœur | 59,4 | 7 voitures, 5 gardes et pétales |
| Labyrinthe de la Ville Gelée | 59,7 | 72 perles au départ, 4 meringues et 8 guimauves |
| Royaume des Nuages | 59,3 | Dernière phase, 11 ennemis, piliers et tirs |

Le parcours scripté a couvert les quatre objectifs et le bonus. Le test du circuit a terminé 81 portes en environ 82 s. Le test BFS a validé des positions en rue jusqu’à la sortie. Les tests ciblés ont vérifié la collision balayée à vitesse élevée, l’interpolation, le dash et la réduction/restauration de la qualité. Aucun appel console.error ou exception JavaScript détecté dans le scénario de charge. La durée cible de 3 à 5 minutes et le nombre d’essais typique restent à vérifier avec des joueurs.

## Grand Prix refait et validation des autres scènes

Le Grand Prix reste entièrement visible, y compris après redimensionnement de 1422 × 748 à 840 × 560 dans Chrome. La course automatisée a terminé les trois tours avec les sept pilotes. La place du joueur a varié et le podium a affiché sa deuxième place. Les autres objectifs ont été terminés avec des commandes scriptées et, selon le niveau, des placements contrôlés. Les vérifications de charge n’ont relevé aucune erreur console.

| Scène · qualité Standard, Difficile | FPS minimum sur six fenêtres d’environ 1 s | Charge |
|---|---:|---|
| Collines du Serpent | 59,5 | Troisième vague, 35 anneaux, 24 ennemis |
| Grand Prix du Cœur | 59,5 | Sept voitures, cônes, pétales et tribunes |
| Labyrinthe de la Ville Gelée | 59,0 | 72 perles au départ, quatre meringues et huit guimauves |
| Royaume des Nuages | 59,5 | Phase finale, onze ennemis, piliers et tirs |
| Machine à pinces | 59,4 | 18 peluches |

Les caches de sprites et de décor et la réutilisation des listes réduisent les allocations. Certains calculs de steering et de dessin de p5.js créent encore des objets temporaires.

## Harmonisation

Les profils de vitesse et d’agilité sont centralisés dans [config/tuning.js](config/tuning.js). Les paramètres de mouvement passent par les réglages et la difficulté. L’unité du monde vaut 1 % du plus petit côté de l’aire de jeu. Le pas est de 1/60 s. Les références, mesures avant/après, limites et captures se trouvent dans le [rapport d’harmonisation](RAPPORT-HARMONISATION.md). Le [guide visuel](config/style.js) définit les cinq palettes et les règles communes de trait et de lumière.

## École de pilotage neuronale

Le bouton **École de pilotage neuronale** est sur la carte des niveaux. Les circuits sont indépendants de la progression de campagne. **D** affiche les rayons du meilleur pilote, **Échap** revient à la carte et **L** recharge la sauvegarde locale. Le mode Défi lance une manche contre cinq cerveaux. Les flèches et ZQSD pilotent le joueur.

| Source du cours | Adaptation dans Sugar Quest |
|---|---|
| [TP 9, 9-specification.md](../9-VoitureSuitCircuit%20genetic%20algo/9-specification.md) | Projection et progression de circuit. PilotRay adapte Ray.distanceTo, avec détection rayon–segment sans allocation. Les distances normalisées et la vitesse alimentent deux commandes. PilotSchool utilise la roulette pondérée par la fitness. |
| [TP 9b, 9b-specification.md](../9b%20-%20Voiture%20suit%20circuit%20version%202/9b-specification.md) | PilotBrain reprend le calcul dense sigmoïde et la lecture en tableaux typés de NeuralNetwork.predict, avec une ou deux couches. Les poids sont édités et lus directement en JS, sans charger TensorFlow. Les rayons sont réutilisés. La sélection par tournoi de 9b est remplacée par la roulette de 9, conformément au cahier des charges. |
| TP 10, DNA et Population | Crossover à un point et mutation par gène. L’élite est copiée à l’identique. La collision et le blocage interrompent un essai. |

RoadWalls échantillonne les deux rails depuis la spline, accélère les recherches par grille et ramène les voitures de course dans la largeur praticable. Les rivales scriptées anticipent les bords. Un choc annule la vitesse sortante et multiplie la composante tangentielle par 0,6. Les Collines appliquent une projection à distance fixe après Arrive. La courbe du ruban est tracée avec curveVertex.

- **Cœur** : circuit de référence et cerveau fourni dans [assets/brains](assets/brains/coeurneuronal.json).
- **Fraise expert** : tracé différent et deux cônes mobiles. La portée des capteurs comprend leurs intersections.
- **Nuit des Néons** : piste sinueuse, phares, ciel sombre et portée réduite de 30 %.
- **Labyrinthe neuronal** : couloirs roses et sortie. Deux clics tracent un mur. La nouvelle population repart du meilleur cerveau disponible et recommence avec les rayons et collisions mis à jour.
- Les modes accélérés demandent plusieurs pas par image, avec un budget de calcul pour conserver la réactivité.

Les résultats en navigateur, le nombre de générations et les captures de la queue sont regroupés dans le [rapport de neuro-évolution](RAPPORT-NEURO-EVOLUTION.md).
