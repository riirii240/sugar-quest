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
    this.left = [];
    this.right = [];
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
      baby.r = this.formation ? 12 : lerp(15, 15 * .45, i / max(1, this.length - 1));
      if (this.leader.serpentStyle) baby.expression = 0;
      Tuning.set(baby,"baby",settings.game,baby.champion ? 1.08 : 1);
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
        if (this.leader.serpentStyle) this.constrainRing(baby,previous,spacing);
      }
      previous = baby;
    }
  }

  constrainRing(baby,previous,spacing) {
    const dx = baby.pos.x - previous.pos.x;
    const dy = baby.pos.y - previous.pos.y;
    const angle = dx*dx + dy*dy > .001 ? atan2(dy,dx) : this.leader.heading + PI;
    const obstacles = baby.obstacleField?.obstacles;
    // Essayer le rayon courant, puis les angles voisins si ce rayon entre dans un obstacle.
    for (let i = 0; i < 25; i++) {
      const turn = i ? ceil(i/2) * PI/12 * (i%2 ? 1 : -1) : 0;
      const x = previous.pos.x + spacing*cos(angle + turn);
      const y = previous.pos.y + spacing*sin(angle + turn);
      if (obstacles?.some(o => (x-o.pos.x)**2 + (y-o.pos.y)**2 < (o.r+baby.r)**2)) continue;
      baby.pos.set(x,y);
      return;
    }
  }

  show(debug = false) {
    if (this.formation) {
      for (let i = 0; i < this.activeCount; i++) this.babies[i].show(false);
      if (Vehicle.debug) this.showTargets();
      return;
    }
    if (this.leader.serpentStyle) this.showCurve();
    else this.showLinks();
    for (let i = this.length - 1; i >= 0; i--) this.babies[i].show(debug && i === 0);
  }

  showCurve() {
    if (!this.length) return;
    const left = this.left, right = this.right;
    for (let i = 0; i <= this.length; i++) {
      const center = i ? this.babies[i-1] : this.leader;
      const previous = i > 1 ? this.babies[i-2] : this.leader;
      const next = this.babies[min(i,this.length-1)];
      const dx = next.pos.x-previous.pos.x, dy = next.pos.y-previous.pos.y;
      const scale = (i ? center.r : this.babies[0].r) / max(.01,Math.hypot(dx,dy));
      (left[i] ??= createVector()).set(center.pos.x-dy*scale,center.pos.y+dx*scale);
      (right[i] ??= createVector()).set(center.pos.x+dy*scale,center.pos.y-dx*scale);
    }
    push(); noStroke(); fill("#e077b2b3");
    beginShape();
    curveVertex(right[0].x,right[0].y);
    for (let i = 0; i <= this.length; i++) curveVertex(left[i].x,left[i].y);
    for (let i = this.length; i >= 0; i--) curveVertex(right[i].x,right[i].y);
    curveVertex(left[0].x,left[0].y);
    curveVertex(left[1].x,left[1].y);
    endShape(CLOSE); pop();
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
