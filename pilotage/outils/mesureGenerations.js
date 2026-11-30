/**
 * Entraîne une population par graine avec le code du jeu, sans affichage, et note les générations nécessaires.
 * Usage : node pilotage/outils/mesureGenerations.js [circuit] [graines] [générations maximum]
 */
const { openPage } = require("./chrome.js");

const circuit = process.argv[2] || "berlingot";
const seeds = (process.argv[3] || "1,2,3,4,5").split(",").map(Number);
const maxGenerations = Number(process.argv[4] || 100);

async function main() {
  const page = await openPage("pilotage/");
  for (const seed of seeds) {
    const result = await page.evaluate(`(() => {
      noLoop();
      settings.circuit = "${circuit}";
      settings.seed = ${seed};
      restartTraining();
      let twoLaps = null;
      const start = performance.now();
      while (training.generation <= ${maxGenerations} && twoLaps === null) {
        simulate(training);
        if (training.history.some((point) => point.best >= 200)) twoLaps = training.history.length;
      }
      return { premierTour: training.firstLapGeneration, deuxTours: twoLaps,
        fitnessMax: training.history.slice(0, 6).map((point) => Math.round(point.best)).join(" "),
        secondes: Math.round((performance.now() - start) / 1000) };
    })()`);
    console.log(`${circuit}, graine ${seed} :`, JSON.stringify(result));
  }
  console.log("Erreurs de console :", page.errors);
  await page.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
