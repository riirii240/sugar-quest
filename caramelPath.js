/**
 * Le circuit : une boucle lisse de 200 points régulièrement espacés.
 *
 * TP d'origine : 5-1 (projection scalaire) et 5-3 (suivi d'un chemin à plusieurs segments).
 * La simulation utilise toujours les coordonnées du modèle (environ 1000 x 560). Seul le dessin est mis à
 * l'échelle de la fenêtre : un entraînement donne donc le même résultat sur tous les écrans.
 */
class CaramelPath {
  static count = 200;
  static roadRadius = 35;

  static circuits = [
    {
      name: "Circuit du Cœur",
      layout: [
        [290, 510], [520, 510], [825, 508], [930, 451], [918, 365], [815, 325], [728, 358],
        [650, 313], [705, 247], [827, 223], [865, 127], [773, 74], [555, 77], [383, 107],
        [254, 170], [172, 149], [87, 188], [89, 296], [180, 358], [140, 455]
      ],
      cones: []
    },
    {
      name: "Circuit Fraise expert",
      layout: [
        [145, 424], [290, 485], [450, 492], [622, 475], [816, 504], [914, 407], [779, 326],
        [864, 244], [910, 144], [781, 90], [618, 137], [462, 78], [261, 126], [174, 183],
        [225, 268], [110, 329]
      ],
      cones: [48, 116]
    }
  ];

  constructor({ name, layout, cones }) {
    this.name = name;
    this.layout = layout;
    this.radius = CaramelPath.roadRadius;
    this.points = this.resample(1400);
    this.segments = this.points.map((a, i) => {
      const b = this.points[(i + 1) % this.points.length];
      const direction = p5.Vector.sub(b, a);
      const length = direction.mag();
      return { a, b, direction: direction.normalize(), length };
    });
    this.totalLength = this.segments.reduce((sum, segment) => sum + segment.length, 0);
    this.walls = new RoadWalls(this);
    this.obstacles = cones.map((index, i) => new PilotCone(this, index, i * 2));
    this.measureBounds();
  }

  // Courbe de Catmull-Rom passant par les points du tracé.
  sample(fraction) {
    const position = fraction * this.layout.length;
    const index = floor(position);
    const t = position - index;
    const node = shift => this.layout[(index + shift + this.layout.length) % this.layout.length];
    return createVector(
      curvePoint(node(-1)[0], node(0)[0], node(1)[0], node(2)[0], t),
      curvePoint(node(-1)[1], node(0)[1], node(1)[1], node(2)[1], t)
    );
  }

  // La courbe est d'abord finement échantillonnée, puis redécoupée en 200 points à distance égale.
  resample(precision) {
    const fine = Array.from({ length: precision }, (_, i) => this.sample(i / precision));
    const distances = [0];
    for (let i = 1; i < fine.length; i++) {
      distances.push(distances[i - 1] + fine[i].dist(fine[i - 1]));
    }
    const total = distances.at(-1) + fine[0].dist(fine.at(-1));
    let i = 0;
    return Array.from({ length: CaramelPath.count }, (_, k) => {
      const distance = total * k / CaramelPath.count;
      while (i + 1 < fine.length && distances[i + 1] < distance) {
        i++;
      }
      const edgeEnd = distances[i + 1] ?? total;
      const amount = (distance - distances[i]) / (edgeEnd - distances[i]);
      return p5.Vector.lerp(fine[i], fine[(i + 1) % fine.length], amount);
    });
  }

  measureBounds() {
    const margin = this.radius + 14;
    this.left = min(...this.points.map(point => point.x)) - margin;
    this.right = max(...this.points.map(point => point.x)) + margin;
    this.top = min(...this.points.map(point => point.y)) - margin;
    this.bottom = max(...this.points.map(point => point.y)) + margin;
  }

  resetObstacles() {
    for (const obstacle of this.obstacles) {
      obstacle.reset();
    }
  }

  stepObstacles(elapsed) {
    for (const obstacle of this.obstacles) {
      obstacle.step(elapsed);
    }
  }

  /**
   * Projection d'une position sur le chemin : on garde le point le plus proche parmi les segments.
   * « hint » limite la recherche aux segments voisins, pour ne pas sauter d'un côté à l'autre d'une épingle.
   */
  project(position, vehicle, hint, result = {}) {
    const count = this.segments.length;
    const range = Number.isInteger(hint) ? 16 : count / 2;
    const base = hint ?? range;
    let best = Infinity;
    for (let i = base - range; i < base + range; i++) {
      const index = (i + count) % count;
      const segment = this.segments[index];
      const distance = vehicle.projectOnSegmentAxis(position, segment.a, segment.direction);
      const amount = constrain(distance, 0, segment.length);
      const x = segment.a.x + segment.direction.x * amount;
      const y = segment.a.y + segment.direction.y * amount;
      const gap = (position.x - x) ** 2 + (position.y - y) ** 2;
      if (gap >= best) {
        continue;
      }
      best = gap;
      result.index = index;
      result.position = index + amount / segment.length;
      result.x = x;
      result.y = y;
    }
    result.distanceSq = best;
    return result;
  }

  // Place le circuit dans la zone libre de l'écran, puis repeint le décor à cette échelle.
  fit(area) {
    const widthRatio = area.width / (this.right - this.left);
    const heightRatio = area.height / (this.bottom - this.top);
    this.scale = min(widthRatio, heightRatio);
    this.x = area.x + area.width / 2 - (this.left + this.right) / 2 * this.scale;
    this.y = area.y + area.height / 2 - (this.top + this.bottom) / 2 * this.scale;
    this.paint();
  }

  // À utiliser entre push() et pop() : on dessine ensuite en coordonnées du modèle.
  applyView(target) {
    target.translate(this.x, this.y);
    target.scale(this.scale);
  }

  release() {
    this.layer?.remove();
    this.layer = null;
  }

  paint() {
    this.release();
    const pg = createGraphics(width, height);
    this.layer = pg;
    pg.pixelDensity(pixelDensity());
    pg.background(SugarStyle.themes.race[0]);
    this.paintGrass(pg);
    pg.push();
    this.applyView(pg);
    this.paintPond(pg);
    this.paintVillage(pg);
    this.paintTrees(pg);
    this.paintRoad(pg);
    this.walls.draw(pg);
    this.paintStartLine(pg);
    this.paintTurnNumbers(pg);
    pg.pop();
  }

  paintGrass(pg) {
    pg.noStroke();
    for (let i = 0; i < 3100; i++) {
      const x = ((i * 73.786) % 1013) / 1013 * width;
      const y = ((i * 31.173) % 997) / 997 * height;
      pg.fill(i % 3 ? "#e7efd159" : "#84b99639");
      pg.ellipse(x, y, i % 7 + 2, i % 5 + 1);
    }
  }

  paintPond(pg) {
    pg.noStroke();
    pg.fill("#93c9b1");
    pg.ellipse(438, 324, 270, 170);
    pg.fill(SugarStyle.themes.race[2]);
    pg.ellipse(438, 318, 248, 151);
    pg.noFill();
    pg.stroke("#d9fbef");
    pg.strokeWeight(3);
    for (let i = 0; i < 6; i++) {
      pg.arc(350 + i * 31, 300 + (i % 3) * 17, 30, 13, 0.2, 2.7);
    }
  }

  paintVillage(pg) {
    pg.noStroke();
    const houses = [[260, 242, "#e4a8c9"], [580, 192, "#e6ba8e"], [366, 425, "#a6d8e1"]];
    for (const [x, y, tint] of houses) {
      pg.fill("#87698338");
      pg.ellipse(x + 8, y + 23, 54, 18);
      pg.fill(tint);
      pg.rect(x - 23, y - 10, 46, 34, 6);
      pg.fill("#ae628c");
      pg.triangle(x - 30, y - 7, x, y - 33, x + 30, y - 7);
      pg.fill("#fff1b5");
      pg.rect(x - 6, y + 4, 12, 20, 3);
    }
  }

  paintTrees(pg) {
    pg.noStroke();
    for (let i = 0; i < 21; i++) {
      const x = 220 + ((i * 73) % 595);
      const y = 194 + ((i * 43) % 244);
      const isInPond = ((x - 438) / 150) ** 2 + ((y - 324) / 105) ** 2 < 1;
      if (isInPond) {
        continue;
      }
      pg.fill("#a37b72");
      pg.rect(x - 2, y - 6, 5, 18);
      if (i % 3) {
        pg.fill("#81aa92");
        pg.triangle(x - 13, y + 5, x, y - 27, x + 13, y + 5);
        pg.fill("#a5ca9f");
        pg.triangle(x - 10, y - 5, x, y - 27, x + 10, y - 5);
      } else {
        pg.fill("#eaa0bf");
        pg.ellipse(x, y - 10, 35, 28);
        pg.fill("#ffd8e6");
        pg.circle(x - 7, y - 15, 13);
      }
    }
  }

  paintRoad(pg) {
    pg.noFill();
    pg.strokeJoin(ROUND);
    pg.strokeCap(ROUND);
    const layers = [
      ["#9b647b48", 2.22], ["#fff6ed", 2.03], ["#d477a4", 1.92], [SugarStyle.themes.race[1], 1.72]
    ];
    for (const [color, thickness] of layers) {
      pg.stroke(color);
      pg.strokeWeight(this.radius * thickness);
      this.drawLine(pg);
    }
    pg.drawingContext.setLineDash([9, 14]);
    pg.stroke("#fff2e5");
    pg.strokeWeight(1.8);
    this.drawLine(pg);
    pg.drawingContext.setLineDash([]);
  }

  drawLine(pg) {
    pg.beginShape();
    for (const point of this.points) {
      pg.vertex(point.x, point.y);
    }
    pg.endShape(CLOSE);
  }

  paintStartLine(pg) {
    const start = this.points[0];
    const tile = this.radius / 4;
    pg.push();
    pg.translate(start.x, start.y);
    pg.rotate(this.segments[0].direction.heading());
    pg.noStroke();
    for (let row = 0; row < 8; row++) {
      for (let column = 0; column < 2; column++) {
        pg.fill((column + row) % 2 ? "#704565" : "#fff8eb");
        pg.rect((column - 1) * tile, (row - 4) * tile, tile + 0.25, tile + 0.25);
      }
    }
    pg.pop();
  }

  // Repères numérotés, posés à gauche de la piste tous les 33 points.
  paintTurnNumbers(pg) {
    pg.textAlign(CENTER, CENTER);
    pg.textFont("Fredoka");
    pg.textSize(14);
    pg.noStroke();
    for (let number = 1; number <= 5; number++) {
      const index = number * 33;
      const point = this.points[index];
      const { direction } = this.segments[index];
      const x = point.x + direction.y * (this.radius + 1);
      const y = point.y - direction.x * (this.radius + 1);
      pg.fill("#a35a8b");
      pg.circle(x, y, 20);
      pg.fill("#fffaf2");
      pg.text(number, x, y);
    }
  }

  showBackground() {
    image(this.layer, 0, 0);
  }

  showObstacles() {
    for (const obstacle of this.obstacles) {
      obstacle.show();
    }
  }
}
