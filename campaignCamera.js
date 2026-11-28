class CampaignCamera {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.zoom = .92;
  }

  follow(actor, alpha, dt, combo, snap = false) {
    const x = actor.renderX(alpha);
    const y = actor.renderY(alpha);
    const blend = snap ? 1 : 1 - exp(-dt / 125);
    this.zoom = lerp(this.zoom, .92 + min(3, combo - 1) * .008, blend);
    const visibleWidth = width / this.zoom;
    const visibleHeight = height / this.zoom;
    const hud = min(115, height * .20) / this.zoom;
    const desiredX = constrain(x + actor.vel.x * .215 - visibleWidth / 2, 0, max(0, arenaWidth() - visibleWidth));
    const desiredY = constrain(y + actor.vel.y * .215 - (visibleHeight + hud) / 2,
      -hud, max(0, arenaHeight() - visibleHeight));
    this.x = lerp(this.x, desiredX, blend);
    this.y = lerp(this.y, desiredY, blend);

  }

  begin(shake = 0) {
    push();
    this.reducedMotion ??= matchMedia("(prefers-reduced-motion: reduce)");
    const motion = this.reducedMotion.matches ? 0 : shake;
    translate(sin(frameCount * 1.37) * motion, cos(frameCount * 1.57) * motion);
    scale(this.zoom);
    translate(-this.x, -this.y);
  }

  visible(actor) {
    const r = actor.r + (Vehicle.debug ? 430 : 80);
    return actor.pos.x >= this.x - r && actor.pos.x <= this.x + width / this.zoom + r &&
      actor.pos.y >= this.y - r && actor.pos.y <= this.y + height / this.zoom + r;
  }

  worldX(x) { return x / this.zoom + this.x; }
  worldY(y) { return y / this.zoom + this.y; }

  map(game, actor) {
    const w = min(144, width * .23);
    const h = w * .62;
    const x = width - w - 14;
    const y = height - h - 14;
    const sx = w / arenaWidth();
    const sy = h / arenaHeight();
    push();
    noStroke();
    fill("#fff0fae9");
    rect(x - 4, y - 4, w + 8, h + 8, 8);
    translate(x, y);
    if (game.maze) {
      image(game.maze.mapLayer, 0, 0, w, h);
      fill(game.eaten >= game.goal ? "#37ab75" : "#865297");
      circle(game.exit.x * sx, game.exit.y * sy, 6);
    } else {
      fill("#d2aed1");
      for (const obstacle of game.field?.obstacles ?? []) ellipse(obstacle.pos.x * sx, obstacle.pos.y * sy,
        max(3, obstacle.r * 2 * sx), max(3, obstacle.r * 2 * sy));
      fill("#fff8ae");
      for (const prey of game.prey) if (prey instanceof Target) circle(prey.pos.x * sx, prey.pos.y * sy, 3);
      fill("#cc436c");
      for (const danger of game.dangers) circle(danger.pos.x * sx, danger.pos.y * sy, 3);
      if (game.queen) circle(game.queen.pos.x * sx, game.queen.pos.y * sy, 7);
    }
    noFill();
    stroke("#663b749a");
    rect(this.x * sx, max(0,this.y) * sy, width * sx / this.zoom, min(arenaHeight(), height / this.zoom + min(0,this.y)) * sy);
    noStroke();
    fill("#703eaa");
    circle(actor.pos.x * sx, actor.pos.y * sy, 6);
    pop();
  }
}
