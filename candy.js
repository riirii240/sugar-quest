class Candy extends Vehicle {
  static sprites = new Map();

  static recipes = {
    wrapped: { points: 10, growth: 1, tint: "#db3980", outline: "#74214d" },
    lollipop: { points: 20, growth: 2, tint: "#9160dc", outline: "#4b2581" },
    macaron: { points: 30, growth: 3, tint: "#f89149", outline: "#884122" },
    heart: { points: 100, growth: 3, tint: "#e62d58", outline: "#831b45" },
  };

  constructor(x, y, kind = Candy.randomKind()) {
    super(x, y);
    this.kind = kind;
    if (!Candy.sprites.has(kind)) Candy.sprites.set(kind, Candy.createSprite(kind));
    Object.assign(this, Candy.recipes[kind]);
    this.r = 12;
    Tuning.set(this,"candy");
    this.phase = random(TWO_PI);
  }

  static randomKind() {
    const chance = random();
    if (chance < 0.05) return "heart";
    if (chance < 0.23) return "macaron";
    if (chance < 0.55) return "lollipop";
    return "wrapped";
  }

  applyBehaviors(monsters, detection, magnet, game) {
    let closest = null;
    let distance = detection;
    this.clearSteeringDebug();
    for (const monster of monsters) {
      const gap = this.pos.dist(monster.pos);
      if (gap < distance) {
        closest = monster;
        distance = gap;
      }
    }
    const profile = magnet ? "player" : closest ? "candyFlee" : "candy";
    Tuning.ease(this, profile, game, (game?.practice?.preySpeed ?? 1) * (magnet ? 0.95 : 1));
    if (magnet) this.applyForce(this.arrive(magnet.pos));
    else if (closest) this.applyForce(this.flee(closest.pos));
    else this.applyForce(this.wander(0.16, 30, 14));
  }

  // EXERCICE ARRIVE 4 — Dessiner le bonbon et son reflet.
  show(time) {
    SugarStyle.shadow(this.pos.x,this.pos.y,this.r * 2.44);
    push();
    translate(this.pos.x, this.pos.y);
    // Le cœur rare émet un anneau doré, même sans shader.
    if (this.kind === "heart") {
      const pulse = 0.5 + 0.5 * sin(time * 0.006);
      noFill();
      stroke(142, 70, 22, 125 + 80 * pulse);
      strokeWeight(1.5);
      circle(0, 0, 31 + 6 * pulse);
    }
    rotate(0.35 * sin(this.phase + time * 0.002));
    const sprite = Candy.sprites.get(this.kind);
    image(sprite, -this.r * 2, -this.r * 2, this.r * 4, this.r * 4);
    pop();
    this.showDebug();
  }

  static createSprite(kind) {
    const pg = createGraphics(48, 48);
    pg.pixelDensity(1);
    pg.translate(24, 24);
    const recipe = Candy.recipes[kind];
    pg.stroke(recipe.outline);
    pg.strokeWeight(2);
    pg.fill(recipe.tint);
    if (kind === "wrapped") Candy.showWrapped(pg);
    else if (kind === "lollipop") Candy.showLollipop(pg);
    else if (kind === "macaron") Candy.showMacaron(pg);
    else Candy.drawHeart(pg, 12);
    pg.noFill();
    pg.stroke(255, 252, 248, 205);
    pg.strokeWeight(1.8);
    pg.arc(-2, -1, 10, 9, PI + 0.4, PI + 1.65);
    return pg;
  }

  static showWrapped(pg) {
    for (const side of [-1, 1]) {
      pg.fill("#f14893");
      pg.quad(side * 6, -2, side * 16, -6, side * 15, 3, side * 7, 2);
      pg.line(side * 8, 0, side * 14, -3);
    }
    pg.fill(Candy.recipes.wrapped.tint);
    pg.ellipse(0, 0, 20, 16);
  }

  static showLollipop(pg) {
    pg.strokeWeight(3);
    pg.line(0, 8, 0, 18);
    pg.strokeWeight(1.3);
    pg.circle(0, 0, 22);
    pg.noFill();
    pg.stroke("#fff6ee");
    pg.beginShape();
    for (let i = 0; i <= 34; i++) {
      const angle = i * 0.33;
      const radius = i * 0.28;
      pg.vertex(radius * cos(angle), radius * sin(angle));
    }
    pg.endShape();
  }

  static showMacaron(pg) {
    pg.ellipse(0, -4, 25, 13);
    pg.ellipse(0, 4, 25, 13);
    pg.fill("#fff6ee");
    pg.rect(-11, -2, 22, 4, 2);
  }

  static drawHeart(pg, size) {
    pg.beginShape();
    pg.vertex(0, -size * 0.38);
    pg.bezierVertex(-size, -size * 1.35, -size * 1.33, 0, 0, size * 0.87);
    pg.bezierVertex(size * 1.33, 0, size, -size * 1.35, 0, -size * 0.38);
    pg.endShape(CLOSE);
  }
}
