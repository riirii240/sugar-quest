# Passage de relais — Sugar Quest

Sugar Quest est un jeu unique accessible par le bouton Jouer. Les anciennes scènes et le panneau de démos ont été retirés. Le seul réglage en cours de partie se trouve dans le menu de pause. `SugarGame` orchestre la partie et `GameInterface` le titre, le HUD et les cartes. `Vehicle` garde les méthodes de steering, les agents spécialisés choisissent leurs forces et `Ribbon` gère la chaîne ou le V.

Le journal de la refonte est résumé dans la spécification. Les caches de rendu, le pool de 300 particules, la grille de proximité, les plafonds 12/40 et la récupération des bébés au-delà de 400 px ont été conservés. Tout le travail reste dans ce dossier.

Validation navigateur : titre, pilotage AZERTY, changement de chef, dash, formation, debug, pause et réglages, combo, captures alliées, danger acide, charge du fantôme, aimant, gel, passage de niveau, game over, rejouer et limites. L’attente des 60 secondes est testée en faisant franchir le seuil au chrono.

Mesure finale en partie active, trois monstres et 36 bébés, fenêtre 1422 × 748 : Chrome headless avec Intel Iris Xe (D3D11) a mesuré 58,3 à 59,3 FPS sans debug et environ 60,0 avec debug sur des fenêtres de cinq secondes. Le rendu forcé en logiciel a été plus lent sur la même taille de fenêtre. Le réglage Léger réduit la résolution et remplace le ciel animé par un fond précalculé, avec les ondes 2D pendant les captures.

Projet final « La Reine des Monstres ». Phase 0 documentée dans ANALYSE-PHASE-0.md. Le jeu unifié reste la référence jouable. Analyse validée avant la phase 1.

Phase 1 : SceneManager relie le titre textToPoints, la carte et World1Scene. Le monde Prairie Sucrée réutilise SugarGame. Une victoire débloque la Route et enregistre les meilleures étoiles via ProgressStore. Navigation, stockage et régression du monde 1 vérifiés dans Chrome. Avec 36 bébés à 1422 × 748 sur Intel Iris Xe : 58,3 à 58,7 FPS en standard, 60,0 avec debug, 60,1 à 60,2 en qualité légère avec debug.

Phase 2 : la Route du Caramel est jouable. Le chemin réutilise la projection scalaire, le suivi simple pour les corrections de proximité des alliés et le suivi complexe pour la boucle. Les gardes patrouillent, poursuivent et reviennent, avec diagnostic sous D. Dix vols valident le monde et débloquent la Forêt de Gâteaux. Les tests navigateur couvrent le parcours Prairie → Route → Forêt, les projections, le vol et la persistance. FPS dans la Route active, 36 bébés, 1422 × 748, Chrome avec Intel Iris Xe : 58,2 sans debug, 60,0 avec debug et 60,2 en qualité légère avec debug.

Phase 3 : la Forêt de Gâteaux est jouable. Évitement pondéré du TP 6, balayage des collisions fixes et roulantes, rebond aux bords conservé et poussée tangentielle de dégagement. Tous les agents de jeu de la forêt partagent le champ. Les tests navigateur valident la progression, le balayage à vitesse élevée, le mouvement des obstacles roulants et le dégagement. Dans la Forêt active, 36 bébés à 1422 × 748 sur Intel Iris Xe : 58,5 FPS sans debug, 60,0 en debug, 59,9 en qualité légère avec debug.

Phase 4 : Ciel des Nuées jouable, 200 donuts et trois oiseaux concurrents. La grille utilise un parcours commun des voisins, avec 25 / 25 / 50 px et les poids du TP Boids. D puis clic montre les forces sur un donut. La victoire débloque la future arène, puis le Château restera verrouillé jusqu'à cette arène. Tests navigateur : tous les mondes précédents, forces et grille, sélection debug, captures rivales, égalité et déblocage. Avec 200 boids et 36 bébés à 1422 × 748 dans Chrome sur Intel Iris Xe : 60,0 FPS en standard, 60,0 avec debug et 60,0 en léger avec debug, arrondis au dixième. Phase 5 en attente de validation.
