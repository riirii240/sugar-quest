class CakeObstacle extends Vehicle {
  static sprites = new Map();

  constructor(x, y, radius, kind, rolling = false) {
    super(x, y);
    this.r = radius;
    this.kind = kind;
    this.rolling = rolling;
    Tuning.set(this,"rolling",undefined,Number(rolling));
    if (!CakeObstacle.sprites.has(kind)) CakeObstacle.sprites.set(kind, CakeObstacle.paint(kind));
  }

  static paint(kind) {
    const pg = createGraphics(144, 144);
    pg.pixelDensity(1);
    pg.translate(72, 72);
    SugarStyle.outline(pg,"#d88eac",133);
    if (kind === "cone") {
      pg.fill("#c25a85"); pg.ellipse(0,40,123,31);
      pg.fill("#ffa76c"); pg.triangle(-40,40,0,-62,40,40);
      pg.noStroke(); pg.fill("#fff3d5");
      pg.quad(-22,-4,22,-4,31,17,-31,17);
      return pg;
    }
    if (kind === "cloud") {
      pg.fill("#e1d1fa");
      pg.circle(0, 0, 132);
      pg.noStroke();
      pg.fill("#fff7fe");
      pg.ellipse(-19, -8, 70, 57);
      pg.ellipse(16, -16, 74, 66);
      pg.ellipse(9, 14, 89, 60);
      return pg;
    }
    if (kind === "cup") {
      pg.noFill();
      pg.stroke("#ad7385");
      pg.strokeWeight(13);
      pg.arc(36, 0, 49, 47, -HALF_PI, HALF_PI);
      pg.stroke("#fff0dd");
      pg.strokeWeight(4);
      pg.fill("#d990ab");
      pg.ellipse(-8, 0, 105, 119);
      pg.fill("#8b4f49");
      pg.ellipse(-9, -17, 78, 68);
      pg.noFill();
      pg.stroke("#f1d19c");
      pg.arc(-14, -21, 44, 31, PI, TWO_PI);
      return pg;
    }
    const colors = { cake: ["#d88eac", "#ffbfdf"], chocolate: ["#894f4d", "#c37864"],
      lollipop: ["#ac74dc", "#efb5ff"], rolling: ["#f28f6f", "#ffd19c"] };
    const [body, icing] = colors[kind];
    pg.fill(body);
    pg.circle(0, 0, 133);
    pg.noStroke();
    pg.fill(icing);
    pg.circle(0, -5, 102);
    SugarStyle.gloss(pg,-22,-16,35,24);
    if (kind === "lollipop" || kind === "rolling") {
      pg.noFill();
      pg.stroke("#fff5db");
      pg.strokeWeight(6);
      pg.beginShape();
      for (let i = 0; i <= 50; i++) {
        const angle = i * 0.29;
        const radius = i * 0.92;
        pg.vertex(cos(angle) * radius, sin(angle) * radius - 5);
      }
      pg.endShape();
    } else {
      pg.fill(body);
      pg.rect(-44, -22, 88, 9, 4);
      pg.rect(-40, 8, 80, 9, 4);
      pg.fill("#fff2da");
      pg.ellipse(-22, -36, 29, 9);
      pg.ellipse(12, 31, 24, 7);
    }
    return pg;
  }

  advance() {
    if (!this.rolling) return;
    const margin = this.r + 25;
    const goal = this.pos.x < margin || this.pos.x > arenaWidth() - margin
      || this.pos.y < margin || this.pos.y > arenaHeight() - margin;
    this.applyForce(goal ? this.seek(createVector(arenaWidth() / 2, arenaHeight() / 2)) : this.wander(0.18, 34, 15));
    this.update();
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y);
    if (this.rolling) rotate(this.pos.x * 0.045);
    const size = this.r * 2.16;
    image(CakeObstacle.sprites.get(this.kind), -size / 2, -size / 2, size, size);
    pop();
    if (this.rolling) this.showDebug();
  }
}
