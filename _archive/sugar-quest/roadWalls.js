/**
 * Les deux murs qui bordent la piste, découpés en segments et rangés dans une grille.
 *
 * TP d'origine : 9 (murs du circuit lus par les rayons). La grille évite de tester les 400 segments pour
 * chaque rayon : on ne regarde que les cases voisines de la voiture.
 */
class RoadWalls {
  constructor(path) {
    this.path = path;
    this.cellSize = path.radius * 1.5;
    this.grid = new Map();
    this.edges = [];
    this.searchId = 0;
    for (const side of [-1, 1]) {
      this.addRail(side);
    }
  }

  // Un mur est le chemin décalé de « radius » le long de sa normale.
  addRail(side) {
    const { points, segments, radius } = this.path;
    const rail = points.map((point, i) => {
      const { direction } = segments[i];
      return createVector(point.x - direction.y * radius * side, point.y + direction.x * radius * side);
    });
    for (let i = 0; i < rail.length; i++) {
      this.insert(rail[i], rail[(i + 1) % rail.length]);
    }
  }

  key(column, row) {
    return column * 65536 + row;
  }

  // Le segment est inscrit dans toutes les cases couvertes par son rectangle englobant.
  insert(a, b) {
    const edge = { a, b, dx: b.x - a.x, dy: b.y - a.y, searchId: 0 };
    this.edges.push(edge);
    const firstColumn = floor(min(a.x, b.x) / this.cellSize);
    const lastColumn = floor(max(a.x, b.x) / this.cellSize);
    const firstRow = floor(min(a.y, b.y) / this.cellSize);
    const lastRow = floor(max(a.y, b.y) / this.cellSize);
    for (let column = firstColumn; column <= lastColumn; column++) {
      for (let row = firstRow; row <= lastRow; row++) {
        const key = this.key(column, row);
        if (!this.grid.has(key)) {
          this.grid.set(key, []);
        }
        this.grid.get(key).push(edge);
      }
    }
  }

  // Segments proches d'une position. « searchId » évite de renvoyer deux fois le même segment.
  near(position, range, output) {
    output.length = 0;
    this.searchId++;
    const firstColumn = floor((position.x - range) / this.cellSize);
    const lastColumn = floor((position.x + range) / this.cellSize);
    const firstRow = floor((position.y - range) / this.cellSize);
    const lastRow = floor((position.y + range) / this.cellSize);
    for (let column = firstColumn; column <= lastColumn; column++) {
      for (let row = firstRow; row <= lastRow; row++) {
        this.collectCell(this.grid.get(this.key(column, row)), output);
      }
    }
    return output;
  }

  collectCell(edges, output) {
    if (!edges) {
      return;
    }
    for (const edge of edges) {
      if (edge.searchId === this.searchId) {
        continue;
      }
      edge.searchId = this.searchId;
      output.push(edge);
    }
  }

  /**
   * Collision avec le bord : la voiture sort si elle est trop loin de sa projection sur le chemin.
   * On la ramène sur la piste, on annule la vitesse sortante et on frotte un peu. Renvoie true s'il y a eu un choc.
   */
  enforce(car, projection) {
    const { x, y, distanceSq } = projection;
    const clearance = this.path.radius - car.r;
    if (distanceSq <= clearance ** 2) {
      return false;
    }
    const distance = sqrt(distanceSq);
    const normalX = (car.pos.x - x) / distance;
    const normalY = (car.pos.y - y) / distance;
    car.pos.set(x + normalX * (clearance - 0.3), y + normalY * (clearance - 0.3));
    const outwardSpeed = max(0, car.vel.x * normalX + car.vel.y * normalY);
    const friction = 0.95;
    car.vel.set(
      (car.vel.x - normalX * outwardSpeed) * friction,
      (car.vel.y - normalY * outwardSpeed) * friction
    );
    return true;
  }

  draw(pg) {
    pg.strokeWeight(3.6);
    for (let i = 0; i < this.edges.length; i++) {
      const { a, b } = this.edges[i];
      pg.stroke(i % 4 < 2 ? "#fff8f2" : "#ed8db3");
      pg.line(a.x, a.y, b.x, b.y);
    }
  }
}
