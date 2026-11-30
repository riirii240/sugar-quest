// La course : le joueur contre les meilleurs cerveaux, qui n'apprennent plus.
class Race {
  static colors = ["#ffc94d", "#7fb2ff", "#7bd6a4"];
  static keyboardHelp = "Flèches / ZQSD pour piloter · R pour te replacer · Échap pour quitter";
  static mouseHelp = "Souris pour montrer la route · R pour te replacer · Échap pour quitter";

  constructor(track, entries, raceSettings) {
    this.track = track;
    this.entries = entries;
    this.settings = raceSettings;
    this.hasContacts = true;
    this.cars = entries.map((entry, i) => new AICar(track, track.gridSlot(i), entry.brain.copy(), Race.colors[i]));
    this.cars.forEach((car, i) => { car.name = `IA ${i + 1}`; });
    this.player = new PlayerCar(track, track.gridSlot(entries.length));
    this.player.name = "Toi";
    this.cars.push(this.player);
    this.mouseTarget = new MouseTarget(track, this.player);
    this.countdown = RACE.countdownSteps;
    this.steps = 0;
    this.finishers = [];
  }

  // Les voitures ne bougent qu'après le compte à rebours ; à l'arrivée, elles s'arrêtent.
  get running() {
    return this.countdown > 0 ? [] : this.cars.filter((car) => !this.finishers.includes(car));
  }

  get vehicles() {
    return this.isMouse ? [this.mouseTarget, ...this.running] : this.running;
  }

  // Ordre du dessin : la voiture du joueur est au-dessus.
  get visible() {
    return this.isMouse ? [this.mouseTarget, ...this.cars] : this.cars;
  }

  get isMouse() {
    return this.settings.controls === "mouse";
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
    for (const car of this.running) {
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
    if (this.countdown > 0) this.showHelp();
    pop();
  }

  showHelp() {
    const content = this.isMouse ? Race.mouseHelp : Race.keyboardHelp;
    const y = height / 2 + 100;
    textSize(25);
    rectMode(CENTER);
    stroke("#e9487b");
    strokeWeight(3);
    fill("white");
    rect(width / 2, y, textWidth(content) + 50, 54, 18);
    noStroke();
    fill("#4a3a5c");
    text(content, width / 2, y + 1);
  }
}
