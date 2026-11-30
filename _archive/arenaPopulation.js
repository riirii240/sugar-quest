class ArenaPopulation {
  static size = 100;

  constructor(nest) {
    this.nest = nest;
    this.generation = 1;
    this.index = 0;
    this.history = [];
    this.record = 0;
    this.runners = Array.from({ length: ArenaPopulation.size }, () => new ArenaRunner(nest, new ArenaDna()));
  }

  step(arena, mutation) {

    for (const runner of this.runners) {
      runner.step(this.index, arena);

    }
    this.index++;
    if (this.index >= ArenaDna.lifetime) this.reproduce(mutation);
  }

  // TP: 10-missiles genetic algo — 120 tickets pour la meilleure fitness.
  reproduce(mutation) {
    const scores = this.runners.map(runner => runner.fitness());
    const best = Math.max(...scores);
    const champion = this.runners[scores.indexOf(best)];
    this.bestTrace = champion;
    if (best > this.record) {
      this.record = best;
      this.recordTrace = champion;
    }
    for (const runner of this.runners) {
      if (runner.hitTarget && (!this.winner || runner.fitness() > this.winner.fitness())) this.winner = runner;
    }
    this.history.push(best);
    if (this.history.length > 96) this.history.shift();
    const pool = [];
    this.runners.forEach((runner, i) => {
      const entries = best > 0 ? floor(scores[i] / best * 120) : 1;
      for (let ticket = 0; ticket < entries; ticket++) pool.push(runner.dna);
    });
    this.runners = Array.from({ length: ArenaPopulation.size }, () =>
      new ArenaRunner(this.nest, random(pool).child(random(pool), mutation)));
    this.generation++;
    this.index = 0;
  }
}
