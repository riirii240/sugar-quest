# Harmonisation de Sugar Quest

## Vitesses avant et après

Chrome headless en difficulté Normal, sur 1 800 pas de simulation par scène, soit 30 secondes. Même parcours scripté et même résolution dans les deux versions. Les tirages aléatoires et les contacts peuvent varier. Les vitesses sont en unités du monde par seconde. Un demi-tour est un angle supérieur à 90° entre deux pas, compté lorsque les deux vitesses dépassent 0,5 u/s. La moyenne inclut les freinages, les attentes et les contacts. Le plafond de référence correspond à la vitesse visée en déplacement dégagé.

| Niveau | Type | Moy. avant | Moy. après | Max avant | Max après | Demi-tours/s avant | Demi-tours/s après |
|---|---|---:|---:|---:|---:|---:|---:|
| Collines du Serpent | Joueur | 20,62 | 20,88 | 24,06 | 26,00 | 0,000 | 0,300 |
| Collines du Serpent | Allié | 14,71 | 19,77 | 16,84 | 22,10 | 0,000 | 0,017 |
| Collines du Serpent | Anneau | 15,49 | 21,64 | 28,07 | 29,12 | 0,000 | 0,057 |
| Collines du Serpent | Donut ailé | 9,23 | 19,63 | 9,68 | 21,32 | 0,000 | 0,017 |
| Collines du Serpent | Donut rebondissant | 9,61 | 18,49 | 9,68 | 19,24 | 0,056 | 0,138 |
| Collines du Serpent | Bonbon | 2,74 | 17,61 | 5,63 | 18,20 | 0,000 | 0,000 |
| Collines du Serpent | Papillon | 14,07 | 22,76 | 14,30 | 23,39 | 0,000 | 0,000 |
| Collines du Serpent | Bonbon acide | 6,31 | 15,18 | 6,63 | 15,60 | 0,000 | 0,017 |
| Collines du Serpent | Chasseur réglisse | 11,05 | 21,11 | 11,76 | 24,70 | 0,000 | 0,000 |
| Collines du Serpent | Gardien gélatine | 4,06 | 0,00 | 6,95 | 0,00 | 0,000 | 0,000 |
| Collines du Serpent | Bonus vitesse | 5,34 | 5,43 | 5,61 | 5,60 | 0,000 | 0,000 |
| Collines du Serpent | Gel | 5,56 | 5,43 | 5,61 | 5,60 | 0,000 | 0,000 |
| Collines du Serpent | Aimant | 5,53 | 5,50 | 5,61 | 5,60 | 0,000 | 0,000 |
| Grand Prix du Cœur | Joueur | 54,04 | 48,35 | 74,09 | 70,66 | 0,000 | 0,000 |
| Grand Prix du Cœur | Rivale | 40,80 | 39,10 | 47,19 | 47,04 | 0,000 | 0,000 |
| Ville Gelée | Joueur | 8,25 | 10,15 | 16,04 | 25,92 | 0,000 | 0,033 |
| Ville Gelée | Meringue | 5,20 | 13,10 | 7,35 | 24,58 | 0,992 | 0,050 |
| Ville Gelée | Guimauve | 3,35 | 3,02 | 3,48 | 5,20 | 0,004 | 0,000 |
| Royaume des Nuages | Joueur | 19,22 | 19,22 | 24,06 | 26,00 | 0,000 | 0,067 |
| Royaume des Nuages | Allié | 13,85 | 18,35 | 16,84 | 22,10 | 0,000 | 0,067 |
| Royaume des Nuages | Anneau | 13,74 | 17,89 | 28,07 | 29,12 | 0,018 | 0,130 |
| Royaume des Nuages | Bonbon | 2,73 | 17,42 | 9,94 | 18,20 | 0,000 | 0,008 |
| Royaume des Nuages | Sbire | 11,10 | 23,88 | 11,60 | 24,70 | 0,000 | 0,000 |
| Royaume des Nuages | Reine Acide | 14,93 | 19,79 | 15,03 | 38,85 | 0,000 | 0,000 |
| Royaume des Nuages | Projectile | 15,67 | 25,30 | 16,04 | 28,58 | 0,000 | 0,000 |
| Royaume des Nuages | Bonus vitesse | 5,53 | 5,46 | 5,61 | 5,60 | 0,000 | 0,000 |
| Royaume des Nuages | Meringue | 10,92 | 22,80 | 11,23 | 24,69 | 0,000 | 0,021 |
| Royaume des Nuages | Gel | 5,55 | 5,50 | 5,61 | 5,60 | 0,000 | 0,000 |
| Royaume des Nuages | Aimant | 5,56 | 5,50 | 5,61 | 5,60 | 0,000 | 0,000 |
| Machine à pinces | Pince | 19,26 | 19,52 | 56,15 | 49,65 | 0,000 | 0,000 |
| Machine à pinces | Bonbon | 13,10 | 12,51 | 14,04 | 14,00 | 0,007 | 0,000 |

Les pics observés du joueur atteignent 26 u/s sur les trois niveaux à défilement. Le joueur de course a ramassé un donut et a approché son plafond temporaire de 70,76 u/s. Le gardien est resté au poste pendant le scénario. Les vitesses moyennes du glouton et de la pince incluent les arrêts et sont inférieures à leur vitesse maximale. Le taux de demi-tours mesuré par type après harmonisation est inférieur à 1/s dans les cinq scènes.


## FPS minimum en Difficile

Chrome headless, qualité Standard, fenêtre demandée 1440 × 900. Minimum de six fenêtres d’environ une seconde après préchauffage.

| Scène | FPS min. | Charge | Capture |
|---|---:|---|---|
| Collines du Serpent | 58,7 | 35 anneaux et 24 ennemis | [Collines](captures/apres-harmonisation/01-collines.jpg) |
| Grand Prix du Cœur | 59,4 | Sept voitures, tribunes et pétales | [Grand Prix](captures/apres-harmonisation/02-grand-prix.jpg) |
| Ville Gelée | 59,5 | Quatre meringues et huit guimauves | [Ville Gelée](captures/apres-harmonisation/03-ville-gelee.jpg) |
| Royaume des Nuages | 59,1 | Dernière phase, onze ennemis et piliers | [Royaume](captures/apres-harmonisation/04-royaume.jpg) |
| Machine à pinces | 59,5 | Dix-huit peluches | [Pince](captures/apres-harmonisation/05-machine-a-pinces.jpg) |

Les vérifications ont couvert la collision balayée, l’interpolation, la qualité adaptative, l’arrêt à moins de 4 px de la cible et le maintien de l’angle pendant 120 pas à l’arrêt. Les parcours scriptés ont terminé les quatre objectifs et la pince sans erreur console détectée.

## Limites

- Les impulsions des rebonds et des collisions sont conservées. Les mesures de demi-tour les incluent.
- Le script ne déclenche pas chaque état de chaque personnage. Il confirme les pics observés dans les scénarios parcourus. Les vitesses moyennes ne sont pas comparées au plafond à ±10 %, puisqu’elles incluent les phases volontairement immobiles.
- Le guide fournit les palettes et les règles communes de trait, d’ombre, de reflet et d’échelle. Les petits ornements préexistants conservent en partie leurs proportions et leurs propres couleurs.
