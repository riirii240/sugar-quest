# Exercice 9 — Grand Prix et entraînement génétique

## Objectif

Faire évoluer l'exercice 9 vers un Grand Prix arcade jouable en français, avec un mode Entraînement qui conserve les rayons, le réseau neuronal et la sélection génétique. L'IA de course et les sauvegardes sont prêtes à valider avant le déroulement du Grand Prix.

## Architecture et validation

- Une classe de premier niveau par fichier, nommé d'après la classe. Tout élément mobile du canvas dérive de `Vehicle`. Les murs qui peuvent bouger suivent la même règle. Le circuit et ses checkpoints sont des données géométriques.
- Les voitures suivent `applyBehaviors()` → `applyForce()` → `update()`. La force de pilotage est la différence entre vitesse désirée et vitesse actuelle, limitée à `maxForce`. L'intégration de la position appartient à `update()`.
- `sketch.js` orchestre le cycle p5, les sessions et les événements. Les scripts globaux sont chargés dans `index.html`, avec p5.js v1.7.0, `Vehicle` avant ses sous-classes et `sketch.js` en dernier.
- Aucune lecture DOM dans `draw()`. Les callbacks alimentent l'état de simulation. Objectif de performance en Course : 60 FPS avec 10 à 20 voitures, à mesurer en fin de parcours.
- Après chaque tâche, lancer `node --check` sur tous les fichiers JavaScript de l'exercice, ouvrir la page via un serveur statique et vérifier que le GA franchit au moins une transition de génération. Vérifier ensuite les critères propres à la tâche, mettre à jour les statuts et `HANDOFF.md`, régénérer le README avec `node tools/update-readme.mjs`, puis s'arrêter en indiquant comment tester. Une seule tâche par validation.

## Tâche 1 — Refactor du circuit et de la configuration [DONE]

Centraliser notamment `TOTAL`, `MUTATION_RATE`, `LIFESPAN`, `SIGHT` et les paramètres géométriques dans `config.js`. Extraire `Track` dans `track.js` à partir de `buildTrack()`. Lui confier la construction et le dessin du circuit, ainsi que l'accès aux murs, aux checkpoints et au départ. Passer les dépendances explicitement à la simulation et à la création des voitures. Aligner la structure de `Vehicle` sur le contrat du dépôt, en conservant la trajectoire et l'ordre des opérations propres à la simulation historique.

**Validation** — Le circuit aléatoire, les rayons, les deux sorties historiques, la population, la fitness, la mutation, le renouvellement du circuit, la surbrillance du leader et le curseur d'accélération gardent leur fonctionnement.

**Vérification** — Syntaxe JavaScript validée. Dans Chrome headless via serveur statique, deux transitions du GA ont recréé la population de 100 voitures et changé le circuit à 60 checkpoints. Le curseur a réglé la cadence sur 10 et D a basculé le debug. Le test a piloté les images de simulation sous horloge virtuelle.

## Tâche 2 — Pilotage du joueur [DONE]

Ajouter `PlayerCar extends Vehicle` sur le circuit existant et un accès au pilotage qui laisse le GA disponible. Accélérer avec ↑ ou W, freiner avec ↓ ou S, tourner avec ←/→ ou A/D et activer le DRS avec Espace. Appliquer une accélération progressive, un freinage plus puissant, de la traînée et une perte d'adhérence en virage serré ou hors piste. L'herbe et le gravier ralentissent la voiture. Calculer le rapport automatique de 1 à 8 et le régime moteur à partir de la vitesse et du rapport.

**Validation** — Vérifier départ, freinage, virages, retour sur la piste, passage des rapports et activation puis relâchement du DRS.

**Vérification** — Chrome headless a vérifié les commandes clavier, le départ, le freinage, la direction, la bascule DRS et le retour au départ. Le DRS s'active sur asphalte en accélérant sans freiner. Les huit rapports, le régime et les ralentissements sur gravier et herbe ont été vérifiés par simulation sur surfaces contrôlées. Le GA a franchi une transition naturelle et reprend la même population après le pilotage.

## Tâche 3 — Télémétrie, chronos et secteurs [DONE]

Afficher vitesse en km/h, rapport, jauge RPM, accélérateur vert et frein rouge dans un HUD en français. Mesurer tour en cours, meilleur tour et temps intermédiaires. Regrouper les checkpoints existants en trois secteurs S1/S2/S3 parcourus dans l'ordre. À chaque secteur terminé, afficher le violet pour un record de session, le vert pour un record personnel, le jaune pour un secteur plus lent. Comparer aux références précédentes avant de les actualiser.

**Validation** — Faire plusieurs passages valides et vérifier la mise à jour des références. Un checkpoint sauté ou franchi à contresens ne valide ni secteur ni tour. Vérifier que le HUD suit les commandes et le régime.

**Vérification** — Chrome headless a contrôlé la télémétrie et les trois couleurs avec des passages simulés sur les checkpoints du circuit, ainsi que le rejet des passages hors séquence, à contresens ou au-delà du segment. Le bouton de retour au départ ouvre une nouvelle tentative et conserve les records de session du même circuit. Le GA a franchi une génération et a repris après le pilotage.

## Tâche 4 — IA de course et cerveaux JSON [DONE]

Faire produire accélérateur, frein et direction au réseau à partir des rayons, puis appliquer ces commandes via le modèle de pilotage. En Entraînement, conserver la simulation accélérée avec fitness, sélection et mutation. En Course, utiliser des copies des meilleurs cerveaux entraînés ou importés, avec des poids figés tout au long de la session et au rejeu. Prévoir un état explicite quand aucun cerveau compatible n'est disponible.

Exporter les meilleurs cerveaux en JSON versionné, avec dimensions, entrées et sorties, formes et valeurs des poids. Valider intégralement l'import avant de remplacer les cerveaux disponibles. Garder le format historique à deux sorties explicite dans le code pendant la transition vers les trois commandes.

**Validation** — Observer plusieurs générations accélérées, exporter et réimporter un cerveau, comparer ses prédictions sur les mêmes entrées, vérifier les poids avant/après Course et rejeter un fichier incompatible.

**Vérification** — Chrome headless a validé trois générations accélérées, l'export et la réimportation JSON par les contrôles, l'identité des prédictions et des poids après course et rejeu, le rejet d'un poids invalide et la reprise du GA. Le meilleur score de cet essai court était de 14 checkpoints. L'archive conserve jusqu'à dix cerveaux. Les trois sorties sont interprétées comme accélérateur, frein avec une zone neutre à mi-course et direction signée.

## Tâche 5 — Déroulement du Grand Prix [TODO]

Configurer le nombre de tours, placer les voitures sur la grille et allumer les cinq feux rouges avant leur extinction simultanée. Déclencher le chrono au départ. Calculer les positions à partir des tours, checkpoints et progression dans le secteur courant. Afficher les écarts en direct à partir des temps de passage comparables, ainsi que les écarts en tours. Figer l'ordre des arrivées et afficher le podium à la fin, avec un état prévu pour les abandons.

**Validation** — Lancer une course courte, vérifier l'immobilité avant le départ, un changement de position, le comptage des tours, les écarts, l'ordre d'arrivée et le rejeu.

## Tâche 6 — Rendu GP, circuits, caméra, audio et finitions [TODO]

Proposer deux tracés fixes et le générateur aléatoire historique dans le sélecteur. Dessiner l'asphalte, les vibreurs rouge et blanc, la ligne de départ en damier et les repères S1/S2/S3. Ajouter une mini-carte, une caméra qui suit le joueur et la vue du circuit entier sur C. Finaliser le panneau repliable et l'habillage sombre avec accents rouges et typographie lisible. Déclencher le moteur Web Audio après une interaction utilisateur et moduler le son selon le régime.

Utiliser `Vehicle.debug` pour les capteurs, vecteurs, checkpoints, fitness et FPS, avec une case synchronisée. Pour concilier les deux usages de D, retenir D en Entraînement et Maj+D en pilotage, où D sert à tourner à droite. Cette répartition suit le précédent de l'exercice 2 et fait partie des choix à valider.

**Validation** — Essayer les trois options de circuit, les deux vues, le panneau, le son et le debug. Mesurer les FPS à 10 et 20 voitures en Course, puis vérifier le GA en Entraînement.
