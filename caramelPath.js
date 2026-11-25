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
      const outside = offset < 0 || offset > segment.length;
      const point = outside ? segment.b : p5.Vector.add(segment.a, p5.Vector.mult(segment.direction, offset));
      const distanceSq = (position.x - point.x) ** 2 + (position.y - point.y) ** 2;
      if (!best || distanceSq < best.distanceSq) {
        best = { point, distanceSq, segment: outside || offset >= segment.length - 0.01
          ? this.segments[(i + 1) % this.segments.length] : segment };
      }
    }
    return best;
  }

  paint() {
    if (this.layer) this.layer.remove();
    const pg = this.layer = createGraphics(width, height);
    pg.pixelDensity(pixelDensity());
    pg.noFill();
    pg.strokeJoin(ROUND);
    pg.strokeCap(ROUND);
    for (const [tint, thickness, shift] of [
      ["#a4534d4d", 2.5, 5], ["#a75845", 2.15, 0], ["#d98556", 2, 0],
      ["#ed9d5b", 1.55, -1], ["#ffc481", 0.6, -4], ["#ffe0ab", 0.11, -7]
    ]) {
      pg.stroke(tint);
      pg.strokeWeight(this.radius * thickness);
      pg.beginShape();
      for (const point of this.points) pg.vertex(point.x, point.y + shift);
      pg.endShape(CLOSE);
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
