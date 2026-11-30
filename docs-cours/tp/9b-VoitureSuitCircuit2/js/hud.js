// HUD de type retransmission : vitesse, rapport, régime, pédales, mini-carte, compteurs d'entraînement et debug.
// Les éléments DOM sont mis en cache ; seul leur contenu change à chaque image.
class Hud {
  constructor() {
    const get = (id) => document.getElementById(id);
    this.panel = get("hud");
    this.kmh = get("hud-kmh");
    this.gear = get("hud-gear");
    this.rpmFill = get("hud-rpm-fill");
    this.rpmText = get("hud-rpm-text");
    this.throttle = get("hud-throttle-fill");
    this.brake = get("hud-brake-fill");
    this.drs = get("hud-drs");
    this.minimapCanvas = get("minimap");
    this.minimap = new Minimap(this.minimapCanvas);
    this.training = get("training-hud");
    this.trainingGeneration = get("th-generation");
    this.trainingAlive = get("th-alive");
    this.trainingScore = get("th-score");
    this.trainingGoal = get("th-goal");
    this.debug = get("debug-panel");
  }

  // N'écrit dans le DOM que si la valeur a changé : évite des recalculs de mise en page à chaque image.
  setText(element, value) {
    if (element.lastValue === value) return;
    element.lastValue = value;
    element.textContent = value;
  }

  setStyle(element, property, value) {
    if (element.lastStyle === value) return;
    element.lastStyle = value;
    element.style[property] = value;
  }

  update({ mode, player, track, cars, training, camera }) {
    const driving = mode !== "training";
    this.panel.hidden = !driving;
    this.minimapCanvas.hidden = !driving;
    this.training.hidden = driving;
    if (driving) {
      this.updateDriving(player);
      this.minimap.draw(track, cars);
    } else {
      this.updateTraining(training);
    }
    if (Vehicle.debug && frameCount % 10 === 0) this.updateDebug({ mode, player, training, camera });
    this.debug.hidden = !Vehicle.debug;
  }

  updateDriving(player) {
    this.setText(this.kmh, Math.round(player.speedKmh));
    this.setText(this.gear, player.gear);
    const share = constrain((player.rpm - ARCADE.idleRpm) / (ARCADE.redlineRpm - ARCADE.idleRpm), 0, 1);
    this.setStyle(this.rpmFill, "width", Math.round(share * 100) + "%");
    this.rpmFill.classList.toggle("shift", player.rpm >= ARCADE.shiftRpm);
    this.setText(this.rpmText, player.rpm.toLocaleString("fr-FR") + " tr/min");
    this.setStyle(this.throttle, "height", Math.round(player.throttle * 100) + "%");
    this.setStyle(this.brake, "height", Math.round(player.brake * 100) + "%");
    this.drs.classList.toggle("on", player.drs);
  }

  updateTraining(training) {
    this.setText(this.trainingGeneration, training.generation);
    this.setText(this.trainingAlive, training.cars.length + " / " + TRAINING.population);
    let best = 0;
    for (const car of training.cars) best = Math.max(best, car.score);
    this.setText(this.trainingScore, best);
    this.trainingGoal.hidden = !training.finished;
  }

  updateDebug({ mode, player, training, camera }) {
    const memory = tf.memory();
    const lines = [
      "FPS : " + frameRate().toFixed(0),
      "Tenseurs TF.js : " + memory.numTensors,
      "Mémoire TF.js : " + (memory.numBytes / 1024).toFixed(0) + " Ko"
    ];
    if (mode === "training") {
      lines.push("Génération : " + training.generation, "Voitures en vie : " + training.cars.length);
      if (training.leader) lines.push("Fitness du leader : " + training.leader.fitness.toFixed(1));
    } else {
      lines.push("Vitesse brute : " + player.vel.mag().toFixed(2), "Surface : " + training.track.surfaceAt(player.pos),
        "Caméra : " + (camera.follow ? "suivi" : "circuit entier"));
    }
    this.debug.textContent = lines.join("\n");
  }
}
