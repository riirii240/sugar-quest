/**
 * L'état d'une partie : les véhicules, le chrono, les règles de victoire et de défaite.
 * Aucun mouvement n'est calculé ici. Les véhicules reçoivent Game comme « monde » dans applyBehaviors.
 */
class Game {
  static gridCellSize = 90;
  static warningSeconds = 15;
  static wolfSpawns = [{ x: 60, y: 60 }, { x: 60, y: WORLD_HEIGHT - 60 }, { x: 560, y: 40 }];

  constructor(gameSettings) {
    this.settings = gameSettings;
    this.grid = new SpatialGrid(WORLD_WIDTH, WORLD_HEIGHT, Game.gridCellSize);
    this.scenery = null;
    this.load(0);
  }

  // =========================================================================
  // Chargement d'un niveau
  // =========================================================================
  load(levelIndex) {
    this.levelIndex = levelIndex;
    this.level = LEVELS[levelIndex];
    if (this.scenery) this.scenery.dispose();
    this.scenery = new Scenery(this.level.colors);

    this.pen = new Pen(PEN);
    this.obstacles = this.level.obstacles.map(({ x, y, r, kind }) => new Obstacle(x, y, r, kind));
    this.target = new MouseTarget(WORLD_WIDTH / 2, WORLD_HEIGHT - 60);
    this.shepherd = new Shepherd(WORLD_WIDTH / 2, WORLD_HEIGHT - 60);
    this.sheep = this.createSheep(this.level.groups, this.level.sheep);
    this.wolves = [];
    this.settings.wolfCount = this.level.wolves;
    this.syncWolves();
    this.particles = [];

    this.goal = Math.ceil(this.level.sheep * this.level.goal);
    this.penned = 0;
    this.eaten = 0;
    this.framesLeft = this.level.seconds * FRAMES_PER_SECOND;
    this.state = "menu"; // "menu", "playing", "paused", "won" ou "lost"
    this.reason = "";
  }

  // Les moutons sont répartis entre les groupes de départ du niveau.
  createSheep(groups, count) {
    return Array.from({ length: count }, (_, index) => {
      const { x, y, radius } = groups[index % groups.length];
      const offset = p5.Vector.random2D().mult(radius * Math.sqrt(random()));
      return new Sheep(x + offset.x, y + offset.y);
    });
  }

  start() {
    this.state = "playing";
  }

  togglePause() {
    if (this.state === "playing") this.state = "paused";
    else if (this.state === "paused") this.state = "playing";
  }

  get isPlaying() {
    return this.state === "playing";
  }

  // Les véhicules continuent de vivre sur l'écran de fin.
  get isAnimated() {
    return this.isPlaying || this.state === "won" || this.state === "lost";
  }

  get hasNextLevel() {
    return this.levelIndex < LEVELS.length - 1;
  }

  get secondsLeft() {
    return Math.ceil(this.framesLeft / FRAMES_PER_SECOND);
  }

  get isUrgent() {
    return this.secondsLeft <= Game.warningSeconds;
  }

  // Tous les véhicules, dans l'ordre du dessin.
  get vehicles() {
    return [this.pen, ...this.sheep, ...this.obstacles, ...this.wolves,
      this.target, this.shepherd, ...this.particles];
  }

  // =========================================================================
  // Le monde vu par les véhicules
  // =========================================================================
  neighbours(vehicle) {
    return this.grid.neighbours(vehicle);
  }

  freeSheep() {
    return this.sheep.filter((sheep) => !sheep.isPenned);
  }

  // =========================================================================
  // Une image de jeu : avant puis après le déplacement des véhicules
  // =========================================================================
  beginStep() {
    this.syncWolves();
    this.grid.rebuild(this.sheep);
  }

  endStep() {
    this.particles = this.particles.filter((particle) => !particle.isDead);
    if (!this.isPlaying) return;
    this.framesLeft--;
    this.countPenned();
    this.countEaten();
    this.checkEnd();
  }

  // Le nombre de loups peut changer en direct depuis le panneau.
  syncWolves() {
    while (this.wolves.length > this.settings.wolfCount) this.wolves.pop();
    while (this.wolves.length < this.settings.wolfCount) {
      const { x, y } = Game.wolfSpawns[this.wolves.length % Game.wolfSpawns.length];
      this.wolves.push(new Wolf(x, y));
    }
  }

  countPenned() {
    for (const sheep of this.freeSheep()) {
      if (!this.pen.contains(sheep)) continue;
      sheep.enterPen(this.pen.randomSlot());
      this.penned++;
      this.particles.push(...Particle.burst(sheep.pos.x, sheep.pos.y, "#ffd166", 8));
    }
  }

  countEaten() {
    for (const wolf of this.wolves) {
      const victim = this.freeSheep().find((sheep) => wolf.catches(sheep));
      if (!victim) continue;
      victim.isEaten = true;
      this.sheep.splice(this.sheep.indexOf(victim), 1);
      this.eaten++;
      wolf.digest();
      this.particles.push(...Particle.burst(victim.pos.x, victim.pos.y, victim.wool, 14));
    }
  }

  checkEnd() {
    if (this.penned >= this.goal) {
      this.end("won", `${this.penned} moutons rentrés, ${this.secondsLeft} s d'avance.`);
    } else if (this.sheep.length < this.goal) {
      this.end("lost", "Les loups ont mangé trop de moutons : l'objectif ne peut plus être atteint.");
    } else if (this.framesLeft <= 0) {
      this.end("lost", `Le temps est écoulé : il manquait ${this.goal - this.penned} mouton(s).`);
    }
  }

  end(state, reason) {
    this.state = state;
    this.reason = reason;
    if (state !== "won") return;
    for (const sheep of this.sheep) {
      this.particles.push(...Particle.burst(sheep.pos.x, sheep.pos.y, sheep.wool, 4));
    }
  }
}
