class BabyMonster extends Vehicle {
  static sprite;

  constructor(x, y) {
    super(x, y);
    if (!BabyMonster.sprite) BabyMonster.sprite = BabyMonster.createSprite();
  }

  static createSprite(expression = 0) {
    // Les 300 bébés peuvent partager le même dessin à toutes les tailles.
    const pg = createGraphics(48, 48);
    pg.pixelDensity(1);
    SugarStyle.outline(pg,"#ad75ec",45);
    pg.fill("#ad75ec");
    pg.circle(24, 24, 45);
    SugarStyle.gloss(pg,16,17,15,10);
    pg.noStroke();
    pg.fill("#dcb6ff");
    pg.ellipse(15, 13, 11, 6);
    pg.fill("#fff9ff");
    pg.circle(24, 22, 19);
    pg.fill("#492168");
    pg.circle(25, 23, 9);
    pg.fill("#ffffff");
    pg.circle(23.5, 21.5, 3);
    pg.fill("#7b3f8e");
    if (expression === 1) pg.ellipse(24, 32, 7, 8);
    else pg.arc(24, 32, 10, 7, expression === 2 ? PI : 0, expression === 2 ? TWO_PI : PI);
    return pg;
  }

  follow(target, distance, showDebug, separation) {
    this.arrivalDebug = null;
    this.applyForce(this.arrive(target, distance, showDebug));
    if (separation) this.applyForce(separation,1);
    this.update();
  }

  show(debug) {
    const { x, y } = this.pos;
    if (this.champion) {
      push();
      noStroke();
      fill("#ffd875aa");
      circle(x, y, this.r * 2.45);
      pop();
    }
    let sprite = BabyMonster.sprite;
    if (this.expression) {
      BabyMonster.variants ??= [];
      BabyMonster.variants[this.expression] ??= BabyMonster.createSprite(this.expression);
      sprite = BabyMonster.variants[this.expression];
    }
    image(sprite, x - this.r, y - this.r, this.r * 2, this.r * 2);
    if (debug) {
      this.showArrivalDebug();
      this.showDebug();
    }
  }
}
