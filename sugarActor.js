class SugarActor extends Vehicle {
  static sprites = new Map();
  static pickupKinds = ["magnet", "speed", "freeze"];

  constructor(x, y, kind, scale = 1) {
    super(x, y);
    this.kind = kind;
    this.baseRadius = kind === "ghost" ? 23 : kind === "butterfly" ? 15 : 17;
    this.r = this.baseRadius * scale;
    this.phase = "wander";
    this.phaseUntil = 0;
    this.nextCharge = 1700;
    this.points = 250;
    if (!SugarActor.sprites.has(kind)) SugarActor.sprites.set(kind, SugarActor.makeSprite(kind));
  }

  static makeSprite(kind) {
    const pg = createGraphics(64, 64);
    pg.pixelDensity(1);
    pg.translate(32, 32);
    pg.strokeWeight(2);
    pg.stroke("#fff9f5");
    if (kind === "butterfly") {
      for (const side of [-1, 1]) {
        pg.fill("#b28afa");
        pg.ellipse(side * 15, -5, 27, 25);
        pg.fill("#ff8cc8");
        pg.ellipse(side * 12, 10, 19, 14);
        pg.fill("#fff1ba");
        pg.circle(side * 17, -7, 7);
      }
      pg.fill("#693c88");
      pg.ellipse(0, 1, 9, 23);
    } else if (kind === "acid") {
      pg.fill("#9fe043");
      pg.beginShape();
      for (let i = 0; i < 16; i++) {
        const a = i * TWO_PI / 16;
        const r = i % 2 === 0 ? 30 : 22;
        pg.vertex(cos(a) * r, sin(a) * r);
      }
      pg.endShape(CLOSE);
      pg.noStroke();
      pg.fill("#537a29");
      pg.circle(-9, -4, 7);
      pg.circle(9, -4, 7);
      pg.arc(0, 12, 14, 15, PI, TWO_PI);
    } else if (kind === "ghost") {
      pg.fill("#9284f5");
      pg.beginShape();
      pg.vertex(-25, 20);
      pg.bezierVertex(-29, -45, 29, -45, 25, 20);
      pg.vertex(12, 13);
      pg.vertex(0, 23);
      pg.vertex(-12, 13);
      pg.endShape(CLOSE);
      pg.noStroke();
      pg.fill("#fff9ff");
      pg.ellipse(-9, -7, 8, 12);
      pg.ellipse(9, -7, 8, 12);
      pg.fill("#4f3c83");
      pg.circle(0, 7, 8);
    } else {
      pg.fill({ magnet: "#f45da6", speed: "#f2a64f", freeze: "#68c6e4" }[kind]);
      pg.circle(0, 0, 52);
      pg.fill("#fff");
      pg.noStroke();
      pg.textAlign(CENTER, CENTER);
      pg.textStyle(BOLD);
      pg.textSize(27);
      pg.text({ magnet: "U", speed: "»", freeze: "Ⅱ" }[kind], 0, -1);
    }
    return pg;
  }

  move(game) {
    this.clearSteeringDebug();
    const player = game.player;
    const gap = this.pos.dist(player.pos);
    const urgency = game.jitter;
    let force;
    if (this.kind === "ghost") {
      force = this.ghostForce(player, gap, game.worldTime, urgency, game.practice?.enemySpeed);
    } else if (this.kind === "acid") {
      this.maxSpeed = Math.min(5, 2.25 + game.level * 0.23) * (game.practice?.enemySpeed ?? 1);
      this.maxForce = 0.18;
      force = gap < 205 ? this.seek(player.pos) : this.wander(urgency * 0.7, 40, 18);
    } else if (this.kind === "butterfly") {
      this.maxSpeed = Math.min(8.2, 5.2 + game.level * 0.15) * (game.practice?.preySpeed ?? 1);
      this.maxForce = 1.05;
      force = this.wander(urgency * 2, 26, 34);
    } else {
      this.maxSpeed = 2.1;
      this.maxForce = 0.18;
      force = this.steer(createVector(0, this.maxSpeed));
    }
    this.applyForce(force);
    this.update();
    if (!SugarActor.pickupKinds.includes(this.kind)) this.edges();
  }

  ghostForce(player, gap, now, jitter, speedScale = 1) {
    if (this.phase === "pulse" && now >= this.phaseUntil) {
      this.phase = "charge";
      this.phaseUntil = now + 900;
    } else if (this.phase === "charge" && now >= this.phaseUntil) {
      this.cooldown(now);
    } else if (this.phase === "wander" && now >= this.nextCharge && gap < 270) {
      this.phase = "pulse";
      this.phaseUntil = now + 500;
    }
    this.maxSpeed = (this.phase === "charge" ? 8.6 : 2.1) * speedScale;
    this.maxForce = this.phase === "charge" ? 0.67 : 0.22;
    return this.phase === "charge" ? this.pursue(player, 12)
      : this.phase === "pulse" ? this.steer(createVector()) : this.wander(jitter * 0.7);
  }

  cooldown(now) {
    this.phase = "wander";
    this.nextCharge = now + 3000;
  }

  show() {
    const size = this.r * (this.phase === "pulse" ? 2.35 + 0.38 * sin(millis() * 0.045) : 2.2);
    image(SugarActor.sprites.get(this.kind), this.pos.x - size / 2, this.pos.y - size / 2, size, size);
    this.showDebug();
  }
}
