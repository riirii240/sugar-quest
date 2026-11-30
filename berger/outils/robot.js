/**
 * Robot-joueur injecté dans la page par testNavigateur.js. Il joue avec les mêmes commandes qu'un humain :
 * des événements souris et la touche Espace. Il réagit tous les dixièmes de seconde, avec une visée imprécise.
 */
window.robot = {
  reactionFrames: 6,
  aimNoise: 12,
  spreadLimit: 150,

  moveMouse(x, y) {
    const box = document.querySelector("#stage canvas").getBoundingClientRect();
    window.dispatchEvent(new MouseEvent("mousemove", {
      clientX: box.left + x * box.width / width,
      clientY: box.top + y * box.height / height
    }));
  },

  pressSpace() {
    window.dispatchEvent(new KeyboardEvent("keydown", { key: " ", code: "Space" }));
    window.dispatchEvent(new KeyboardEvent("keyup", { key: " ", code: "Space" }));
  },

  // Point à atteindre : derrière le mouton égaré, sinon derrière le troupeau.
  chooseGoal() {
    const free = game.freeSheep();
    if (free.length === 0) return game.shepherd.pos;
    const centre = { x: 0, y: 0 };
    for (const sheep of free) {
      centre.x += sheep.pos.x / free.length;
      centre.y += sheep.pos.y / free.length;
    }
    const distance = (sheep) => Math.hypot(sheep.pos.x - centre.x, sheep.pos.y - centre.y);
    const far = free.reduce((best, sheep) => distance(sheep) > distance(best) ? sheep : best);
    const gate = { x: game.pen.gate.x + 30, y: game.pen.gate.y };
    const standOff = game.settings.fearRadius * 0.6;

    if (distance(far) > this.spreadLimit) return this.behind(far.pos, centre, standOff * 0.8);
    return this.behind(centre, gate, distance(far) * 0.8 + standOff);
  },

  // Se place derrière « from » par rapport à « to », en le contournant si nécessaire.
  behind(from, to, distance) {
    const angle = Math.atan2(from.y - to.y, from.x - to.x);
    const me = game.shepherd.pos;
    const myAngle = Math.atan2(me.y - from.y, me.x - from.x);
    const gap = Math.atan2(Math.sin(angle - myAngle), Math.cos(angle - myAngle));
    const isFar = Math.abs(gap) > 0.6;
    const turn = isFar ? myAngle + Math.sign(gap) * 0.6 : angle;
    const radius = isFar ? Math.max(distance, game.settings.fearRadius) + 45 : distance;
    return { x: from.x + Math.cos(turn) * radius, y: from.y + Math.sin(turn) * radius };
  },

  threat() {
    return game.wolves.find((wolf) => wolf.isHunting &&
      game.freeSheep().some((sheep) => sheep.distanceSqTo(wolf) < 220 * 220));
  },

  play() {
    if (!game.isPlaying || frameCount % this.reactionFrames !== 0) return;
    const wolf = this.threat();
    const goal = wolf ? wolf.pos : this.chooseGoal();
    if (wolf && Math.sqrt(game.shepherd.distanceSqTo(wolf)) < game.settings.fearRadius * 1.4) this.pressSpace();
    const noise = () => (Math.random() - 0.5) * 2 * this.aimNoise;
    this.moveMouse(constrain(goal.x + noise(), 5, width - 5), constrain(goal.y + noise(), 5, height - 5));
  },

  // Joue une partie complète sans dessin : toute la logique passe quand même par draw().
  fastGame(level) {
    noLoop();
    this.hideDrawing();
    playLevel(level);
    while (game.isPlaying) {
      this.play();
      redraw();
    }
    const seconds = LEVELS[level].seconds - Math.round(game.framesLeft / FRAMES_PER_SECOND);
    return { state: game.state, penned: game.penned, eaten: game.eaten, seconds, goal: game.goal };
  },

  hideDrawing() {
    for (const type of [Pen, Sheep, Wolf, Shepherd, MouseTarget, Obstacle, Particle, Scenery]) {
      type.prototype.show = () => {};
    }
  },

  // Joue en temps réel pendant quelques secondes et mesure les images par seconde.
  measure(level, seconds) {
    return new Promise((resolve) => {
      loop();
      playLevel(level);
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
      moutons: game.sheep.length,
      loups: game.wolves.length
    };
  }
};
