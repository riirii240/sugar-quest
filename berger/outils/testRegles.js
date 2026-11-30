// Vérifie dans Chrome les points « Validation » de SPECIFICATION.md. Usage : node berger/outils/testRegles.js
const { openPage } = require("./chrome.js");

// Chaque test est exécuté dans la page et doit retourner vrai.
const tests = {
  "chaque comportement retourne un vecteur et ne modifie pas le mouvement": `(() => {
    playLevel(1);
    const s = game.sheep[0], w = game.wolves[0], others = game.sheep;
    const calls = [() => s.seek(w), () => s.flee(w), () => s.arrive(w), () => s.brake(), () => s.pursue(w),
      () => s.evade(w), () => s.wander(), () => s.avoid(game.obstacles), () => s.avoidWalls(game.pen.walls),
      () => s.boundaries(0, 0, 10, 10, 5), () => s.align(others), () => s.cohesion(others),
      () => s.separate(others), () => s.flock(others), () => w.stayOnEdge(90)];
    const state = () => JSON.stringify([s.pos.x, s.pos.y, s.vel.x, s.vel.y, s.acc.x, s.acc.y]);
    const before = state();
    return calls.every((call) => call() instanceof p5.Vector) && state() === before;
  })()`,
  "flee s'éloigne et seek se rapproche": `(() => {
    const v = new Vehicle(100, 100);
    return v.seek(createVector(200, 100)).x > 0 && v.flee(createVector(200, 100)).x < 0;
  })()`,
  "le berger s'arrête sur la souris": `(() => {
    playLevel(0); game.target.aimAt(300, 200);
    for (let i = 0; i < 400; i++) redraw();
    return game.shepherd.pos.dist(createVector(300, 200)) < 3 && game.shepherd.vel.mag() < 0.1;
  })()`,
  "dash : rayon agrandi pendant 30 images, puis recharge": `(() => {
    playLevel(0); redraw();
    const normal = game.shepherd.fearRadius;
    const first = game.shepherd.dash(), second = game.shepherd.dash();
    redraw();
    const bigger = game.shepherd.fearRadius > normal;
    for (let i = 0; i < 30; i++) redraw();
    const back = game.shepherd.fearRadius === normal, reloading = !game.shepherd.dash();
    for (let i = 0; i < 90; i++) redraw();
    return first && !second && bigger && back && reloading && game.shepherd.dash();
  })()`,
  "approché par la gauche, le troupeau part à droite": `(() => {
    playLevel(0);
    const mean = () => game.sheep.reduce((sum, s) => sum + s.pos.x, 0) / game.sheep.length;
    game.shepherd.pos.set(100, 375); game.target.pos.set(100, 375);
    const before = mean();
    for (let i = 0; i < 200; i++) { game.target.aimAt(150 + i, 375); redraw(); }
    return mean() > before + 10; // observé : 26 à 129 px sur 20 essais
  })()`,
  "dash vers le loup : il fuit ; dash à l'opposé : rien": `(() => {
    const dashFrom = (dx) => {
      playLevel(1); const w = game.wolves[0];
      game.sheep.forEach((s) => s.pos.set(750, 375)); // sinon le loup peut attraper un mouton
      w.pos.set(400, 375); w.setState("hunt", 500);
      game.shepherd.pos.set(300, 375); game.shepherd.vel.set(dx, 0);
      game.target.pos.set(300 + dx * 60, 375); game.target.aimAt(300 + dx * 60, 375);
      game.shepherd.dash(); redraw(); redraw();
      return w.state;
    };
    return dashFrom(5) === "scared" && dashFrom(-5) === "hunt";
  })()`,
  "le mouton rentré reçoit une place et n'a plus peur": `(() => {
    playLevel(0); const s = game.sheep[0];
    s.pos.set(1050, 375); redraw();
    return s.isPenned && s.fear === 0 && game.penned === 1;
  })()`,
  "défaite au temps, défaite par les loups, victoire, rejouer": `(() => {
    playLevel(0); game.framesLeft = 1; redraw(); const time = game.state;
    playLevel(1); game.sheep.length = 5; redraw(); const eaten = game.state;
    playLevel(0); game.sheep.forEach((s) => s.pos.set(1050, 375)); redraw(); const won = game.state;
    playLevel(0);
    return time === "lost" && eaten === "lost" && won === "won" && game.penned === 0 && game.state === "playing";
  })()`,
  "touche D et case restent synchronisées": `(() => {
    const press = () => { window.dispatchEvent(new KeyboardEvent("keydown", { key: "d" }));
      window.dispatchEvent(new KeyboardEvent("keyup", { key: "d" })); };
    press(); const on = Vehicle.debug && panel.debugBox.checked(); redraw();
    panel.debugBox.elt.querySelector("input").click();
    const off = !Vehicle.debug && !panel.debugBox.checked();
    return on && off;
  })()`,
  "les curseurs agissent tout de suite": `(() => {
    playLevel(0);
    const move = (key, value) => { const s = panel.rows.get(key).slider; s.value(value); s.elt.dispatchEvent(new Event("input")); };
    move("wolfCount", 4); move("fearRadius", 200); redraw();
    const ok = game.wolves.length === 4 && game.shepherd.fearRadius === 200;
    panel.reset();
    return ok && settings.fearRadius === 125;
  })()`,
  // En dernier : ce test long supprime le dessin.
  "aucun mouton libre ne traverse les clôtures (10 parties de 60 s)": `(() => {
    for (const type of [Pen, Sheep, Shepherd, MouseTarget, Scenery]) type.prototype.show = () => {};
    let leaks = 0;
    for (let g = 0; g < 10; g++) {
      playLevel(0);
      for (let i = 0; i < 3600 && game.isPlaying; i++) {
        game.target.aimAt(500 + 400 * Math.sin(i / 70), 375 + 300 * Math.sin(i / 41)); redraw();
        const behind = game.freeSheep().filter((s) => s.pos.x > 970 && (s.pos.y < 265 || s.pos.y > 485));
        leaks += behind.length;
      }
    }
    return leaks === 0;
  })()`
};

async function main() {
  const page = await openPage("berger/");
  await page.evaluate("noLoop(); 1");
  let failures = 0;
  for (const [name, code] of Object.entries(tests)) {
    const passed = await page.evaluate(code);
    if (!passed) failures++;
    console.log(passed ? "OK    " : "ÉCHEC ", name);
  }
  console.log("Erreurs de console :", page.errors);
  await page.close();
  process.exit(failures);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
