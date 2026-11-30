/**
 * Mesure : combien de générations faut-il pour boucler un tour depuis zéro ?
 *
 * Usage : node tools/mesureApprentissage.js [circuit] [graines] [maximum] [cle=valeur ...]
 * Exemple : node tools/mesureApprentissage.js 0 1,2,3,4,5 100 mutation=0.1
 */
const { loadGame } = require("./chargeurHeadless");

const [circuitIndex = "0", seedList = "1,2,3,4,5", limit = "100", ...options] = process.argv.slice(2);
const overrides = Object.fromEntries(options.map(option => {
  const [key, value] = option.split("=");
  return [key, Number(value)];
}));
const results = [];

for (const seed of seedList.split(",").map(Number)) {
  const { CaramelPath, PilotEvolution } = loadGame();
  const path = new CaramelPath(CaramelPath.circuits[Number(circuitIndex)]);
  const settings = { ...PilotEvolution.defaults(), ...overrides, seed };
  const evolution = new PilotEvolution(path, settings);
  const startedAt = Date.now();
  while (evolution.firstLapGeneration === null && evolution.generation <= Number(limit)) {
    evolution.step();
  }
  const found = evolution.firstLapGeneration;
  results.push(found ?? Infinity);
  const seconds = ((Date.now() - startedAt) / 1000).toFixed(1);
  const curve = evolution.history.filter((_, i) => i % 5 === 0).map(entry => entry.best.toFixed(0)).join(" ");
  console.log("graine", seed, ": génération", found ?? "> " + limit, "(" + seconds + " s)", curve);
}

results.sort((a, b) => a - b);
console.log("médiane :", results[Math.floor(results.length / 2)], "générations");
