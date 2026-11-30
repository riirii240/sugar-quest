/**
 * Un circuit fermé (TP 9b) : ligne centrale régulière, murs, index spatial et projection d'une position.
 * C'est une structure de données et un décor fixe, dessiné une seule fois hors écran.
 */
class Track {
  constructor({ name, points }) {
    this.name = name;
    const curve = this.smoothPoints(this.interpolatePoints(points, TRACK.interpolation), TRACK.smoothing);
    this.centers = this.resamplePoints(curve, TRACK.spacing);
    this.count = this.centers.length;
    this.buildWalls();
    this.buildSpatialIndex();
    this.startHeading = this.headingAt(0);
    this.layer = null;
  }

  // Longueur d'un tour, en pixels
  get length() {
    return this.count * this.spacing;
  }

  // =========================================================================
  // Construction : méthodes reprises du TP 9b
  // =========================================================================

  // Courbe de Catmull-Rom fermée passant par tous les points.
  interpolatePoints(points, resolution) {
    const n = points.length;
    const curve = [];
    for (let i = 0; i < n; i++) {
      const [p0, p1, p2, p3] = [-1, 0, 1, 2].map((offset) => points[(i + offset + n) % n]);
      for (let step = 0; step < resolution; step++) {
        const t = step / resolution;
        curve.push([0, 1].map((axis) => 0.5 * (2 * p1[axis] + (p2[axis] - p0[axis]) * t +
          (2 * p0[axis] - 5 * p1[axis] + 4 * p2[axis] - p3[axis]) * t * t +
          (3 * p1[axis] - p0[axis] - 3 * p2[axis] + p3[axis]) * t * t * t)));
      }
    }
    return curve;
  }

  // Lissage laplacien : chaque point se rapproche du milieu de ses voisins.
  smoothPoints(points, passes) {
    let current = points;
    for (let pass = 0; pass < passes; pass++) {
      const n = current.length;
      current = current.map(([x, y], i) => {
        const before = current[(i - 1 + n) % n];
        const after = current[(i + 1) % n];
        return [(x + (before[0] + after[0]) / 2) / 2, (y + (before[1] + after[1]) / 2) / 2];
      });
    }
    return current;
  }

  // Points à distance régulière, avec un nombre entier d'intervalles sur la boucle.
  resamplePoints(points, spacing) {
    const n = points.length;
    const lengths = points.map((p, i) => Math.hypot(points[(i + 1) % n][0] - p[0], points[(i + 1) % n][1] - p[1]));
    const total = lengths.reduce((sum, length) => sum + length, 0);
    const count = Math.round(total / spacing);
    this.spacing = total / count;
    const result = [];
    let segment = 0;
    let walked = 0;
    for (let i = 0; i < count; i++) {
      while (walked + lengths[segment] < i * this.spacing) walked += lengths[segment++];
      const t = (i * this.spacing - walked) / lengths[segment];
      const a = points[segment];
      const b = points[(segment + 1) % n];
      result.push(createVector(lerp(a[0], b[0], t), lerp(a[1], b[1], t)));
    }
    return result;
  }

  buildWalls() {
    const half = TRACK.width / 2;
    this.edges = [-half, half].map((offset) => this.centers.map((center, i) =>
      p5.Vector.fromAngle(this.headingAt(i) + HALF_PI, offset).add(center)));
    this.walls = [];
    for (const edge of this.edges) {
      edge.forEach((a, i) => {
        const b = edge[(i + 1) % this.count];
        this.walls.push(new Boundary(a.x, a.y, b.x, b.y));
      });
    }
  }

  // Chaque case connaît les murs à portée de capteur : un rayon n'en teste que quelques-uns.
  buildSpatialIndex() {
    this.cellSize = 50;
    this.cols = Math.ceil(WORLD_WIDTH / this.cellSize);
    this.rows = Math.ceil(WORLD_HEIGHT / this.cellSize);
    const reach = SENSORS.range + this.cellSize * 0.75;
    this.cells = Array.from({ length: this.cols * this.rows }, (_, index) => {
      const x = (index % this.cols + 0.5) * this.cellSize;
      const y = (Math.floor(index / this.cols) + 0.5) * this.cellSize;
      return this.walls.filter((wall) => wall.distanceTo({ x, y }) < reach);
    });
  }

  // =========================================================================
  // Questions posées par les voitures
  // =========================================================================

  // Murs à portée d'une position. Le tableau est partagé : ne pas le modifier.
  wallsNear({ x, y }) {
    const column = constrain(Math.floor(x / this.cellSize), 0, this.cols - 1);
    const row = constrain(Math.floor(y / this.cellSize), 0, this.rows - 1);
    return this.cells[row * this.cols + column];
  }

  touchesWall(position, radius) {
    return this.wallsNear(position).some((wall) => wall.distanceTo(position) < radius);
  }

  headingAt(index) {
    const before = this.centers[(index - 1 + this.count) % this.count];
    const after = this.centers[(index + 1) % this.count];
    return Math.atan2(after.y - before.y, after.x - before.x);
  }

  /**
   * Projette une position sur la ligne centrale, près du point connu (comme le suivi de chemin du cours).
   * Retourne l'indice du point et l'avance en pixels depuis ce point.
   */
  project(position, knownIndex) {
    let index = knownIndex;
    let bestSq = Infinity;
    for (let offset = -TRACK.searchBehind; offset <= TRACK.searchAhead; offset++) {
      const candidate = (knownIndex + offset + this.count) % this.count;
      const dx = position.x - this.centers[candidate].x;
      const dy = position.y - this.centers[candidate].y;
      if (dx * dx + dy * dy < bestSq) {
        bestSq = dx * dx + dy * dy;
        index = candidate;
      }
    }
    const heading = this.headingAt(index);
    const center = this.centers[index];
    const along = (position.x - center.x) * Math.cos(heading) + (position.y - center.y) * Math.sin(heading);
    return { index, along: constrain(along, -this.spacing, this.spacing) };
  }

  // Place sur la grille de départ : deux files derrière la ligne.
  gridSlot(rank) {
    const back = Math.round((rank + 1) * RACE.rowGap / this.spacing);
    const index = (this.count - back) % this.count;
    const heading = this.headingAt(index);
    const side = rank % 2 === 0 ? -RACE.laneOffset : RACE.laneOffset;
    const position = p5.Vector.fromAngle(heading + HALF_PI, side).add(this.centers[index]);
    return { x: position.x, y: position.y, heading, index };
  }

  // =========================================================================
  // Dessin
  // =========================================================================
  show() {
    if (!this.layer) this.draw();
    image(this.layer, 0, 0, width, height);
    if (Vehicle.debug) this.showCenters();
  }

  draw() {
    this.layer = createGraphics(WORLD_WIDTH, WORLD_HEIGHT);
    const layer = this.layer;
    layer.background("#d5efc9");
    layer.noStroke();
    layer.fill("#c8e6bb");
    const stripe = 75;
    for (let x = 0; x < WORLD_WIDTH; x += stripe * 2) layer.rect(x, 0, stripe, WORLD_HEIGHT);
    layer.strokeJoin(ROUND);
    this.drawLoop(this.centers, "#fff7fb", TRACK.width + 16);
    this.drawLoop(this.centers, "#8f7f9d", TRACK.width);
    this.drawKerbs();
    this.drawStartLine();
  }

  drawLoop(points, couleur, weight) {
    this.layer.noFill();
    this.layer.stroke(couleur);
    this.layer.strokeWeight(weight);
    this.layer.beginShape();
    for (const point of points) this.layer.vertex(point.x, point.y);
    this.layer.endShape(CLOSE);
  }

  // Vibreurs roses et blancs dans les virages
  drawKerbs() {
    this.layer.strokeWeight(6);
    for (let i = 0; i < this.count; i++) {
      const turn = this.headingAt((i + 2) % this.count) - this.headingAt((i - 2 + this.count) % this.count);
      if (Math.abs(Math.sin(turn)) < TRACK.kerbAngle) continue;
      this.layer.stroke(i % 2 === 0 ? "#ff8fb3" : "#ffffff");
      for (const edge of this.edges) {
        const next = edge[(i + 1) % this.count];
        this.layer.line(edge[i].x, edge[i].y, next.x, next.y);
      }
    }
  }

  drawStartLine() {
    const squares = 8;
    const size = TRACK.width / squares;
    this.layer.push();
    this.layer.translate(this.centers[0].x, this.centers[0].y);
    this.layer.rotate(this.startHeading);
    this.layer.noStroke();
    for (let column = 0; column < 2; column++) {
      for (let row = 0; row < squares; row++) {
        this.layer.fill((row + column) % 2 === 0 ? "#ffffff" : "#4a3a5c");
        this.layer.rect((column - 1) * size, row * size - TRACK.width / 2, size, size);
      }
    }
    this.layer.pop();
  }

  showCenters() {
    push();
    stroke(255, 255, 255, 150);
    strokeWeight(3);
    for (const center of this.centers) point(center.x, center.y);
    pop();
  }

  // Libère le canvas caché.
  dispose() {
    if (this.layer) this.layer.remove();
  }
}
