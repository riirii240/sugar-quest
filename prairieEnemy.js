class PrairieEnemy extends Vehicle {
  static sprites = new Map();

  constructor(x, y, kind) {
    super(x, y);
    this.kind = this.spawnType = kind;
    this.r = this.baseRadius = kind === "swarm" ? 11 : kind === "gelatin" ? 23 : 19;
    this.anchor = this.pos.copy();
    this.prairieEnemy = true;
    if (!PrairieEnemy.sprites.has(kind)) PrairieEnemy.sprites.set(kind, PrairieEnemy.paint(kind));
  }

  static paint(kind) {
    const pg = createGraphics(80, 80);
    pg.pixelDensity(1);
    pg.translate(40, 40);
    pg.stroke("#fff3f5");
    pg.strokeWeight(3);
    if (kind === "licorice") {
      pg.fill("#5b3762");
      pg.ellipse(0, 1, 65, 55);
      pg.noFill();
      pg.stroke("#b579bd");
      for (let i = -2; i <= 2; i++) pg.arc(i * 9, -2, 23, 46, -1.5, 1.5);
    } else if (kind === "gelatin") {
      pg.fill("#eb668c");
      pg.rect(-31, -27, 62, 55, 17);
      pg.noStroke();
      pg.fill("#ffa4b9");
      pg.ellipse(-10, -13, 25, 12);
    } else {
      pg.fill("#e7a44e");
      pg.beginShape();
      for (let i = 0; i < 16; i++) {
        const angle = i * TWO_PI / 16;
        const radius = i % 2 ? 19 : 34;
        pg.vertex(cos(angle) * radius, sin(angle) * radius);
      }
      pg.endShape(CLOSE);
    }
    pg.noStroke();
    pg.fill("#fff4ed");
    pg.ellipse(-10, -3, 14, 12);
    pg.ellipse(10, -3, 14, 12);
    pg.fill("#582747");
    pg.circle(-8, -1, 5);
    pg.circle(11, -1, 5);
    pg.arc(0, 12, 16, 10, PI, TWO_PI);
    return pg;
  }

  move(game) {
    this.clearSteeringDebug();
    const player = game.player;
    const speed = game.practice.enemySpeed * (1 + (game.difficulty ?? 0) * .14);
    let force;
    let alert;
    if (this.kind === "licorice") {
      this.maxSpeed = 4.4 * speed;
      this.maxForce = 0.33;
      alert = this.pos.dist(player.pos) < 260;
      // TP: 2-PursueEvade — Viser la position future du chef.
      const shelter = !alert ? this.hide(player, game.field.obstacles) : null;
      force = alert ? this.pursue(player, 14) : shelter ?? this.wander(0.29);
      if (alert) {
        const crowd = this.flockForces(game.dangerGrid.near(this.pos, 95), 42);
        this.applyForce(crowd.separation.mult(1.15));
      }
    } else if (this.kind === "gelatin") {
      const guardRadius = 118;
      alert = player.pos.dist(this.anchor) < guardRadius;
      this.maxSpeed = (alert ? 5.5 : 2.6) * speed;
      this.maxForce = 0.32;
      // TP: 1-Seek / 3-Arrival — Charger dans la zone puis regagner son poste.
      force = alert ? this.seek(player.pos)
        : this.pos.dist(this.anchor) > 27 ? this.arrive(this.anchor) : this.wander(0.26, 28, 14);
    } else {
      this.maxSpeed = 4.8 * speed;
      this.maxForce = 0.29;
      alert = this.pos.dist(player.pos) < 176;
      // TP: 7-Boids — Les piquants se regroupent autour de la proie.
      const social = this.flockForces(game.swarmGrid.near(this.pos, 62), 31);
      this.acc.x += social.separation.x * 1.9 + social.alignment.x + social.cohesion.x;
      this.acc.y += social.separation.y * 1.9 + social.alignment.y + social.cohesion.y;
      force = alert ? this.seek(player.pos) : this.wander(0.44);
    }
    if (alert && !this.alert) game.effects?.play("alert");
    this.alert = alert;
    this.applyForce(force);
    this.update();
    this.edges();
  }

  show() {
    if (Vehicle.debug && this.kind === "gelatin") {
      push();
      noFill();
      stroke("#b94c78a0");
      drawingContext.setLineDash([4, 5]);
      circle(this.anchor.x, this.anchor.y, 236);
      pop();
    }
    const size = this.r * 2.35;
    image(PrairieEnemy.sprites.get(this.kind), this.pos.x - size / 2, this.pos.y - size / 2, size, size);
    this.showDebug();
  }
}
