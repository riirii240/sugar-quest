/**
 * Vérifie dans Chrome les points « Validation » de SPECIFICATION.md, une course et les images par seconde.
 * Usage : node pilotage/outils/testRegles.js [dossier des captures]
 */
const path = require("path");
const { openPage } = require("./chrome.js");

const captures = process.argv[2];

// Chaque test est exécuté dans la page et doit retourner vrai.
const tests = {
  "les deux circuits sont fermés et la ligne centrale reste loin des murs": `Object.values(CIRCUITS).every((circuit) => {
    const t = new Track(circuit);
    const closed = t.centers[0].dist(t.centers[t.count - 1]) < t.spacing * 1.5;
    return closed && t.centers.every((c) => !t.touchesWall(c, TRACK.width / 2 - 8));
  })`,
  "un rayon face à un mur donne sa distance": `(() => {
    const ray = new Ray(); ray.aim(createVector(0, 0), 0);
    return Math.abs(ray.cast([new Boundary(40, -10, 40, 10)], 170) - 40) < 1e-6;
  })()`,
  "l'index spatial donne les mêmes capteurs que tous les murs": `(() => {
    const car = training.cars[0];
    return track.centers.every((c, i) => {
      car.pos.set(c.x, c.y); car.heading = track.headingAt(i);
      car.look(track.wallsNear(c)); const near = car.inputs.join();
      car.look(track.walls); return near === car.inputs.join();
    });
  })()`,
  "drive retourne une force limitée, sans toucher au mouvement": `(() => {
    restartTraining(); const car = training.cars[0]; car.vel.set(3, 1);
    const state = () => JSON.stringify([car.pos.x, car.pos.y, car.vel.x, car.vel.y, car.acc.x, car.acc.y]);
    const before = state();
    for (const s of [-1, 0, 1]) for (const t of [-1, 0, 1]) {
      const f = car.drive(s, t);
      if (!(f instanceof p5.Vector) || f.mag() > CAR.maxForce + 1e-9) return false;
    }
    car.look(track.wallsNear(car.pos)); car.brain.predict(car.inputs);
    return state() === before;
  })()`,
  "génération 1 : poids uniformes entre -1 et 1, tous différents": `(() => {
    restartTraining();
    const all = training.cars.flatMap((car) => Array.from(car.brain.weights));
    const mean = all.reduce((a, b) => a + b, 0) / all.length;
    const variance = all.reduce((a, b) => a + (b - mean) ** 2, 0) / all.length;
    return Math.max(...all) <= 1 && Math.min(...all) >= -1 && Math.abs(mean) < 0.05 && Math.abs(variance - 1 / 3) < 0.03;
  })()`,
  "même graine, même résultat ; autre graine, autre résultat": `(() => {
    const run = (seed) => {
      settings.seed = seed; restartTraining();
      while (training.generation < 4) simulate(training);
      return JSON.stringify(training.history);
    };
    return run(7) === run(7) && run(7) !== run(8);
  })()`,
  "la meilleure fitness ne baisse jamais (12 générations)": `(() => {
    settings.seed = 4; restartTraining();
    while (training.generation < 13) simulate(training);
    return training.history.every((point, i) => i === 0 || point.best >= training.history[i - 1].best);
  })()`,
  "un cerveau rechargé donne les mêmes sorties": `(() => {
    const brain = archive.champion.brain, inputs = [0.1, 0.9, 0.3, 0, 0.5, 0.2, 0.8, 0.4];
    archive.importText(JSON.stringify(brain.toJSON()));
    const same = brain.predict(inputs).join() === archive.imported.brain.predict(inputs).join();
    const kept = training.cars.every((car) => car.brain !== archive.imported.brain);
    return same && kept;
  })()`,
  "les fichiers invalides sont refusés, l'ancien cerveau reste": `(() => {
    const good = archive.imported;
    const bad = archive.champion.brain.toJSON();
    const files = ["", "{", "null", "[]", JSON.stringify({ ...bad, format: "x" }), JSON.stringify({ ...bad, hidden: 3 }),
      JSON.stringify({ ...bad, weights: [1, 2] }), JSON.stringify({ ...bad, weights: bad.weights.map(() => null) })];
    const refused = files.every((f) => { try { archive.importText(f); return false; } catch (e) { return e.message.length > 10; } });
    const ok = refused && archive.imported === good;
    archive.imported = null;
    return ok;
  })()`,
  "boutons Sauvegarder et Charger : fichier valide accepté, fichier abîmé refusé avec un message": `(async () => {
    let saved = null;
    const realCreate = URL.createObjectURL;
    URL.createObjectURL = (blob) => { saved = blob; return realCreate.call(URL, blob); };
    redraw(); panel.saveButton.elt.click();
    URL.createObjectURL = realCreate;
    const load = async (content) => {
      const data = new DataTransfer(); data.items.add(new File([content], "cerveau.json", { type: "application/json" }));
      panel.fileInput.elt.files = data.files;
      panel.fileInput.elt.dispatchEvent(new Event("change"));
      await new Promise((r) => setTimeout(r, 200));
      return panel.message.elt.textContent;
    };
    const good = await load(await saved.text()); const accepted = archive.imported !== null;
    const bad = await load("{abîmé");
    archive.imported = null;
    return accepted && good.includes("chargé") && bad.includes("JSON valide");
  })()`,
  "cerveaux fournis : valides, ils bouclent deux tours en essai, sur leur circuit": `Object.keys(CIRCUITS).every((circuit) => {
    settings.circuit = circuit; restartTraining();
    const cars = BrainArchive.provided(circuit, 3).map(({ brain }) =>
      new AICar(track, { x: track.centers[0].x, y: track.centers[0].y, heading: track.startHeading, index: 0 }, brain));
    for (let i = 0; i < EVOLUTION.maxSteps; i++) for (const car of cars) {
      if (car.isDead) continue;
      car.applyBehaviors(training); car.update(); car.edges(); car.checkTrial();
    }
    settings.circuit = "berlingot"; restartTraining();
    return cars.length === 3 && cars.every((car) => car.hasFinished);
  })`,
  "souris : la cible est 15 à 25 points après le point de piste le plus proche, selon la vitesse": `(() => {
    startRace(BrainArchive.provided("berlingot", 3)); const { player, mouseTarget } = race;
    const c = track.centers[(player.index + 4) % track.count]; mouseTarget.aimAt(c.x, c.y);
    const slow = mouseTarget.pointsAhead; player.vel.set(CAR.maxSpeed, 0); const fast = mouseTarget.pointsAhead;
    showTraining();
    return slow === 19 && fast === 29;
  })()`,
  "IA bloquée 1,5 s : elle recule sans se retourner, puis est replacée si elle reste bloquée": `(() => {
    startRace(BrainArchive.provided("berlingot", 3)); race.countdown = 0; const car = race.cars[0];
    race.cars = [car, race.player]; car.brain.weights.fill(0); car.brain.weights[car.brain.weights.length - 9] = -9; // immobile
    for (let i = 0; i < 88; i++) simulate(race);
    const before = car.blockedCount; const start = car.pos.copy(); const nose = car.heading;
    for (let i = 0; i < 40; i++) simulate(race);
    const moved = p5.Vector.sub(car.pos, start).dot(p5.Vector.fromAngle(nose));
    const turned = Math.abs(Math.sin(car.heading - nose)) < 0.6 && Math.cos(car.heading - nose) > 0;
    for (let i = 0; i < 130; i++) simulate(race);
    const ok = before === 0 && moved < -15 && turned && car.blockedCount === 1 && car.resetCount === 1;
    showTraining();
    return ok;
  })()`,
  "frotter une bordure ralentit": `(() => {
    startRace(BrainArchive.provided("berlingot", 3)); race.countdown = 0; const { player } = race; race.cars = [player];
    const speed = (wheel) => { player.pos.set(track.centers[20]); player.index = 20; player.heading = track.headingAt(20); player.vel.set(p5.Vector.fromAngle(player.heading, 4));
      player.press("up", true); player.press("right", wheel); player.press("left", false);
      for (let i = 0; i < 45; i++) simulate(race); return player.vel.mag(); };
    const clean = speed(false), rub = speed(true);
    showTraining();
    return rub < clean * 0.75;
  })()`,
  "touche D et case restent synchronisées": `(() => {
    const press = () => { window.dispatchEvent(new KeyboardEvent("keydown", { key: "d" }));
      window.dispatchEvent(new KeyboardEvent("keyup", { key: "d" })); };
    press(); const on = Vehicle.debug && panel.debugBox.checked(); redraw();
    panel.debugBox.elt.querySelector("input").click();
    return on && !Vehicle.debug && !panel.debugBox.checked();
  })()`
};

// Un robot conduit avec les flèches ; les IA sont les trois meilleures après 25 générations.
const raceCode = `(() => {
  settings.seed = 1; restartTraining();
  while (training.generation < 26) simulate(training);
  startRace(archive.opponents(RACE.opponents));
  const held = {};
  const codes = { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40 }; // p5 distingue les touches par leur code
  const hold = (key, isDown) => {
    if (Boolean(held[key]) === isDown) return;
    held[key] = isDown;
    window.dispatchEvent(new KeyboardEvent(isDown ? "keydown" : "keyup", { key, code: key, keyCode: codes[key] }));
  };
  const before = race.cars[0].pos.copy();
  redraw();
  const still = race.cars[0].pos.dist(before) === 0;
  for (let i = 0; i < 60 * 180 && !race.isOver; i++) {
    const p = race.player, goal = track.centers[(p.index + 7) % track.count];
    const gap = Math.atan2(goal.y - p.pos.y, goal.x - p.pos.x) - p.heading;
    const turn = Math.atan2(Math.sin(gap), Math.cos(gap));
    hold("ArrowLeft", turn < -0.06); hold("ArrowRight", turn > 0.06);
    hold("ArrowDown", Math.abs(turn) > 0.45 && p.vel.mag() > 2); hold("ArrowUp", Math.abs(turn) < 0.35 || p.vel.mag() < 2);
    redraw();
  }
  return { immobileAuDepart: still, terminee: race.isOver, classement: race.ranking.map((car) =>
    car.name + " " + (car.finishSteps ? (car.finishSteps / 60).toFixed(1) + " s" : car.laps.toFixed(1) + " tours")).join(", ") };
})()`;

const fpsCode = (speed) => `new Promise((resolve) => {
  settings.seed = 1; restartTraining(); showTraining(); panel.setSpeed(${speed}); loop();
  const start = performance.now(), first = frameCount;
  let steps = 0;
  const original = TrainingSession.prototype.endStep;
  TrainingSession.prototype.endStep = function () { steps++; original.call(this); };
  setTimeout(() => {
    TrainingSession.prototype.endStep = original;
    const frames = frameCount - first;
    noLoop();
    resolve({ fps: Math.round(1000 * frames / (performance.now() - start)), pasParImage: Math.round(10 * steps / frames) / 10,
      generation: training.generation });
  }, 5000);
})`;

async function main() {
  const page = await openPage("pilotage/");
  if (captures) await page.screenshot(path.join(captures, "pilotage-depart.png"));
  await page.evaluate("noLoop(); 1");
  let failures = 0;
  for (const [name, code] of Object.entries(tests)) {
    const passed = await page.evaluate(code);
    if (!passed) failures++;
    console.log(passed ? "OK    " : "ÉCHEC ", name);
  }
  for (const speed of [1, 10, 50]) console.log(`Cadence ×${speed} :`, await page.evaluate(fpsCode(speed)));
  if (captures) {
    await page.evaluate("panel.setDebug(true); redraw(); 1");
    await page.screenshot(path.join(captures, "pilotage-entrainement.png"));
    await page.evaluate("panel.setDebug(false); 1");
  }
  console.log("Course :", await page.evaluate(raceCode));
  if (captures) await page.screenshot(path.join(captures, "pilotage-course.png"));
  console.log("Erreurs de console :", page.errors);
  await page.close();
  process.exitCode = failures;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
