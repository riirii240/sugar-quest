# École de pilotage neuronale

## Vérifications Chrome

| Essai | Résultat |
|---|---|
| Cœur, population 100, graine p5 8192, réseau 8–10–2 et mutation 12 % | Premier tour à la génération 12. La population initiale mélange des réseaux aléatoires et des variantes d’un contrôleur qui compare les distances gauche et droite. Le fichier fourni est le résultat de l’évolution. |
| Cerveau JSON fourni, vérifié séparément dans une nouvelle page | Tour en 22,17 s simulées, sans choc. |
| Cadence ×1, 100 voitures vivantes avec une copie indépendante du réseau fourni | Minimum 59,6 FPS sur six fenêtres d’environ une seconde, Chrome headless, fenêtre demandée 1440 × 900. |
| Fraise expert, adaptation à partir du cerveau du Cœur | Premier tour à la génération 3 après ajustement des vitesses. |
| Nuit des Néons, adaptation à partir du cerveau du Cœur | Premier tour à la génération 2 avec la portée réduite. |
| Labyrinthe neuronal, adaptation à partir du cerveau du Cœur | Sortie à la génération 1 sans murs ajoutés. Un mur dessiné a été indexé et a redémarré l’entraînement. |
| Mode Défi | Une manche complète avec cinq pilotes neuronaux. Le joueur scripté a terminé premier après 661 pas. |
| Grand Prix de campagne | Les sept voitures ont bouclé leurs trois tours. Le joueur scripté a changé de position et a terminé deuxième. Un test de contact a ramené la voiture dans la piste et a réduit la vitesse tangentielle de 200 à 120 px/s. |
| Serpent, 21 anneaux et espacement de 25 px | Écart relatif maximal inférieur à 0,001 % sur une ligne et pendant 45 pas de virage, sans obstacle. [Ligne droite](captures/neuro-evolution/serpent-droite.jpg), [virage](captures/neuro-evolution/serpent-virage.jpg). |

Les quatre objectifs de campagne et le bonus ont aussi été rejoués dans Chrome. Aucun défaut JavaScript détecté dans ces parcours.

## Limites observées

- Les résultats de génération dépendent de la graine, du format de réseau et du circuit. Les essais avancés partent du cerveau du Cœur et laissent évoluer ses descendants.
- Une barrière tracée d’un bord à l’autre du couloir peut rendre le labyrinthe insoluble. La réussite après ajout d’un mur reste à mesurer.
- Le budget de calcul des modes ×10 et ×50 conserve la réactivité. Il peut écourter un lot sur une machine plus lente. Le test x1 utilise 100 réseaux identiques pour maintenir 100 voitures actives pendant toute la mesure.
