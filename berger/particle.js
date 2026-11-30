// Petit éclat de sucre : une particule est aussi un véhicule, poussé par des forces (R2).
class Particle extends Vehicle {
  static lifeFrames = 45;
  static gravity = 0.08;

  constructor(x, y, couleur) {
    super(x, y, 4, 0.05);
    this.r = random(3, 6);
    this.couleur = color(couleur);
    this.life = Particle.lifeFrames;
    // L'impulsion de départ est une force, appliquée une fois.
    this.applyForce(p5.Vector.random2D().mult(random(1, 4)));
  }

  static burst(x, y, couleur, count) {
    return Array.from({ length: count }, () => new Particle(x, y, couleur));
  }

  get isDead() {
    return this.life <= 0;
  }

  applyBehaviors() {
    this.applyForce(createVector(0, Particle.gravity));
    this.applyForce(this.brake());
  }

  update() {
    super.update();
    this.life--;
  }

  // Une particule peut sortir de l'écran : elle disparaît toute seule.
  edges() {}

  show() {
    push();
    noStroke();
    this.couleur.setAlpha(255 * this.life / Particle.lifeFrames);
    fill(this.couleur);
    circle(this.pos.x, this.pos.y, this.r * 2);
    pop();
  }
}
