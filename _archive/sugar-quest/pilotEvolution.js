/**
 * L'algorithme génétique : une population de voitures apprend à boucler un tour.
 *
 * TP d'origine : 8 et 10 (population, sélection, croisement, mutation), 9 (fitness sur circuit).
 * Cette classe ne dessine rien : le jeu et la mesure headless (tools/) exécutent exactement le même code.
 *
 * Une génération : essai -> fitness -> élitisme -> sélection -> croisement -> mutation.
 */
class PilotEvolution {
  // Deux tours par essai : boucler le premier ne suffit pas, il faut franchir la ligne lancé.
  // Une génération est coupée après ce temps simulé, même s'il reste des voitures en vie.
  static trainingLaps = 2;
  static timeLimit = 60;
  static eliteCount = 2;

  static defaults() {
    return {
      population: 100,
      rays: 7,
      neurons: 10,
      layers: 1,
      rangeFactor: 4.8,
      mutation: 0.12,
      seed: 1
    };
  }

  /**
   * « ancestor » vaut null par défaut : 100 % des réseaux de la génération 1 sont aléatoires.
   * Il n'est fourni que si l'utilisateur charge lui-même un cerveau.
   */
  constructor(path, settings, ancestor = null) {
    this.path = path;
    this.settings = settings;
    this.ancestor = ancestor;
    randomSeed(settings.seed);
    this.generation = 1;
    this.elapsed = 0;
    this.history = [];
    this.record = 0;
    this.bestBrains = [];
    this.firstLapGeneration = null;
    this.champion = null;
    this.cars = Array.from({ length: settings.population }, (_, i) => {
      const color = RaceCar.colors[i % RaceCar.colors.length];
      return new NeuralCar(path, this.firstBrain(i), color);
    });
    this.path.resetObstacles();
    this.refreshBest();
  }

  get shape() {
    const { rays, neurons, layers } = this.settings;
    const speedInput = 1;
    return [rays + speedInput, ...Array(layers).fill(neurons), 2];
  }

  get range() {
    return this.path.radius * this.settings.rangeFactor;
  }

  firstBrain(index) {
    if (!this.ancestor) {
      return new PilotBrain(this.shape);
    }
    const copy = this.ancestor.clone();
    return index === 0 ? copy : copy.mutate(this.settings.mutation);
  }

  // Un pas de simulation pour toute la population. Renvoie true si une génération vient de finir.
  step() {
    this.elapsed += Tuning.dt;
    this.path.stepObstacles(this.elapsed);
    for (const car of this.cars) {
      car.step(this.path, this.range, { fatal: true, laps: PilotEvolution.trainingLaps });
    }
    this.refreshBest();
    const isOver = this.aliveCount === 0 || this.elapsed >= PilotEvolution.timeLimit;
    if (isOver) {
      this.nextGeneration();
    }
    return isOver;
  }

  refreshBest() {
    this.aliveCount = 0;
    this.best = this.cars[0];
    this.bestFitness = this.best.fitness;
    for (const car of this.cars) {
      const isRunning = !car.dead && !car.finished;
      this.aliveCount += Number(isRunning);
      const fitness = car.fitness;
      if (fitness > this.bestFitness) {
        this.best = car;
        this.bestFitness = fitness;
      }
      if (car.lapTime !== null && this.firstLapGeneration === null) {
        this.firstLapGeneration = this.generation;
      }
    }
    this.record = max(this.record, this.bestFitness);
  }

  // Élitisme : les deux meilleurs passent sans changement. Les autres sont enfants de parents tirés au sort.
  nextGeneration() {
    const ranked = this.cars.slice().sort((a, b) => b.fitness - a.fitness);
    const average = ranked.reduce((sum, car) => sum + car.fitness, 0) / ranked.length;
    this.history.push({ best: ranked[0].fitness, average });
    this.bestBrains = this.distinctBrains(ranked);
    this.rememberChampion(ranked[0]);

    const parents = ranked.map(car => ({ brain: car.brain, weight: car.fitness ** 2 }));
    const totalWeight = parents.reduce((sum, parent) => sum + parent.weight, 0);
    const children = parents.map((parent, i) => {
      if (i < PilotEvolution.eliteCount) {
        return parent.brain.clone();
      }
      const mother = this.pickParent(parents, totalWeight);
      const father = this.pickParent(parents, totalWeight);
      return mother.crossover(father).mutate(this.settings.mutation);
    });

    this.cars.forEach((car, i) => {
      car.brain = children[i];
      car.place(this.path);
    });
    this.path.resetObstacles();
    this.generation++;
    this.elapsed = 0;
    this.refreshBest();
  }

  // Le champion est le meilleur cerveau rencontré depuis la génération 1, avec sa provenance.
  rememberChampion(car) {
    if (this.champion && car.fitness <= this.champion.fitness) {
      return;
    }
    const brain = car.brain.clone();
    brain.training = {
      circuit: this.path.name,
      fromScratch: !this.ancestor,
      ancestor: this.ancestor?.training ?? null,
      seed: this.settings.seed,
      generations: this.generation,
      population: this.settings.population,
      mutation: this.settings.mutation,
      rangeFactor: this.settings.rangeFactor,
      firstLapGeneration: this.firstLapGeneration,
      lapSeconds: car.lapTime === null ? null : Number(car.lapTime.toFixed(2))
    };
    this.champion = { brain, fitness: car.fitness, finished: car.lapTime !== null };
  }

  // Roulette : la probabilité d'être parent est proportionnelle à la fitness au carré.
  pickParent(parents, totalWeight) {
    let remaining = random(totalWeight);
    for (const parent of parents) {
      remaining -= parent.weight;
      if (remaining <= 0) {
        return parent.brain;
      }
    }
    return parents.at(-1).brain;
  }

  // Les cinq meilleurs cerveaux différents de la génération, pour la course.
  distinctBrains(ranked, count = 5) {
    const found = new Map();
    for (const car of ranked) {
      const signature = car.brain.genes.join();
      if (!found.has(signature)) {
        found.set(signature, car.brain.clone());
      }
      if (found.size === count) {
        break;
      }
    }
    return [...found.values()];
  }
}
