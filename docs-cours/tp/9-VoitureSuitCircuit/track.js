class Track {
  constructor(trackWidth, trackHeight) {
    this.checkpoints = [];
    const inside = this.inside = [];
    const outside = this.outside = [];

    const noiseMax = TRACK_NOISE_SCALE;
    const total = TRACK_CHECKPOINT_COUNT;
    const pathWidth = TRACK_HALF_WIDTH;
    const startX = random(TRACK_NOISE_OFFSET);
    const startY = random(TRACK_NOISE_OFFSET);
    for (let i = 0; i < total; i++) {
      const a = map(i, 0, total, 0, TWO_PI);
      const xoff = map(cos(a), -1, 1, 0, noiseMax) + startX;
      const yoff = map(sin(a), -1, 1, 0, noiseMax) + startY;
      const xr = map(noise(xoff, yoff), 0, 1, TRACK_MIN_RADIUS, trackWidth * 0.5);
      const yr = map(noise(xoff, yoff), 0, 1, TRACK_MIN_RADIUS, trackHeight * 0.5);
      const x1 = trackWidth / 2 + (xr - pathWidth) * cos(a);
      const y1 = trackHeight / 2 + (yr - pathWidth) * sin(a);
      const x2 = trackWidth / 2 + (xr + pathWidth) * cos(a);
      const y2 = trackHeight / 2 + (yr + pathWidth) * sin(a);
      this.checkpoints.push(new Boundary(x1, y1, x2, y2));
      inside.push(createVector(x1, y1));
      outside.push(createVector(x2, y2));
    }
    this.walls = [];
    for (let i = 0; i < this.checkpoints.length; i++) {
      const a1 = inside[i];
      const b1 = inside[(i + 1) % this.checkpoints.length];
      this.walls.push(new Boundary(a1.x, a1.y, b1.x, b1.y));
      const a2 = outside[i];
      const b2 = outside[(i + 1) % this.checkpoints.length];
      this.walls.push(new Boundary(a2.x, a2.y, b2.x, b2.y));
    }

    this.centers = this.checkpoints.map((checkpoint) => checkpoint.midpoint());
    this.start = this.centers[0];
    this.startHeading = p5.Vector.sub(this.centers[1], this.start).heading();
    this.sectorEnds = [Math.floor(total / 3), Math.floor(2 * total / 3), 0];
  }

  progressBetweenCheckpoints(position, next) {
    const previous = this.centers[(next + this.centers.length - 1) % this.centers.length];
    const target = this.centers[next];
    const dx = target.x - previous.x;
    const dy = target.y - previous.y;
    const projection = (position.x - previous.x) * dx + (position.y - previous.y) * dy;
    return constrain(projection / (dx * dx + dy * dy), 0, 0.99);
  }

  startingSlot(index) {
    let distance = RACE_CONFIG.firstRowDistance + Math.floor(index / 2) * RACE_CONFIG.rowSpacing;
    const count = this.centers.length;
    for (let offset = 0; offset < count; offset++) {
      const next = this.centers[(count - offset) % count];
      const previous = this.centers[count - 1 - offset];
      const direction = p5.Vector.sub(next, previous);
      const length = direction.mag();
      if (distance <= length) {
        const heading = direction.heading();
        const side = index % 2 === 0 ? -1 : 1;
        const position = next.copy().sub(direction.setMag(distance))
          .add(p5.Vector.fromAngle(heading + HALF_PI, side * RACE_CONFIG.laneOffset));
        return { position, heading };
      }
      distance -= length;
    }
    return { position: this.start.copy(), heading: this.startHeading };
  }

  showStartingGrid(slots) {
    push();
    rectMode(CENTER);
    noFill();
    stroke("#e7e8eab0");
    strokeWeight(1.5);
    for (const { position, heading } of slots) {
      push();
      translate(position.x, position.y);
      rotate(heading);
      rect(0, 0, 23, 15);
      pop();
    }
    pop();
  }

  checkpointCrossings(from, to) {
    const crossings = [];
    for (let index = 0; index < this.checkpoints.length; index++) {
      const { a, b } = this.checkpoints[index];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const fromSide = dx * (from.y - a.y) - dy * (from.x - a.x);
      const toSide = dx * (to.y - a.y) - dy * (to.x - a.x);
      const forward = fromSide <= 0 && toSide > 0;
      const backward = fromSide >= 0 && toSide < 0;
      if (!forward && !backward) continue;

      // Interpolation du passage sur la ligne, puis vérification des bornes du segment.
      const fraction = fromSide / (fromSide - toSide);
      const x = from.x + fraction * (to.x - from.x) - a.x;
      const y = from.y + fraction * (to.y - from.y) - a.y;
      const projection = x * dx + y * dy;
      if (projection >= 0 && projection <= dx * dx + dy * dy) {
        crossings.push({ index, fraction, forward });
      }
    }
    return crossings.sort((a, b) => a.fraction - b.fraction);
  }

  showSectorGates() {
    push();
    textSize(14);
    textStyle(BOLD);
    textAlign(CENTER, CENTER);
    for (const [sector, index] of this.sectorEnds.entries()) {
      const { a, b } = this.checkpoints[index];
      stroke(index === 0 ? "#fff2ef" : "#edb870");
      strokeWeight(index === 0 ? 3 : 2);
      line(a.x, a.y, b.x, b.y);
      noStroke();
      fill("#fff2ef");
      text(index === 0 ? "Départ · S3" : "S" + (sector + 1), b.x, b.y - 12);
    }
    pop();
  }

  containsPoint(polygon, { x, y }) {
    // Le nombre de croisements avec un rayon horizontal donne l'appartenance au polygone.
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const a = polygon[j];
      const b = polygon[i];
      if ((a.y > y) !== (b.y > y) && x < a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y)) {
        inside = !inside;
      }
    }
    return inside;
  }

  surfaceAt(position) {
    if (this.containsPoint(this.outside, position) && !this.containsPoint(this.inside, position)) {
      return "asphalt";
    }
    const gravelWidthSquared = PLAYER_CONFIG.gravelWidth ** 2;
    for (const { a, b } of this.walls) {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const x = position.x - a.x;
      const y = position.y - a.y;
      const t = constrain((x * dx + y * dy) / (dx * dx + dy * dy), 0, 1);
      if ((x - t * dx) ** 2 + (y - t * dy) ** 2 <= gravelWidthSquared) return "gravel";
    }
    return "grass";
  }

  showDrivingSurface() {
    push();
    noFill();
    stroke("#9c8c70");
    strokeWeight(PLAYER_CONFIG.gravelWidth * 2);
    for (const { a, b } of this.walls) line(a.x, a.y, b.x, b.y);
    noStroke();
    fill("#343740");
    beginShape();
    for (const point of this.outside) vertex(point.x, point.y);
    beginContour();
    for (let i = this.inside.length - 1; i >= 0; i--) {
      vertex(this.inside[i].x, this.inside[i].y);
    }
    endContour();
    endShape(CLOSE);
    pop();
  }

  show() {
    // on dessine les murs du circuit
    for (const wall of this.walls) {
      wall.show();
    }

    if (!Vehicle.debug) return;

    // On dessine les checkpoints du circuit
    for (const cp of this.checkpoints) {
      push();
      stroke("blue");
      strokeWeight(2);
      // un checkpoint est une ligne entre cp.a et cp.b
      line(cp.a.x, cp.a.y, cp.b.x, cp.b.y);
      pop();
    }
  }
}
