class ArenaRunner extends Vehicle {
  constructor(nest, dna) {
    super(nest.x, nest.y);
    this.dna = dna;
    this.r = 4;
    Tuning.set(this,"arena");
    this.bestDistance = Infinity;
    this.finishTime = 0;
    this.hitTarget = false;
    this.hitObstacle = false;
    this.trace = new Float32Array((ArenaDna.lifetime + 1) * 2);
    this.samples = 0;
    this.force = createVector();
    this.origin = createVector();
    this.sweepProbe = { pos: this.origin, vel: this.vel, r: this.r };
    this.record();
  }

  step(index, arena) {
    if (this.hitTarget) return;
    this.finishTime = index + 1;
    if (this.hitObstacle) return;
    this.origin.set(this.pos);
    this.applyForce(this.force.set(this.dna.genes[index * 2], this.dna.genes[index * 2 + 1]).mult(Tuning.unit() * 180));
    this.update();
    const hit = arena.collision.firstHit(this.sweepProbe, arena.obstacles);
    const targetHit = arena.collision.firstHit(this.sweepProbe, arena.goals);
    if (targetHit && (!hit || targetHit.when < hit.when)) {
      this.pos.set(this.origin.x + this.vel.x * Tuning.dt * targetHit.when, this.origin.y + this.vel.y * Tuning.dt * targetHit.when);
      this.hitTarget = true;
    } else if (hit) {
      this.pos.set(this.origin.x + this.vel.x * Tuning.dt * hit.when, this.origin.y + this.vel.y * Tuning.dt * hit.when);
      this.hitObstacle = true;
    } else if (this.pos.x < 0 || this.pos.x > arena.boardWidth || this.pos.y < 0 || this.pos.y > arena.boardHeight) {
      this.hitObstacle = true;
    }
    this.bestDistance = Math.min(this.bestDistance, this.pos.dist(arena.goal.pos));
    this.record();
  }

  record() {
    const index = this.samples++ * 2;
    this.trace[index] = this.pos.x;
    this.trace[index + 1] = this.pos.y;
  }

  // TP: 10-missiles genetic algo — Distance record, temps, pénalité et bonus.
  fitness() {
    let value = (1 / (Math.max(1, this.finishTime) * Math.max(1, this.bestDistance))) ** 4;
    if (this.hitObstacle) value *= 0.1;
    if (this.hitTarget) value *= 2;
    return value;
  }

  show() {
    const sprite = BabyMonster.sprite;
    const size = this.hitTarget ? 12 : 9;
    image(sprite, this.pos.x - size / 2, this.pos.y - size / 2, size, size);
  }
}
