/**
 * L'état d'une partie : les véhicules, les règles de victoire et de défaite.
 * Aucun mouvement n'est calculé ici. Les véhicules reçoivent Game comme « monde » dans applyBehaviors.
 */
class Game {
  static graceFrames = 120;      // les ennemis ne font rien perdre au début
  static spawnMargin = 60;
  static foodDistance = 180;     // distance minimale entre un nouveau bonbon et la tête
  static enemyDistance = 260;
  static triesPerSpawn = 60;

  constructor(gameSettings) {
    this.settings = gameSettings;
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
    this.obstacles = this.level.obstacles.map(({ x, y, r, kind }) => new Obstacle(x, y, r, kind));
    // Vérification au chargement : aucun chemin ne traverse un obstacle.
    this.paths = this.level.zones.map((zone) => PatrolPath.generate(zone, this.obstacles));

    const start = { x: 360, y: WORLD_HEIGHT / 2 };
    this.snake = new Snake(start.x, start.y, this.level.startRings, this.settings.ringGap);
    this.target = new CursorTarget(start.x + 40, start.y);
    this.enemies = [];
    this.settings.enemyCount = this.level.enemies;
    this.syncEnemies();
    this.food = [];
    this.syncFood();
    this.particles = [];

    this.graceLeft = Game.graceFrames;
    this.steps = 0;
    this.wave = 0;
    this.eaten = 0;
    this.state = "menu"; // "menu", "playing", "paused", "won" ou "lost"
    this.reason = "";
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

  get hasNextLevel() {
    return this.levelIndex < LEVELS.length - 1;
  }

  // Tous les véhicules, dans l'ordre du dessin. À la fin d'une partie, seuls les éclats bougent encore.
  get vehicles() {
    return [...this.obstacles, ...this.food, ...this.snake.vehicles, ...this.enemies, this.target, ...this.particles];
  }

  canMove(vehicle) {
    return this.isPlaying || (this.state !== "paused" && vehicle instanceof Particle);
  }

  // =========================================================================
  // Une image de jeu : avant puis après le déplacement des véhicules
  // =========================================================================
  beginStep() {
    if (!this.isPlaying) return;
    this.startWaves();
    this.syncEnemies();
    this.snake.beginStep(this.obstacles);
  }

  endStep() {
    this.particles = this.particles.filter((particle) => !particle.isDead);
    if (!this.isPlaying) return;
    this.steps++;
    if (this.graceLeft > 0) this.graceLeft--;
    this.eat();
    this.cut();
    this.checkEnd();
  }

  // Une place libre, loin de la tête et des obstacles.
  freePlace(minDistance) {
    let place = null;
    for (let i = 0; i < Game.triesPerSpawn; i++) {
      place = createVector(random(Game.spawnMargin, width - Game.spawnMargin),
        random(Game.spawnMargin, height - Game.spawnMargin));
      const isFar = place.dist(this.snake.head.pos) > minDistance;
      const isFree = this.obstacles.every((obstacle) => place.dist(obstacle.pos) > obstacle.r + Game.spawnMargin / 2);
      if (isFar && isFree) break;
    }
    return place;
  }

  // Un ennemi de plus à chaque vague du niveau.
  startWaves() {
    const { waves } = this.level;
    while (this.wave < waves.length && this.steps >= waves[this.wave] * FRAMES_PER_SECOND) {
      this.wave++;
      this.settings.enemyCount++;
    }
  }

  // Le nombre d'ennemis peut changer en direct depuis le panneau.
  syncEnemies() {
    while (this.enemies.length > this.settings.enemyCount) this.enemies.pop();
    while (this.enemies.length < this.settings.enemyCount) this.enemies.push(this.createEnemy(this.enemies.length));
  }

  // Les ennemis du niveau ont une place prévue ; ceux du curseur apparaissent loin de la tête.
  createEnemy(index) {
    const { roster } = this.level;
    const { kind, x, y, zone } = roster[index % roster.length];
    if (kind === "hedgehog") return new Hedgehog(this.paths[zone], this.paths[zone].farthestCorner(this.snake.head.pos));
    const place = index < roster.length && this.state !== "playing" ? { x, y } : this.freePlace(Game.enemyDistance);
    return new Ladybug(place.x, place.y);
  }

  syncFood() {
    while (this.food.length < this.level.food) {
      const { x, y } = this.freePlace(Game.foodDistance);
      this.food.push(new Food(x, y));
    }
  }

  eat() {
    const { mouths } = this.snake;
    const eaten = this.food.filter((food) => mouths.some((mouth) => food.touches(mouth)));
    for (const food of eaten) {
      this.food.splice(this.food.indexOf(food), 1);
      this.snake.grow();
      this.eaten++;
      this.particles.push(...Particle.burst(food.pos.x, food.pos.y, food.couleur, 10));
    }
    this.syncFood();
  }

  // Un hérisson coupe le serpent à l'anneau touché. Un anneau perdu sur deux redevient un bonbon.
  cut() {
    if (this.graceLeft > 0) return;
    if (this.snake.isV) {
      this.loseTouchedRings();
      return;
    }
    for (const enemy of this.enemies) {
      const ring = this.snake.rings.find((other) => enemy.pricks(other));
      if (!ring) continue;
      enemy.rest();
      this.snake.cutAt(ring).forEach((lost, i) => {
        this.particles.push(...Particle.burst(lost.pos.x, lost.pos.y, lost.tint, 5));
        if (i % 2 === 1) this.food.push(new Food(lost.pos.x, lost.pos.y));
      });
    }
  }

  // En V, chaque anneau touché par un ennemi est perdu, sans couper les autres.
  loseTouchedRings() {
    const lost = this.snake.rings.filter((ring) => this.enemies.some((enemy) => enemy.touches(ring)));
    for (const ring of lost) {
      this.snake.lose(ring);
      this.particles.push(...Particle.burst(ring.pos.x, ring.pos.y, ring.tint, 8));
    }
  }

  checkEnd() {
    const killer = this.graceLeft > 0 ? null : this.enemies.find((enemy) => enemy.touches(this.snake.head));
    if (this.snake.length >= this.level.goal) {
      this.end("won", `Ton serpent a ${this.snake.length} anneaux, après ${this.eaten} bonbons.`);
    } else if (killer) {
      const name = killer instanceof Ladybug ? "une coccinelle" : "un hérisson";
      this.end("lost", `Ta tête a touché ${name}. Longueur : ${this.snake.length} anneaux.`);
    } else if (this.snake.bitesItself) {
      this.end("lost", `Tu t'es mordu la queue. Longueur : ${this.snake.length} anneaux.`);
    }
  }

  end(state, reason) {
    this.state = state;
    this.reason = reason;
    const { head, rings } = this.snake;
    if (state === "lost") this.particles.push(...Particle.burst(head.pos.x, head.pos.y, "#8fe0b8", 24));
    else for (const ring of rings) this.particles.push(...Particle.burst(ring.pos.x, ring.pos.y, ring.tint, 4));
  }
}
