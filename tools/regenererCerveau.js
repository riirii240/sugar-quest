/**
 * Regénère assets/brains/coeurneuronal.json par un apprentissage depuis zéro sur le Circuit du Cœur.
 * Vérifie ensuite le champion et les cinq pilotes sur les deux circuits.
 *
 * Usage : node tools/regenererCerveau.js [graine] [générations]
 */
const fs = require("fs");
const path = require("path");
const { loadGame, root } = require("./chargeurHeadless");

const seed = Number(process.argv[2] ?? 1);
const generations = Number(process.argv[3] ?? 30);
const { CaramelPath, NeuralCar, PilotEvolution, Tuning } = loadGame();
const [heart, strawberry] = CaramelPath.circuits.map(circuit => new CaramelPath(circuit));

function train() {
  const evolution = new PilotEvolution(heart, { ...PilotEvolution.defaults(), seed });
  while (evolution.generation <= generations) {
    const generationEnded = evolution.step();
    if (generationEnded) {
      const { best, average } = evolution.history.at(-1);
      console.log("génération", evolution.generation - 1, "meilleure", best.toFixed(1), "moyenne", average.toFixed(1));
    }
  }
  return evolution;
}

function drive(circuit, brain, range, laps, fatal) {
  const car = new NeuralCar(circuit, brain, "#ffffff");
  circuit.resetObstacles();
  let elapsed = 0;
  while (!car.dead && !car.finished && elapsed < 150) {
    elapsed += Tuning.dt;
    circuit.stepObstacles(elapsed);
    car.step(circuit, range, { fatal, laps });
  }
  const state = car.finished ? "terminé en " + elapsed.toFixed(1) + " s" : "arrêté";
  const turns = (car.progress / CaramelPath.count).toFixed(2);
  return turns + " tour(s), " + state + (car.crashed ? ", avec choc" : ", sans choc");
}

const evolution = train();
const { champion, bestBrains, range } = evolution;
const data = {
  ...champion.brain.toJSON(),
  team: bestBrains.map(brain => Array.from(brain.genes))
};
data.training.totalGenerations = generations;
const file = path.join(root, "assets", "brains", "coeurneuronal.json");
fs.writeFileSync(file, JSON.stringify(data, null, 1) + "\n");

console.log("champion :", JSON.stringify(data.training));
console.log("Cœur, 1 tour :", drive(heart, champion.brain, range, 1, true));
console.log("Fraise, 1 tour (jamais vue) :", drive(strawberry, champion.brain, range, 1, true));
bestBrains.forEach((brain, i) => {
  console.log("pilote", i + 1, "| Cœur, 3 tours :", drive(heart, brain, range, 3, true));
  console.log("pilote", i + 1, "| Fraise, 1 tour :", drive(strawberry, brain, range, 1, true));
});
