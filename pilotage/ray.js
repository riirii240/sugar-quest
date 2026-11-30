// Rayon de capteur (TP 9b). Aucune allocation pendant le tir : les vecteurs sont réutilisés.
class Ray {
  constructor() {
    this.pos = createVector(0, 0);
    this.dir = createVector(1, 0);
    this.end = createVector(0, 0);
  }

  aim(position, angle) {
    this.pos.set(position.x, position.y);
    this.dir.set(Math.cos(angle), Math.sin(angle));
  }

  // Distance jusqu'au mur, ou Infinity si le rayon le manque. La direction est unitaire.
  distanceTo({ a, b }) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const x = a.x - this.pos.x;
    const y = a.y - this.pos.y;
    const cross = this.dir.x * dy - this.dir.y * dx;
    if (cross === 0) return Infinity;
    const alongWall = (x * this.dir.y - y * this.dir.x) / cross;
    const alongRay = (x * dy - y * dx) / cross;
    return alongWall >= 0 && alongWall <= 1 && alongRay >= 0 ? alongRay : Infinity;
  }

  // Distance au mur le plus proche, limitée à la portée.
  cast(walls, range) {
    let distance = range;
    for (const wall of walls) distance = Math.min(distance, this.distanceTo(wall));
    this.end.set(this.pos.x + this.dir.x * distance, this.pos.y + this.dir.y * distance);
    return distance;
  }

  // Dessin de debug
  show() {
    push();
    stroke(255, 230, 90, 190);
    strokeWeight(1);
    line(this.pos.x, this.pos.y, this.end.x, this.end.y);
    noStroke();
    fill("#ff5d8f");
    circle(this.end.x, this.end.y, 5);
    pop();
  }
}
