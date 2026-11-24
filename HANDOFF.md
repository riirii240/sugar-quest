# Passage de relais — Sugar Quest

Sugar Quest est un jeu unique accessible par le bouton Jouer. Les anciennes scènes et le panneau de démos ont été retirés. Le seul réglage en cours de partie se trouve dans le menu de pause. `SugarGame` orchestre la partie et `GameInterface` le titre, le HUD et les cartes. `Vehicle` garde les méthodes de steering, les agents spécialisés choisissent leurs forces et `Ribbon` gère la chaîne ou le V.

Le journal de la refonte est résumé dans la spécification. Les caches de rendu, le pool de 300 particules, la grille de proximité, les plafonds 12/40 et la récupération des bébés au-delà de 400 px ont été conservés. Tout le travail reste dans ce dossier.

Validation navigateur : titre, pilotage AZERTY, changement de chef, dash, formation, debug, pause et réglages, combo, captures alliées, danger acide, charge du fantôme, aimant, gel, passage de niveau, game over, rejouer et limites. L’attente des 60 secondes est testée en faisant franchir le seuil au chrono.

Mesure finale en partie active, trois monstres et 36 bébés, fenêtre 1422 × 748 : Chrome headless avec Intel Iris Xe (D3D11) a mesuré 58,3 à 59,3 FPS sans debug et environ 60,0 avec debug sur des fenêtres de cinq secondes. Le rendu forcé en logiciel a été plus lent sur la même taille de fenêtre. Le réglage Léger réduit la résolution et remplace le ciel animé par un fond précalculé, avec les ondes 2D pendant les captures.

Projet final « La Reine des Monstres ». Phase 0 documentée dans ANALYSE-PHASE-0.md. Le jeu unifié reste la référence jouable. Attendre la validation avant la phase 1.
