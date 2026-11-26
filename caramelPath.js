class CaramelPath {
  // Grande boucle avec deux épingles, un enchaînement intérieur et une ligne droite.
  static layout = [[.09,.78],[.07,.65],[.08,.35],[.13,.17],[.29,.13],[.43,.18],[.53,.34],
    [.67,.37],[.80,.26],[.85,.13],[.92,.14],[.95,.30],[.92,.52],[.85,.64],
    [.72,.62],[.63,.50],[.53,.52],[.47,.66],[.53,.77],[.71,.80],[.86,.76],
    [.90,.86],[.78,.93],[.57,.91],[.34,.90],[.18,.86],[.13,.76]];

  constructor() {
    this.resize();
  }

  resize() {
    this.radius = constrain(min(width, height) * 0.055, 18, 42);
    this.points = CaramelPath.layout.map(([x, y]) => createVector(arenaWidth() * x, arenaHeight() * y));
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
    const pg = this.layer = createGraphics(arenaWidth(), arenaHeight());
    pg.pixelDensity(pixelDensity() * .65);
    pg.noStroke();
    pg.fill("#b7dcb9");
    pg.rect(0, 0, arenaWidth(), arenaHeight());
    pg.fill("#87cfe8");
    pg.ellipse(arenaWidth() * .52, arenaHeight() * .48, arenaWidth() * .25, arenaHeight() * .21);
    for (const [x, y, tint] of [[.33,.20,"#edb1c8"],[.48,.80,"#e1a9df"],[.80,.23,"#f0c894"],[.91,.70,"#9ed7cf"]]) {
      const cx = x * arenaWidth();
      const cy = y * arenaHeight();
      pg.fill(tint);
      pg.rect(cx - 16, cy, 32, 23, 5);
      pg.fill("#ba749d");
      pg.triangle(cx - 20, cy + 3, cx, cy - 17, cx + 20, cy + 3);
      pg.fill("#fff2c9");
      pg.rect(cx - 4, cy + 8, 8, 11, 2);
    }
    for (const [x, y] of [[.10,.33],[.16,.25],[.30,.79],[.51,.22],[.86,.79],[.94,.34]]) {
      const cx = x * arenaWidth();
      const cy = y * arenaHeight();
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
    this.mapLayer ??= createGraphics(144, 90);
    this.mapLayer.image(pg, 0, 0, 144, 90);
  }

  show(camera) {
    if (camera) {
      const { x, y } = camera;
      const left = max(0, x - 16);
      const top = max(0, y - 16);
      const w = min(width + 32, arenaWidth() - left);
      const h = min(height + 32, arenaHeight() - top);
      image(this.layer, left, top, w, h, left, top, w, h);
    } else image(this.layer, 0, 0);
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
