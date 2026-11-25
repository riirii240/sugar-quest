class TextCandy extends Vehicle {
  constructor(point, index, radius) {
    super(random(width), random(height));
    this.target = createVector(point.x, point.y);
    this.r = radius;
    this.maxSpeed = 12;
    this.maxForce = 0.7;
    this.slowRadius = 68;
    const kind = ["wrapped", "lollipop", "macaron", "heart"][index % 4];
    if (!Candy.sprites.has(kind)) Candy.sprites.set(kind, Candy.createSprite(kind));
    this.sprite = Candy.sprites.get(kind);
  }

  // TP: 5-TextToPoints — Un véhicule par point du contour.
  step(debug) {
    this.applyForce(this.arrive(this.target, 0, debug));
    this.update();
  }

  show(debug) {
    image(this.sprite, this.pos.x - this.r, this.pos.y - this.r, this.r * 2, this.r * 2);
    if (debug) {
      this.showArrivalDebug();
      this.showDebug();
    }
  }
}
