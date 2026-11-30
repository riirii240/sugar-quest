class AcidQueen extends Vehicle {
  static sprite;
  static healthBars = [3, 4, 5];

  constructor(x, y) {
    super(x, y);
    this.r = SugarStyle.baseRadius * SugarStyle.size.boss * .72;
    this.phase = 0;
    this.health = AcidQueen.healthBars.slice();
    this.hitUntil = 0;
    this.nextSummon = 3200;
    this.nextPillar = 5600;
    if (!AcidQueen.sprite) AcidQueen.sprite = AcidQueen.paint();
  }

  static paint() {
    const pg = createGraphics(158, 158);
    pg.pixelDensity(1);
    pg.translate(79, 88);
    SugarStyle.outline(pg,"#a1dc50",105);
    pg.fill("#a1dc50");
    for (let i = 0; i < 10; i++) {
      const angle = i * TWO_PI / 10;
      pg.circle(cos(angle) * 39, sin(angle) * 39, 30);
    }
    pg.fill("#9ad54d");
    pg.circle(0, 0, 102);
    pg.fill("#b4e775");
    pg.ellipse(-13, -17, 67, 49);
    SugarStyle.gloss(pg,-19,-18,41,28);
    pg.fill("#fdd589");
    pg.stroke("#964a62");
    pg.beginShape();
    for (const [x, y] of [[-28,-40],[-34,-72],[-15,-56],[0,-80],[15,-56],[34,-72],[28,-40]]) pg.vertex(x,y);
    pg.endShape(CLOSE);
    pg.strokeWeight(2);
    pg.fill("#ee88ad");
    pg.circle(0, -60, 10);
    pg.fill("#fff5f4");
    pg.ellipse(-18, -9, 25, 19);
    pg.ellipse(18, -9, 25, 19);
    pg.noStroke();
    pg.fill("#57334e");
    pg.circle(-14, -7, 9);
    pg.circle(14, -7, 9);
    pg.fill("#773750");
    pg.arc(0, 18, 31, 21, 0, Math.PI);
    return pg;
  }

  get defeated() {
    return this.phase >= this.health.length;
  }

  // TP: 2-PursueEvade — Anticiper davantage à chaque phase du boss.
  hunt(player, now, game) {
    if (this.defeated) return;
    this.clearSteeringDebug();
    const charging = this.phase > 0 && now % 7600 > 6500;
    Tuning.set(this,charging ? "bossCharge" : "boss",game,game.tuning?.bossSpeed);
    if (now >= this.hitUntil) this.applyForce(this.pursue(player, 10 + 4 * this.phase));
    else this.applyForce(this.steer(createVector()));
    this.update();
  }

  hit(now) {
    if (this.defeated || now < this.hitUntil) return false;
    this.health[this.phase]--;
    this.hitUntil = now + 670;
    if (this.health[this.phase] === 0) {
      this.phase++;
      this.hitUntil = now + 820;
      this.nextSummon = now;
      this.nextPillar = now + 720;
    }
    return true;
  }

  show(now) {
    SugarStyle.shadow(this.pos.x,this.pos.y,this.r * 2.26);
    const stunned = now < this.hitUntil;
    const pulse = stunned ? 1 + 0.04 * sin(millis() * 0.045) : 1;
    const size = this.r * 2.6 * pulse;
    if (stunned || this.phase > 0) {
      push();
      noFill();
      stroke(stunned ? "#ffda80ca" : "#c67ede88");
      strokeWeight(stunned ? 4 : 2);
      circle(this.pos.x, this.pos.y, this.r * 2.22 * pulse);
      pop();
    }
    image(AcidQueen.sprite, this.pos.x - size / 2, this.pos.y - size * 0.56, size, size);
    this.showDebug();
  }
}
