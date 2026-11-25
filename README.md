# Sugar Quest · La Reine des Monstres

Un jeu p5.js basé sur les travaux pratiques de steering de Michel Buffa. Les alliés, les dangers et les proies utilisent les mêmes règles de pilotage que les véhicules du cours. La campagne mène de la Prairie au Château Acide, en passant par la Route, la Forêt, le Ciel des Nuées et l’Arène génétique.

## Lancer le jeu

Dans VS Code, ouvre `Projet-SugarQuest/index.html` avec **Live Server**, puis clique sur **Jouer → Prairie Sucrée**. Tu peux aussi lancer un serveur statique depuis le dossier `Projet-SugarQuest` si Python est installé.

```powershell
python -m http.server 8000
```

Ouvre ensuite `http://localhost:8000`. La carte sauvegarde les mondes débloqués, les étoiles, les meilleurs scores et le champion dans le navigateur.

## Commandes

| Commande | Action |
|---|---|
| Souris, flèches ou ZQSD | Diriger le chef. |
| Clic sur un allié | Prendre le contrôle de cet allié. |
| F | Passer du serpent à la formation V. |
| ⚙ ou S brièvement dans la Prairie | Ouvrir les réglages en direct. Maintenir S dirige vers le bas. |
| Espace | Dasher. |
| P ou Échap | Mettre en pause et accéder aux réglages. |
| D brièvement ou Maj+D | Afficher les forces et le compteur FPS. Maintenir D dirige vers la droite. |
| D puis clic sur un donut dans le Ciel | Observer ses trois forces de nuée. |
| Clic ou glisser dans l’Arène avant le départ | Placer des obstacles. Échap ouvre les réglages et suspend la simulation. |

## Captures

### Titre animé

![Le titre formé par des bonbons](assets/captures/titre.jpg)

### Ciel des Nuées

![Les donuts ailés et les oiseaux du Ciel des Nuées](assets/captures/ciel.jpg)

### Château Acide

![Le combat contre la Reine et ses trois barres de vie](assets/captures/chateau.jpg)

Les correspondances entre les comportements, les TP et les repères de debug sont dans [SPECIFICATION.md](SPECIFICATION.md).
