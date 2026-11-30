# Exercice 9b — Grand Prix et entraînement neuro-évolutif

Le Grand Prix est développé dans le dossier 9b. Le mode Entraînement conserve les capteurs, l'inférence TensorFlow.js, la sélection par tournoi et le générateur procédural. Le pilotage et l'IA à trois commandes (Entraînement, Course, sauvegarde/import) sont prêts ; le déroulement du Grand Prix (feux, tours, secteurs, classement, podium) est prêt ; le rendu Grand Prix et les trois circuits sont prêts ; le HUD, la caméra et le débogage sont prêts. Les six tâches de la spécification sont terminées.

## Règles communes

- Une classe de premier niveau par fichier, avec le nom de fichier correspondant. Tout élément graphique mobile hérite de `Vehicle`. Les bordures du circuit sont des segments statiques de sa géométrie.
- Charger des scripts globaux dans `index.html`, avec `../common/vehicle.js` avant `Car` et ses sous-classes, puis le script d'orchestration en dernier. Utiliser p5.js 1.7.0 conformément aux règles du dépôt et conserver TensorFlow.js 4.20.0. Valider le changement de version p5 dès le premier refactor.
- Calculer la force de pilotage par différence entre vitesse désirée et vitesse actuelle, la limiter et l'appliquer via `applyBehaviors()` → `applyForce()` → `update()`. Laisser l'intégration de la position à `Vehicle.update()`. Mettre en cache les éléments DOM et transmettre les réglages par événements.
- Après chaque tâche, exécuter `node --check` sur tous les JavaScript de 9b, ouvrir la page via un serveur statique, vérifier au moins une transition de génération et tester les critères de la tâche. Mettre à jour les statuts `[DONE]`, `[CURRENT]`, `[TODO]`, le HANDOFF et le README via `node tools/update-readme.mjs`. S'arrêter avec les consignes de test et attendre la validation avant la tâche suivante.

## Tâche 1 — Architecture, circuit procédural et mémoire [DONE]

Faire hériter `Car` de la classe unifiée `Vehicle`. Extraire `Boundary` dans son fichier et créer `Track` pour détenir le tracé, les tuiles, les murs, les checkpoints et le départ. Encapsuler la génération sur grille, le lissage et l'échantillonnage. Garder la géométrie du monde stable au redimensionnement et adapter sa projection à l'écran. Centraliser dans `config.js` la population, la mutation, les capteurs, la physique et les paramètres du générateur. Conserver le pilotage neuronal à deux sorties à cette étape. Effectuer une seule lecture des rayons par pas. Encadrer avec `tf.tidy()` les opérations synchrones utilisant des tenseurs temporaires. Libérer chaque ancien modèle lorsque ses descendants sont prêts, ainsi que les modèles abandonnés lors d'une réinitialisation.

**Validation** — Générer plusieurs tracés, dont un dans une petite fenêtre, vérifier les réglages et la géométrie au redimensionnement, puis suivre plusieurs générations au quota d'origine. Comparer `tf.memory().numTensors` à des instants équivalents, après remplacement de chaque population.

**Vérification** — Chrome headless via serveur statique a vérifié trois transitions naturelles à 50 voitures, avec 200 tenseurs au démarrage et après chaque remplacement. Les réglages ont produit des circuits valides dans un canvas de 260 × 200, avec géométrie stable au redimensionnement et mémoire stable après régénération. Le changement de circuit remet les essais au départ en conservant les cerveaux. La touche D et la lecture unique des capteurs par pas ont également été vérifiées.

## Tâche 2 — Pilotage et physique arcade [DONE]

Créer `PlayerCar extends Car` et un accès au pilotage d'essai. Utiliser ↑ ou W pour accélérer, ↓ ou S pour freiner, ←/→ ou A/D pour tourner et Espace pour le DRS. Ajouter une accélération progressive, un freinage plus puissant, de la traînée et une adhérence réduite en virage serré. L'herbe et le gravier ralentissent le joueur et permettent de reprendre la piste. Calculer les rapports automatiques de 1 à 8 et le régime à partir de la vitesse et du rapport.

**Validation** — Vérifier les commandes combinées, le freinage, les virages, la sortie et le retour sur asphalte, les rapports et le DRS.

**Vérification** — Chrome headless a testé le départ, les commandes combinées, le freinage, le DRS sur asphalte, la remise au départ et la reprise de la même population. Les huit rapports, le régime et les ralentissements sur gravier et herbe ont été vérifiés avec des surfaces contrôlées. L'entraînement a franchi trois générations, avec 200 tenseurs après chaque remplacement.

## Tâche 3 — IA à trois commandes, sessions et sauvegardes [DONE]

Créer `AICar extends Car`. Conserver les cinq rayons et la vitesse normalisée en entrée. Interpréter les sorties comme accélérateur, frein et direction. Le mode Entraînement garde le tournoi, les mutations, le seuil de réussite et un réglage de cadence. Le mode Course charge une copie des meilleurs cerveaux en mémoire ou importés, sans mutation ni remplacement pendant la manche. Afficher l'état lorsque le registre est vide.

Utiliser la sauvegarde TF.js par téléchargement et l'import de fichiers locaux via `tf.io.browserFiles`. Guider le joueur pour sélectionner ensemble le fichier modèle JSON et son fichier de poids. Valider la signature des entrées et des sorties, la disponibilité des poids et la compatibilité du modèle avant le remplacement du registre. Libérer les modèles de validation, les anciens modèles remplacés et les candidats rejetés. Identifier explicitement le format historique à deux sorties.

**Validation** — Vérifier plusieurs générations accélérées, télécharger puis réimporter un modèle, comparer prédictions et poids avant/après une course, et rejeter un import incomplet ou incompatible en conservant la sélection courante.

**Vérification** — Chrome headless (cadence 10) a franchi trois générations à 200 tenseurs. L'export a produit `grand-prix-9b.json` et `.weights.bin`, et l'import a redonné des prédictions identiques. Ont été rejetés, avec un message en français, le `.json` seul, le `.bin` tronqué et le modèle historique à deux sorties ; l'import courant et le nombre de tenseurs (200) sont restés inchangés. En Course, 8 adversaires aux poids figés ont roulé sans changer leurs poids ni la génération, `mutate()` est sans effet, et le retour à l'Entraînement a relancé le GA. Le registre vide affiche l'invitation à entraîner ou importer.

## Tâche 4 — Déroulement du Grand Prix [DONE]

Ajouter une grille de départ et cinq feux rouges qui s'allument successivement avant de s'éteindre ensemble. Garder les voitures immobiles jusqu'au départ, déclencher l'horloge à l'extinction et rendre le nombre de tours réglable. Valider les checkpoints dans l'ordre et dans le sens de course. Mesurer le tour en cours, le meilleur tour et trois secteurs. Comparer les secteurs aux références précédentes avant de les mettre à jour : violet pour le record de session, vert pour un record personnel, jaune sans amélioration. Classer les voitures selon leurs tours et leur progression, présenter des écarts issus de passages comparables, figer l'ordre d'arrivée et afficher le podium avec les abandons.

**Validation** — Tester une course courte jusqu'au podium, l'immobilité avant le départ, les écarts et le rejeu. Vérifier qu'un passage sauté ou à contresens n'attribue ni secteur ni tour.

**Vérification** — Chrome headless, en mode Course avec 8 adversaires : 5 feux allumés un par seconde puis éteints ensemble, voitures immobiles tant que les feux sont allumés, horloge à 0 à l'extinction. Un pilote automatique a bouclé 2 tours jusqu'au podium, avec secteurs colorés, meilleur tour et classement figé ; les adversaires aux cerveaux peu entraînés abandonnent (« Sortie de piste »). Sur un suivi simulé, un checkpoint sauté ou franchi à contresens n'a donné ni passage, ni secteur, ni tour. Deux pilotes sur trois secteurs ont donné violet (record de session), vert (record personnel) puis jaune. Le bouton « Replacer au départ » et le curseur de tours (1 à 10) relancent une manche neuve ; huit circuits aléatoires (largeurs 35 à 150) ont une grille entièrement hors des murs.

## Tâche 5 — Rendu Grand Prix et circuits [DONE]

Conserver le circuit procédural avec **Nouveau circuit** et proposer deux tracés fixes originaux inspirés de circuits de Grand Prix. Partager la même représentation pour les murs, checkpoints, secteurs et limites de piste. Dessiner l'asphalte, les vibreurs rouge et blanc dans les virages, le damier de départ et les repères des secteurs S1/S2/S3.

**Validation** — Sélectionner les trois options, régénérer le circuit procédural et vérifier que les surfaces, la grille et les secteurs restent alignés après redimensionnement.

**Vérification** — Chrome headless : le sélecteur propose Procédural, « Autodrome rapide (inspiré de Monza) » et « Circuit urbain (inspiré de Monaco) » ; « Nouveau circuit » régénère un tracé procédural. Les captures montrent l'asphalte, le gravier, les lignes de bord, les vibreurs rouge et blanc à l'intérieur des virages, le damier aligné sur la ligne d'arrivée et les repères S2/S3. Sur les trois circuits, la grille est hors des murs, une course de 2 tours va jusqu'au podium et les secteurs partagent les mêmes bornes que le rendu (`Track.sectorEnds`). Douze circuits procéduraux aléatoires ont tous été bouclés. L'entraînement affiche le même rendu, 200 tenseurs après chaque génération.

## Tâche 6 — HUD, caméra et débogage [DONE]

Remplacer `drawHUD()` par une interface française de type retransmission Grand Prix. Afficher vitesse en km/h, rapport, jauge RPM, accélérateur vert, frein rouge, mini-carte, classement et écarts. Installer un panneau de contrôle repliable, un fond sombre et des accents rouges. La caméra suit le joueur et la touche **C** bascule vers la vue du circuit entier.

Utiliser `Vehicle.debug` pour les rayons, vecteurs, checkpoints, fitness, FPS et le nombre de tenseurs retourné par `tf.memory()`. Proposer **D** en Entraînement et **Maj+D** en pilotage pour garder **D** disponible pour tourner à droite. Synchroniser la case de debug avec le raccourci.

**Validation** — Tester les deux vues, le panneau, la mini-carte et les indicateurs, vérifier les raccourcis et observer FPS et tenseurs sur plusieurs générations et plusieurs courses.

**Vérification** — Chrome headless : le HUD affiche vitesse en km/h, rapport, jauge de régime (qui passe au rouge au-delà du régime de passage), barres accélérateur vert et frein rouge et voyant DRS ; la mini-carte montre le circuit, le joueur et les adversaires encore en course ; le panneau de réglages se replie. La touche **C** bascule entre le suivi (zoom 2,6) et le circuit entier avec un glissement progressif. **D** bascule le debug en entraînement, **Maj+D** en pilotage (D seul reste « tourner à droite »), et la case « Debug » reste synchronisée dans les deux sens. Le panneau debug affiche FPS, tenseurs et mémoire TF.js, fitness du leader et surface ; rayons, vecteurs, checkpoints et fitness s'affichent sur la piste. Les tenseurs restent à 200 après plusieurs générations, trois relances de course et le retour à l'Entraînement.

## Tâche 7 — Performance, fluidité et style [DONE]

Rendre le jeu plus rapide et plus fluide sans changer son comportement. **Calcul** : l'inférence du réseau lit les poids TF.js copiés dans des tableaux (même résultat que `model.predict()` à 6·10⁻⁸ près ; TF.js garde la création, la mutation, la copie, la sauvegarde et la mémoire) ; les rayons et la physique arcade n'allouent plus rien ; un index spatial (`Track.wallsNear`) limite capteurs et collisions aux murs proches ; `surfaceAt` lit une carte des surfaces. **Fluidité** : boucle à pas fixe de 1/60 s avec interpolation du dessin (`Car.interpolate`), caméra dont le glissement dépend du temps et qui recule avec la vitesse, curseurs de circuit anti-rebond, densité de pixels plafonnée à 1,5, panneau de réglages sans flou d'arrière-plan. **Style** : `TrackRenderer` (herbe rayée, gravier, grille peinte, damier), ombres portées des voitures, traces de pneus au freinage, vignette en CSS.

**Mesures** — Chrome (GPU Intel Iris Xe) : image d'entraînement à 50 voitures 19,7 → 5,7 ms ; une prédiction 78 → 2,4 µs ; `surfaceAt` 43 → 0,1 µs ; `hitsBoundary` 37 → 7,5 µs. Une image pré-dessinée recopiée avec `drawImage` s'est révélée plus lente (4 à 12 ms) que le tracé vectoriel : elle n'a pas été retenue, de même que les ombres floues et les motifs de texture (3 à 10 ms chacun).

**Vérification** — Comparaison avec l'ancien code : prédictions, capteurs et collisions identiques, surfaces à 0,4 % d'écart (bords à ±1 unité). À 30, 60, 120 et 144 Hz la simulation parcourt la même distance en 2 s (516,5 unités, 513,5 à 144 Hz) et l'interpolation réduit le saut affiché entre deux images. Génération, export/import, course, podium, caméra et debug inchangés ; 200 tenseurs.
