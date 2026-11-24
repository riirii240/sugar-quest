class ArrivalScene {
  constructor(mode, settings) {
    this.mode = mode;
    this.rules = ARRIVAL_MODES[mode];
    this.settings = settings;
    this.banner = createDiv(this.rules.description).addClass("chase-banner");
    this.groups = this.rules.compare ? [this.makeGroup(0.25, 0), this.makeGroup(0.75, 25)]
      : [this.makeGroup(0.40)];
  }

  makeGroup(x, spacing) {
    const leader = new Monster(width * x, height * 0.56);
    const length = this.mode === "arrive" ? 0 : this.rules.length ?? this.settings.snakeLength;
    const ribbon = new Ribbon(leader, length, this.rules.formation);
    return { leader, ribbon, pointer: createVector(), spacing };
  }

  step(pointer) {
    const settings = this.settings;
    for (const [index, group] of this.groups.entries()) {
      const { leader, ribbon } = group;
      leader.setSize(settings.monsterSize);
      leader.maxSpeed = settings.monsterSpeed;
      leader.maxForce = settings.monsterForce;
      leader.slowRadius = settings.slowRadius;
      leader.stopDistance = settings.stopDistance;
      // Le même geste est reproduit dans les deux moitiés pour comparer d.
      group.pointer.set(this.rules.compare ? pointer.x * 0.5 + index * width * 0.5 : pointer.x, pointer.y);
      leader.pilot(group.pointer, null, 0);
      leader.update();
      leader.constrainEdges();
      ribbon.update(settings, group.spacing, Vehicle.debug);
    }
  }

  show(scenery) {
    scenery.show();
    for (const { leader, ribbon, spacing } of this.groups) {
      ribbon.show(Vehicle.debug);
      leader.show();
      if (this.rules.compare) {
        push();
        textAlign(CENTER);
        textSize(15);
        stroke("#fff6ee");
        strokeWeight(3);
        fill("#653787");
        const gap = leader.pos.dist(ribbon.babies[0].pos);
        text("d = " + spacing + " · écart " + gap.toFixed(1) + " px", leader.pos.x, leader.pos.y + leader.r + 23);
        pop();
      }
    }
  }

  setLength(length) {
    if (this.mode === "snake" || this.mode === "formation") this.groups[0].ribbon.setLength(length);
  }

  keyPressed(event) {
    if (event.repeat || event.key.toLowerCase() !== "f" || this.mode === "arrive" || this.rules.compare) return true;
    this.groups[0].ribbon.toggleFormation();
    return false;
  }

  resize(scaleX, scaleY) {
    for (const { leader, ribbon } of this.groups) {
      leader.pos.set(leader.pos.x * scaleX, leader.pos.y * scaleY);
      ribbon.resize(scaleX, scaleY);
    }
  }

  remove() {
    this.banner.remove();
  }
}
