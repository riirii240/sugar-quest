/**
 * L'entraînement : une population sur un circuit, génération après génération.
 * Le déplacement des voitures se fait dans la boucle de sketch.js.
 */
class TrainingSession {
  constructor(track, seed, trainingSettings, archive) {
    this.track = track;
    this.settings = trainingSettings;
    this.archive = archive;
    this.hasContacts = false;
    this.generation = 1;
    this.history = [];
    this.firstLapGeneration = null;
    randomSeed(seed); // même graine, même apprentissage
    this.createCars(GeneticAlgorithm.firstBrains(trainingSettings.population));
  }

  createCars(brains) {
    const slot = { x: this.track.centers[0].x, y: this.track.centers[0].y, heading: this.track.startHeading, index: 0 };
    this.cars = brains.map((brain, i) => new AICar(this.track, slot, brain, this.colorOf(i)));
    this.vehicles = [...this.cars];
    this.leader = this.cars[0];
  }

  // À partir de la génération 2, les élites (en tête de liste) sont dorées.
  colorOf(index) {
    return this.generation > 1 && index < EVOLUTION.elites ? "#ffc94d" : "#7fb2ff";
  }

  get alive() {
    return this.vehicles.length;
  }

  get bestFitness() {
    return Math.max(...this.cars.map((car) => car.fitness));
  }

  get meanFitness() {
    return this.cars.reduce((sum, car) => sum + car.fitness, 0) / this.cars.length;
  }

  // Après chaque pas : éliminer les voitures, puis passer à la génération suivante s'il n'en reste plus.
  endStep() {
    for (const car of this.vehicles) {
      car.checkTrial();
      if (car.firstLapStep !== null && this.firstLapGeneration === null) {
        this.firstLapGeneration = this.generation;
      }
    }
    this.vehicles = this.vehicles.filter((car) => !car.isDead);
    for (const car of this.vehicles) {
      if (this.leader.isDead || car.bestDistance > this.leader.bestDistance) this.leader = car;
    }
    if (this.vehicles.length === 0) this.nextGeneration();
  }

  nextGeneration() {
    this.history.push({ best: this.bestFitness, mean: this.meanFitness });
    this.archive.capture(this.cars, this.generation);
    const { population, mutationRate } = this.settings;
    const brains = GeneticAlgorithm.nextBrains(this.cars, population, mutationRate);
    this.generation++;
    this.createCars(brains);
  }
}
