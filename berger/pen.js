// L'enclos : un véhicule immobile (R2) qui connaît ses clôtures et sa porte, à gauche.
class Pen extends Vehicle {
  // Un mouton compte comme rentré quand il a franchi la porte de cette distance.
  static entryDepth = 18;
  static slotMargin = 30;
  static postSpacing = 28;

  constructor({ x, y, w, h, wing }) {
    super(x + w / 2, y + h / 2, 0, 0);
    this.left = x;
    this.top = y;
    this.w = w;
    this.h = h;
    this.gate = createVector(x, y + h / 2);
    this.walls = this.buildWalls(wing);
    // Les loups voient aussi une barrière devant la porte.
    this.closedWalls = [...this.walls, { a: createVector(x, y), b: createVector(x, y + h) }];
  }

  // Trois côtés fermés et deux barrières en entonnoir, qui vont de la porte aux bords du monde.
  buildWalls(wing) {
    const right = this.left + this.w;
    const bottom = this.top + this.h;
    const segment = (x1, y1, x2, y2) => ({ a: createVector(x1, y1), b: createVector(x2, y2) });
    return [
      segment(this.left, this.top, right, this.top),
      segment(right, this.top, right, bottom),
      segment(this.left, bottom, right, bottom),
      segment(this.left - wing, 0, this.left, this.top),
      segment(this.left - wing, WORLD_HEIGHT, this.left, bottom)
    ];
  }

  contains(vehicle) {
    const { x, y } = vehicle.pos;
    return x > this.left + Pen.entryDepth && x < this.left + this.w &&
      y > this.top && y < this.top + this.h;
  }

  randomSlot() {
    const margin = Pen.slotMargin;
    return createVector(
      random(this.left + margin * 1.5, this.left + this.w - margin),
      random(this.top + margin, this.top + this.h - margin)
    );
  }

  show() {
    push();
    noStroke();
    fill(255, 244, 214, 190);
    rect(this.left, this.top, this.w, this.h);
    // La porte : une bande qui indique l'entrée
    fill(255, 209, 102, 150);
    rect(this.left - 4, this.top, 12, this.h, 6);
    for (const wall of this.walls) this.drawFence(wall);
    pop();
    if (Vehicle.debug) this.showDebug();
  }

  drawFence({ a, b }) {
    const length = p5.Vector.dist(a, b);
    const posts = Math.round(length / Pen.postSpacing);
    stroke("#fffaf2");
    strokeWeight(5);
    line(a.x, a.y, b.x, b.y);
    stroke("#f08bb0");
    strokeWeight(9);
    for (let i = 0; i <= posts; i++) {
      const p = p5.Vector.lerp(a, b, i / posts);
      point(p.x, p.y);
    }
  }

  // La marge dans laquelle les clôtures repoussent les animaux
  showDebug() {
    push();
    stroke(141, 85, 36, 50);
    strokeWeight(this.wallMargin * 2);
    for (const { a, b } of this.walls) line(a.x, a.y, b.x, b.y);
    pop();
  }
}
