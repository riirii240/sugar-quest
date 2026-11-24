// Texte « BOOM ! » rouge à contour blanc épais : il grossit, monte doucement puis disparaît.
// C'est un Vehicle (ARCHITECTURE R2 : un texte animé) : la montée vient d'un seek vers un point au-dessus.
class BoomText extends Vehicle {
  constructor(x, y) {
    super(x, y);
    this.maxSpeed = 1.2;
    this.maxForce = 0.1;
    this.vel.set(0, 0);
    this.target = createVector(x, y - 70);
    this.age = 0;
    this.duration = 50; // ~0,8 s
  }

  applyBehaviors() {
    this.applyForce(this.seek(this.target));
  }

  update() {
    super.update();
    this.age++;
  }

  isDead() {
    return this.age >= this.duration;
  }

  show() {
    const t = this.age / this.duration;               // 0 -> 1
    const grow = 0.4 + 1.1 * Math.min(1, t * 3);       // grossit vite au début
    const alpha = t < 0.6 ? 255 : 255 * (1 - (t - 0.6) / 0.4);
    push();
    translate(this.pos.x, this.pos.y);
    rotate(-0.12);
    scale(grow);
    textAlign(CENTER, CENTER);
    textFont("Fredoka");
    textStyle(BOLD);
    textSize(54);
    strokeJoin(ROUND);
    stroke(255, 255, 255, alpha);
    strokeWeight(12);
    fill(255, 43, 61, alpha);
    text("BOOM !", 0, 0);
    pop();
  }
}
