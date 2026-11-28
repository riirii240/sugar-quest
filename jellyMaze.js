class JellyMaze {
  static rows = [
    "###############", "#.....#.......#", "#.###.#.###.#.#", "#...#...#...#.#",
    "###.#####.###.#", "#...#.....#...#", "#.#.#.###.#.#.#", "#.#...#...#.#.#",
    "#.#####.###.#.#", "#.......#.....#", "###############"
  ];

  constructor() { this.resize(); }

  resize() {
    this.layer?.remove();
    this.w = arenaWidth() / 15;
    this.h = (arenaHeight() * .88) / 11;
    this.top = arenaHeight() * .12;
    const pg = this.layer = createGraphics(arenaWidth(), arenaHeight());
    pg.pixelDensity(pixelDensity() * .65);
    pg.noStroke();
    const palette = SugarStyle.themes.city;
    for (let y = 0; y < 11; y++) for (let x = 0; x < 15; x++) {
      const pos = this.center({ x, y });
      const wall = JellyMaze.rows[y][x] === "#";
      pg.fill(wall ? palette[1 + (x + y) % 3] : palette[0]);
      pg.rectMode(CENTER);
      pg.rect(pos.x, pos.y, this.w + 1, this.h + 1, wall ? 5 : 0);
      if (wall) {
        pg.fill("#a4587844");
        pg.rect(pos.x,pos.y + this.h * .18,this.w * .89,this.h * .57,10);
        pg.fill("#fff4d799");
        pg.rect(pos.x,pos.y - this.h*.23,this.w*.74,this.h*.16,9);
        for (const side of [-1,1]) {
          const windowX = pos.x + side * this.w * .23;
          pg.fill("#fff2cb"); pg.rect(windowX,pos.y + this.h * .05,this.w*.19,this.h*.23,8);
          pg.fill("#e7b5aa"); pg.rect(windowX,pos.y + this.h * .05,this.w*.014,this.h*.20);
        }
        pg.fill("#875477"); pg.rect(pos.x,pos.y + this.h * .30,this.w*.14,this.h*.30,7);
        if ((x + 2 * y) % 5 === 0) {
          pg.fill("#fff1c7");
          pg.rect(pos.x, pos.y + this.h * .1, 11, 10, 3);
        } else if ((x + y) % 4 === 0) {
          pg.fill("#9b697c");
          pg.rect(pos.x, pos.y + this.h * .16, 5, 14, 3);
          pg.fill("#8cd6ab");
          pg.circle(pos.x, pos.y - 2, min(this.w, this.h) * .46);
        }
      } else {
        pg.fill("#dca66b40");
        pg.rect(pos.x,pos.y,this.w*.95,this.h*.94,12);
        pg.fill("#fff6d145");
        for (let i = 0; i < 6; i++) pg.ellipse(pos.x + ((i*37)%57 - 28)*this.w/63,
          pos.y + ((i*23)%49 - 24)*this.h/55,8,4);
      }
    }
    this.mapLayer ??= createGraphics(144, 90);
    this.mapLayer.image(pg, 0, 0, 144, 90);
  }

  center(cell) { return createVector((cell.x + .5) * this.w, this.top + (cell.y + .5) * this.h); }
  cell(pos) { return { x: floor(pos.x / this.w), y: floor((pos.y - this.top) / this.h) }; }
  open(x, y) { return JellyMaze.rows[y]?.[x] === "."; }

  // BFS sur les quatre voisins. Seules les rues entrent dans la file.
  route(start, end) {
    const key = cell => cell.y * 15 + cell.x;
    const queue = [start];
    const parent = new Map([[key(start), null]]);
    for (let i = 0; i < queue.length; i++) {
      const cell = queue[i];
      if (key(cell) === key(end)) {
        const route = [];
        for (let step = cell; step; step = parent.get(key(step))) route.unshift(step);
        return route;
      }
      for (const [dx, dy] of [[1,0], [-1,0], [0,1], [0,-1]]) {
        const next = { x: cell.x + dx, y: cell.y + dy };
        if (!this.open(next.x, next.y) || parent.has(key(next))) continue;
        parent.set(key(next), cell);
        queue.push(next);
      }
    }
    return [start];
  }

  fits(x, y, r) {
    const a = this.cell({ x: x - r, y: y - r });
    const b = this.cell({ x: x + r, y: y + r });
    for (let cy = a.y; cy <= b.y; cy++) for (let cx = a.x; cx <= b.x; cx++) {
      if (!this.open(cx, cy)) return false;
    }
    return true;
  }

  steer(actor) {
    const radius = min(actor.r, this.w * .37, this.h * .37);
    if (!this.fits(actor.pos.x + actor.vel.x * (4 * Tuning.dt), actor.pos.y, radius)) actor.applyForce(createVector(-actor.vel.x * 7, 0),0);
    if (!this.fits(actor.pos.x, actor.pos.y + actor.vel.y * (4 * Tuning.dt), radius)) actor.applyForce(createVector(0, -actor.vel.y * 7),0);
  }

  integrate(actor) {
    const radius = min(actor.r, this.w * .37, this.h * .37);
    if (this.fits(actor.pos.x + actor.vel.x * Tuning.dt, actor.pos.y, radius)) actor.pos.x += actor.vel.x * Tuning.dt;
    else actor.vel.x = 0;
    if (this.fits(actor.pos.x, actor.pos.y + actor.vel.y * Tuning.dt, radius)) actor.pos.y += actor.vel.y * Tuning.dt;
    else actor.vel.y = 0;
  }

  show(camera) {
    if (!camera) { image(this.layer, 0, 0); return; }
    const { x, y } = camera;
    const left = max(0, x - 16);
    const top = max(0, y - 16);
    const w = min(width / camera.zoom + 32, arenaWidth() - left);
    const h = min(height / camera.zoom + 32, arenaHeight() - top);
    image(this.layer, left, top, w, h, left, top, w, h);
  }
}
