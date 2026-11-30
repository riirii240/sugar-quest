class Track {
  // layout : null = circuit procédural, sinon identifiant d'un circuit fixe de CIRCUITS.
  constructor(difficulty, roadWidth, layout = null) {
    this.width = WORLD.width;
    this.height = WORLD.height;
    this.layoutId = layout;
    this.layout = layout ? CIRCUITS[layout] : null;
    this.difficulty = this.layout ? 0 : difficulty; // pas d'aléa dans le lissage d'un circuit fixe
    this.roadWidth = this.layout ? Math.min(roadWidth, this.layout.maxWidth) : roadWidth;
    this.walls = [];
    this.checkpoints = [];
    this.generatePath();
    this.buildBoundaries();
  }

  generateFixedPath() {
    this.tiles = [];
    const smooth = this.smoothPoints(this.interpolatePoints(this.layout.points, 15), 0.5, this.layout.smooth);
    this.path = this.resamplePoints(smooth, 8);
  }

  generatePath() {
    if (this.layout) return this.generateFixedPath();
    // 1. Taille des cellules strictement liée à la largeur
    const cellSize = max(40, this.roadWidth * 1.5);
    const gridCols = max(4, floor(this.width / cellSize));
    const gridRows = max(4, floor(this.height / cellSize));

    let grid = [];
    for (let i = 0; i < gridCols; i++) grid[i] = new Array(gridRows).fill(false);

    let path = [];
    let start = [floor(gridCols / 2), floor(gridRows / 2)];

    // Budget de recherche étendu pour la complexité
    let attempts = 0;
    const maxAttempts = TRACK_CONFIG.maxAttempts;

    function findLoop(x, y, targetX, targetY, currentPath, minLen) {
      attempts++;
      if (attempts > maxAttempts) return false;

      if (currentPath.length >= minLen) {
        if (abs(x - targetX) + abs(y - targetY) === 1) return true;
      }
      if (currentPath.length >= gridCols * gridRows * 0.98) return false;

      let directions = [[0, 1], [0, -1], [1, 0], [-1, 0]].sort(() => random() - 0.5);
      for (let [dx, dy] of directions) {
        let nx = x + dx, ny = y + dy;
        if (nx >= 0 && nx < gridCols && ny >= 0 && ny < gridRows && !grid[nx][ny]) {
          grid[nx][ny] = true;
          currentPath.push([nx, ny]);
          if (findLoop(nx, ny, targetX, targetY, currentPath, minLen)) return true;
          currentPath.pop();
          grid[nx][ny] = false;
        }
      }
      return false;
    }

    grid[start[0]][start[1]] = true;
    path.push(start);

    // Longueur de chemin très réactive à la difficulté (v6 Pro)
    const gridCap = gridCols * gridRows;
    const targetLen = min(gridCap - 2, 10 + floor(this.difficulty * 2.5));

    let success = findLoop(start[0], start[1], start[0], start[1], path, targetLen);

    if (!success || path.length < 4) {
        // Fallback : Ovale dynamique sur la grille actuelle
        path = [[1, 1], [gridCols - 2, 1], [gridCols - 2, gridRows - 2], [1, gridRows - 2]];
    }

    // Conversion Grille -> Monde
    let worldPointsArray = [];
    let cellW = this.width / gridCols;
    let cellH = this.height / gridRows;

    this.tiles = [];
    for (let [gx, gy] of path) {
        this.tiles.push({
            x: (gx + 0.5) * cellW,
            y: (gy + 0.5) * cellH,
            w: cellW,
            h: cellH,
            gx: gx, gy: gy
        });
        worldPointsArray.push([(gx + 0.5) * cellW, (gy + 0.5) * cellH]);
    }

    // LISSAGE ADAPTATIF : Moins de lissage = angles plus complexes et "LEGO"
    let smoothPasses = max(3, 15 - floor(this.difficulty / 4));
    let smooth = this.interpolatePoints(worldPointsArray, 15);
    smooth = this.smoothPoints(smooth, 0.5, smoothPasses);
    this.path = this.resamplePoints(smooth, 8);
  }

  buildBoundaries() {
    // CALCUL DES MURS
    let centerPoints = this.path;
    const innerPoints = [], outerPoints = [];

    for (let i = 0; i < centerPoints.length; i++) {
        let p1 = centerPoints[(i - 15 + centerPoints.length) % centerPoints.length];
        let p2 = centerPoints[(i + 15) % centerPoints.length];
        let normal = createVector(-(p2[1] - p1[1]), p2[0] - p1[0]).normalize();

        let pCurr = centerPoints[i];
        let halfW = this.roadWidth / 2;

        innerPoints.push([pCurr[0] + normal.x * halfW, pCurr[1] + normal.y * halfW]);
        outerPoints.push([pCurr[0] - normal.x * halfW, pCurr[1] - normal.y * halfW]);
    }

    // NORMALISATION
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    [...innerPoints, ...outerPoints].forEach(p => {
        if (p[0] < minX) minX = p[0]; if (p[0] > maxX) maxX = p[0];
        if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1];
    });

    const margin = WORLD.margin;
    let trackW = (maxX - minX) || 1;
    let trackH = (maxY - minY) || 1;
    let scale = min(1, min((this.width - margin) / trackW, (this.height - margin) / trackH));
    let shiftX = (this.width - trackW * scale) / 2 - minX * scale;
    let shiftY = (this.height - trackH * scale) / 2 - minY * scale;

    const apply = (pts) => pts.forEach(p => { p[0] = p[0] * scale + shiftX; p[1] = p[1] * scale + shiftY; });
    apply(innerPoints); apply(outerPoints); apply(centerPoints);
    this.tiles.forEach(t => { t.x = t.x * scale + shiftX; t.y = t.y * scale + shiftY; t.w *= scale; t.h *= scale; });
    this.roadEdges = [innerPoints, outerPoints];
    this.roadShape = new Path2D();
    // Contour allégé pour le dessin (un point sur deux : même aspect, deux fois moins de géométrie à tracer
    // chaque image). roadShape, complet, sert à la carte des surfaces et à la mini-carte.
    this.renderShape = new Path2D();
    for (const edge of this.roadEdges) {
      this.roadShape.moveTo(...edge[0]);
      this.renderShape.moveTo(...edge[0]);
      for (let i = 1; i < edge.length; i++) this.roadShape.lineTo(...edge[i]);
      for (let i = 2; i < edge.length; i += 2) this.renderShape.lineTo(...edge[i]);
      this.roadShape.closePath();
      this.renderShape.closePath();
    }

    // CONSTRUCTION & CHECKPOINTS
    const cpStep = TRACK_CONFIG.checkpointStep;
    for (let i = 0; i < innerPoints.length; i++) {
        let pi1 = innerPoints[i], pi2 = innerPoints[(i + 1) % innerPoints.length];
        this.walls.push(new Boundary(pi1[0], pi1[1], pi2[0], pi2[1], "wall"));
        let po1 = outerPoints[i], po2 = outerPoints[(i + 1) % outerPoints.length];
        this.walls.push(new Boundary(po1[0], po1[1], po2[0], po2[1], "wall"));

        if (i % cpStep === 0) {
            this.checkpoints.push(new Boundary(innerPoints[i][0], innerPoints[i][1], outerPoints[i][0], outerPoints[i][1], "checkpoint"));
        }
    }

    let startIdx = floor(centerPoints.length * (this.layout?.start ?? 0.05));
    this.start = createVector(...centerPoints[startIdx]);
    const next = centerPoints[(startIdx + 10) % centerPoints.length];
    this.startAngle = Math.atan2(next[1] - this.start.y, next[0] - this.start.x);
    this.startCheckpointIndex = (Math.floor(startIdx / cpStep) + 1) % this.checkpoints.length;
    this.buildMarkings(centerPoints);
    this.buildSpatialIndex();
    this.buildSurfaceMap();
  }

  // Repères de course partagés par le rendu, les chronos et la grille : ligne d'arrivée, secteurs, vibreurs.
  buildMarkings(centerPoints) {
    const n = this.checkpoints.length;
    this.finishIndex = (this.startCheckpointIndex + n - 1) % n;
    // Rang (nombre de checkpoints validés depuis le départ) auquel se termine chaque secteur.
    this.sectorEnds = [Math.floor(n / 3), Math.floor(2 * n / 3), n];
    this.sectorLines = [
      { label: "S2", color: "#2d7dff", index: (this.startCheckpointIndex + this.sectorEnds[0] - 1) % n },
      { label: "S3", color: "#ffd400", index: (this.startCheckpointIndex + this.sectorEnds[1] - 1) % n }
    ];
    this.kerbPaths = { red: new Path2D(), white: new Path2D() };
    const count = centerPoints.length;
    const span = 6;
    for (let i = 0; i < count; i++) {
      const before = centerPoints[(i - span + count) % count];
      const here = centerPoints[i];
      const after = centerPoints[(i + span) % count];
      const v1 = [here[0] - before[0], here[1] - before[1]];
      const v2 = [after[0] - here[0], after[1] - here[1]];
      const turn = Math.atan2(v1[0] * v2[1] - v1[1] * v2[0], v1[0] * v2[0] + v1[1] * v2[1]);
      if (Math.abs(turn) < TRACK_CONFIG.kerbAngle) continue;
      // Virage à droite à l'écran (turn > 0) : l'intérieur est le bord 0, sinon le bord 1.
      const edge = this.roadEdges[turn > 0 ? 0 : 1];
      const path = Math.floor(i / 2) % 2 === 0 ? this.kerbPaths.red : this.kerbPaths.white;
      path.moveTo(...edge[i]);
      path.lineTo(...edge[(i + 1) % count]);
    }
  }

  checkpointCenter(index) {
    const { a, b } = this.checkpoints[index];
    return createVector((a.x + b.x) / 2, (a.y + b.y) / 2);
  }

  // Cap de la piste au checkpoint donné (de son prédécesseur vers son successeur).
  checkpointAngle(index) {
    const n = this.checkpoints.length;
    return p5.Vector.sub(this.checkpointCenter((index + 1) % n), this.checkpointCenter((index + n - 1) % n)).heading();
  }

  // Index spatial : le monde est découpé en cases un peu plus grandes que la portée des capteurs.
  // Pour chaque case on garde les murs de la case et de ses 8 voisines : un rayon ou un test de collision
  // ne compare ainsi la voiture qu'à ~10 % des murs au lieu de tous.
  buildSpatialIndex() {
    const size = CAR_CONFIG.sight + 10;
    this.cellSize = size;
    this.cols = Math.ceil(this.width / size);
    this.rows = Math.ceil(this.height / size);
    const cells = Array.from({ length: this.cols * this.rows }, () => new Set());
    for (const wall of this.walls) {
      const first = this.cellCoordinates(Math.min(wall.a.x, wall.b.x), Math.min(wall.a.y, wall.b.y));
      const last = this.cellCoordinates(Math.max(wall.a.x, wall.b.x), Math.max(wall.a.y, wall.b.y));
      for (let cy = first.y; cy <= last.y; cy++) {
        for (let cx = first.x; cx <= last.x; cx++) cells[cy * this.cols + cx].add(wall);
      }
    }
    this.neighbourhoods = cells.map((_, index) => {
      const cx = index % this.cols;
      const cy = Math.floor(index / this.cols);
      const near = new Set();
      for (let y = Math.max(0, cy - 1); y <= Math.min(this.rows - 1, cy + 1); y++) {
        for (let x = Math.max(0, cx - 1); x <= Math.min(this.cols - 1, cx + 1); x++) {
          for (const wall of cells[y * this.cols + x]) near.add(wall);
        }
      }
      return [...near];
    });
  }

  cellCoordinates(x, y) {
    return {
      x: Math.min(this.cols - 1, Math.max(0, Math.floor(x / this.cellSize))),
      y: Math.min(this.rows - 1, Math.max(0, Math.floor(y / this.cellSize)))
    };
  }

  // Murs proches d'une position (portée garantie : CAR_CONFIG.sight). Le tableau retourné est partagé : ne pas le modifier.
  wallsNear({ x, y }) {
    const cx = Math.min(this.cols - 1, Math.max(0, Math.floor(x / this.cellSize)));
    const cy = Math.min(this.rows - 1, Math.max(0, Math.floor(y / this.cellSize)));
    return this.neighbourhoods[cy * this.cols + cx];
  }

  // Carte des surfaces : le circuit est dessiné une fois dans un petit canvas (asphalte, gravier autour des bords),
  // puis surfaceAt() devient une simple lecture de tableau.
  buildSurfaceMap() {
    const resolution = TRACK_CONFIG.surfaceResolution;
    this.surfaceCols = Math.ceil(this.width * resolution);
    this.surfaceRows = Math.ceil(this.height * resolution);
    const canvas = document.createElement("canvas");
    canvas.width = this.surfaceCols;
    canvas.height = this.surfaceRows;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.scale(resolution, resolution);
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#ff0000";
    ctx.lineWidth = 2 * ARCADE.gravelWidth;
    ctx.stroke(this.roadShape);
    ctx.fillStyle = "#0000ff";
    ctx.fill(this.roadShape, "evenodd");
    const pixels = ctx.getImageData(0, 0, this.surfaceCols, this.surfaceRows).data;
    this.surfaceMap = new Uint8Array(this.surfaceCols * this.surfaceRows);
    for (let i = 0; i < this.surfaceMap.length; i++) {
      this.surfaceMap[i] = pixels[4 * i + 2] > 127 ? 2 : pixels[4 * i] > 127 ? 1 : 0;
    }
  }

  hitsBoundary(position, radius) {
    if (position.x < 0 || position.x > this.width || position.y < 0 || position.y > this.height) return true;
    const walls = this.wallsNear(position);
    for (let i = 0; i < walls.length; i++) {
      if (distPointToSegment(position, walls[i].a, walls[i].b) < radius) return true;
    }
    return false;
  }

  // "asphalt", "gravel" ou "grass" à une position du monde.
  surfaceAt({ x, y }) {
    const column = Math.floor(x * TRACK_CONFIG.surfaceResolution);
    const row = Math.floor(y * TRACK_CONFIG.surfaceResolution);
    if (column < 0 || row < 0 || column >= this.surfaceCols || row >= this.surfaceRows) return "grass";
    return SURFACE_NAMES[this.surfaceMap[row * this.surfaceCols + column]];
  }

  // Rendu Grand Prix : voir TrackRenderer (le décor est dessiné une seule fois puis recopié à chaque image).
  showDrivingSurface() {
    if (!this.renderer) this.renderer = new TrackRenderer(this);
    this.renderer.show();
  }

  // Trace de pneu entre deux points du monde.
  addSkid(x1, y1, x2, y2) {
    if (this.renderer) this.renderer.addSkid(x1, y1, x2, y2);
  }

  // Emplacement de grille : deux colonnes, derrière la ligne d'arrivée (dernier checkpoint de la boucle).
  // On recule le long de la ligne centrale des checkpoints pour rester sur la piste dans les courbes ;
  // le vecteur renvoyé porte aussi le cap local (propriété angle).
  gridSlot(index) {
    const cps = this.checkpoints;
    const n = cps.length;
    let i = this.finishIndex;
    let from = this.checkpointCenter(i);
    let remaining = RACE.gridFirstRow + RACE.gridRowGap * Math.floor(index / 2) + (index % 2) * 8;
    let tangent = p5.Vector.fromAngle(this.startAngle);
    for (let guard = 0; guard < n; guard++) {
      const to = this.checkpointCenter((i + n - 1) % n);
      const length = from.dist(to);
      tangent = p5.Vector.sub(from, to).normalize();
      if (remaining <= length) {
        from = p5.Vector.lerp(from, to, remaining / length);
        break;
      }
      remaining -= length;
      from = to;
      i = (i + n - 1) % n;
    }
    const half = cps[i].a.dist(cps[i].b) / 4;
    const side = index % 2 === 0 ? -1 : 1;
    const normal = tangent.heading() + HALF_PI;
    // Dans une courbe serrée, on rapproche la voiture de l'axe tant qu'elle toucherait un mur.
    let slot = from;
    for (const share of [1, 0.6, 0.3, 0]) {
      slot = p5.Vector.add(from, p5.Vector.fromAngle(normal, side * share * Math.min(RACE.gridMaxLane, half)));
      if (!this.hitsBoundary(slot, RACE.gridWallMargin)) break;
    }
    slot.angle = tangent.heading();
    return slot;
  }

  show() {
    for (const wall of this.walls) wall.show();
    if (!Vehicle.debug) return;
    push();
    textAlign(CENTER, CENTER);
    for (const [index, checkpoint] of this.checkpoints.entries()) {
      checkpoint.show();
      fill(255, 100);
      noStroke();
      textSize(10);
      text(index, (checkpoint.a.x + checkpoint.b.x) / 2, (checkpoint.a.y + checkpoint.b.y) / 2);
    }
    pop();
  }

  showTiles() {
    push();
    rectMode(CENTER);
    noFill();
    stroke(255, 255, 255, 20); // Gris très léger
    strokeWeight(1);
    for (let t of this.tiles) {
      // Dessin de la "carte"
      rect(t.x, t.y, t.w, t.h, 4);

      // Petite indication de type (optionnel)
      fill(255, 255, 255, 5);
      rect(t.x, t.y, t.w * 0.9, t.h * 0.9, 2);
  }
  pop();
  }

  interpolatePoints(points, resolution = 10) {
    let newPoints = [];
    const n = points.length;

    for (let i = 0; i < n; i++) {
      // On interpole entre p1 et p2
      let p0 = points[(i - 1 + n) % n];
      let p1 = points[i];
      let p2 = points[(i + 1) % n];
      let p3 = points[(i + 2) % n];

      for (let t = 0; t < 1; t += 1 / resolution) {
        let t2 = t * t;
        let t3 = t2 * t;

        let x = 0.5 * (
          (2 * p1[0]) +
          (-p0[0] + p2[0]) * t +
          (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
          (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3
        );
        let y = 0.5 * (
          (2 * p1[1]) +
          (-p0[1] + p2[1]) * t +
          (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
          (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3
        );
        newPoints.push([x, y]);
      }
  }
  return newPoints;
  }

  // Ré-échantillonnage pour une densité de points parfaitement uniforme et un bouclage parfait
  resamplePoints(points, spacing = 8) {
    let resampled = [];
    let totalDist = 0;
    const n = points.length;

    let segmentDistances = [];
    for (let i = 0; i < n; i++) {
      let d = dist(points[i][0], points[i][1], points[(i + 1) % n][0], points[(i + 1) % n][1]);
      segmentDistances.push(d);
      totalDist += d;
  }

  // On veut un nombre entier de segments pour boucler parfaitement
  let numSegments = Math.round(totalDist / spacing);
  let actualSpacing = totalDist / numSegments;

  let accumulatedDist = 0;
  let currentSegment = 0;

  for (let i = 0; i < numSegments; i++) {
      let targetDist = i * actualSpacing;

      while (accumulatedDist + segmentDistances[currentSegment] < targetDist && currentSegment < n - 1) {
          accumulatedDist += segmentDistances[currentSegment];
          currentSegment++;
      }

      let t = (targetDist - accumulatedDist) / segmentDistances[currentSegment];
      let p1 = points[currentSegment];
      let p2 = points[(currentSegment + 1) % n];

      resampled.push([
          lerp(p1[0], p2[0], t),
          lerp(p1[1], p2[1], t)
      ]);
  }

  return resampled;
  }

  // Lissage Laplacien Multi-Passes (Amélioré)
  smoothPoints(points, factor = 0.5, iterations = 10) {
    let current = JSON.parse(JSON.stringify(points));
    let jaggedness = map(this.difficulty, 0, 50, 0, 0.15); // Plus d'aléa si dur

    for (let iter = 0; iter < iterations; iter++) {
      let next = [];
      const n = current.length;
      for (let i = 0; i < n; i++) {
        let pPrev = current[(i - 1 + n) % n];
        let pCurr = current[i];
        let pNext = current[(i + 1) % n];

        // Calcul du milieu avec une pincée d'aléatoire pour varier les angles
        let jitterX = (random() - 0.5) * jaggedness * 100;
        let jitterY = (random() - 0.5) * jaggedness * 100;

        let midX = (pPrev[0] + pNext[0]) / 2 + jitterX;
        let midY = (pPrev[1] + pNext[1]) / 2 + jitterY;

        next.push([
          pCurr[0] + (midX - pCurr[0]) * factor,
          pCurr[1] + (midY - pCurr[1]) * factor
        ]);
      }
      current = next;
  }
  return current;
  }
}
