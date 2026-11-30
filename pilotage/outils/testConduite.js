/**
 * Conduit la voiture rose dans Chrome avec de vraies touches et une vraie souris (événements envoyés au navigateur,
 * en temps réel), puis des milliers de pas au hasard contre les bordures.
 * Usage : node pilotage/outils/testConduite.js [dossier des captures]
 */
const path = require("path");
const { openPage } = require("./chrome.js");

const captures = process.argv[2];
const LAP_TIMEOUT_MS = 90000;

// Les mêmes positions physiques sur les trois jeux de touches.
const LAYOUTS = {
  flèches: { left: ["ArrowLeft", "ArrowLeft", 37], right: ["ArrowRight", "ArrowRight", 39], up: ["ArrowUp", "ArrowUp", 38], down: ["ArrowDown", "ArrowDown", 40] },
  "ZQSD (AZERTY)": { left: ["KeyA", "q", 81], right: ["KeyD", "d", 68], up: ["KeyW", "z", 90], down: ["KeyS", "s", 83] },
  "WASD (QWERTY)": { left: ["KeyA", "a", 65], right: ["KeyD", "d", 68], up: ["KeyW", "w", 87], down: ["KeyS", "s", 83] }
};

const STATE = `(() => {
  const p = race.player, goal = track.centers[(p.index + 8) % track.count];
  const gap = Math.atan2(goal.y - p.pos.y, goal.x - p.pos.x) - p.heading;
  return { turn: Math.atan2(Math.sin(gap), Math.cos(gap)), speed: p.vel.mag(), laps: p.laps, heading: p.heading,
    x: p.pos.x, y: p.pos.y, over: race.isOver, steps: race.steps, countdown: race.countdown,
    room: p.roomToEdge().room, debug: Vehicle.debug };
})()`;

let failures = 0;

function report(name, passed, detail = "") {
  if (!passed) failures++;
  console.log(passed ? "OK    " : "ÉCHEC ", name, detail);
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function key(page, [code, name, number], isDown, modifiers = 0) {
  await page.send("Input.dispatchKeyEvent", {
    type: isDown ? "keyDown" : "keyUp", code, key: name, windowsVirtualKeyCode: number, modifiers,
    text: isDown && name.length === 1 ? name : undefined
  });
}

async function clickOn(page, selector) {
  const box = await page.evaluate(`(() => { const b = document.querySelector('${selector}').getBoundingClientRect();
    return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
  for (const type of ["mousePressed", "mouseReleased"]) {
    await page.send("Input.dispatchMouseEvent", { type, ...box, button: "left", clickCount: 1 });
  }
  await wait(100);
}

async function moveMouse(page, x, y) {
  const box = await page.evaluate(`(() => { const b = document.querySelector("#stage canvas").getBoundingClientRect();
    return { left: b.left, top: b.top, scale: b.width / width }; })()`);
  await page.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: box.left + x * box.scale, y: box.top + y * box.scale });
}

async function startRace(page) {
  await page.evaluate("settings.speed = 1; restartTraining(); showHome(); requestRace(); overlay.actions.raceProvided(); 1");
}

// Un tour complet en temps réel, avec les touches d'une disposition. Retourne les mesures du tour.
async function driveLap(page, layout) {
  await startRace(page);
  const held = {};
  const hold = async (name, isDown) => {
    if (Boolean(held[name]) === isDown) return;
    held[name] = isDown;
    await key(page, layout[name], isDown);
  };
  let minRoom = Infinity;
  let topSpeed = 0;
  let turned = 0;
  let state = await page.evaluate(STATE);
  const start = Date.now();
  while (state.laps < 1 && Date.now() - start < LAP_TIMEOUT_MS) {
    await hold("left", state.turn < -0.1);
    await hold("right", state.turn > 0.1);
    await hold("down", Math.abs(state.turn) > 0.6 && state.speed > 2.5);
    await hold("up", Math.abs(state.turn) < 0.5 || state.speed < 2.5);
    const before = state.heading;
    state = await page.evaluate(STATE);
    turned += Math.abs(Math.atan2(Math.sin(state.heading - before), Math.cos(state.heading - before)));
    minRoom = Math.min(minRoom, state.room);
    topSpeed = Math.max(topSpeed, state.speed);
  }
  for (const name of Object.keys(layout)) await hold(name, false);
  return { laps: state.laps, seconds: state.steps / 60, minRoom, topSpeed, turned };
}

async function testKeys(page) {
  for (const [name, layout] of Object.entries(LAYOUTS)) {
    const { laps, seconds, minRoom, topSpeed, turned } = await driveLap(page, layout);
    report(`un tour complet avec ${name}`, laps >= 1 && turned > 6 && topSpeed > 3,
      `${seconds.toFixed(1)} s, vitesse max ${topSpeed.toFixed(1)}, marge minimale au bord ${minRoom.toFixed(1)} px`);
  }
}

async function testFocus(page) {
  await page.evaluate("showTraining(); document.querySelector('details').open = true; document.querySelector('input[type=range]').focus(); 1");
  const before = await page.evaluate("settings.mutationRate");
  await startRace(page);
  report("début de course : le curseur perd le focus", await page.evaluate("document.activeElement === document.body"));
  await page.evaluate("document.querySelector('input[type=range]').focus(); 1");
  await clickOn(page, "#stage canvas");
  report("clic sur le canvas : le curseur perd le focus", await page.evaluate("document.activeElement === document.body"));
  await page.evaluate("race.countdown = 0; document.querySelector('input[type=range]').focus(); 1");
  for (let i = 0; i < 8; i++) await key(page, LAYOUTS.flèches.right, true);
  await key(page, LAYOUTS.flèches.right, false);
  report("même avec un curseur actif, les flèches ne le bougent pas", await page.evaluate("settings.mutationRate") === before);
}

async function testOtherKeys(page) {
  const { flèches } = LAYOUTS;
  await startRace(page);
  const d = ["KeyD", "d", 68];
  await key(page, d, true);
  const turning = await page.evaluate("race.player.controls.right && !Vehicle.debug");
  await key(page, d, false);
  await key(page, ["KeyD", "D", 68], true, 8);
  const debug = await page.evaluate("Vehicle.debug && panel.debugBox.checked() && !race.player.controls.right");
  await key(page, ["KeyD", "D", 68], false, 8);
  report("en course : D tourne, Maj+D fait le debug et la case suit", turning && debug);
  await page.evaluate("panel.setDebug(false); 1");

  const still = await page.evaluate("[race.player.pos.x, race.player.pos.y].join()");
  await key(page, flèches.up, true);
  await wait(400);
  report("immobile pendant le compte à rebours", await page.evaluate("race.countdown > 0 && [race.player.pos.x, race.player.pos.y].join()") === still);
  await page.evaluate("race.countdown = 0; 1");
  const speeds = [];
  for (let i = 0; i < 5; i++) {
    await wait(250);
    speeds.push(await page.evaluate("race.player.vel.mag()"));
  }
  report("accélération progressive", speeds[0] < 1.5 && speeds[4] > speeds[0] + 1.5, speeds.map((s) => s.toFixed(1)).join(" "));
  await page.evaluate("window.dispatchEvent(new Event('blur')); 1");
  report("perdre la fenêtre relâche les touches", await page.evaluate("!race.player.controls.up"));
  await key(page, flèches.up, false);

  await key(page, ["KeyR", "r", 82], true);
  await key(page, ["KeyR", "r", 82], false);
  await wait(100);
  report("R replace au milieu de la piste", await page.evaluate("race.player.pos.dist(track.centers[race.player.index]) < 4 && race.player.vel.mag() < 0.5"));
  await key(page, ["Escape", "Escape", 27], true);
  await key(page, ["Escape", "Escape", 27], false);
  await wait(50);
  report("Échap revient à l'accueil", await page.evaluate("race === null && document.querySelectorAll('#overlay button.big').length === 2"));
}

// La souris vise un point loin devant la voiture, comme le ferait un joueur.
async function testMouse(page) {
  await startRace(page);
  await key(page, ["KeyM", "m", 77], true);
  await key(page, ["KeyM", "m", 77], false);
  report("M choisit la souris, la liste suit", await page.evaluate("settings.controls === 'mouse' && panel.controls.value() === 'mouse'"));
  const start = Date.now();
  let state;
  let isFirst = true;
  do {
    const aim = await page.evaluate("(() => { const c = track.centers[(race.player.index + 11) % track.count]; return { x: c.x + 12, y: c.y - 12 }; })()");
    await moveMouse(page, aim.x, aim.y);
    await wait(20);
    state = await page.evaluate(STATE);
    if (captures && isFirst && state.steps > 200) {
      await page.screenshot(path.join(captures, "pilotage-souris.png"));
      isFirst = false;
    }
  } while (state.laps < 1 && Date.now() - start < LAP_TIMEOUT_MS);
  report("un tour complet à la souris", state.laps >= 1, `${(state.steps / 60).toFixed(1)} s`);
  await key(page, LAYOUTS.flèches.up, true);
  report("une flèche rend la main au clavier", await page.evaluate("settings.controls === 'keyboard' && panel.controls.value() === 'keyboard'"));
  await key(page, LAYOUTS.flèches.up, false);
}

// Conduite au hasard, pleine vitesse contre les murs : le centre de la voiture ne doit jamais atteindre une bordure.
async function testWalls(page) {
  const result = await page.evaluate(`(() => {
    noLoop();
    let closest = Infinity, slowest = 0, total = 0;
    for (const circuit of Object.keys(CIRCUITS)) {
      settings.circuit = circuit; restartTraining();
      startRace(BrainArchive.provided(circuit, 3)); race.countdown = 0;
      for (let i = 0; i < 40000; i++) {
        if (i % 25 === 0) for (const k of ["left", "right", "up", "down"]) race.player.press(k, Math.random() < (k === "up" ? 0.9 : k === "down" ? 0.05 : 0.45));
        simulate(race);
        race.finishers = []; // la course ne s'arrête pas
        for (const car of race.cars) {
          for (const wall of track.wallsNear(car.pos)) closest = Math.min(closest, wall.distanceTo(car.pos));
          const c = track.centers[car.index];
          if (car.pos.dist(c) > TRACK.width / 2) slowest++;
          total++;
        }
      }
    }
    settings.circuit = "berlingot"; restartTraining();
    loop();
    return { closest, outside: slowest, total };
  })()`);
  report("aucune voiture ne traverse une bordure (joueur au hasard et IA)", result.closest > 2 && result.outside === 0,
    `${result.total} positions, plus proche d'un bord : ${result.closest.toFixed(1)} px pour un rayon de 8`);
}

async function main() {
  const page = await openPage("pilotage/");
  report("accueil : deux gros boutons", await page.evaluate("document.querySelectorAll('#overlay button.big').length === 2 && training.generation === 1"));
  if (captures) await page.screenshot(path.join(captures, "pilotage-accueil.png"));
  await clickOn(page, "#overlay .pink");
  report("aucune IA n'a bouclé un tour : le cerveau fourni est proposé", await page.evaluate("document.querySelector('#overlay button.main').textContent === 'Utiliser le cerveau fourni'"));
  if (captures) await page.screenshot(path.join(captures, "pilotage-cerveau-fourni.png"));
  await clickOn(page, "#overlay .main");
  report("la course démarre avec trois IA fournies", await page.evaluate("race !== null && race.cars.length === 4 && race.countdown > 0"));
  if (captures) await page.screenshot(path.join(captures, "pilotage-depart-course.png"));
  await testFocus(page);
  await testOtherKeys(page);
  await testKeys(page);
  if (captures) await page.screenshot(path.join(captures, "pilotage-tour.png"));
  await testMouse(page);
  await testWalls(page);
  console.log("Erreurs de console :", page.errors);
  await page.close();
  process.exitCode = failures + page.errors.length;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
