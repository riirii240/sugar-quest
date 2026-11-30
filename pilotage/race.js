// La course : le joueur contre les meilleurs cerveaux, qui n'apprennent plus.
class Race {
  static colors = ["#ffc94d", "#7fb2ff", "#7bd6a4"];

  constructor(track, entries) {
    this.track = track;
    this.hasContacts = true;
    this.cars = entries.map((entry, i) => new AICar(track, track.gridSlot(i), entry.brain.copy(), Race.colors[i]));
    this.cars.forEach((car, i) => { car.name = `IA ${i + 1}`; });
    this.player = new PlayerCar(track, track.gridSlot(entries.length));
    this.player.name = "Toi";
    this.cars.push(this.player);
    this.countdown = RACE.countdownSteps;
    this.steps = 0;
    this.finishers = [];
  }

  // Les voitures ne bougent qu'après le compte à rebours ; à l'arrivée, elles disparaissent de la piste.
  get vehicles() {
    return this.countdown > 0 ? [] : this.cars.filter((car) => !this.finishers.includes(car));
  }

  get isOver() {
    return this.finishers.includes(this.player);
  }

  endStep() {
    if (this.countdown > 0) {
      this.countdown--;
      return;
    }
    this.steps++;
    for (const car of this.vehicles) {
      // Une IA bloquée est remise en piste, le joueur décide lui-même avec R.
      if (car !== this.player && car.stalledSteps > RACE.stalledSteps) car.needsReset = true;
      if (car.laps < RACE.laps) continue;
      car.finishSteps = this.steps;
      this.finishers.push(car);
    }
  }

  // Arrivées d'abord, puis par distance parcourue.
  get ranking() {
    const running = this.cars.filter((car) => !this.finishers.includes(car));
    return [...this.finishers, ...running.sort((a, b) => b.distance - a.distance)];
  }

  get playerRank() {
    return this.ranking.indexOf(this.player) + 1;
  }

  get message() {
    if (this.countdown > 0) return String(Math.ceil(this.countdown / STEPS_PER_SECOND));
    const goDuration = 45;
    return this.steps < goDuration ? "Partez !" : "";
  }

  showMessage() {
    if (!this.message) return;
    push();
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    textSize(110);
    stroke("#6b3f8f");
    strokeWeight(10);
    fill("white");
    text(this.message, width / 2, height / 2);
    pop();
  }
}
