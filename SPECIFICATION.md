# Sugar Quest

Démonstration autonome p5.js. Ouvrir `index.html` avec Live Server.

| Étape | Livrable | TP de référence |
|---|---|---|
| 0 — Base | Physique commune, décor pastel avec repli 2D, panneau pliable et deux personnages réglables | 1-Seek pour `Vehicle` et les contrôles, 2-PursueEvade pour les personnages et le décor biscuit, 3-Arrival pour le ciel et l’interface |
| 1 — Seek et Flee | Monstres attirés par la souris et donuts repoussés dans un rayon réglable. Réglages en direct et repères de debug. | 1-Seek |

## Critères de l'étape 1

- **Seek** : 1 à 200 monstres suivent la souris. Vitesse maximale de 0 à 20 et force maximale de 0 à 10, par pas de 0,01.
- **Flee** : les donuts fuient la souris dans un rayon de 0 à 500 px. Hors du rayon, ils freinent.
- **Debug** : touche D et case synchronisées, vitesse actuelle rouge pleine, vitesse souhaitée verte en pointillés et cercle de fuite visible.
