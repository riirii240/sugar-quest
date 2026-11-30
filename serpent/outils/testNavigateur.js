/**
 * Test dans Chrome : vraies touches et vraie souris, images par seconde, parties jouées par le robot.
 * Usage : node serpent/outils/testNavigateur.js [parties par niveau] [dossier des captures]
 */
const fs = require("fs");
const path = require("path");
const { openPage } = require("./chrome.js");

const games = Number(process.argv[2] || 5);
const captures = process.argv[3];
const MAX_FRAMES = 60 * 600;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let failures = 0;

function report(name, passed, detail = "") {
  if (!passed) failures++;
  console.log(passed ? "OK    " : "ÉCHEC ", name, detail);
}

async function key(page, code, name, number, isDown, modifiers = 0) {
  await page.send("Input.dispatchKeyEvent", { type: isDown ? "keyDown" : "keyUp", code, key: name, windowsVirtualKeyCode: number, modifiers });
}

async function tap(page, code, name, number, modifiers = 0) {
  await key(page, code, name, number, true, modifiers);
  await key(page, code, name, number, false, modifiers);
  await wait(60);
}

// Maintient une touche et mesure le déplacement de la tête.
async function testDirections(page) {
  const layouts = {
    flèches: [["ArrowRight", "ArrowRight", 39, 1, 0], ["ArrowDown", "ArrowDown", 40, 0, 1], ["ArrowUp", "ArrowUp", 38, 0, -1], ["ArrowLeft", "ArrowLeft", 37, -1, 0]],
    "ZQSD (AZERTY)": [["KeyS", "s", 83, 0, 1], ["KeyD", "d", 68, 1, 0], ["KeyW", "z", 90, 0, -1], ["KeyA", "q", 81, -1, 0]],
    "WASD (QWERTY)": [["KeyS", "s", 83, 0, 1], ["KeyD", "d", 68, 1, 0], ["KeyW", "w", 87, 0, -1], ["KeyA", "a", 65, -1, 0]]
  };
  for (const [name, keys] of Object.entries(layouts)) {
    let isGood = true;
    for (const [code, letter, number, dx, dy] of keys) {
      await page.evaluate("playLevel(0); setControls('keyboard'); settings.enemyCount = 0; game.obstacles = []; game.snake.head.pos.set(600, 375); game.target.pos.set(600, 375); 1");
      await key(page, code, letter, number, true);
      await wait(900);
      const moved = await page.evaluate("({ x: game.snake.head.pos.x - 600, y: game.snake.head.pos.y - 375, debug: Vehicle.debug })");
      await key(page, code, letter, number, false);
      if (moved.x * dx + moved.y * dy < 60 || moved.debug) isGood = false;
    }
    report(`les quatre directions avec ${name}`, isGood);
  }
}

async function testControls(page) {
  await testDirections(page);
  await page.evaluate("playLevel(0); 1");
  await tap(page, "KeyD", "D", 68, 8);
  report("au clavier, Maj+D fait le debug", await page.evaluate("Vehicle.debug && panel.debugBox.checked()"));
  await page.evaluate("document.querySelector('input[type=range]').focus(); 1");
  const before = await page.evaluate("settings.ringGap");
  for (let i = 0; i < 6; i++) await key(page, "ArrowRight", "ArrowRight", 39, true);
  await key(page, "ArrowRight", "ArrowRight", 39, false);
  report("un curseur actif ne capture pas les flèches", await page.evaluate("settings.ringGap") === before);

  const box = await page.evaluate("(() => { const b = document.querySelector('#stage canvas').getBoundingClientRect(); return { left: b.left, top: b.top, scale: b.width / width }; })()");
  const at = { x: box.left + 500 * box.scale, y: box.top + 200 * box.scale };
  await page.send("Input.dispatchMouseEvent", { type: "mouseMoved", ...at });
  for (const type of ["mousePressed", "mouseReleased"]) await page.send("Input.dispatchMouseEvent", { type, ...at, button: "left", clickCount: 1 });
  report("un clic rend la main à la souris et retire le focus", await page.evaluate("settings.controls === 'mouse' && panel.controls.value() === 'mouse' && document.activeElement === document.body"));
  await page.evaluate("settings.enemyCount = 0; game.obstacles = []; game.state = 'playing'; 1");
  await wait(4000);
  const gap = await page.evaluate("game.snake.head.pos.dist(createVector(500, 200))");
  report("la tête rejoint la souris", gap < 6, `${gap.toFixed(1)} px`);
  await tap(page, "KeyD", "d", 68);
  report("à la souris, D seul fait le debug", await page.evaluate("!Vehicle.debug && !panel.debugBox.checked()"));
  await tap(page, "KeyF", "f", 70);
  report("F passe en V", await page.evaluate("game.snake.isV"));
  await tap(page, "KeyP", "p", 80);
  report("P met en pause", await page.evaluate("game.state === 'paused'"));
  await tap(page, "KeyP", "p", 80);
  await tap(page, "KeyR", "r", 82);
  report("R rejoue", await page.evaluate("game.isPlaying && !game.snake.isV"));
  await tap(page, "Escape", "Escape", 27);
  report("Échap revient au menu", await page.evaluate("game.state === 'menu'"));
}

async function main() {
  const page = await openPage("serpent/");
  if (captures) await page.screenshot(path.join(captures, "serpent-menu.png"));
  await testControls(page);
  await page.evaluate(fs.readFileSync(path.join(__dirname, "robot.js"), "utf8") + ";1");
  console.log("Mesure, niveau 3 :", await page.evaluate("robot.measure(2, 10, 40)"));
  if (captures) await page.screenshot(path.join(captures, "serpent-3.png"));
  console.log("Mesure, 60 anneaux, V et debug :", await page.evaluate("panel.setDebug(true); (async () => { const m = robot.measure(2, 6, 60); game.snake.toggleV(); const r = await m; return r; })()"));
  if (captures) await page.screenshot(path.join(captures, "serpent-debug.png"));
  await page.evaluate("panel.setDebug(false); 1");
  for (const style of ["file", "V", "mixte"]) {
    await page.evaluate(`robot.style = "${style}"`);
    for (let level = 0; level < 3; level++) await playGames(page, level, style);
  }
  console.log("Échecs :", failures, "· Erreurs de console :", page.errors);
  await page.close();
  process.exitCode = failures + page.errors.length;
}

async function playGames(page, level, style) {
  const results = [];
  for (let i = 0; i < games; i++) results.push(await page.evaluate(`robot.fastGame(${level}, ${MAX_FRAMES})`));
  const won = results.filter((r) => r.state === "won");
  console.log(`Niveau ${level + 1}, style ${style} : ${won.length}/${games} parties gagnées`);
  for (const r of results) console.log(`   ${r.state}, ${r.seconds} s, ${r.length} anneaux. ${r.reason}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
