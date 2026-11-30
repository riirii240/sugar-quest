// Un mur du circuit : un segment de sa géométrie (TP 9b). Il fait partie du décor fixe.
class Boundary {
  constructor(x1, y1, x2, y2) {
    this.a = createVector(x1, y1);
    this.b = createVector(x2, y2);
  }

  // Distance d'un point au segment.
  distanceTo({ x, y }) {
    const dx = this.b.x - this.a.x;
    const dy = this.b.y - this.a.y;
    const t = ((x - this.a.x) * dx + (y - this.a.y) * dy) / (dx * dx + dy * dy);
    const clamped = Math.max(0, Math.min(1, t));
    return Math.hypot(x - this.a.x - clamped * dx, y - this.a.y - clamped * dy);
  }
}
