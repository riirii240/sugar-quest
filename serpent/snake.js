/**
 * Le serpent : une structure de données qui relie la tête et les anneaux (tous des Vehicle).
 * Il ne calcule aucun mouvement : il donne à chaque anneau son maillon précédent ou sa place dans le V.
 */
class Snake {
  static safeRings = 8;         // la tête peut toucher ces premiers anneaux sans danger
  static biteScale = 0.38;      // part des rayons qui doit se chevaucher pour mordre
  static settleFrames = 40;     // temps laissé aux anneaux pour reformer la file
  static vAngle = 0.5;          // demi-ouverture du V, en radians
  static vGap = 30;
  static vLength = 130;         // longueur maximale d'un bras
  static vFrames = 240;         // durée du V : 4 s
  static rechargeFrames = 360;  // puis 6 s de recharge
  static slotMargin = 8;

  constructor(x, y, ringCount, gap) {
    this.head = new SnakeHead(x, y);
    this.rings = Array.from({ length: ringCount }, (_, i) => new SnakeRing(x - (i + 1) * gap, y));
    this.isV = false;
    this.settleLeft = 0;
    this.vLeft = 0;
    this.rechargeLeft = 0;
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

  // Retire un seul anneau : les suivants se raccrochent.
  lose(ring) {
    this.rings.splice(this.rings.indexOf(ring), 1);
    this.relink();
  }

  // Sans effet pendant la recharge. Toute sortie du V, même avant la fin, lance une recharge complète.
  toggleV() {
    if (this.isV) this.leaveV();
    else if (this.rechargeLeft === 0) {
      this.isV = true;
      this.vLeft = Snake.vFrames;
    }
  }

  leaveV() {
    this.isV = false;
    this.settleLeft = Snake.settleFrames;
    this.rechargeLeft = Snake.rechargeFrames;
  }

  // Jauge du V, entre 0 et 1 : temps restant, ou recharge.
  get gauge() {
    return this.isV ? this.vLeft / Snake.vFrames : 1 - this.rechargeLeft / Snake.rechargeFrames;
  }

  // Avant chaque image : durées du V, et places qui suivent la tête.
  beginStep(obstacles) {
    if (this.settleLeft > 0) this.settleLeft--;
    if (this.rechargeLeft > 0) this.rechargeLeft--;
    if (this.isV) {
      if (this.vLeft === 0) this.leaveV();
      else this.vLeft--;
    }
    this.rings.forEach((ring, i) => {
      ring.slot = this.isV ? this.freeSlot(this.slotOf(i), ring.r, obstacles) : null;
    });
    this.head.showsV(this.gauge, this.isV);
  }

  // Une place reste dans le monde et hors des obstacles.
  freeSlot(slot, radius, obstacles) {
    for (const obstacle of obstacles) {
      const away = p5.Vector.sub(slot, obstacle.pos);
      const reach = obstacle.r + radius + Snake.slotMargin;
      if (away.mag() < reach) slot = away.setMag(reach).add(obstacle.pos);
    }
    return createVector(constrain(slot.x, radius, width - radius), constrain(slot.y, radius, height - radius));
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
