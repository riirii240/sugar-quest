// Un anneau : il arrive à la distance d du précédent, ou sur sa place du V.
class SnakeRing extends Vehicle {
  static separationWeight = 0.15;
  static separationScale = 0.75;   // par rapport à d
  static slowRadiusScale = 2.2;    // zone de freinage, par rapport à d
  static avoidWeight = 0.8;        // plus faible que arrive, dont le poids est 1
  static avoidMargin = 11;
  static longestLink = 48;         // en V, au-delà, la ligne entre deux anneaux n'est plus dessinée
  static contactMargin = 8;
  static slotSlowRadius = 45;
  static colors = ["#8fe0b8", "#8fd3f0", "#c4b1f5", "#ffb3d1"];

  constructor(x, y) {
    super(x, y);
    this.previous = null; // maillon suivi : la tête ou un anneau
    this.next = null;
    this.aheadFrames = 3;
    this.slot = null;     // place dans le V, ou null dans la file
    this.r = 10;
  }

  // Taille et couleur selon la place dans le serpent : 0 près de la tête, 1 au bout de la queue.
  setPlace(progress) {
    const frontRadius = 16;
    const tailRadius = 7;
    const position = progress * (SnakeRing.colors.length - 1);
    const index = Math.min(Math.floor(position), SnakeRing.colors.length - 2);
    this.r = lerp(frontRadius, tailRadius, progress);
    this.largeurZoneEvitementDevantVaisseau = this.r + SnakeRing.avoidMargin;
    this.tint = lerpColor(color(SnakeRing.colors[index]), color(SnakeRing.colors[index + 1]), position - index);
  }

  applyBehaviors(world) {
    const { ringGap, ringSpeed, ringForce } = world.settings;
    this.maxSpeed = ringSpeed;
    this.maxForce = ringForce;
    const force = this.slot
      ? this.arrive(this.slot, SnakeRing.slotSlowRadius)
      : this.arrive(this.previous, ringGap * SnakeRing.slowRadiusScale, ringGap);
    this.applyWeighted(force, 1, "#2f9e6e");
    const separation = this.separate(world.snake.rings, ringGap * SnakeRing.separationScale);
    this.applyWeighted(separation, SnakeRing.separationWeight, "#3a86ff");
    this.applyWeighted(this.avoid(world.obstacles), SnakeRing.avoidWeight, "#ffd23f");
    this.applyWeighted(this.keepOut(world.obstacles, SnakeRing.contactMargin), 1, "#8d5524"); // en dernier
  }

  // =========================================================================
  // Dessin : chaque anneau dessine son morceau de la courbe du corps
  // =========================================================================

  // Contour, dessiné pour tous les anneaux avant les remplissages.
  showOutline() {
    push();
    this.drawPiece("#2f7d62", this.r * 2 + 6);
    pop();
  }

  show() {
    push();
    this.drawPiece(this.tint, this.r * 2);
    this.drawLink();
    pop();
    if (Vehicle.debug) this.drawDebug();
  }

  // Courbe entre les milieux des deux liens. En V, l'anneau est seul : c'est un disque.
  drawPiece(couleur, weight) {
    noFill();
    stroke(couleur);
    strokeWeight(weight);
    strokeCap(ROUND);
    strokeJoin(ROUND);
    if (this.slot) {
      point(this.pos.x, this.pos.y);
      return;
    }
    const start = this.isFirst ? this.previous.pos : p5.Vector.lerp(this.previous.pos, this.pos, 0.5);
    const end = this.next ? p5.Vector.lerp(this.pos, this.next.pos, 0.5) : this.pos;
    beginShape();
    vertex(start.x, start.y);
    quadraticVertex(this.pos.x, this.pos.y, end.x, end.y);
    endShape();
  }

  get isFirst() {
    return this.previous instanceof SnakeHead;
  }

  // Ligne semi-transparente, aussi large que l'anneau, aux bords arrondis (TP 3-Arrival).
  drawLink() {
    if (!this.linked || (this.slot && this.pos.dist(this.linked.pos) > SnakeRing.longestLink)) return;
    stroke(255, 255, 255, this.slot ? 80 : 45);
    strokeWeight(this.r * 2);
    strokeCap(ROUND);
    line(this.linked.pos.x, this.linked.pos.y, this.pos.x, this.pos.y);
  }

  // Le voisin relié par une ligne : le maillon précédent, ou l'anneau de devant dans le bras du V.
  get linked() {
    if (!this.slot || this.isFirst) return this.previous;
    return this.previous.previous;
  }

  drawDebug() {
    super.drawDebug();
    if (!this.slot) return;
    this.drawPoint(this.slot, "#ff7b00");
    push();
    stroke(255, 123, 0, 120);
    line(this.pos.x, this.pos.y, this.slot.x, this.slot.y);
    pop();
  }
}
