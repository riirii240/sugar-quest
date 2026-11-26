class CaramelPath {
  static layout = [[0.12, 0.53], [0.21, 0.32], [0.44, 0.36], [0.61, 0.25],
    [0.83, 0.34], [0.88, 0.58], [0.74, 0.71], [0.54, 0.64], [0.36, 0.78], [0.19, 0.73]];

  constructor() {
    this.resize();
  }

  resize() {
    this.radius = constrain(min(width, height) * 0.035, 12, 24);
    this.points = CaramelPath.layout.map(([x, y]) => createVector(width * x, height * y));
    this.segments = this.points.map((a, i) => {
      const b = this.points[(i + 1) % this.points.length];
      const direction = p5.Vector.sub(b, a);
      const length = direction.mag();
      return { a, b, direction: direction.normalize(), length };
    });
    this.paint();
  }

  // TP: 5-3-PathFollowingComplex — Retenir la normale la plus proche et l'axe de sortie.
  project(position, vehicle) {
    let best;
    for (const [i, segment] of this.segments.entries()) {
      const offset = vehicle.projectOnSegmentAxis(position, segment.a, segment.direction);
      const clamped = constrain(offset, 0, segment.length);
      const point = p5.Vector.add(segment.a, p5.Vector.mult(segment.direction, clamped));
      const distanceSq = (position.x - point.x) ** 2 + (position.y - point.y) ** 2;
      if (!best || distanceSq < best.distanceSq) {
        best = { point, distanceSq, segment: offset >= segment.length - 0.01
          ? this.segments[(i + 1) % this.segments.length] : segment };
      }
    }
    return best;
  }

  paint() {
    if (this.layer) this.layer.remove();
    const pg = this.layer = createGraphics(width, height);
    pg.pixelDensity(pixelDensity());
    pg.noStroke();
    pg.fill("#87cfe8");
    pg.ellipse(width * .52, height * .48, width * .25, height * .21);
    for (const [x, y, tint] of [[.33,.20,"#edb1c8"],[.48,.80,"#e1a9df"],[.80,.23,"#f0c894"],[.91,.70,"#9ed7cf"]]) {
      const cx = x * width;
      const cy = y * height;
      pg.fill(tint);
      pg.rect(cx - 16, cy, 32, 23, 5);
      pg.fill("#ba749d");
      pg.triangle(cx - 20, cy + 3, cx, cy - 17, cx + 20, cy + 3);
      pg.fill("#fff2c9");
      pg.rect(cx - 4, cy + 8, 8, 11, 2);
    }
    for (const [x, y] of [[.10,.33],[.16,.25],[.30,.79],[.51,.22],[.86,.79],[.94,.34]]) {
      const cx = x * width;
      const cy = y * height;
      pg.fill("#a07672");
      pg.rect(cx - 2, cy - 2, 4, 13);
      pg.fill("#86b3a6");
      pg.triangle(cx - 13, cy + 5, cx, cy - 24, cx + 13, cy + 5);
    }
    pg.noFill();
    pg.strokeJoin(ROUND);
    pg.strokeCap(ROUND);
    for (const [tint, thickness, shift] of [
      ["#a553804d", 2.5, 5], ["#fff7f5", 2.16, 0], ["#e67eac", 1.96, 0],
      ["#f39aba", 1.55, 0]
    ]) {
      pg.stroke(tint);
      pg.strokeWeight(this.radius * thickness);
      pg.beginShape();
      for (const point of this.points) pg.vertex(point.x, point.y + shift);
      pg.endShape(CLOSE);
    }
    pg.drawingContext.setLineDash([12, 17]);
    pg.stroke("#fff5ed");
    pg.strokeWeight(2);
    pg.beginShape();
    for (const point of this.points) pg.vertex(point.x, point.y);
    pg.endShape(CLOSE);
    pg.noStroke();
    pg.fill("#ffe2ed");
    for (const i of [2, 4, 6, 8]) {
      const p = this.points[i];
      pg.circle(p.x - 3, p.y - 20, 7);
      pg.circle(p.x + 3, p.y - 20, 7);
      pg.triangle(p.x - 6, p.y - 19, p.x + 6, p.y - 19, p.x, p.y - 13);
    }
  }

  show() {
    image(this.layer, 0, 0);
    if (!Vehicle.debug) return;
    push();
    noFill();
    stroke("#793d65a0");
    strokeWeight(1);
    drawingContext.setLineDash([4, 6]);
    beginShape();
    for (const point of this.points) vertex(point.x, point.y);
    endShape(CLOSE);
    pop();
  }
}
