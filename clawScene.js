class ClawScene extends World1Scene {
  roundGoal() { return 10; }

  campaignOptions() {
    return [["speed", "Vitesse de la pince", 3, 12, .1, 7], ["force", "Force de la pince", .2, 1.5, .05, .8],
      ["toys", "Nombre de peluches", 6, 18, 1, 15]];
  }

  applyCampaignOptions() {
    if (!this.claw) return;
    this.claw.maxSpeed = this.tuning.speed ?? 7;
    this.claw.maxForce = this.tuning.force ?? .8;
    const count = this.tuning.toys ?? 15;
    while (this.toys.length < count) this.toys.push(this.makeToy(-1));
    this.toys.length = count;
  }
  skyMood() { return 2; }

  populate() {
    this.musicTheme = 4;
    this.readyUntil = millis() + 3000;
    this.finishOnQuota = false;
    this.party = [this.player];
    this.player.pos.set(width / 2, height / 2);
    this.claw = new Vehicle(width / 2, height / 2);
    this.claw.maxSpeed = this.tuning?.speed ?? 7;
    this.claw.maxForce = .8;
    this.claw.slowRadius = 55;
    this.claw.r = 37;
    this.toys = Array.from({ length: 15 }, (_, i) => this.makeToy(i));
    this.drop = null;
    this.gold = false;
    if (this.tuning) this.applyCampaignOptions();
  }

  makeToy(index) {
    const toy = new Candy(random(width * .22, width * .78), random(height * .28, height * .77));
    toy.gold = index === 0;
    toy.maxSpeed = 1.75;
    toy.maxForce = .17;
    return toy;
  }

  update(x, y, dt, now) {
    super.update(x, y, dt, now);
    if (this.state === "play" && this.elapsed >= 30000) this.finish(true);
  }

  canFinishRound() { return false; }
  objectiveText() { return max(0, ceil((30000 - this.elapsed) / 1000)) + " s · " + this.eaten + " peluches"; }

  keyDown(event) {
    if (event.code === "Space" && !event.repeat && this.state === "play" && millis() >= this.readyUntil) {
      this.drop ??= this.elapsed + 380;
      return false;
    }
    return super.keyDown(event);
  }

  moveParty() {
    const claw = this.claw;
    const aim = createVector(constrain(this.pointer.x, width * .19, width * .81),
      constrain(this.pointer.y, height * .24, height * .82));
    claw.applyForce(claw.arrive(this.drop === null ? aim : claw.pos));
    claw.update();
  }

  moveWorld() {
    for (const toy of this.toys) {
      const forces = toy.flockForces(this.toys, 35);
      toy.applyForce(forces.separation.mult(.8));
      const distance = toy.pos.dist(this.claw.pos);
      const inside = toy.pos.x > width * .18 && toy.pos.x < width * .82 &&
        toy.pos.y > height * .24 && toy.pos.y < height * .82;
      const cover = distance < 84 ? this.toys.find(other => other !== toy &&
        other.pos.dist(toy.pos) < 75 && other.pos.dist(this.claw.pos) < distance) : null;
      let steering = toy.wander(.28);
      if (!inside) steering = toy.arrive(createVector(width / 2, height * .54));
      else if (cover) steering = toy.hide(this.claw, [cover]) ?? toy.evade(this.claw, 6);
      else if (distance < 84) steering = toy.evade(this.claw, 6);
      toy.applyForce(steering);
      toy.update();
    }
  }

  capture() {
    if (this.drop === null || this.elapsed < this.drop) return;
    this.drop = null;
    const index = this.toys.findIndex(toy => this.touches(toy, this.claw));
    if (index < 0) return;
    const toy = this.toys[index];
    const points = toy.gold ? 400 : 150;
    this.gold ||= toy.gold;
    this.toys[index] = this.makeToy(-1);
    this.eaten++;
    this.score += points;
    this.biteEffects(toy, points);
  }

  handlePickups() {}
  restock() {}
  click() {}
  nextLevel() { this.advance?.(this.gold); }

  resize(sx, sy) {
    for (const actor of [this.claw, ...this.toys]) actor.pos.set(actor.pos.x * sx, actor.pos.y * sy);
  }

  show() {
    this.scenery.show([], 100, false, 2);
    push();
    rectMode(CENTER);
    stroke("#f184b4");
    strokeWeight(16);
    fill("#a3ddeb");
    rect(width / 2, height * .53, width * .72, height * .72, 25);
    noFill();
    stroke("#fff3ff");
    strokeWeight(3);
    rect(width / 2, height * .53, width * .68, height * .67, 18);
    for (const toy of this.toys) {
      if (toy.gold) {
        noStroke();
        fill("#fff286");
        circle(toy.pos.x, toy.pos.y, 34);
      }
      toy.show();
    }
    noStroke();
    fill("#d96ea7");
    rect(width * .73, height * .91, 49, 19, 8);
    fill("#7778a4");
    rect(width * .73, height * .89, 6, 23, 2);
    fill("#b64f96");
    circle(width * .73, height * .872, 16);
    const { x, y } = this.claw.pos;
    stroke("#8459aa");
    strokeWeight(5);
    const reach = this.drop === null ? 0 : max(0, 18 * (this.drop - this.elapsed) / 380);
    line(x, height * .18, x, y - reach);
    line(x, y - reach, x - 14, y + 17);
    line(x, y - reach, x + 14, y + 17);
    pop();
    this.claw.showDebug();
    for (const effect of this.explosions) effect.show();
    for (const popup of this.popups) popup.show();
  }
}
