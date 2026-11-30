// Chemin de patrouille : une boucle de points (structure de données du TP 5-3).
class PatrolPath {
  constructor(points) {
    this.points = points.map(([x, y]) => createVector(x, y));
    this.radius = 14; // demi-largeur du chemin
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
