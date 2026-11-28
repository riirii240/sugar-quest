// Particule d'explosion : miette de pâte, vermicelle coloré, petite plume blanche ou étoile rose.
// C'est un Vehicle (ARCHITECTURE R2) : lancée dans une direction aléatoire, puis soumise à des forces
// (frottement + gravité) ; elle s'estompe en ~1 s.
class Particle extends Vehicle {
  static limit = 300;
  static allocated = 0;
  static free = [];

  static take(x, y, kind, tint) {
    const particle = this.free.pop();
    if (particle) {
      particle.reset(x, y, kind, tint);
      return particle;
    }
    if (this.allocated >= this.limit) return null;
    this.allocated++;
    return new Particle(x, y, kind, tint);
  }

  static release(particle) {
    this.free.push(particle);
  }
  constructor(x, y, kind, tint) {
    super(x, y);
    this.reset(x, y, kind, tint);
  }

  reset(x, y, kind, tint) {
    this.pos.set(x, y);
    this.acc.set(0, 0);
    this.kind = kind;
    Tuning.set(this,"particle");
    const angle = random(TWO_PI);
    const speed = random(.2,.8) * this.maxSpeed;
    this.vel.set(cos(angle) * speed, sin(angle) * speed);
    this.size = random(5, 9);
    this.rot = random(TWO_PI);
    this.spin = random(-0.25, 0.25);
    this.life = 1;                       // 1 -> 0
    this.decay = 1 / random(45, 70);     // ~0,75 à 1,2 s à 60 images/s
    this.color = tint ?? this.pickColor();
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
    this.applyForce(p5.Vector.mult(this.vel,-3.6));
    if (this.kind === "feather") {
      // la plume flotte : faible gravité + balancement latéral
      this.applyForce(createVector(Tuning.unit() * 5 * sin(this.phase), Tuning.unit() * 3));
    } else {
      this.applyForce(createVector(0,Tuning.unit() * 18));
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
    const ctx = drawingContext;
    const s = this.size;
    ctx.save();
    ctx.globalAlpha *= constrain(this.life, 0, 1);
    ctx.fillStyle = this.color;
    ctx.translate(this.pos.x, this.pos.y);
    ctx.rotate(this.rot);
    if (this.kind === "crumb") ctx.fillRect(-s / 2, -s / 2, s, s);
    else if (this.kind === "sprinkle") ctx.fillRect(-s, -1.5, s * 2, 3);
    else {
      ctx.beginPath();
      if (this.kind === "feather") ctx.ellipse(0, 0, s * 1.2, s * 0.45, 0, 0, TWO_PI);
      else {
        ctx.moveTo(0, -s * 1.2);
        for (let i = 1; i < 10; i++) {
          const angle = i * PI / 5 - HALF_PI;
          const radius = i % 2 === 0 ? s * 1.2 : s * 0.5;
          ctx.lineTo(radius * cos(angle), radius * sin(angle));
        }
      }
      ctx.fill();
    }
    ctx.restore();
  }
}
