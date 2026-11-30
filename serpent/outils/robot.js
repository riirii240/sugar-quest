/**
 * Robot-joueur injecté dans la page par testNavigateur.js. Il ne fait que bouger la souris, comme un humain :
 * bonbon le plus proche, écart devant les ennemis, les obstacles et sa propre queue.
 */
window.robot = {
  reactionFrames: 4,
  aimNoise: 12,
  style: "file", // "V" : toujours en V ; "mixte" : V quand aucun hérisson n'est proche des anneaux

  moveMouse(x, y) {
    const box = document.querySelector("#stage canvas").getBoundingClientRect();
    window.dispatchEvent(new MouseEvent("mousemove", {
      clientX: box.left + x * box.width / width,
      clientY: box.top + y * box.height / height
    }));
  },

  // Coût d'une direction : danger sur le trajet, puis distance au bonbon visé.
  cost(angle, goal) {
    const { head, rings } = game.snake;
    let cost = 0;
    for (const step of [30, 60, 90, 130, 170]) {
      const x = head.pos.x + Math.cos(angle) * step;
      const y = head.pos.y + Math.sin(angle) * step;
      if (x < 20 || y < 20 || x > width - 20 || y > height - 20) cost += 300;
      const near = (v, radius, price) => {
        const d = Math.hypot(v.pos.x - x, v.pos.y - y);
        if (d < radius) cost += price * (1 - d / radius);
      };
      for (const enemy of game.enemies) near({ pos: p5.Vector.mult(enemy.vel, step / 5).add(enemy.pos) }, 150, 2500);
      for (const obstacle of game.obstacles) near(obstacle, obstacle.r + 30, 300);
      for (const ring of rings.slice(6)) near(ring, 60, 2500);
    }
    return cost + Math.hypot(goal.pos.x - head.pos.x - Math.cos(angle) * 100, goal.pos.y - head.pos.y - Math.sin(angle) * 100);
  },

  play() {
    if (!game.isPlaying || frameCount % this.reactionFrames !== 0) return;
    const { head } = game.snake;
    const price = (food) => food.pos.dist(head.pos) + game.enemies.reduce((sum, e) => sum + 3 * Math.max(0, 180 - food.pos.dist(e.pos)), 0);
    const goal = game.food.reduce((best, food) => price(food) < price(best) ? food : best);
    let best = head.heading;
    for (let i = -8; i <= 8; i++) {
      const angle = head.heading + i * 0.3;
      if (this.cost(angle, goal) < this.cost(best, goal)) best = angle;
    }
    // Près du bonbon, un joueur le vise directement : la tête ralentit et tourne court.
    const gap = goal.pos.dist(head.pos);
    const toGoal = Math.atan2(goal.pos.y - head.pos.y, goal.pos.x - head.pos.x);
    const isClear = this.cost(toGoal, goal) - this.cost(best, goal) < 120;
    const reach = isClear && gap < 170 ? gap : 170;
    if (isClear && gap < 170) best = toGoal;
    const noise = () => (Math.random() - 0.5) * 2 * this.aimNoise;
    this.moveMouse(constrain(head.pos.x + Math.cos(best) * reach + noise(), 5, width - 5),
      constrain(head.pos.y + Math.sin(best) * reach + noise(), 5, height - 5));
  },

  contacts: { bites: 0, deepest: 0, rings: 0 },

  // Compte les anneaux dont le disque recouvre un obstacle.
  measureContacts() {
    for (const ring of [game.snake.head, ...game.snake.rings]) for (const obstacle of game.obstacles) {
      const depth = obstacle.r + ring.r - ring.pos.dist(obstacle.pos);
      this.contacts.rings++;
      if (depth <= 0) continue;
      this.contacts.bites++;
      this.contacts.deepest = Math.max(this.contacts.deepest, depth);
    }
  },

  chooseFormation() {
    if (this.style === "file" || frameCount % 60 !== 0) return;
    const isDangerous = game.enemies.some((enemy) => enemy instanceof Hedgehog &&
      game.snake.rings.some((ring) => ring.distanceSqTo(enemy) < 170 ** 2));
    if (game.snake.isV !== (this.style === "V" || !isDangerous)) game.snake.toggleV();
  },

  // Joue une partie complète sans dessin : toute la logique passe quand même par draw().
  fastGame(level, maxFrames) {
    noLoop();
    for (const type of [SnakeHead, SnakeRing, Food, Ladybug, Hedgehog, CursorTarget, Obstacle, Particle, Scenery]) type.prototype.show = () => {};
    Snake.prototype.showOutline = () => {};
    playLevel(level);
    let frames = 0;
    while (game.isPlaying && frames++ < maxFrames) {
      this.chooseFormation();
      this.play();
      redraw();
      this.measureContacts();
    }
    return { state: game.state, seconds: Math.round(frames / 60), length: game.snake.length, reason: game.reason };
  },

  // Joue en temps réel et mesure les images par seconde, avec 40 anneaux.
  measure(level, seconds, rings) {
    return new Promise((resolve) => {
      playLevel(level);
      game.level = { ...game.level, goal: 1000 };
      game.graceLeft = Infinity;
      game.steps = 3600; // toutes les vagues sont arrivées
      while (game.snake.length < rings) game.snake.grow();
      Object.defineProperty(game.snake, "settleLeft", { get: () => 1, set: () => {} }); // sans morsure pendant la mesure
      loop();
      const deltas = [];
      const start = performance.now();
      let last = start;
      const tick = (now) => {
        this.play();
        deltas.push(now - last);
        last = now;
        if (now - start < seconds * 1000) requestAnimationFrame(tick);
        else resolve(this.summary(deltas, now - start));
      };
      requestAnimationFrame(tick);
    });
  },

  summary(deltas, duration) {
    noLoop();
    const runs = 200;
    const before = performance.now();
    for (let i = 0; i < runs; i++) redraw();
    const work = (performance.now() - before) / runs;
    deltas.sort((a, b) => a - b);
    return {
      fps: Math.round(1000 * deltas.length / duration),
      image95eCentileMs: Math.round(deltas[Math.floor(deltas.length * 0.95)] * 10) / 10,
      travailParImageMs: Math.round(work * 100) / 100,
      anneaux: game.snake.length,
      ennemis: game.enemies.length,
      etat: game.state
    };
  }
};
