/**
 * Fabrique providedBrains.js : les meilleurs champions de cinq apprentissages complets par circuit, avec le code
 * du jeu. Aucun poids n'est réglé à la main. Usage : node pilotage/outils/exporteCerveaux.js
 */
const fs = require("fs");
const path = require("path");
const { openPage } = require("./chrome.js");

const SEEDS = [11, 12, 13, 14, 15];
const KEPT = 3;
const GENERATIONS = 40;

async function main() {
  const file = path.join(__dirname, "..", "providedBrains.js");
  if (!fs.existsSync(file)) fs.writeFileSync(file, "const PROVIDED_BRAINS = { berlingot: [], reglisse: [] };\n");
  const page = await openPage("pilotage/");
  const brains = {};
  for (const circuit of ["berlingot", "reglisse"]) {
    const found = [];
    for (const seed of SEEDS) {
      const data = await page.evaluate(`(() => {
        noLoop();
        settings.circuit = "${circuit}"; settings.seed = ${seed};
        restartTraining();
        while (training.generation <= ${GENERATIONS}) simulate(training);
        const { brain, fitness } = archive.champion;
        const data = brain.toJSON();
        data.weights = data.weights.map((weight) => Math.round(weight * 1e5) / 1e5);
        return { seed: ${seed}, fitness: Math.round(fitness * 10) / 10, ...data };
      })()`);
      found.push(data);
      console.log(circuit, "graine", seed, "fitness", data.fitness);
    }
    brains[circuit] = found.sort((a, b) => b.fitness - a.fitness).slice(0, KEPT);
  }
  const lists = Object.entries(brains).map(([circuit, list]) =>
    `  ${circuit}: [\n${list.map((data) => `    ${JSON.stringify(data)}`).join(",\n")}\n  ]`);
  fs.writeFileSync(file, `// Données générées par outils/exporteCerveaux.js : champions après ${GENERATIONS} générations.\n` +
    `const PROVIDED_BRAINS = Object.freeze({\n${lists.join(",\n")}\n});\n`);
  console.log("Erreurs de console :", page.errors);
  await page.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
