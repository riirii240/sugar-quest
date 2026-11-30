function tournamentSelection(population) {
  let best = population[Math.floor(random(population.length))];
  for (let i = 1; i < TRAINING.tournamentSize; i++) {
    const candidate = population[Math.floor(random(population.length))];
    if (candidate.fitness > best.fitness) best = candidate;
  }
  return best;
}

function calculateFitness(car, track) {
  const target = track.checkpoints[car.checkpointIndex];
  const distance = dist(car.pos.x, car.pos.y, (target.a.x + target.b.x) / 2, (target.a.y + target.b.y) / 2);
  car.fitness = car.score + Math.max(0, map(distance, 0, 400, 50, 0));
}
