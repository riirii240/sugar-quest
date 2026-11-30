/**
 * Une voiture sur le circuit. Cette classe contient ce que le joueur et les réseaux de neurones partagent :
 * taille, départ, progression par projection et dessin. Elle contient aussi le pilotage au clavier.
 *
 * TP d'origine : 1-Seek (vitesse désirée et force), 5-1 (projection sur le chemin).
 */
class RaceCar extends Vehicle {
  static sprites = new Map();
  static colors = ["#ee6ca1", "#98dce7", "#bfe78e", "#ffd09b", "#c2a5ef", "#8ddbc3", "#f4e785"];

  // Le joueur et les réseaux ont la même vitesse de pointe, en unités du circuit par seconde.
  // Elle ne dépend pas de la taille de la fenêtre : un cerveau appris reste valable partout.
  static topSpeed = 220;
  static agility = 11;

  constructor(path, color) {
    super(path.points[0].x, path.points[0].y);
    this.paint = color;
    this.projection = {};
    this.aim = createVector();
    this.place(path);
  }

  place(path, offset = 0) {
    const count = CaramelPath.count;
    const index = (count + offset) % count;
    this.pos.set(path.points[index]);
    this.heading = path.segments[index].direction.heading();
    this.vel.set(0, 0);
    this.hasDesired = false;
    this.maxSpeed = RaceCar.topSpeed;
    this.maxForce = RaceCar.topSpeed * RaceCar.agility;
    this.r = path.radius * 0.235;
    this.visualScale = path.radius * 0.024;
    this.unitsPerPoint = path.totalLength / count;
    this.progress = offset;
    path.project(this.pos, this, index, this.projection);
  }

  overlaps(obstacle) {
    const dx = obstacle.pos.x - this.pos.x;
    const dy = obstacle.pos.y - this.pos.y;
    return dx * dx + dy * dy < (obstacle.r + this.r) ** 2;
  }

  /**
   * Progression signée : on projette la voiture sur le chemin et on ajoute le déplacement de la projection.
   * Le modulo évite le saut de 200 à 0 au passage de la ligne. Reculer fait baisser la progression.
   */
  measureProgress(path) {
    const count = CaramelPath.count;
    const before = this.projection.position;
    path.project(this.pos, this, this.projection.index, this.projection);
    this.progress += (this.projection.position - before + count * 1.5) % count - count / 2;
  }

  // Pilotage du joueur : haut et bas accélèrent ou freinent, gauche et droite braquent.
  driveWithKeys(input) {
    this.rememberMotion();
    const speedRatio = min(1, this.vel.mag() / this.maxSpeed);
    const turnRate = 1.8 + speedRatio * 3.3;
    this.heading += input.x * turnRate * Tuning.dt;
    const throttle = -input.y;
    const desired = this.aim.set(cos(this.heading), sin(this.heading)).mult(this.maxSpeed * throttle);
    if (throttle === 0) {
      desired.set(this.vel).mult(0.93);
    }
    this.applyForce(this.steer(desired));
    this.update();
  }

  static sprite(color) {
    if (this.sprites.has(color)) {
      return this.sprites.get(color);
    }
    const pg = createGraphics(96, 64);
    pg.pixelDensity(1);
    pg.scale(2);
    pg.translate(24, 16);
    pg.noStroke();
    pg.fill("#533e59");
    for (const x of [-13, 8]) {
      for (const y of [-12, 7]) {
        pg.rect(x, y, 9, 5, 2);
      }
    }
    SugarStyle.outline(pg, color, 38);
    pg.fill(color);
    pg.rect(-19, -10, 38, 20, 7);
    pg.noFill();
    pg.stroke("#fff9ee");
    pg.strokeWeight(1);
    pg.rect(-18, -9, 36, 18, 6);
    SugarStyle.gloss(pg, -10, -3, 13, 8);
    pg.noStroke();
    pg.fill("#fff8e8");
    pg.rect(8, -8, 6, 16, 2);
    pg.fill("#9466c6");
    pg.ellipse(-5, 0, 15, 14);
    pg.fill("#fff");
    pg.circle(-2, -2, 6);
    pg.fill("#442e59");
    pg.circle(-1, -2, 2.8);
    this.sprites.set(color, pg);
    return pg;
  }

  // Le halo signale la meilleure voiture à l'entraînement et le joueur en course.
  showHalo(color) {
    const size = this.visualScale;
    push();
    noStroke();
    fill(color + "55");
    circle(this.pos.x, this.pos.y, 78 * size);
    noFill();
    stroke(color);
    strokeWeight(2.5);
    circle(this.pos.x, this.pos.y, 60 * size);
    pop();
  }

  // « alpha » va de 0 à 255, comme dans p5.
  show(alpha = 255) {
    const size = this.visualScale;
    push();
    drawingContext.globalAlpha = alpha / 255;
    translate(this.pos.x, this.pos.y);
    rotate(this.heading);
    image(RaceCar.sprite(this.paint), -24 * size, -16 * size, 48 * size, 32 * size);
    pop();
  }
}
