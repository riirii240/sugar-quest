# Sugar Quest

Démonstration autonome p5.js. Ouvrir `index.html` avec Live Server.

| Étape | Livrable | TP de référence |
|---|---|---|
| 0 — Base | Physique commune, décor pastel avec repli 2D, panneau pliable et deux personnages réglables | 1-Seek pour `Vehicle` et les contrôles, 2-PursueEvade pour les personnages et le décor biscuit, 3-Arrival pour le ciel et l’interface |
| 1 — Seek et Flee | Monstres attirés par la souris et donuts repoussés dans un rayon réglable. Réglages en direct et repères de debug. | 1-Seek |
| 2 — Pursue et Evade | Poursuite prédictive, évasion, vision et lock/délock, deux types de donuts, six modes dont un jeu complet | 2-PursueEvade et 6-PursuitEvasion |

## Critères de l'étape 1

- **Seek** : 1 à 200 monstres suivent la souris. Vitesse maximale de 0 à 20 et force maximale de 0 à 10, par pas de 0,01.
- **Flee** : les donuts fuient la souris dans un rayon de 0 à 500 px. Hors du rayon, ils freinent.
- **Debug** : touche D et case synchronisées, vitesse actuelle rouge pleine, vitesse souhaitée verte en pointillés et cercle de fuite visible.

## Critères de l'étape 2

- **Pursue et Evade** : les deux comportements visent la position prédite à partir de la vitesse de la cible. La prédiction est réglable entre 2 et 30 frames, avec 10 par défaut. Le repère de poursuite est vert et celui d'évasion rouge. La méthode `pursuePerfect` calcule aussi un point d'interception quand il existe.
- **Vision** : les monstres autonomes visent la cible visible la plus proche, ailée ou rebondissante. Le donut ailé fuit les menaces à portée, avec une option pour ne prendre en compte que le monstre le plus proche. Il freine hors de portée. Son halo passe du rouge au vert après le délai de délock, réglé à 5 secondes par défaut.
- **Bords** : dans les modes de l'étape 2, les monstres butent, les donuts ailés réapparaissent de l'autre côté et les `BouncingDonut` rebondissent.
- **Démos** : Pursue, Evade, Pursue vs Evade (chat et souris), BouncingDonut + plus proche et Champ de vision. Chaque entrée explique la scène et active le debug. Le chat et la souris relance la cible à distance après une capture.
- **Jeu étape 2** : capture à +100 avec miettes, vermicelles, plumes, BOOM, flash rose et secousse. Le chrono se fige en pause et à la victoire. Clic et Maj+clic sélectionnent, A sélectionne tout, Tab passe au suivant, Espace lance le sprint, P suspend et R rejoue. Les monstres sélectionnés suivent la souris, ou les flèches avec l'option clavier.
