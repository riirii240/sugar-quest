# Passage de relais — Sugar Quest

Étape 0 livrée dans ce dossier autonome. Le décor combine un ciel WebGL et un premier plan 2D. Si WebGL ou le shader échoue, le ciel utilise un dégradé Canvas 2D. Les personnages restent sur leurs points de présentation à vitesse nulle. Leurs animations locales de dessin sont encapsulées dans leurs sous-classes de Vehicle. Le menu reste vide jusqu’aux démos.

Étape 1 en attente de validation. Ajouter Seek et Flee et respecter le rouge pour la vitesse actuelle demandé par la fiche 1-Seek.

Vérifié dans Chrome via un serveur statique : rendu WebGL, repli 2D après perte du contexte, curseur de taille, synchronisation Debug et menu vide. Les scripts passent node --check.