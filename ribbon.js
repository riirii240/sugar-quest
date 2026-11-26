class Ribbon {
  // Les cinq positions locales de Sugar Ribbon.
  static offsets = [[-42, -36], [-42, 36], [-88, -72], [-88, 72], [-42, 0]];
  static maxLength = 12;
  static totalLimit = 40;

  constructor(leader, length, formation = false) {
    this.leader = leader;
    this.babies = [];
    this.targets = Ribbon.offsets.map(() => createVector());
    this.formation = formation;
    this.setLength(length);
  }

  get activeCount() {
    return this.formation ? Ribbon.offsets.length : this.length;
  }

  setLength(length) {
    this.length = constrain(length, 0, this.lengthLimit ?? Ribbon.maxLength);
    this.syncBabies();
  }

  toggleFormation() {
    this.formation = !this.formation;
    this.syncBabies();
  }

  syncBabies() {
    // Conserver les anneaux masqués par l'escadrille pour garder la croissance acquise.
    const count = max(this.length, this.activeCount);
    while (this.babies.length < count) {
      const anchor = this.babies.at(-1)?.pos ?? this.leader.pos;
      const separation = 18;
      const baby = new BabyMonster(anchor.x - separation * cos(this.leader.heading),
        anchor.y - separation * sin(this.leader.heading));
      baby.owner = this.leader;
      if (this.leader.prairieStyle) baby.expression = this.babies.length % 3;
      baby.champion = Boolean(this.leader.championInRibbon && this.babies.length === 0);
      this.leader.obstacleField?.place(baby);
      this.babies.push(baby);
    }
    this.babies.length = count;
  }

  update(settings, spacing = settings.tailSpacing, debug = false) {
    let previous = this.leader;
    for (let i = 0; i < this.activeCount; i++) {
      const baby = this.babies[i];
      const recoveryAnchor = this.length > Ribbon.maxLength && !this.formation ? previous : this.leader;
      if ((baby.pos.x - recoveryAnchor.pos.x) ** 2 + (baby.pos.y - recoveryAnchor.pos.y) ** 2 > 400 ** 2) {
        // Téléportation explicite près du chef quand le ruban décroche.
        const distance = recoveryAnchor === this.leader ? 12 + i * 4 : spacing;
        baby.pos.set(recoveryAnchor.pos.x - distance * cos(this.leader.heading),
          recoveryAnchor.pos.y - distance * sin(this.leader.heading));
        baby.vel.set(recoveryAnchor.vel);
        baby.acc.set(0, 0);
        baby.obstacleField?.clearOverlap(baby);
      }
      baby.r = this.formation ? 12 : lerp(15, 5, i / max(1, this.length - 1));
      baby.maxSpeed = this.formation ? max(settings.babySpeed, this.leader.maxSpeed + 3) : settings.babySpeed;
      if (baby.champion) baby.maxSpeed *= 1.08;
      baby.maxForce = settings.babyForce;
      baby.slowRadius = this.formation ? min(45, settings.slowRadius) : settings.slowRadius;
      if (this.formation) {
        const [x, y] = Ribbon.offsets[i];
        const target = this.targets[i].set(x, y).rotate(this.leader.heading).add(this.leader.pos);
        baby.follow(target, 0, false);
      } else {
        // Le chef guide le premier bébé. Chaque autre anneau vise le précédent.
        const separation = settings.babySeparation && this.length > 1
          ? baby.separateRibbon(this.babies, settings.babySeparation, i, this.leader.heading) : null;
        baby.follow(previous.pos, spacing, debug && i === 0, separation);
      }
      previous = baby;
    }
  }

  show(debug = false) {
    if (this.formation) {
      for (let i = 0; i < this.activeCount; i++) this.babies[i].show(false);
      if (Vehicle.debug) this.showTargets();
      return;
    }
    this.showLinks();
    for (let i = this.length - 1; i >= 0; i--) this.babies[i].show(debug && i === 0);
  }

  showLinks() {
    const ctx = drawingContext;
    ctx.save();
    strokeCap(ROUND);
    strokeJoin(ROUND);
    ctx.strokeStyle = this.leader.serpentStyle ? "rgba(242, 118, 169, 0.66)" : "rgba(157, 93, 219, 0.52)";
    let previous = this.leader.pos;
    for (let i = 0; i < this.length; i++) {
      const baby = this.babies[i];
      ctx.lineWidth = baby.r * 2;
      ctx.beginPath();
      ctx.moveTo(previous.x, previous.y);
      ctx.lineTo(baby.pos.x, baby.pos.y);
      ctx.stroke();
      previous = baby.pos;
    }
    ctx.restore();
  }

  showTargets() {
    push();
    stroke("#6b3a5c");
    strokeWeight(1);
    fill("#fff6ee");
    for (const target of this.targets) {
      beginShape();
      for (let i = 0; i < 10; i++) {
        const angle = i * PI / 5 - HALF_PI;
        const radius = i % 2 === 0 ? 6 : 2.6;
        vertex(target.x + cos(angle) * radius, target.y + sin(angle) * radius);
      }
      endShape(CLOSE);
    }
    pop();
  }

  resize(scaleX, scaleY) {
    for (const baby of this.babies) baby.pos.set(baby.pos.x * scaleX, baby.pos.y * scaleY);
  }
}
