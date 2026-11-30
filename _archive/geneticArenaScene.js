class GeneticArenaScene {
  constructor(scenery, progress, back) {
    this.scenery = scenery;
    this.progress = progress;
    this.back = back;
    this.boardWidth = 800;
    this.boardHeight = 470;
    this.center = createVector(400, 235);
    this.nest = createVector(400, 409);
    this.goal = new BouncingDonut(400, 64);
    this.goal.r = 19;
    this.goals = [this.goal];
    this.collision = new ObstacleField([]);
    this.mutation = 0.01;
    this.root = createDiv().addClass("arena-ui");
    const heading = createDiv().addClass("arena-heading").parent(this.root);
    createElement("h1", "Arène génétique").parent(heading);
    this.status = createDiv().parent(heading);
    this.stats = createDiv().parent(heading);
    this.controls = createDiv().addClass("arena-controls").parent(this.root);
    this.startButton = this.button("Lancer l'évolution", () => this.start());
    this.speedButton = this.button("Accélérer ×10", () => this.changeSpeed());
    this.clearButton = this.button("Effacer mes obstacles", () => { this.custom = []; this.rebuildObstacles(); });
    this.nextButton = this.button("Épreuve de survie", () => this.startSurvival());
    this.nextButton.elt.hidden = true;
    this.mapButton = this.button("Carte des niveaux", back);
    this.settings = createElement("details").parent(this.controls).addClass("arena-settings");
    createElement("summary", "Réglages").parent(this.settings);
    const label = createElement("label", "Mutation ").parent(this.settings);
    const input = createSlider(0, 8, 1, 0.1).parent(label);
    const value = createSpan("1 %").parent(label);
    input.input(() => {
      this.mutation = Number(input.value()) / 100;
      value.elt.textContent = Number(input.value()).toLocaleString("fr-FR") + " %";
    });
    this.leave();
  }

  button(label, action) {
    const button = createButton(label).parent(this.controls);
    button.elt.addEventListener("click", action);
    return button;
  }

  enter() {
    BabyMonster.sprite ??= BabyMonster.createSprite();
    this.custom = [];
    this.obstacles = [];
    this.fixed = [
      [175, 307, 36], [248, 307, 33], [318, 307, 34], [485, 299, 33], [555, 298, 34], [626, 297, 34],
      [281, 204, 41], [520, 212, 46], [465, 135, 30], [209, 125, 29]
    ].map(([x, y, radius]) => new CakeObstacle(x, y, radius, "chocolate"));
    this.rebuildObstacles();
    this.state = "draft";
    this.speed = 1;
    this.population = null;
    this.survivors = [];
    this.settings.elt.open = false;
    this.root.elt.hidden = false;
    this.updateInterface();
    this.resize();
    this.startButton.elt.focus({ preventScroll: true });
  }

  leave() {
    this.root.elt.hidden = true;
  }

  resize() {
    this.scale = min(width / 830, max(1, height - 148) / this.boardHeight);
    this.offsetX = (width - this.scale * this.boardWidth) / 2;
    this.offsetY = 69 + (max(1, height - 148) - this.scale * this.boardHeight) / 2;
  }

  click(x, y) {
    if (this.state !== "draft" || this.custom.length >= 18) return;
    const point = createVector((x - this.offsetX) / this.scale, (y - this.offsetY) / this.scale);
    if (point.x < 20 || point.x > this.boardWidth - 20 || point.y < 20 || point.y > this.boardHeight - 20) return;
    if (point.dist(this.nest) < 52 || point.dist(this.goal.pos) < 52
      || this.obstacles.some(obstacle => point.dist(obstacle.pos) < obstacle.r + 14)) return;
    this.custom.push(new CakeObstacle(point.x, point.y, 16, "cake"));
    this.rebuildObstacles();
  }

  rebuildObstacles() {
    this.obstacles = [...this.fixed, ...this.custom];
  }

  start() {
    if (this.state === "survival") {
      this.startSurvival();
      return;
    }
    if (this.state === "evolution" || this.state === "qualify") {
      this.state = "draft";
      this.population = null;
    } else {
      this.population = new ArenaPopulation(this.nest);
      this.state = "evolution";
    }
    this.settings.elt.open = false;
    this.updateInterface();
  }

  changeSpeed() {
    this.speed = this.speed === 10 ? 1 : 10;
    this.updateInterface();
  }

  startSurvival() {
    if (!this.population?.winner) return;
    this.state = "survival";
    this.settings.elt.open = false;
    this.trialTime = 0;
    this.trialAttempts = (this.trialAttempts ?? 0) + 1;
    this.food = Array.from({ length: 65 }, () => this.randomPellet(false));
    this.poison = Array.from({ length: 22 }, () => this.randomPellet(true));
    this.survivors = Array.from({ length: 28 }, () => new AdaptiveBaby(random(220, 580), random(160, 320)));
    this.updateInterface();
  }

  randomPellet(poison) {
    return poison ? createVector(random(38, 762), random(38, 432))
      : createVector(random(140, 660), random(82, 388));
  }

  survivalStep() {
    for (let i = this.survivors.length - 1; i >= 0; i--) {
      const baby = this.survivors[i];
      baby.behavior(this);
      if (baby.health <= 0) this.survivors.splice(i, 1);
      else if (this.survivors.length < 44 && random() < 0.002) {
        this.survivors.push(new AdaptiveBaby(baby.pos.x, baby.pos.y, baby.genes, this.mutation));
      }
    }
    this.trialTime++;
    if (this.trialTime >= 300 && this.survivors.length) {
      this.progress.completeArena(this.population.winner.fitness());
      this.state = "won";
      this.updateInterface();
    } else if (!this.survivors.length) {
      this.state = "retry";
      this.updateInterface();
    }
  }

  updateInterface() {
    const labels = {
      draft: ["Dessine des obstacles avant de lancer les 100 bébés.", "Lancer l'évolution"],
      evolution: ["Fais évoluer une trajectoire jusqu'au donut d'or.", "Éditer le parcours"],
      qualify: ["Donut d'or atteint. Valide la survie pour recruter le champion.", "Éditer le parcours"],
      survival: ["Nourriture verte, poison rose. Au moins un bébé doit survivre 300 pas.", "Relancer la survie"],
      retry: ["La lignée s'est éteinte. Lance une nouvelle population de départ.", "Relancer la survie"],
      won: ["Champion recruté. Il rejoindra le serpent dans la campagne.", "Carte des niveaux"]
    };
    const [message, action] = labels[this.state];
    this.status.elt.textContent = message;
    this.startButton.elt.textContent = action;
    this.startButton.elt.hidden = this.state === "retry" || this.state === "won";
    this.speedButton.elt.textContent = this.speed === 10 ? "Vitesse normale ×1" : "Accélérer ×10";
    this.speedButton.elt.hidden = ["draft", "qualify", "retry", "won"].includes(this.state);
    this.clearButton.elt.hidden = this.state !== "draft";
    this.nextButton.elt.hidden = !["qualify", "retry"].includes(this.state);
    this.nextButton.elt.textContent = this.state === "retry" ? "Réessayer la survie" : "Épreuve de survie";
  }

  keyDown(event) {
    if (!event.repeat && event.key === "Escape") {
      this.settings.elt.open = !this.settings.elt.open;
      return false;
    }
    return true;
  }

  frame() {
    if (!this.settings.elt.open) {
      for (let i = 0; i < this.speed; i++) {
        if (this.state === "evolution") {
          this.population.step(this, this.mutation);
          if (this.population.winner) {
            this.state = "qualify";
            this.updateInterface();
          }
        } else if (this.state === "survival") this.survivalStep();
      }
    }
    const stats = this.population
      ? "Génération " + this.population.generation + " · Fitness " + this.population.record.toExponential(2)
      : "100 bébés · 300 pas par génération";
    const detail = ["survival", "retry", "won"].includes(this.state)
      ? " · Survivants " + this.survivors.length + " · " + this.trialTime + " / 300" : "";
    if (this.stats.elt.textContent !== stats + detail) this.stats.elt.textContent = stats + detail;
    this.scenery.show();
    this.drawBoard();
  }

  drawBoard() {
    push();
    translate(this.offsetX, this.offsetY);
    scale(this.scale);
    noStroke();
    fill("#fff7efd9");
    rect(0, 0, this.boardWidth, this.boardHeight, 33);
    if (["survival", "retry", "won"].includes(this.state)) this.drawSurvival();
    else this.drawMaze();
    pop();
  }

  drawMaze() {
    for (const obstacle of this.obstacles) obstacle.show();
    noStroke();
    fill("#d4b1f5");
    circle(this.nest.x, this.nest.y, 43);
    fill("#ffd675");
    circle(this.goal.pos.x, this.goal.pos.y, 48);
    this.goal.show();
    if (!this.population) return;
    if (this.state === "evolution") for (const runner of this.population.runners) runner.show();
    const trace = this.population.winner ?? this.population.recordTrace;
    if (trace) this.drawTrace(trace);
    if (Vehicle.debug && this.population.bestTrace && this.population.bestTrace !== trace) {
      this.drawTrace(this.population.bestTrace, "#8b69bb90");
    }
    this.drawChart();
  }

  drawTrace(runner, tint = "#a55cb7") {
    push();
    noFill();
    stroke(tint);
    strokeWeight(2.7);
    beginShape();
    for (let i = 0; i < runner.samples; i++) vertex(runner.trace[i * 2], runner.trace[i * 2 + 1]);
    endShape();
    pop();
  }

  drawChart() {
    const history = this.population.history;
    push();
    translate(571, 380);
    stroke("#ccb2d9");
    fill("#fff9fc");
    rect(0, 0, 205, 72, 9);
    noStroke();
    fill("#633c72");
    textSize(11);
    text("Fitness par génération", 10, 15);
    if (history.length) {
      const values = history.map(value => Math.log10(Math.max(value, 1e-32)));
      const low = Math.min(...values);
      const span = Math.max(1, Math.max(...values) - low);
      stroke("#a752aa");
      strokeWeight(2);
      noFill();
      beginShape();
      values.forEach((value, i) => vertex(10 + i * 185 / Math.max(1, values.length - 1), 62 - 36 * (value - low) / span));
      endShape();
    }
    pop();
  }

  drawSurvival() {
    noStroke();
    fill("#58bc78");
    for (const pellet of this.food) circle(pellet.x, pellet.y, 7);
    fill("#ed6e90");
    for (const pellet of this.poison) circle(pellet.x, pellet.y, 7);
    for (const baby of this.survivors) baby.show();
    if (this.population.winner) this.drawChart();
  }
}
