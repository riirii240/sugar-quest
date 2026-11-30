// Décor fixe d'un niveau, dessiné une seule fois hors écran.
class Scenery {
  static patchCount = 60;
  static flowerCount = 90;
  static starCount = 60;

  constructor({ ground, patch, flowers, night }) {
    this.layer = createGraphics(WORLD_WIDTH, WORLD_HEIGHT);
    this.layer.background(ground);
    this.layer.noStroke();
    this.drawPatches(patch);
    this.drawFlowers(flowers);
    if (night) this.drawSparkles();
  }

  drawPatches(patch) {
    this.layer.fill(patch);
    for (let i = 0; i < Scenery.patchCount; i++) {
      this.layer.ellipse(random(WORLD_WIDTH), random(WORLD_HEIGHT), random(40, 130), random(20, 60));
    }
  }

  drawFlowers(flowers) {
    const petals = 5;
    for (let i = 0; i < Scenery.flowerCount; i++) {
      const x = random(WORLD_WIDTH);
      const y = random(WORLD_HEIGHT);
      this.layer.fill(random(flowers));
      for (let p = 0; p < petals; p++) {
        const angle = p * TWO_PI / petals;
        this.layer.circle(x + Math.cos(angle) * 3, y + Math.sin(angle) * 3, 4);
      }
      this.layer.fill("#ffd166");
      this.layer.circle(x, y, 3);
    }
  }

  drawSparkles() {
    this.layer.fill(255, 250, 210, 170);
    for (let i = 0; i < Scenery.starCount; i++) {
      this.layer.circle(random(WORLD_WIDTH), random(WORLD_HEIGHT), random(1.5, 3.5));
    }
  }

  show() {
    image(this.layer, 0, 0, width, height);
  }

  // Libère le canvas caché quand on change de niveau.
  dispose() {
    this.layer.remove();
  }
}
