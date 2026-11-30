/**
 * Trois courses par circuit contre les cerveaux fournis. Un robot conduit la voiture rose au clavier, en regardant
 * 6, 8 ou 10 points devant lui (conduite de plus en plus sale). Note les blocages d'IA et le temps passé à frotter.
 * Usage : node pilotage/outils/mesureCourses.js
 */
const { openPage } = require("./chrome.js");

const raceCode = (circuit, look) => `(() => {
  noLoop();
  settings.circuit = "${circuit}";
  restartTraining();
  startRace(BrainArchive.provided("${circuit}", 3));
  race.countdown = 0;
  const cars = race.cars;
  const { player } = race;
  let rubbing = 0;
  while (race.steps < 12000 && race.finishers.length < cars.length) {
    const goal = track.centers[(player.index + ${look}) % track.count];
    const gap = Math.atan2(goal.y - player.pos.y, goal.x - player.pos.x) - player.heading;
    const turn = Math.atan2(Math.sin(gap), Math.cos(gap));
    player.press("left", turn < -0.08);
    player.press("right", turn > 0.08);
    player.press("down", Math.abs(turn) > 0.6 && player.vel.mag() > 2.5);
    player.press("up", Math.abs(turn) < 0.5 || player.vel.mag() < 2.5);
    if (!race.isOver && player.roomToEdge().room < RACE.wallRoom) rubbing++;
    simulate(race);
  }
  const result = cars.map((car) => car.name + " " + (car.finishSteps ? (car.finishSteps / 60).toFixed(1) + " s" : "non arrivée"));
  return { resultat: result.join(", "), blocages: cars.slice(0, 3).map((car) => car.blockedCount).join(" + "),
    remises: cars.slice(0, 3).map((car) => car.resetCount).join(" + "),
    frottement: Math.round(100 * rubbing / player.finishSteps) + " %" };
})()`;

async function main() {
  const page = await openPage("pilotage/");
  for (const circuit of ["berlingot", "reglisse"]) {
    for (const look of [6, 8, 10]) console.log(circuit, "vue", look, JSON.stringify(await page.evaluate(raceCode(circuit, look))));
  }
  console.log("Erreurs de console :", page.errors);
  await page.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
