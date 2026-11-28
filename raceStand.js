class RaceStand extends Vehicle {
  constructor(path) {
    const point = path.screen(444,422);
    super(point.x,point.y);
    this.size = path.scale;
    this.maxSpeed = 0;
  }

  show(elapsed) {
    push();
    translate(this.pos.x,this.pos.y);
    scale(this.size);
    stroke("#73485f");
    strokeWeight(1.8);
    for (let row = 0; row < 2; row++) for (let i = 0; i < 10; i++) {
      const x = i * 15, y = row * 18;
      const lift = 4 + sin(elapsed * .015 - i * .9 + row * 2) * 2.5;
      line(x - 3,y + 1,x - 6,y - lift);
      line(x + 3,y + 1,x + 6,y - lift);
    }
    pop();
  }
}
