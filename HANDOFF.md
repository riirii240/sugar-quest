# Passage de relais — Sugar Quest

Étape 0 livrée dans ce dossier autonome. Le décor combine un ciel WebGL et un premier plan 2D. Si WebGL ou le shader échoue, le ciel utilise un dégradé Canvas 2D. Les personnages restent sur leurs points de présentation à vitesse nulle. Leurs animations locales de dessin sont encapsulées dans leurs sous-classes de Vehicle.

Étape 1 livrée. Le menu démarre sur Base et propose Seek et Flee. Les monstres visent la souris. Les donuts fuient dans le rayon réglable, puis freinent. Les paramètres de vitesse et de force s'appliquent aux deux démos. Le debug affiche la vitesse actuelle en rouge et la vitesse souhaitée en vert pointillé.

Vérifié dans Chrome via un serveur statique : passage à 200 monstres, conservation des agents existants, limites de vitesse et de force, fuite et freinage, rayon nul et synchronisation Debug. Les scripts passent node --check. Le rendu WebGL et le repli 2D ont été vérifiés à l'étape 0.

Étape 2 livrée. Les six modes du menu partagent la scène de poursuite et les classes de personnages. Les captures réutilisent les particules et le BOOM de Monstres vs Donuts. Le mode Chat et souris fait réapparaître sa cible, tandis que le jeu la retire et incrémente le score. Les donuts ailés freinent au calme jusqu'à l'étape Wander.

Vérifié dans Chrome via un serveur statique : six modes et debug automatique, prédictions, poursuite de la cible visible la plus proche, choix de la menace, délai de délock, bords et rebond, sélections, flèches et sprint, pause, victoire et reprise, retour à Seek et Flee. Les scripts passent node --check.

Étape 3 livrée. Les cinq démos Arrival partagent la classe Ribbon avec le jeu. Le jeu réutilise ChaseScene pour les captures, les commandes et le HUD. Les bonbons et les effets visuels sont adaptés de Sugar Ribbon. La queue commence à un bébé et peut atteindre 30, y compris après les captures. F conserve la longueur au passage en formation V.

Vérifié dans Chrome via un serveur statique : six nouveaux modes, formule d’arrivée, comparaison d = 0 contre d = 25, rotation du V, captures enfant et chef, collecte des bonbons, onde WebGL, victoire et retour aux modes précédents. Le test 10 × 30 confirme que les 300 bébés sont simulés. La cadence varie fortement avec le mode de rendu de Chrome headless. Le ciel et la densité visuelle du ruban s’adaptent dans les scènes denses.
