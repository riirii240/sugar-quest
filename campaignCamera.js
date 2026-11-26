class CampaignCamera {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.zoom = 1;
  }

  follow(actor, alpha, dt, combo, snap = false) {
    const x = actor.renderX(alpha);
    const y = actor.renderY(alpha);
    const blend = snap ? 1 : 1 - exp(-dt / 125);
    const desiredX = constrain(x + actor.vel.x * 13 - width / 2, 0, max(0, arenaWidth() - width));
    const desiredY = constrain(y + actor.vel.y * 13 - height / 2, 0, max(0, arenaHeight() - height));
    this.x = lerp(this.x, desiredX, blend);
    this.y = lerp(this.y, desiredY, blend);
    this.zoom = lerp(this.zoom, 1 + min(3, combo - 1) * .009, blend);
  }

  begin(shake = 0) {
    push();
    this.reducedMotion ??= matchMedia("(prefers-reduced-motion: reduce)");
    const motion = this.reducedMotion.matches ? 0 : shake;
    translate(width / 2 + sin(frameCount * 1.37) * motion, height / 2 + cos(frameCount * 1.57) * motion);
    scale(this.zoom);
    translate(-width / 2 - this.x, -height / 2 - this.y);
  }

  visible(actor) {
    const r = actor.r + (Vehicle.debug ? 430 : 80);
    return actor.pos.x >= this.x - r && actor.pos.x <= this.x + width + r &&
      actor.pos.y >= this.y - r && actor.pos.y <= this.y + height + r;
  }

  worldX(x) { return (x - width / 2) / this.zoom + width / 2 + this.x; }
  worldY(y) { return (y - height / 2) / this.zoom + height / 2 + this.y; }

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
    } else if (game.path) {
      image(game.path.mapLayer, 0, 0, w, h);
      for (const car of game.cars) {
        fill(car.paint);
        circle(car.pos.x * sx, car.pos.y * sy, 4);
      }
      const gate = game.path.points[game.car.nextGate];
      fill("#fffb94");
      circle(gate.x * sx, gate.y * sy, 6);
    }
    else {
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
    rect(this.x * sx, this.y * sy, width * sx, height * sy);
    noStroke();
    fill("#703eaa");
    circle(actor.pos.x * sx, actor.pos.y * sy, 6);
    pop();
  }
}
