class Target extends Vehicle {
  static sprites;

  constructor(x, y) {
    super(x, y);
    Target.sprites ??= [Target.createSprite(false), Target.createSprite(true)];
    this.hasWings = true;
    this.baseRadius = 34;
    this.setSize(1);
  }

  static createSprite(wings) {
    const pg = createGraphics(144, 82);
    pg.pixelDensity(1);
    pg.translate(72, 41);
    const r = 34;
    const colors = ["#fff1af", "#e5dcff", "#a8efe4", "#fff9fd"];
    // Les vermicelles gardent les mêmes positions d'une image à l'autre.
    const sprinkles = Array.from({ length: 16 }, (_, i) => ({
      angle: i * TWO_PI / 16 + random(-0.12, 0.12),
      distance: random(0.47, 0.78),
      rotation: random(TWO_PI),
      color: colors[i % colors.length]
    }));
    if (wings) for (const side of [-1, 1]) {
      pg.push();
      pg.translate(side * r * 0.85, -r * 0.15);
      pg.rotate(side * -0.5);
      pg.stroke("#d2e1f5");
      pg.strokeWeight(2);
      pg.fill("#ffffff");
      pg.ellipse(side * r * 0.45, -r * 0.15, r * 1.15, r * 0.55);
      pg.pop();
    }

    SugarStyle.outline(pg,"#e0a060",r * 2);
    pg.fill("#e0a060");
    pg.circle(0, 0, r * 2);
    pg.noStroke();
    pg.fill("#ff6fa5");
    pg.beginShape();
    for (let a = 0; a < TWO_PI; a += 0.12) {
      const radius = r * (0.84 + 0.055 * sin(7 * a));
      pg.vertex(cos(a) * radius, sin(a) * radius);
    }
    pg.endShape(CLOSE);
    pg.fill(255, 245, 252, 173);
    SugarStyle.gloss(pg,-r*.34,-r*.33,r*.60,r*.37);

    for (const sprinkle of sprinkles) {
      pg.push();
      pg.translate(cos(sprinkle.angle) * sprinkle.distance * r, sin(sprinkle.angle) * sprinkle.distance * r);
      pg.rotate(sprinkle.rotation);
      pg.fill(sprinkle.color);
      pg.rect(-3.5, -1, 7, 2, 1);
      pg.pop();
    }

    pg.stroke("#c98a44");
    pg.strokeWeight(2);
    pg.fill("#fff4d6");
    pg.circle(0, 0, r * 0.62);
    for (const side of [-1, 1]) {
      pg.stroke("#87546c");
      pg.strokeWeight(1);
      pg.fill("#ffffff");
      pg.circle(side * r * 0.36, -r * 0.55, 9);
      pg.noStroke();
      pg.fill("#3b2415");
      pg.circle(side * r * 0.36, -r * 0.55, 4);
    }
    return pg;
  }

  setSize(scale) {
    this.r = this.baseRadius * scale;
  }

  show() {
    SugarStyle.shadow(this.pos.x,this.pos.y,this.r * 2.2);
    const sprite = Target.sprites[Number(this.hasWings)];
    const scale = this.r / this.baseRadius;
    image(sprite, this.pos.x - sprite.width * scale / 2, this.pos.y - sprite.height * scale / 2,
      sprite.width * scale, sprite.height * scale);
    this.showDebug();
  }
}
