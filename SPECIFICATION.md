# Sugar Quest

Démonstration autonome p5.js. Ouvrir `index.html` avec Live Server.

| Étape | Livrable | TP de référence |
|---|---|---|
| 0 — Base | Physique commune, décor pastel avec repli 2D, panneau pliable et deux personnages réglables | 1-Seek pour `Vehicle` et les contrôles, 2-PursueEvade pour les personnages et le décor biscuit, 3-Arrival pour le ciel et l’interface |
| 1 — Seek et Flee | Monstres attirés par la souris et donuts repoussés dans un rayon réglable. Réglages en direct et repères de debug. | 1-Seek |
| 2 — Pursue et Evade | Poursuite prédictive, évasion, vision et lock/délock, deux types de donuts, six modes dont un jeu complet | 2-PursueEvade et 6-PursuitEvasion |
| 3 — Arrive, serpent et formation | Arrivée avec distance d’arrêt, rubans de bébés, formation V et collecte de bonbons | 3-Arrival |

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

## Critères de l'étape 3

- **Arrive** : vitesse souhaitée nulle à l’intérieur de la distance d’arrêt `d`, interpolation linéaire jusqu’au rayon de freinage, puis vitesse maximale. Le debug montre le rayon de freinage, la zone d’arrêt et les vecteurs.
- **Ruban** : un bébé par chef au départ, longueur de 0 à 30 et espacement de 0 à 100 px. Chaque bébé suit le précédent. Le rayon décroît et les liens semi-transparents ont le diamètre du bébé. La démo `Paramètre d (0 vs 25)` compare les écarts.
- **Escadrille** : F bascule la formation des chefs sélectionnés. Cinq bébés suivent les positions orientées d’après le cap du chef, visibles sous forme d’étoiles en debug. La longueur du serpent est conservée au retour.
- **Jeu** : un donut rapporte 100 points au chef ou 50 à un bébé, et ajoute un bébé au ruban. Les bonbons fuient le monstre proche. Papillote, sucette, macaron et cœur rare rapportent respectivement 10, 20, 30 et 100 points et ajoutent 1, 2, 3 et 3 bébés. La collecte déclenche des étincelles, un score flottant et une onde dans le ciel, avec un anneau 2D si WebGL échoue.
- **Rendu** : à partir de 200 bébés, le ciel est mis en cache et rafraîchi au plus dix fois par seconde. En cas de ralentissement durable, le dessin espace les sprites et les liens du ruban. Tous les bébés continuent de bouger et de pouvoir capturer les cibles.
