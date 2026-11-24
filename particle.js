// Particule d'explosion : miette de pâte, vermicelle coloré, petite plume blanche ou étoile rose.
// C'est un Vehicle (ARCHITECTURE R2) : lancée dans une direction aléatoire, puis soumise à des forces
// (frottement + gravité) ; elle s'estompe en ~1 s.
class Particle extends Vehicle {
  // kind : "crumb" | "sprinkle" | "feather" | "star"
  constructor(x, y, kind) {
    super(x, y);
    this.kind = kind;
    this.maxSpeed = 10;
    this.vel = p5.Vector.random2D().mult(random(2, 8));
    this.size = random(5, 9);
    this.rot = random(TWO_PI);
    this.spin = random(-0.25, 0.25);
    this.life = 1;                       // 1 -> 0
    this.decay = 1 / random(45, 70);     // ~0,75 à 1,2 s à 60 images/s
    this.color = this.pickColor();
    this.phase = random(TWO_PI);
  }

  pickColor() {
    if (this.kind === "crumb") return random(["#e0a060", "#c98a44", "#f0c080"]);
    if (this.kind === "sprinkle") return random(["#ffffff", "#ffe066", "#6ee7ff", "#9cf29c", "#c58bff", "#ff9ad5"]);
    if (this.kind === "feather") return "#ffffff";
    return "#ff6fa5"; // étoile rose
  }

  applyBehaviors() {
    // frottement de l'air : force opposée à la vitesse (la particule ralentit)
    this.applyForce(p5.Vector.mult(this.vel, -0.06));
    if (this.kind === "feather") {
      // la plume flotte : faible gravité + balancement latéral
      this.applyForce(createVector(0.04 * sin(this.phase), 0.02));
    } else {
      this.applyForce(createVector(0, 0.12));
    }
  }

  update() {
    super.update();
    this.rot += this.spin;
    this.phase += 0.2;
    this.life -= this.decay;
  }

  isDead() {
    return this.life <= 0;
  }

  show() {
    const alpha = constrain(this.life, 0, 1) * 255;
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.rot);
    noStroke();
    const c = color(this.color);
    c.setAlpha(alpha);
    fill(c);
    const s = this.size;
    if (this.kind === "crumb") {
      rect(-s / 2, -s / 2, s, s, 2);
    } else if (this.kind === "sprinkle") {
      rect(-s, -1.5, s * 2, 3, 1.5);
    } else if (this.kind === "feather") {
      stroke(210, 225, 245, alpha);
      strokeWeight(1);
      ellipse(0, 0, s * 2.4, s * 0.9);
    } else {
      beginShape();
      for (let i = 0; i < 10; i++) {
        const a = (i * PI) / 5 - HALF_PI;
        const rad = i % 2 === 0 ? s * 1.2 : s * 0.5;
        vertex(rad * cos(a), rad * sin(a));
      }
      endShape(CLOSE);
    }
    pop();
  }
}
