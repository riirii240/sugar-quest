/**
 * Test dans Chrome : erreurs de console, parties jouées par le robot, images par seconde.
 * Usage : node berger/outils/testNavigateur.js [parties par niveau] [dossier des captures]
 */
const fs = require("fs");
const path = require("path");
const { openPage } = require("./chrome.js");

const games = Number(process.argv[2] || 5);
const captures = process.argv[3];

async function main() {
  const page = await openPage("berger/");
  await page.evaluate(fs.readFileSync(path.join(__dirname, "robot.js"), "utf8") + ";1");
  if (captures) await page.screenshot(path.join(captures, "berger-menu.png"));

  // D'abord en temps réel : les parties accélérées remplissent la file d'attente de la carte graphique.
  console.log("Mesure, niveau 3 :", await page.evaluate("robot.measure(2, 10)"));
  if (captures) {
    for (let level = 0; level < 3; level++) {
      await page.evaluate(`noLoop(); playLevel(${level}); for (let i = 0; i < 700; i++) { robot.play(); redraw(); } 1`);
      await page.screenshot(path.join(captures, `berger-${level + 1}.png`));
    }
    await page.evaluate("panel.setDebug(true); for (let i = 0; i < 30; i++) { robot.play(); redraw(); } 1");
    await page.screenshot(path.join(captures, "berger-debug.png"));
  }
  for (let level = 0; level < 3; level++) {
    const results = [];
    for (let i = 0; i < games; i++) results.push(await page.evaluate(`robot.fastGame(${level})`));
    const won = results.filter((result) => result.state === "won").length;
    const details = results.map((r) =>
      `${r.state === "won" ? "V" : "D"} ${r.penned}/${r.goal}, ${r.eaten} mangés, ${r.seconds} s`);
    console.log(`Niveau ${level + 1} : ${won}/${games} parties gagnées\n  ${details.join("\n  ")}`);
  }

  console.log("Erreurs de console :", page.errors);
  await page.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
