/**
 * Le Baron Réglisse, boss des Collines. Il faut le toucher trois fois avec un dash.
 *
 * Son cycle : poursuite -> arrêt (il vise) -> charge en ligne droite -> repos.
 * TP d'origine : 2-PursueEvade (poursuite de la position future), 3-Arrival (arrêt), 1-Seek (charge).
 */
class PrairieBoss extends Vehicle {
  static maxHealth = 3;
  static sprite;

  // Durée de chaque phase en millisecondes, dans l'ordre du cycle.
  static phases = { chase: 3400, aim: 800, charge: 900, rest: 1400 };
  static nextPhase = { chase: "aim", aim: "charge", charge: "rest", rest: "chase" };

  constructor(x, y) {
    super(x, y);
    this.r = this.baseRadius = 62;
    this.health = PrairieBoss.maxHealth;
    this.phase = "chase";
    this.phaseEnd = null;
    this.stunnedUntil = -Infinity;
    this.heading = 0;
    this.chargeTarget = createVector();
    PrairieBoss.sprite ??= PrairieBoss.paint();
  }

  get defeated() {
    return this.health <= 0;
  }

  isStunned(now) {
    return now < this.stunnedUntil;
  }

  // Renvoie false si le coup ne compte pas : le Baron est déjà étourdi ou vaincu.
  hit(now, attacker) {
    if (this.defeated || this.isStunned(now)) {
      return false;
    }
    this.health--;
    this.stunnedUntil = now + 1800;
    this.setPhase("rest", now);
    const push = p5.Vector.sub(this.pos, attacker.pos);
    this.vel.set(push.setMag(this.maxSpeed));
    return true;
  }

  setPhase(phase, now) {
    this.phase = phase;
    this.phaseEnd = now + PrairieBoss.phases[phase];
  }

  move(game) {
    this.clearSteeringDebug();
    const now = game.elapsed;
    this.phaseEnd ??= now + PrairieBoss.phases.chase;
    if (now >= this.phaseEnd) {
      this.setPhase(PrairieBoss.nextPhase[this.phase], now);
      if (this.phase === "aim") {
        game.effects?.play("alert");
      }
      if (this.phase === "charge") {
        this.lockTarget(game.player);
      }
    }
    Tuning.set(this, this.phase === "charge" ? "bossCharge" : "boss", game);
    this.applyForce(this.steeringForce(game.player, now));
    this.update();
    this.pos.x = constrain(this.pos.x, this.r, arenaWidth() - this.r);
    this.pos.y = constrain(this.pos.y, this.r, arenaHeight() - this.r);
  }

  // La charge vise loin derrière le joueur : elle part droit et peut être esquivée de côté.
  lockTarget(player) {
    const direction = p5.Vector.sub(player.pos, this.pos).setMag(2000);
    this.chargeTarget.set(p5.Vector.add(this.pos, direction));
  }

  steeringForce(player, now) {
    if (this.isStunned(now) || this.phase === "aim" || this.phase === "rest") {
      return this.steer(createVector());
    }
    return this.phase === "charge" ? this.seek(this.chargeTarget) : this.pursue(player, 14);
  }

  static paint() {
    const pg = createGraphics(180, 180);
    pg.pixelDensity(1);
    pg.translate(90, 98);
    SugarStyle.outline(pg, "#5b3762", 130);
    pg.fill("#5b3762");
    pg.ellipse(0, 2, 138, 122);
    pg.noFill();
    pg.stroke("#b579bd");
    pg.strokeWeight(4);
    for (let i = -2; i <= 2; i++) {
      pg.arc(i * 20, -4, 50, 100, -1.5, 1.5);
    }
    pg.noStroke();
    pg.fill("#ffd77a");
    pg.beginShape();
    const crown = [[-38, -50], [-44, -86], [-20, -66], [0, -92], [20, -66], [44, -86], [38, -50]];
    for (const [x, y] of crown) {
      pg.vertex(x, y);
    }
    pg.endShape(CLOSE);
    pg.fill("#fff4ed");
    pg.ellipse(-22, -8, 32, 27);
    pg.ellipse(22, -8, 32, 27);
    pg.fill("#582747");
    pg.circle(-18, -5, 12);
    pg.circle(18, -5, 12);
    pg.fill("#f090b8");
    pg.arc(0, 26, 40, 22, PI, TWO_PI);
    return pg;
  }

  show(now) {
    const isStunned = this.isStunned(now);
    const size = this.r * 2.6;
    SugarStyle.shadow(this.pos.x, this.pos.y, this.r * 2.3);
    if (isStunned || this.phase === "aim") {
      push();
      noFill();
      stroke(isStunned ? "#ffda80" : "#e4325f");
      strokeWeight(5);
      circle(this.pos.x, this.pos.y, this.r * 2.4);
      pop();
    }
    image(PrairieBoss.sprite, this.pos.x - size / 2, this.pos.y - size * 0.54, size, size);
    this.showDebug();
  }
}
