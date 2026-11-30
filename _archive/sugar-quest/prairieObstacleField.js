class PrairieObstacleField extends ObstacleField {
  static kinds = ["cake", "chocolate", "lollipop", "cup"];

  constructor(tuning) {
    super([]);
    this.tuning = tuning;
    this.hideDonuts = true;
    this.time = 0;
  }

  integrate(agent) {
    const hit = super.integrate(agent);
    if (!hit) return null;
    const enemy = agent.rolling && hit.obstacle.prairieEnemy ? hit.obstacle
      : agent.prairieEnemy && hit.obstacle.rolling ? agent : null;
    if (enemy && (enemy.stunnedUntil ?? 0) <= this.time) {
      enemy.stunnedUntil = this.time + 3000;
      enemy.vel.set(0, 0);
      enemy.acc.set(0, 0);
    }
    return hit;
  }

  rebuild(actors, starts) {
    this.actors = actors;
    this.obstacles = [];
    const count = this.tuning.obstacleCount;
    const baseRadius = min(width, height) * 0.071 * this.tuning.obstacleScale;
    const authored = [[.39,.25],[.39,.41],[.64,.34],[.63,.27],[.43,.64],[.43,.74],
      [.58,.60],[.62,.68],[.72,.60],[.80,.30],[.28,.58],[.27,.34],[.70,.79],[.82,.49]];
    const candidates = authored.map(([x, y]) => ({ x: x * arenaWidth(), y: y * arenaHeight(), authored: true }));
    for (let row = 0; row < 6; row++) {
      for (let column = 0; column < 9; column++) {
        candidates.push({ x: arenaWidth() * (0.085 + column * 0.83 / 8), y: arenaHeight() * (0.23 + row * 0.61 / 5) });
      }
    }
    let placed = [];
    // Choisir la première densité qui laisse un passage entre les obstacles et les agents.
    for (const compression of [1, 0.88, 0.76, 0.65]) {
      const next = [];
      while (next.length < count) {
        const kind = PrairieObstacleField.kinds[next.length % PrairieObstacleField.kinds.length];
        const rolling = this.tuning.mobileObstacles && next.length % 4 === 3;
        const r = baseRadius * compression * (rolling ? 0.72 : [1.05, 1, 0.85, 0.95][next.length % 4]);
        let point = null;
        let best = -1;
        for (const candidate of candidates) {
          const { x, y } = candidate;
          if (x < r + 13 || x > arenaWidth() - r - 13 || y < r + 13 || y > arenaHeight() - r - 13) continue;
          const nearStart = starts.some(start =>
            (x - start.x * arenaWidth()) ** 2 + (y - start.y * arenaHeight()) ** 2 < (r + 78) ** 2);
          if (nearStart) continue;
          if (actors.some(actor => (x - actor.pos.x) ** 2 + (y - actor.pos.y) ** 2 < (r + actor.r + 11) ** 2)) continue;
          let clearance = (x - arenaWidth() / 2) ** 2 + (y - arenaHeight() / 2) ** 2;
          if (next.length) {
            clearance = Infinity;
            for (const item of next) {
              const gap = (x - item.x) ** 2 + (y - item.y) ** 2;
              if (gap < (r + item.r + 17) ** 2) {
                clearance = -1;
                break;
              }
              clearance = min(clearance, gap);
            }
          }
          if (clearance < 0) continue;
          if (candidate.authored) { point = candidate; break; }
          if (clearance > best) {
            point = candidate;
            best = clearance;
          }
        }
        if (!point) break;
        next.push({ ...point, r, kind, rolling });
      }
      if (next.length >= placed.length) placed = next;
      if (placed.length === count) break;
    }
    this.obstacles = placed.map(({ x, y, r, kind, rolling }) => {
      const obstacle = new CakeObstacle(x, y, r, kind, rolling);
      if (rolling) obstacle.obstacleField = this;
      return obstacle;
    });
    for (const actor of actors) this.place(actor);
  }
}
