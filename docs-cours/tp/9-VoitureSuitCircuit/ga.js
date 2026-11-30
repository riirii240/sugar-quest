// La roulette favorise les parents qui ont franchi le plus de checkpoints.
function nextGeneration(savedVehicles, track) {
  const selectionWeights = savedVehicles.map((vehicle) => 2 ** vehicle.fitness);
  const totalFitness = selectionWeights.reduce((sum, weight) => sum + weight, 0);
  const population = [];

  for (let i = 0; i < TOTAL; i++) {
    let remaining = random(1);
    let parent = savedVehicles[savedVehicles.length - 1];
    for (let j = 0; j < savedVehicles.length; j++) {
      remaining -= selectionWeights[j] / totalFitness;
      if (remaining <= 0) {
        parent = savedVehicles[j];
        break;
      }
    }
    const child = new AICar(track, { controller: parent.controller.copy(), training: true });
    child.mutate();
    population.push(child);
  }

  for (const vehicle of savedVehicles) {
    vehicle.dispose();
  }
  return population;
}
