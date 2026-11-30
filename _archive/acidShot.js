class AcidShot extends Vehicle {
  constructor(queen) {
    super(queen.pos.x, queen.pos.y);
    this.r = 9;
    Tuning.set(this,"shot");
    this.life = 450;
    this.returning = false;
  }

  advance(game) {
    Tuning.set(this,"shot",game);
    if (this.returning && game.touches(this, game.queen)) {
      game.hitQueen(millis());
      return false;
    }
    if (!this.returning && game.touches(this, game.player, .82)) {
      if (game.player.isDashing(game.elapsed)) {
        this.returning = true;
        this.vel.mult(-1);
      } else {
        if (game.elapsed >= game.invulnerableUntil) {
          if (game.bonusShield) game.bonusShield = false;
          else game.lives--;
          game.player.ribbon.setLength(floor(game.player.ribbon.length / 2));
          game.invulnerableUntil = game.elapsed + 1500;
          game.ui.flashDamage();
          if (!game.lives) game.finish(false);
        }
        return false;
      }
    }
    this.applyForce(this.pursue(this.returning ? game.queen : game.player, 7));
    this.update();
    return --this.life > 0;
  }

  show() {
    push();
    stroke(SugarStyle.ink);
    strokeWeight(this.r * 2 * SugarStyle.lineRatio);
    fill(this.returning ? "#ffd28a" : "#d5f76a");
    circle(this.pos.x, this.pos.y, this.r * 2);
    noStroke();
    fill(SugarStyle.cream);
    circle(this.pos.x - 2, this.pos.y - 3, 5);
    pop();
    this.showDebug();
  }
}
