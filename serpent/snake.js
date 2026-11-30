/**
 * Le serpent : une structure de données qui relie la tête et les anneaux (tous des Vehicle).
 * Il ne calcule aucun mouvement : il donne à chaque anneau son maillon précédent ou sa place dans le V.
 */
class Snake {
  static safeRings = 8;         // la tête peut toucher ces premiers anneaux sans danger
  static biteScale = 0.42;      // part des rayons qui doit se chevaucher pour mordre
  static settleFrames = 100;    // temps laissé aux anneaux pour reformer la file
  static vAngle = 0.62;         // demi-ouverture du V, en radians
  static vGap = 30;
  static vLength = 300;         // longueur maximale d'un bras

  constructor(x, y, ringCount, gap) {
    this.head = new SnakeHead(x, y);
    this.rings = Array.from({ length: ringCount }, (_, i) => new SnakeRing(x - (i + 1) * gap, y));
    this.isV = false;
    this.settleLeft = 0;
    this.relink();
  }

  get length() {
    return this.rings.length;
  }

  get tail() {
    return this.rings[this.length - 1] || this.head;
  }

  // Ordre du dessin : la queue d'abord, la tête au-dessus.
  get vehicles() {
    return [...this.rings].reverse().concat(this.head);
  }

  relink() {
    this.rings.forEach((ring, i) => {
      ring.previous = this.rings[i - 1] || this.head;
      ring.next = this.rings[i + 1] || null;
      ring.setPlace(this.length === 1 ? 0 : i / (this.length - 1));
    });
  }

  grow() {
    const { x, y } = this.tail.pos;
    this.rings.push(new SnakeRing(x, y));
    this.relink();
  }

  // Coupe le serpent à l'anneau touché et retourne les anneaux perdus.
  cutAt(ring) {
    const lost = this.rings.splice(this.rings.indexOf(ring));
    this.relink();
    return lost;
  }

  toggleV() {
    this.isV = !this.isV;
    this.settleLeft = Snake.settleFrames;
  }

  // Avant chaque image : les places du V suivent la tête.
  beginStep() {
    if (this.settleLeft > 0) this.settleLeft--;
    this.rings.forEach((ring, i) => { ring.slot = this.isV ? this.slotOf(i) : null; });
  }

  // Un anneau sur deux dans chaque bras, de plus en plus loin derrière la tête.
  slotOf(index) {
    const ranks = Math.ceil(this.length / 2);
    const gap = Math.min(Snake.vGap, Snake.vLength / Math.max(1, ranks));
    const side = index % 2 === 0 ? -1 : 1;
    const distance = this.head.r + (Math.floor(index / 2) + 1) * gap;
    return p5.Vector.fromAngle(this.head.formationHeading + PI + side * Snake.vAngle, distance).add(this.head.pos);
  }

  // Vrai si la tête touche sa queue, au-delà de l'anneau 8.
  get bitesItself() {
    if (this.isV || this.settleLeft > 0) return false;
    return this.rings.slice(Snake.safeRings).some((ring) => {
      const reach = (this.head.r + ring.r) * Snake.biteScale;
      return this.head.distanceSqTo(ring) < reach * reach;
    });
  }

  // Qui peut manger : la tête, et aussi les anneaux quand ils sont en V.
  get mouths() {
    return this.isV ? [this.head, ...this.rings] : [this.head];
  }

  showOutline() {
    for (const ring of this.rings) ring.showOutline();
  }
}
