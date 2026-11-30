class TrainingSession {
  constructor(track, maxSpeed, archive) {
    this.generation = 0;
    this.archive = archive;
    this.reset(track, maxSpeed);
  }

  createPopulation(track, maxSpeed, getParent, mutate) {
    const cars = [];
    try {
      for (let i = 0; i < TRAINING.population; i++) {
        const car = new AICar(track, maxSpeed, getParent?.(), { training: true });
        cars.push(car);
        if (mutate) car.mutate(TRAINING.mutationRate);
      }
      return cars;
    } catch (error) {
      for (const car of cars) car.dispose();
      throw error;
    }
  }

  reset(track, maxSpeed) {
    const previous = this.cars ? [...this.cars, ...this.retired] : [];
    // Un nouveau circuit remet les essais au départ, avec les cerveaux existants.
    let index = 0;
    const cars = this.createPopulation(track, maxSpeed, () => previous[index++]?.brain, false);
    for (const car of previous) car.dispose();
    this.track = track;
    this.cars = cars;
    this.retired = [];
    this.finished = false;
    this.leader = null;
  }

  step(maxSpeed) {
    const survivors = [];
    this.leader = null;
    for (const car of this.cars) {
      car.applyBehaviors(this.track, maxSpeed);
      car.update();
      car.checkTrack(this.track);
      if (car.dead) {
        this.retired.push(car);
      } else {
        survivors.push(car);
        calculateFitness(car, this.track);
        if (!this.leader || car.fitness > this.leader.fitness) this.leader = car;
      }
    }
    this.cars = survivors;
    if (survivors.length === 0) this.nextGeneration(maxSpeed);
  }

  nextGeneration(maxSpeed) {
    for (const car of this.retired) calculateFitness(car, this.track);
    // Une fois le seuil atteint, la sélection continue avec les poids figés.
    const successRate = this.retired.filter((car) => car.finished).length / this.retired.length;
    const finished = this.finished || successRate >= TRAINING.successRate;
    const children = this.createPopulation(this.track, maxSpeed,
      () => tournamentSelection(this.retired).brain, !finished);
    try {
      this.archive.capture(this.retired, this.track);
    } catch (error) {
      for (const car of children) car.dispose();
      throw error;
    }
    for (const car of this.retired) car.dispose();
    this.cars = children;
    this.retired = [];
    this.finished = finished;
    this.generation++;
  }
}
