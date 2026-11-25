class AdaptiveBaby extends Vehicle {
  constructor(x, y, parent, mutation = 0.01) {
    super(x, y);
    this.r = 8;
    this.maxSpeed = 3.4;
    this.maxForce = 0.43;
    this.vel.set(p5.Vector.random2D().mult(1.1));
    this.health = 1;
    this.genes = parent ? parent.slice() : [random(-2, 2), random(-2, 2), random(100), random(100)];
    if (parent) {
      for (let i = 0; i < 4; i++) {
        if (random() < mutation) this.genes[i] += i < 2 ? random(-0.1, 0.1) : random(-10, 10);
      }
    }
  }

  // TP: 8-EvolutionarySteeringBehavior — Les poids et perceptions viennent de l'ADN.
  behavior(arena) {
    this.eat(arena.food, this.genes[2], 0.2, this.genes[0], arena);
    this.eat(arena.poison, this.genes[3], -1, this.genes[1], arena);
    const margin = 25;
    if (this.pos.x < margin || this.pos.x > arena.boardWidth - margin
      || this.pos.y < margin || this.pos.y > arena.boardHeight - margin) {
      this.applyForce(this.seek(arena.center).mult(1.5));
    }
    this.update();
    this.health -= 0.005;
  }

  eat(items, radius, nutrition, weight, arena) {
    let nearest = null;
    let best = Math.max(0, radius) ** 2;
    for (const item of items) {
      const dx = this.pos.x - item.x;
      const dy = this.pos.y - item.y;
      const sq = dx * dx + dy * dy;
      if (sq < this.maxSpeed ** 2) {
        this.health += nutrition;
        item.set(arena.randomPellet(nutrition < 0));
      } else if (sq < best) {
        nearest = item;
        best = sq;
      }
    }
    if (nearest) this.applyForce(this.seek(nearest).mult(weight));
  }

  show() {
    image(BabyMonster.sprite, this.pos.x - 9, this.pos.y - 9, 18, 18);
    if (!Vehicle.debug) return;
    push();
    noFill();
    stroke("#358d60a0");
    circle(this.pos.x, this.pos.y, Math.max(0, this.genes[2]) * 2);
    stroke("#d4476ca0");
    circle(this.pos.x, this.pos.y, Math.max(0, this.genes[3]) * 2);
    pop();
  }
}
