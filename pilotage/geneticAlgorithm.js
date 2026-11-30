// Algorithme génétique : élitisme, sélection par tournoi (TP 9b), crossover et mutation.
class GeneticAlgorithm {
  // Génération 1 : uniquement des réseaux aléatoires.
  static firstBrains(count) {
    return Array.from({ length: count }, () => NeuralNetwork.random());
  }

  static nextBrains(cars, count, mutationRate) {
    const ranked = [...cars].sort((a, b) => b.fitness - a.fitness);
    // Les élites passent sans changement : la meilleure fitness ne peut pas baisser.
    const brains = ranked.slice(0, EVOLUTION.elites).map((car) => car.brain.copy());
    while (brains.length < count) {
      const mother = GeneticAlgorithm.tournament(ranked).brain;
      const child = random() < EVOLUTION.crossoverRate
        ? mother.crossover(GeneticAlgorithm.tournament(ranked).brain)
        : mother.copy();
      brains.push(child.mutate(mutationRate));
    }
    return brains;
  }

  // Le meilleur de quelques candidats tirés au sort.
  static tournament(cars) {
    let best = random(cars);
    for (let i = 1; i < EVOLUTION.tournamentSize; i++) {
      const candidate = random(cars);
      if (candidate.fitness > best.fitness) best = candidate;
    }
    return best;
  }
}
