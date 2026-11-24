# Passage de relais — Sugar Quest

Étape 0 livrée dans ce dossier autonome. Le décor combine un ciel WebGL et un premier plan 2D. Si WebGL ou le shader échoue, le ciel utilise un dégradé Canvas 2D. Les personnages restent sur leurs points de présentation à vitesse nulle. Leurs animations locales de dessin sont encapsulées dans leurs sous-classes de Vehicle.

Étape 1 livrée. Le menu démarre sur Base et propose Seek et Flee. Les monstres visent la souris. Les donuts fuient dans le rayon réglable, puis freinent. Les paramètres de vitesse et de force s'appliquent aux deux démos. Le debug affiche la vitesse actuelle en rouge et la vitesse souhaitée en vert pointillé.

Vérifié dans Chrome via un serveur statique : passage à 200 monstres, conservation des agents existants, limites de vitesse et de force, fuite et freinage, rayon nul et synchronisation Debug. Les scripts passent node --check. Le rendu WebGL et le repli 2D ont été vérifiés à l'étape 0.
