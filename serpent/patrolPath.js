/**
 * Chemin de patrouille : une boucle de points (structure de données du TP 5-3).
 * Elle est tirée au hasard dans une zone, et acceptée seulement si elle passe loin de tous les obstacles.
 */
class PatrolPath {
  static corners = 6;
  static clearance = 46;      // distance minimale entre le chemin et le bord d'un obstacle
  static borderMargin = 50;
  static tries = 400;
  static minScale = 0.35;     // taille minimale de la boucle, par rapport à sa zone

  constructor(points) {
    this.points = points.map(([x, y]) => createVector(x, y));
    this.radius = 14; // demi-largeur du chemin
  }

  // zone : { x, y, w, h }, centre et dimensions. Lance une erreur si aucune boucle ne convient.
  static generate(zone, obstacles) {
    for (let i = 0; i < PatrolPath.tries; i++) {
      const path = PatrolPath.randomLoop(zone);
      if (path.isClear(obstacles)) return path;
    }
    throw new Error(`Aucun chemin libre autour de ${zone.x}, ${zone.y}.`);
  }

  // Un point par secteur d'angle : la boucle ne se croise pas.
  static randomLoop({ x, y, w, h }) {
    const turn = random(TWO_PI);
    const margin = PatrolPath.borderMargin;
    return new PatrolPath(Array.from({ length: PatrolPath.corners }, (_, i) => {
      const angle = turn + (i + random(-0.25, 0.25)) * TWO_PI / PatrolPath.corners;
      const scale = random(PatrolPath.minScale, 1) / 2;
      return [constrain(x + Math.cos(angle) * w * scale, margin, WORLD_WIDTH - margin),
        constrain(y + Math.sin(angle) * h * scale, margin, WORLD_HEIGHT - margin)];
    }));
  }

  // Vrai si aucun segment ne passe près d'un obstacle.
  isClear(obstacles) {
    return obstacles.every((obstacle) => this.distanceTo(obstacle) >= obstacle.r + PatrolPath.clearance);
  }

  // Distance entre le chemin et le centre d'un véhicule.
  distanceTo(vehicle) {
    return Math.min(...this.points.map((a, i) =>
      vehicle.closestPointOnSegment(a, this.points[(i + 1) % this.points.length]).dist(vehicle.pos)));
  }

  // Le coin le plus loin d'une position : un hérisson n'apparaît jamais sur le serpent.
  farthestCorner(position) {
    return this.points.reduce((best, point) => point.dist(position) > best.dist(position) ? point : best);
  }

  // En debug seulement.
  show() {
    push();
    noFill();
    stroke(208, 0, 0, 90);
    strokeWeight(2);
    beginShape();
    for (const { x, y } of this.points) vertex(x, y);
    endShape(CLOSE);
    pop();
  }
}
