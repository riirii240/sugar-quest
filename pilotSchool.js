/**
 * Jeu 1 : l'École de pilotage neuronale.
 *
 * Trois modes : « train » (la population apprend), « test » (les cinq meilleurs essaient l'autre circuit,
 * jamais vu) et « race » (le joueur contre les cinq meilleurs, trois tours).
 *
 * TP d'origine : 9 et 9b (voitures neuronales), 8 et 10 (algorithme génétique).
 */
class PilotSchool {
  static stepMs = 1000 / 60;

  // Temps de calcul maximal par image : les modes ×10 et ×50 ne bloquent jamais l'affichage.
  static frameBudgetMs = 11;

  // Opacité (0 à 255) des voitures qui ne sont pas la meilleure.
  static ghostAlpha = 60;

  static storageKey = "sugar-pilot-brain";

  constructor(back) {
    this.back = back;
    this.settings = PilotEvolution.defaults();
    this.circuitIndex = 0;
    this.mode = "train";
    this.speed = 1;
    this.paused = false;
    this.timeBank = 0;
    this.panel = new PilotPanel(this);
  }

  enter() {
    this.panel.show();
    if (!this.evolution) {
      this.learnFromScratch();
    } else {
      this.resize();
    }
    this.loadProvidedTeam();
  }

  leave() {
    if (this.mode !== "train") {
      this.backToTraining();
    }
    this.panel.hide();
  }

  // --- Entraînement ---

  learnFromScratch() {
    this.startTraining(null);
    this.panel.say("Génération 1 : 100 % de réseaux aléatoires.");
  }

  // « ancestor » n'est fourni que si l'utilisateur charge lui-même un cerveau.
  startTraining(ancestor) {
    this.panel.hidePodium();
    this.mode = "train";
    this.trainingPath?.release();
    this.trainingPath = new CaramelPath(CaramelPath.circuits[this.circuitIndex]);
    this.evolution = new PilotEvolution(this.trainingPath, { ...this.settings }, ancestor);
    this.useCircuit(this.trainingPath);
    this.unpause();
  }

  reportGeneration() {
    const { ancestor, firstLapGeneration, generation } = this.evolution;
    if (ancestor) {
      return;
    }
    this.panel.say(firstLapGeneration === null
      ? "Génération " + generation + " : personne n’a encore bouclé un tour."
      : "Appris depuis zéro : premier tour bouclé à la génération " + firstLapGeneration + ".");
  }

  useCircuit(path) {
    if (this.path && this.path !== path) {
      this.path.release();
    }
    this.path = path;
    Vehicle.moving.length = 0;
    this.resize();
  }

  chooseCircuit(index) {
    this.circuitIndex = index;
    this.learnFromScratch();
  }

  changeSetting(key, value) {
    this.settings[key] = value;
    const appliesLive = key === "mutation" || key === "rangeFactor";
    if (appliesLive) {
      this.evolution.settings[key] = value;
    } else {
      this.learnFromScratch();
    }
  }

  setSpeed(speed) {
    this.speed = speed;
    this.unpause();
  }

  unpause() {
    this.paused = false;
    this.timeBank = 0;
  }

  togglePause() {
    this.paused = !this.paused;
    this.timeBank = 0;
  }

  // --- Cerveaux : fourni, sauvegardé, chargé ---

  async loadProvidedTeam() {
    if (this.provided) {
      return this.provided;
    }
    try {
      const response = await fetch("assets/brains/coeurneuronal.json");
      const data = await response.json();
      const champion = PilotBrain.fromJSON(data);
      const team = data.team.map(genes => PilotBrain.fromJSON({ ...data, genes }));
      this.provided = { champion, team };
    } catch {
      this.provided = null;
    }
    return this.provided;
  }

  async useProvidedBrain() {
    const provided = await this.loadProvidedTeam();
    if (!provided) {
      this.panel.say("Cerveau fourni indisponible.");
      return;
    }
    this.installBrain(provided.champion, "Cerveau fourni");
  }

  // Le réseau impose sa forme et la portée de ses capteurs.
  installBrain(brain, label) {
    this.settings.rays = brain.shape[0] - 1;
    this.settings.neurons = brain.shape[1];
    this.settings.layers = brain.shape.length - 2;
    this.settings.rangeFactor = brain.training?.rangeFactor ?? this.settings.rangeFactor;
    this.panel.writeSettings(this.settings);
    this.startTraining(brain);
    const { seed, generations } = brain.training ?? {};
    const origin = seed === undefined ? "" : " (graine " + seed + ", génération " + generations + ")";
    this.panel.say(label + origin + " : cette population n’apprend pas depuis zéro.");
  }

  save() {
    const brain = this.evolution.champion?.brain;
    if (!brain) {
      this.panel.say("Attends la fin de la génération 1 pour sauvegarder.");
      return;
    }
    const data = brain.toJSON();
    try {
      localStorage.setItem(PilotSchool.storageKey, JSON.stringify(data));
    } catch { /* Le fichier est téléchargé même si le stockage local est refusé. */ }
    saveJSON(data, "cerveau-sugar-quest.json");
    this.panel.say("Cerveau sauvegardé : génération " + brain.training.generations + ".");
  }

  async load(file) {
    try {
      const brain = PilotBrain.fromJSON(JSON.parse(await file.text()));
      this.installBrain(brain, "Cerveau chargé");
    } catch (error) {
      this.panel.say(error instanceof SyntaxError ? "Ce fichier n’est pas un JSON valide." : error.message);
    }
  }

  // --- Test de généralisation ---

  toggleTest() {
    if (this.mode === "test") {
      this.backToTraining();
    } else {
      this.startTest();
    }
  }

  startTest() {
    const brains = this.evolution.bestBrains;
    if (!brains.length) {
      this.panel.say("Attends la fin de la génération 1 pour tester sur l’autre circuit.");
      return;
    }
    const other = CaramelPath.circuits[(this.circuitIndex + 1) % CaramelPath.circuits.length];
    this.mode = "test";
    this.testElapsed = 0;
    this.panel.hidePodium();
    this.showTemporaryCircuit(new CaramelPath(other));
    this.testCars = brains.map((brain, i) => new NeuralCar(this.path, brain.clone(), RaceCar.colors[i]));
    this.panel.say(this.path.name + " : jamais vu pendant l’entraînement. Aucun apprentissage ici.");
    this.unpause();
  }

  stepTest() {
    this.testElapsed += Tuning.dt;
    this.path.stepObstacles(this.testElapsed);
    for (const car of this.testCars) {
      car.step(this.path, this.evolution.range, { fatal: true, laps: 1 });
    }
    const isRunning = this.testCars.some(car => !car.dead && !car.finished);
    if (isRunning) {
      return;
    }
    const best = this.bestTestCar;
    const percent = floor(min(1, max(0, best.progress) / CaramelPath.count) * 100);
    const finishedCount = this.testCars.filter(car => car.finished).length;
    this.panel.say(best.finished
      ? "Généralisation réussie : " + finishedCount + " / " + this.testCars.length + " bouclent le tour inconnu."
      : "Arrêt à " + percent + " % du tour inconnu : ces réseaux ne généralisent pas encore.");
  }

  get bestTestCar() {
    return this.testCars.reduce((best, car) => car.fitness > best.fitness ? car : best);
  }

  // --- Course ---

  toggleRace() {
    if (this.mode === "race") {
      this.backToTraining();
    } else {
      this.startRace();
    }
  }

  // Cinq meilleurs de l'entraînement, ou équipe fournie tant que personne n'a bouclé un tour.
  async startRace() {
    const { evolution } = this;
    const provided = await this.loadProvidedTeam();
    const isTrained = Boolean(evolution.champion?.finished);
    const brains = isTrained || !provided ? evolution.bestBrains : provided.team;
    if (!brains.length) {
      this.panel.say("Attends la fin de la génération 1 pour courir.");
      return;
    }
    this.mode = "race";
    this.panel.hidePodium();
    this.showTemporaryCircuit(new CaramelPath(CaramelPath.circuits[this.circuitIndex]));
    const rangeFactor = isTrained ? evolution.settings.rangeFactor : brains[0].training?.rangeFactor;
    const range = this.path.radius * (rangeFactor ?? evolution.settings.rangeFactor);
    this.race = new PilotRace(this.path, brains, range);
    this.raceOrigin = isTrained ? "tes cerveaux" : "l’équipe fournie (aucun tour bouclé ici)";
    this.unpause();
  }

  stepRace() {
    const wasFinished = this.race.finished;
    this.race.step();
    if (this.race.finished && !wasFinished) {
      this.panel.showPodium(this.race.ranking, this.race.player);
    }
  }

  raceMessage() {
    const { race } = this;
    if (race.secondsBeforeStart) {
      return "Contre " + this.raceOrigin + " · flèches ou ZQSD · départ dans " + race.secondsBeforeStart;
    }
    const place = race.ranking.indexOf(race.player) + 1;
    return "Tour " + race.playerLap + " / " + PilotRace.laps + " · place " + place + " / " + race.cars.length;
  }

  // Le circuit d'entraînement reste intact en mémoire pendant un test ou une course.
  showTemporaryCircuit(path) {
    this.useCircuit(path);
  }

  backToTraining() {
    this.mode = "train";
    this.panel.hidePodium();
    this.useCircuit(this.trainingPath);
    this.panel.say("Retour à l’entraînement, génération " + this.evolution.generation + ".");
    this.unpause();
  }

  // --- Boucle de jeu ---

  advance() {
    Vehicle.beginStep();
    if (this.mode === "train") {
      const generationEnded = this.evolution.step();
      if (generationEnded) {
        Vehicle.moving.length = 0;
        this.reportGeneration();
      }
    } else if (this.mode === "test") {
      this.stepTest();
    } else {
      this.stepRace();
    }
    Vehicle.recording = false;
  }

  /**
   * Pas fixe de 1/60 s. En ×10 et ×50, on enchaîne plusieurs pas par image dans la limite du budget.
   * Le rendu interpole entre les deux derniers pas : pas de tremblement.
   */
  runSimulation(dt) {
    if (this.paused) {
      return 1;
    }
    this.timeBank += min(dt, 80);
    const deadline = performance.now() + PilotSchool.frameBudgetMs;
    while (this.timeBank >= PilotSchool.stepMs) {
      this.timeBank -= PilotSchool.stepMs;
      const steps = this.mode === "train" ? this.speed : 1;
      for (let i = 0; i < steps; i++) {
        this.advance();
        if (performance.now() > deadline) {
          break;
        }
      }
    }
    return this.timeBank / PilotSchool.stepMs;
  }

  frame(x, y, dt, now) {
    const alpha = this.runSimulation(dt);
    this.path.showBackground();
    push();
    this.path.applyView(window);
    Vehicle.render(alpha, () => this.showCars());
    pop();
    if (now - (this.interfaceAt ?? 0) > 100) {
      this.interfaceAt = now;
      this.updateInterface();
    }
  }

  updateInterface() {
    this.panel.update();
    this.panel.chart.draw(this.evolution, this.featuredCar);
    if (this.mode === "race" && !this.race.finished) {
      this.panel.say(this.raceMessage());
    }
  }

  // La voiture dont on montre le réseau et les capteurs.
  get featuredCar() {
    if (this.mode === "test") {
      return this.bestTestCar;
    }
    if (this.mode === "race") {
      return this.race.ranking.find(car => car.brain);
    }
    return this.evolution.best;
  }

  showCars() {
    this.path.showObstacles();
    if (this.mode === "race") {
      this.race.show();
    } else {
      this.showPopulation(this.mode === "test" ? this.testCars : this.evolution.cars);
    }
    if (Vehicle.debug) {
      this.featuredCar.showSensors();
    }
  }

  // Seule la meilleure voiture est opaque, avec un halo. Les autres sont des fantômes.
  showPopulation(cars) {
    const best = this.featuredCar;
    for (const car of cars) {
      if (car !== best && !car.dead) {
        car.show(PilotSchool.ghostAlpha);
      }
    }
    best.showHalo("#fff3a8");
    best.show();
  }

  resize() {
    if (this.path) {
      this.path.fit(this.panel.freeArea(this.path));
    }
  }

  keyDown(event) {
    if (event.key !== "Escape") {
      return true;
    }
    if (this.mode === "train") {
      this.back();
    } else {
      this.backToTraining();
    }
    return false;
  }
}
