# Sugar Quest

Jeu autonome en p5.js. Ouvrir `Projet-SugarQuest/index.html` avec Live Server, puis choisir **Jouer → Prairie Sucrée**.

## Partie

Le joueur dirige un monstre et deux alliés patrouillent en arrière-plan. Chaque niveau de la Prairie fixe un quota de donuts à manger en 60 secondes maximum, en commençant par 15. La carte de victoire apparaît dès que le quota est atteint. Les captures des alliés et des bébés contribuent à cet objectif. Les donuts, bonbons et papillons réapparaissent au cours du niveau. La difficulté augmente avec le niveau et le fantôme apparaît à partir du niveau 3.

- **Souris ou flèches / ZQSD** pour piloter. Cliquer sur un allié échange le monstre contrôlé.
- **F** alterne serpent et V. **Espace** déclenche le dash, rechargeable en deux secondes. **P** ou **Échap** ouvre la pause et les réglages.
- Une pression brève sur **D** ou **Maj+D** bascule le debug. Maintenir **D** dirige le monstre vers la droite.
- Dans la Prairie, seules les captures du monstre contrôlé et de ses bébés déclenchent un combo, plafonné à ×4. Deux secondes sans prise du joueur le ramènent à ×1. Les alliés contribuent au score et au quota avec un multiplicateur de ×1. Chaque capture arrête le mouvement 80 ms, sans suspendre le chrono. Le cœur rare vaut 100 points et le papillon de sucre 250 avant le combo.
- L’aimant attire les bonbons proches, le bonus de vitesse accélère le chef, et le temps gelé immobilise le monde pendant trois secondes. Le joueur conserve le contrôle.
- Un bonbon acide retire une vie et la moitié de la queue. Le fantôme signale sa charge par une pulsation de 0,5 s. Dans la Prairie, son contact retire une vie et la moitié du ruban comme les autres ennemis. Trois vies au départ.
- Le résultat d’un niveau indique de 0 à 3 étoiles. Un niveau réussi vaut une étoile, avec une étoile supplémentaire pour les trois vies conservées et une pour un combo ×4. Le record est enregistré dans le navigateur quand le stockage local est disponible.

## Comportements en jeu

| Comportement | TP du prof | Utilisation | Debug |
|---|---|---|---|
| Seek et flee | 1-Seek | Charges des bonbons acides et des sbires, fuite des bonbons et aide au joueur près des dangers. | D · vecteurs de vitesse |
| Pursue et evade | 2-PursueEvade, 6-PursuitEvasion | Alliés, donuts ailés, gardes, oiseaux et Reine visent ou fuient une position prédite. | D · points prédits et cônes |
| Arrive, serpent et formation V | 3-Arrival | Souris, aimant, suivi des bébés et cinq positions orientées autour du chef. | D · rayons d’arrêt et étoiles du V après F |
| Wander | 4-Wander | Patrouilles, donuts au calme, bonbons et papillons. | D · cercle, centre et cible du wander |
| Projection scalaire | 5-1-ScalarProjection | Projection sur l’axe d’un segment de la Route du Caramel. | D · projection verte |
| Suivi d’un segment | 5-2-PathFollowing | Les alliés corrigent leur position future à 20 frames sur un segment proche. | D · segment et point futur |
| Suivi d’un chemin complexe | 5-3-PathFollowingComplex | Les gardes et alliés suivent la boucle et visent à 25 px au-delà de la projection. | D · boucle et cible violette |
| Texte animé | 5-TextToPoints | Les bonbons forment le titre et le mot VICTOIRE avec arrive. | D · rayon et vecteurs du premier bonbon |
| Évitement | 6-ObstacleAvoidance | Agent, queue et dangers combinent leurs forces avec l’évitement, dans la Forêt, le Ciel et le Château. | D · antennes, obstacle et force |
| Séparation, alignement et cohésion | 7-Boids | Les nuées du Ciel se dispersent et se reforment avec une grille de voisinage. | D puis clic sur un donut · rayons et forces |
| ADN de poids et perceptions | 8-EvolutionarySteeringBehavior | Épreuve de survie, nourriture, poison, mutation et clonage. | D · rayons de perception |
| ADN de forces | 10-missiles genetic algo | Cent bébés cherchent le donut d’or. Sélection, croisement et mutation à chaque génération. | D · trajectoire de référence supplémentaire |

Les comportements de steering sont calculés par `Vehicle`. Le clavier applique une force au chef. Dans la Prairie, une légère séparation locale s'ajoute à l'arrivée vers le prédécesseur en mode serpent. Les bébés ne subissent aucune contrainte de bord. Au-delà de 400 px du chef, ils sont replacés près de lui et reprennent le suivi.

## Rendu et limites

Les sprites sont pré-rendus, le terrain est mis en cache et le ciel est calculé à demi-résolution, avec un repli 2D. La grille spatiale sert à la vision, à l’évasion et aux captures. Les plafonds sont de 12 bébés par monstre, 40 au total et 300 particules réutilisables. Un bébé excédentaire rapporte 25 points. Le debug affiche les vecteurs, les repères de perception et de prédiction, le cercle de wander, les cibles du V et le compteur FPS.

Les réglages graphiques bornent le nombre de pixels traités sur les grandes fenêtres. La qualité Légère utilise le ciel 2D en cache et les ondes 2D de capture.

## Campagne · phase 1

Le titre se construit avec des bonbons qui rejoignent chacun un point de la police Fredoka via textToPoints et arrive (5-TextToPoints et 3-Arrival). D affiche les repères d’arrivée du premier bonbon. La carte affiche les cinq mondes. Finir la Prairie débloque la Route du Caramel et mémorise les meilleures étoiles de la Prairie. La pause et la carte de résultat ramènent à la carte des mondes.

## Campagne · phase 2

La Route du Caramel s'ouvre après une victoire dans la Prairie. L'objectif est de voler 10 donuts dans le temps imparti. Les gardes portent les donuts, patrouillent sur une rivière de caramel, poursuivent le monstre contrôlé dans leur cône et reviennent au point projeté quand ils le perdent. Les alliés suivent la route entre deux interceptions. La victoire débloque la Forêt de Gâteaux sur la carte.

| Comportement | Utilisation | TP |
|---|---|---|
| Projection scalaire | Normale au segment du chemin | 5-1-ScalarProjection |
| Suivi d'un segment | Correction locale des alliés à partir de la position dans 20 frames | 5-2-PathFollowing |
| Suivi d'une boucle | Projection la plus proche, anticipation de 25 px et cible 25 px plus loin | 5-3-PathFollowingComplex |
| Pursue et seek | Poursuite en alerte et retour du garde sur le chemin | 2-PursueEvade et 6-PursuitEvasion |

D affiche la ligne médiane, les cônes, le segment retenu, la position prédite orange, la normale verte et la cible violette. Un point d'exclamation identifie les gardes en alerte.

## Campagne · phase 3

La Forêt de Gâteaux s'ouvre après la Route du Caramel. Il faut y attraper 12 donuts dans le temps imparti. Ils apparaissent de l'autre côté des piliers par rapport au monstre contrôlé. Six obstacles fixes et deux bonbons roulants découpent la forêt. Les chasseurs patrouillent puis poursuivent à portée.

Tous les agents de jeu, y compris les bébés et les chasseurs, combinent leur pilotage avec l'évitement du TP 6. Un balayage indépendant trouve le premier contact et retire la composante de vitesse qui pénètre l'obstacle. Une petite force tangentielle aide à sortir d'un blocage prolongé. Les obstacles roulants balayent aussi les autres agents avant d'avancer.

D affiche les antennes ahead / ahead2, l'obstacle repéré et la force d'évitement. Une victoire débloque le Ciel des Nuées sur la carte.

## Campagne · phase 4

Le Ciel des Nuées s'ouvre après la Forêt. Le joueur et ses alliés doivent prendre au moins 24 donuts et devancer les trois oiseaux-bonbons. Les donuts se renouvellent après les prises. Ils apparaissent par groupes autour de quatre points, puis se dispersent face au joueur et se reforment par cohésion. Un donut isolé se capture à plus grande distance. Le dash permet de traverser une nuée et de conserver cette portée.

| Comportement | Utilisation | TP |
|---|---|---|
| Séparation, alignement, cohésion | Rayons 25, 25 et 50 px et poids 2, 1,5 et 1. Calcul groupé avec grille spatiale. | 7-Boids |
| Confinement et évitement | Poids 10 et 15. La force de confinement soustrait la vitesse actuelle conformément au modèle de Vehicle. | 7-Boids et 6-ObstacleAvoidance |
| Evade et pursue | Les donuts s'écartent du joueur. Les oiseaux anticipent leur proie. | 6-PursuitEvasion |

Avec D actif, cliquer sur un donut montre ses deux rayons et ses trois forces : séparation en rose, alignement en bleu, cohésion en vert. Le diagnostic s'applique à un seul donut pour garder la nuée lisible. La victoire débloque l'Arène génétique sur la carte avant le Château Acide.

## Campagne · phase 5

L'Arène génétique se débloque après le Ciel des Nuées. Avant de lancer l'évolution, dessiner ou glisser sur le plateau pour poser des obstacles. Réglages permet de changer la mutation, par défaut à 1 %. Échap ouvre ou ferme les réglages et suspend les pas de simulation pendant leur ouverture. Le bouton ×10 exécute dix pas avant chaque image.

| Épreuve | Règles | TP |
|---|---|---|
| Donut d'or | 100 bébés, 300 forces par ADN, sélection par fitness, croisement en un point et mutation par gène. Plus courte distance atteinte et temps alimentent la fitness à la puissance 4, collision ×0,1 et arrivée ×2. | 10-missiles genetic algo |
| Survie | Quatre gènes déterminent les poids et rayons de perception de la nourriture et du poison. Santé décroissante, nourriture +0,2, poison −1, clonage à 0,2 % par pas. L'objectif est d'avoir au moins un survivant à 300 pas. | 8-EvolutionarySteeringBehavior |

Le graphique montre la meilleure fitness de chaque génération sur une échelle logarithmique. D affiche aussi les trajectoires de référence et les perceptions en survie. Réussir les deux épreuves conserve le champion dans la progression, l'ajoute aux queues des mondes ordinaires avec +8 % de vitesse et débloque le Château Acide.

## Campagne · phase 6

Le Château Acide s'ouvre au retour de l'Arène. La Reine a trois barres successives de 3, 4 et 5 coups. Elle poursuit le joueur avec une prédiction de 10, 14 ou 18 frames selon la phase. Les sbires errent puis chargent avec Seek. Les piliers temporaires apparaissent à distance des agents, expirent après environ cinq secondes et participent à l'évitement et aux collisions balayées.

Pour blesser la Reine, touche-la pendant un dash, ou place un bébé en V au contact avec un allié à moins de 185 px. La Reine est brièvement protégée après un coup. Un contact ordinaire coûte une vie et la moitié du ruban. Les trois barres doivent tomber avant la fin du chrono.

Après la victoire, Voir la victoire forme VICTOIRE en bonbons par textToPoints et arrive, puis révèle les crédits et le total des meilleurs scores sauvegardés dans les cinq mondes. Les scores des parties antérieures à la phase 6 ne figuraient pas dans le stockage. Rejouer un monde permet de l'ajouter au total.

## Campagne · phase 7

La Prairie affiche quatre bulles de tutoriel pendant le jeu. Le stockage garde l’état de chaque bulle après son premier affichage. Réglages permet de couper les effets ou de régler leur volume. Les bouchées, combos, explosions, alertes et bonus utilisent une seule instance Web Audio partagée par les mondes.

## Prairie · réglages en direct

Le bouton ⚙ et une pression brève sur S ouvrent le panneau latéral. Maintenir S déplace le chef vers le bas. Joueur, alliés, proies, ennemis, Wander et affichage se règlent pendant la manche. Modifier un effectif conserve le chef, le score et le niveau. Le compteur d'effectif inclut les agents qui attendent de réapparaître. Les effectifs par défaut suivent le niveau tant que leur curseur reste inchangé. Réinitialiser restaure les réglages de référence du niveau en cours. La case de pause arrête la simulation et le chrono tant que le panneau est ouvert.

La section Obstacles règle en direct le nombre, la taille, la mobilité, la longueur de l'antenne principale et le poids de l'évitement. La Prairie réserve les zones de départ et laisse des passages entre piliers, rochers, sucettes et tasses. La taille peut être réduite si la place manque. D affiche les antennes, la menace en rouge et la ligne violette vers l'abri du donut.

Le TP 6 reste la référence pour la force : obstacle le plus proche, origine et deux pointes, avec une seconde antenne deux fois plus courte. Un balayage de collision arrête les traversées rapides. En fuite, les donuts visent un point à l'opposé du monstre derrière un obstacle, longent le bord si nécessaire et conservent leur abri jusqu'au délock.

## Prairie · ennemis

| Ennemi | Comportement |
|---|---|
| Chasseur réglisse | Errance, puis Pursue avec 14 frames de prédiction. |
| Gardien gélatine | Garde un cercle de 118 px, charge dès que le joueur y entre et rejoint son poste après la sortie. |
| Bonbon acide | Seek quand le chef est proche. |
| Fantôme de sucre | À partir du niveau 3, pulsation avant la charge prédictive. |
| Piquants | À partir du niveau 4, groupes coordonnés et charge vers le joueur à portée. |

Les ennemis combinent leurs forces avec l'évitement. Un contact avec un obstacle mobile les assomme pendant trois secondes. Un anneau doré signale qu'ils sont inoffensifs. Un ennemi actif fait perdre une vie et la moitié de la queue, arrondie à l'entier inférieur. Le monstre contrôlé clignote pendant les 1,5 secondes d'invincibilité. Le panneau Ennemis règle en direct les effectifs autorisés au niveau courant.

## Prairie · finition visuelle

Le titre en bonbons donne accès au jeu, aux réglages, à l'aide et aux scores de campagne. La Prairie regroupe le niveau, le quota, le score animé, le chrono, les vies et le dash sur une seule barre. Un halo et une couronne identifient le chef. Les sprites satinés, les expressions des bébés et les ombres restent en cache. Le dash laisse une traînée sucrée, les prises animent le combo et le premier ×4 ralentit la simulation pendant 0,3 s. Perdre une vie déclenche une vignette rouge.

Le ciel passe de l'aube au jour, au coucher puis à la nuit étoilée et recommence pour les niveaux suivants. Les réglages légers reprennent les couleurs dans le fond 2D. Les changements de scène se fondent avec un léger zoom.
