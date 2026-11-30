// Vérifie dans Chrome les points « Validation » de SPECIFICATION.md. Usage : node serpent/outils/testRegles.js
const { openPage } = require("./chrome.js");

// Place le serpent en ligne droite et retire tout ce qui peut gêner un test.
const SETUP = `
  window.prepare = (level = 0, rings = 0) => {
    playLevel(level); setControls("mouse");
    settings.enemyCount = 0; redraw();
    game.obstacles = []; game.food = []; game.level = { ...game.level, food: 0, goal: 1000 };
    game.graceLeft = 0;
    while (game.snake.length < rings) game.snake.grow();
  };
  window.run = (frames, action = () => {}) => { for (let i = 0; i < frames; i++) { action(i); redraw(); } };
  1`;

// Chaque test est exécuté dans la page et doit retourner vrai.
const tests = {
  "chaque comportement retourne un vecteur et ne modifie pas le mouvement": `(() => {
    playLevel(2);
    const { head, rings } = game.snake, bug = game.enemies[0], hog = game.enemies[1], food = game.food[0];
    head.vel.set(2, 1); rings[0].vel.set(1, 0);
    const calls = [() => head.seek(food), () => head.flee(bug), () => head.arrive(food), () => rings[1].arrive(rings[0], 40, 16),
      () => head.brake(), () => bug.pursue(head), () => head.evade(bug), () => bug.wander(), () => hog.follow(hog.path),
      () => head.follow(hog.path), () => head.avoid(game.obstacles), () => head.boundaries(0, 0, 10, 10, 5),
      () => rings[0].separate(rings), () => head.arriveTurning(createVector(0, 0))];
    const state = () => JSON.stringify([head, bug, hog, rings[0], rings[1]].map((v) => [v.pos.x, v.pos.y, v.vel.x, v.vel.y, v.acc.x, v.acc.y]));
    const before = state();
    return calls.every((call) => call() instanceof p5.Vector) && state() === before;
  })()`,
  "la tête s'arrête sur la souris": `(() => {
    prepare(); game.target.aimAt(700, 250); run(400);
    return game.snake.head.pos.dist(createVector(700, 250)) < 4 && game.snake.head.vel.mag() < 0.15;
  })()`,
  "à l'arrêt, chaque anneau est à la distance d du précédent (d = 12, 16 et 30)": `[12, 16, 30].every((gap) => {
    prepare(0, 12); settings.ringGap = gap; game.target.aimAt(800, 375); run(600);
    const ok = game.snake.rings.every((ring) => Math.abs(ring.pos.dist(ring.previous.pos) - gap) < gap * 0.25);
    settings.ringGap = 16;
    return ok;
  })`,
  "tailles dégressives de la tête à la queue": `(() => {
    prepare(0, 20); const sizes = [game.snake.head, ...game.snake.rings].map((v) => v.r);
    return sizes.every((r, i) => i === 0 || r < sizes[i - 1]);
  })()`,
  "arrive avec d : trop près, la force fait reculer": `(() => {
    const v = new Vehicle(100, 100); return v.arrive(createVector(105, 100), 60, 20).x < 0 && v.arrive(createVector(150, 100), 60, 20).x > 0;
  })()`,
  "le bonbon fuit dans le rayon réglable, pas au-delà": `(() => {
    prepare(); const { head } = game.snake; const food = new Food(head.pos.x + 100, head.pos.y);
    settings.fleeRadius = 60; food.applyBehaviors(game); const calm = !food.isScared;
    settings.fleeRadius = 150; food.acc.set(0, 0); food.applyBehaviors(game);
    settings.fleeRadius = 110;
    return calm && food.isScared && food.acc.x > 0;
  })()`,
  "manger un bonbon ajoute un anneau, et un autre bonbon apparaît": `(() => {
    prepare(); game.level.food = 3; redraw(); const before = game.snake.length;
    game.food[0].pos.set(game.snake.head.pos); redraw();
    return game.snake.length === before + 1 && game.food.length === 3 && game.eaten === 1;
  })()`,
  "coccinelle : se promène, poursuit la tête si elle la voit, puis se repose": `(() => {
    prepare(); const { head } = game.snake; game.target.aimAt(head.pos.x, head.pos.y); run(120); const bug = new Ladybug(head.pos.x + 160, head.pos.y); settings.enemyCount = 1; game.enemies = [bug];
    game.graceLeft = 1e6; redraw(); const first = bug.state;
    bug.stateLeft = 0; redraw(); const seen = bug.isChasing; const far = bug.pos.dist(head.pos);
    for (let i = 0; i < 20; i++) redraw(); const closer = bug.pos.dist(head.pos) < far;
    bug.stateLeft = 0; redraw();
    return first === "wander" && seen && closer && !bug.isChasing && bug.stateLeft > 0;
  })()`,
  "hérisson : fait le tour de son chemin sans s'en écarter (3 niveaux)": `[0, 1, 2].every((level) => {
    playLevel(level); settings.enemyCount = game.level.enemies; const obstacles = game.obstacles; const enemies = game.enemies;
    const hogs = enemies.filter((e) => e instanceof Hedgehog);
    const seen = hogs.map(() => new Set()); let worst = 0;
    for (let i = 0; i < 1500; i++) hogs.forEach((hog, h) => {
      hog.applyBehaviors({ obstacles, enemies: [] }); hog.update(); hog.edges();
      hog.path.points.forEach((p, k) => { if (hog.pos.dist(p) < 60) seen[h].add(k); });
      worst = Math.max(worst, Math.min(...hog.path.points.map((a, k) => hog.pos.dist(hog.closestPointOnSegment(a, hog.path.points[(k + 1) % hog.path.points.length])))));
    });
    return hogs.length === [1, 1, 3][level] && seen.every((s) => s.size === 4) && worst < 60;
  })`,
  "le hérisson coupe le serpent à l'anneau touché, puis se repose": `(() => {
    prepare(0, 12); game.target.aimAt(700, 375); run(120);
    const ring = game.snake.rings[6]; const hog = new Hedgehog(new PatrolPath([[0, 0], [1, 1]]));
    hog.pos.set(ring.pos.x, ring.pos.y + 14); game.enemies = [hog]; settings.enemyCount = 1; game.cut();
    return game.snake.length < 12 && game.snake.length >= 5 && game.snake.length <= 6 && hog.restLeft > 0 && !hog.pricks(game.snake.rings[0]);
  })()`,
  "obstacles : la tête et les ennemis les contournent": `(() => {
    prepare(0); game.obstacles = [new Obstacle(500, 375, 40, "rocher")];
    game.snake.head.pos.set(260, 378); let closest = Infinity;
    game.target.aimAt(900, 375); run(400, () => { closest = Math.min(closest, game.snake.head.pos.dist(game.obstacles[0].pos)); });
    const passed = game.snake.head.pos.x > 850;
    const hog = new Hedgehog(new PatrolPath([[300, 335], [700, 335], [700, 700], [300, 700]])); let hogClosest = Infinity; let maxX = 0;
    for (let i = 0; i < 500; i++) { hog.applyBehaviors({ obstacles: game.obstacles, enemies: [] }); hog.update();
      hogClosest = Math.min(hogClosest, hog.pos.dist(game.obstacles[0].pos)); maxX = Math.max(maxX, hog.pos.x); }
    return passed && closest > 40 && hogClosest > 40 && maxX > 650;
  })()`,
  "F : les anneaux arrivent sur les places du V, et mangent ; F de nouveau : la file se reforme": `(() => {
    prepare(0, 14); game.target.aimAt(800, 375); run(150);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "f", code: "KeyF", keyCode: 70 }));
    window.dispatchEvent(new KeyboardEvent("keyup", { key: "f", code: "KeyF", keyCode: 70 }));
    run(250);
    const inV = game.snake.isV && game.snake.rings.every((ring) => ring.pos.dist(ring.slot) < 14);
    const last = game.snake.rings[13]; game.food.push(new Food(last.pos.x, last.pos.y)); redraw();
    const ate = game.snake.length === 15;
    game.snake.toggleV(); run(300);
    const line = game.snake.rings.every((ring) => ring.slot === null && ring.pos.dist(ring.previous.pos) < 30);
    return inV && ate && line && game.state === "playing";
  })()`,
  "mort : la tête touche un ennemi": `(() => {
    prepare(); const bug = new Ladybug(0, 0); bug.pos.set(game.snake.head.pos); game.enemies = [bug]; settings.enemyCount = 1; redraw();
    return game.state === "lost" && game.reason.includes("coccinelle");
  })()`,
  "mort : la queue au-delà de l'anneau 8, pas avant": `(() => {
    prepare(0, 14); game.snake.rings[7].pos.set(game.snake.head.pos); game.checkEnd(); const eighth = game.state;
    game.snake.rings[7].pos.set(0, 0); game.snake.rings[8].pos.set(game.snake.head.pos); game.checkEnd();
    return eighth === "playing" && game.state === "lost" && game.reason.includes("queue");
  })()`,
  "objectifs 15, 25 et 40 ; victoire ; rejouer remet à zéro": `(() => {
    const won = LEVELS.map((level, i) => { playLevel(i); settings.enemyCount = 0; game.food = [];
      while (game.snake.length < level.goal - 1) game.snake.grow(); redraw(); const before = game.state;
      game.snake.grow(); redraw(); return before === "playing" && game.state === "won"; });
    playLevel(0);
    const more = (key) => LEVELS[0][key].length < LEVELS[1][key].length && LEVELS[1][key].length < LEVELS[2][key].length;
    return won.every(Boolean) && LEVELS.map((l) => l.goal).join() === "15,25,40" && more("obstacles") && more("roster") &&
      game.snake.length === LEVELS[0].startRings && game.eaten === 0;
  })()`,
  "curseurs : effet immédiat, et valeurs par défaut": `(() => {
    playLevel(0); const move = (key, value) => { const s = panel.rows.get(key).slider; s.value(value); s.elt.dispatchEvent(new Event("input")); };
    move("enemyCount", 7); move("headSpeed", 7); move("headForce", 0.6); move("ringSpeed", 12); move("ringForce", 2); move("fleeRadius", 200); redraw();
    const { head, rings } = game.snake;
    const ok = game.enemies.length === 7 && head.maxSpeed === 7 && head.maxForce === 0.6 && rings[0].maxSpeed === 12 && rings[0].maxForce === 2 && game.food[0].fleeRadius === 200;
    panel.reset(); redraw();
    return ok && settings.headSpeed === 4.6 && head.maxSpeed === 4.6;
  })()`,
  "touche D et case restent synchronisées": `(() => {
    playLevel(0); setControls("mouse");
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "d", code: "KeyD", keyCode: 68 }));
    window.dispatchEvent(new KeyboardEvent("keyup", { key: "d", code: "KeyD", keyCode: 68 }));
    const on = Vehicle.debug && panel.debugBox.checked(); run(30); game.snake.toggleV(); run(30);
    panel.debugBox.elt.querySelector("input").click();
    return on && !Vehicle.debug && !panel.debugBox.checked();
  })()`
};

async function main() {
  const page = await openPage("serpent/");
  await page.evaluate("noLoop(); 1");
  await page.evaluate(SETUP);
  let failures = 0;
  for (const [name, code] of Object.entries(tests)) {
    const passed = await page.evaluate(code);
    if (!passed) failures++;
    console.log(passed ? "OK    " : "ÉCHEC ", name);
  }
  console.log(`${Object.keys(tests).length - failures} tests sur ${Object.keys(tests).length}. Erreurs de console :`, page.errors);
  await page.close();
  process.exitCode = failures + page.errors.length;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
