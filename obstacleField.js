class ObstacleField {
  static layout = [
    [0.25, 0.31, 0.059, "cake"], [0.69, 0.32, 0.065, "chocolate"],
    [0.36, 0.64, 0.068, "chocolate"], [0.65, 0.70, 0.054, "lollipop"],
    [0.83, 0.57, 0.055, "cake"], [0.13, 0.65, 0.042, "lollipop"],
    [0.52, 0.20, 0.029, "rolling"], [0.52, 0.85, 0.029, "rolling"]
  ];

  constructor(layout = ObstacleField.layout) {
    this.layout = layout;
    this.actors = [];
    this.obstacles = layout.map(([x, y, r, kind]) =>
      new CakeObstacle(arenaWidth() * x, arenaHeight() * y, min(width, height) * r, kind, kind === "rolling"));
    for (const obstacle of this.obstacles) if (obstacle.rolling) obstacle.obstacleField = this;
  }

  place(agent) {
    agent.obstacleField = this;
    this.clearOverlap(agent);
  }

  clearOverlap(agent) {
    // Repositionnement de sécurité pour les apparitions et redimensionnements.
    for (let pass = 0; pass < this.obstacles.length; pass++) {
      let moved = false;
      for (const obstacle of this.obstacles) {
        if (obstacle === agent) continue;
        const dx = agent.pos.x - obstacle.pos.x;
        const dy = agent.pos.y - obstacle.pos.y;
        const distanceSq = dx * dx + dy * dy;
        const radius = agent.r + obstacle.r + 0.25;
        if (distanceSq >= radius * radius) continue;
        const distance = Math.sqrt(distanceSq);
        agent.pos.set(obstacle.pos.x + (distance ? dx / distance : 1) * radius,
          obstacle.pos.y + (distance ? dy / distance : 0) * radius);
        moved = true;
      }
      if (!moved) break;
    }
  }

  steer(agent) {
    if (!this.obstacles.length) {
      agent.avoidDebug = null;
      return;
    }
    const antenna = this.tuning?.antenna ?? 30;
    const weight = this.tuning?.avoidWeight ?? agent.avoidWeight ?? 3;
    const showAntenna = Vehicle.debug && agent.debugTracked !== false;
    agent.applyForce(agent.avoid(this.obstacles, showAntenna, antenna).mult(weight), 0);
    if ((agent.blockedSteps ?? 0) > 10 && agent.contactNormal) {
      // Petite poussée tangentielle pour sortir de l'axe du pilier.
      const side = agent.escapeSide ??= random() < 0.5 ? -1 : 1;
      agent.applyForce(createVector(-agent.contactNormal.y, agent.contactNormal.x)
        .mult(side * agent.maxForce * .72),0);
    }
  }

  firstHit(agent, candidates) {
    const vx = agent.vel.x * Tuning.dt;
    const vy = agent.vel.y * Tuning.dt;
    const speedSq = vx * vx + vy * vy;
    if (speedSq < 1e-9) return null;
    let first = null;
    let when = 1;
    for (const obstacle of candidates) {
      if (obstacle === agent) continue;
      const dx = agent.pos.x - obstacle.pos.x;
      const dy = agent.pos.y - obstacle.pos.y;
      const radius = agent.r + obstacle.r;
      // Balayage du disque : premier instant où les deux cercles se touchent.
      const approach = dx * vx + dy * vy;
      if (approach >= 0) continue;
      const gap = dx * dx + dy * dy - radius * radius;
      const delta = approach * approach - speedSq * gap;
      if (delta < 0) continue;
      const t = Math.max(0, (-approach - Math.sqrt(delta)) / speedSq);
      if (t <= when) {
        when = t;
        first = obstacle;
      }
    }
    return first ? { obstacle: first, when } : null;
  }

  integrate(agent) {
    const candidates = agent.rolling ? [...this.obstacles, ...this.actors] : this.obstacles;
    if (agent.obstacleField === this) this.clearOverlap(agent);
    const hit = this.firstHit(agent, candidates);
    const t = hit ? Math.max(0, hit.when - 0.003) : 1;
    agent.pos.set(agent.pos.x + agent.vel.x * Tuning.dt * t, agent.pos.y + agent.vel.y * Tuning.dt * t);
    if (!hit) {
      agent.blockedSteps = 0;
      agent.escapeSide = undefined;
      return null;
    }
    const normal = p5.Vector.sub(agent.pos, hit.obstacle.pos).normalize();
    const inward = agent.vel.dot(normal);
    if (inward < 0) agent.vel.sub(normal.copy().mult(inward));
    agent.contactNormal = normal;
    agent.blockedSteps = (agent.blockedSteps ?? 0) + 1;
    return hit;
  }

  resize(scaleX, scaleY) {
    this.obstacles.forEach((obstacle, i) => {
      obstacle.pos.set(obstacle.pos.x * scaleX, obstacle.pos.y * scaleY);
      obstacle.r = this.layout[i] ? min(width, height) * this.layout[i][2] : obstacle.r * min(scaleX, scaleY);
    });
    for (const agent of this.actors) this.clearOverlap(agent);
  }

  show(camera) {
    for (const obstacle of this.obstacles) if (!camera || camera.visible(obstacle)) obstacle.show();
  }
}
