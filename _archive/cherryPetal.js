class CherryPetal extends Vehicle {
  constructor(x, y) {
    super(x, y);
    this.r = random(3, 6);
    Tuning.set(this,"petal",undefined,random(.65,1.35));
    this.vel.set(this.maxSpeed * .8,this.maxSpeed * .3);
    this.breeze = createVector(this.maxSpeed * .8, this.maxSpeed * .6);
  }

  drift() {
    this.applyForce(this.steer(this.breeze).mult(.6));
    this.applyForce(this.wander(.15, 18, 10).mult(.4));
    this.update();
    this.edges();
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.vel.heading());
    noStroke();
    fill("#fff2f4");
    ellipse(0, 0, this.r * 2, this.r);
    pop();
  }
}
