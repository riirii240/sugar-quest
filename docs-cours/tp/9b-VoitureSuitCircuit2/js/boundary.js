class Boundary {
  constructor(x1, y1, x2, y2, type = "wall") {
      // Sécurité contre les valeurs invalides
      if (isNaN(x1) || isNaN(y1) || isNaN(x2) || isNaN(y2)) {
          x1 = x2 = y1 = y2 = 0;
      }
      this.a = createVector(x1, y1);
      this.b = createVector(x2, y2);
      this.type = type;
  }

  show() {
      if (this.type === "wall") {
          stroke(255);
          strokeWeight(2);
      } else if (this.type === "checkpoint") {
          stroke(0, 255, 0, 40);
          strokeWeight(1);
      }
      line(this.a.x, this.a.y, this.b.x, this.b.y);
      strokeWeight(1);
  }
}
