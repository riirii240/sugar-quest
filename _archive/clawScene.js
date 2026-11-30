class ClawScene extends World1Scene {
  roundGoal() { return 10; }

  campaignOptions() {
    return [["clawSpeed","Vitesse de la pince (u/s)",25,80,.5,Tuning.profiles.claw[0]], ["clawForce","Agilité de la pince (s⁻¹)",4,16,.1,Tuning.profiles.claw[1]],
      ["toys", "Nombre de peluches", 6, 18, 1, 15]];
  }

  applyCampaignOptions() {
    if (!this.claw) return;
    Tuning.set(this.claw,"claw",this);
    const count = this.tuning.toys ?? 15;
    while (this.toys.length < count) this.toys.push(this.makeToy(-1));
    this.toys.length = count;
  }
  skyMood() { return 2; }

  populate() {
    this.musicTheme = 4;
    this.ui.root.addClass("claw-ui");
    this.paintCabinet();
    this.toyGrid ??= new SpatialHash(40);
    this.centerAim ??= createVector();
    this.clawAim ??= createVector();
    this.readyUntil = millis() + 3000;
    this.finishOnQuota = false;
    this.party = [this.player];
    this.player.pos.set(width / 2, height / 2);
    this.claw = new Vehicle(width / 2, height / 2);
    Tuning.set(this.claw,"claw",this);
    this.claw.slowRadius = 55;
    this.claw.r = 37;
    this.toys = Array.from({ length: 15 + 2 * (this.difficulty ?? 0) }, (_, i) => this.makeToy(i));
    this.drop = null;
    this.gold = false;
    if (this.tuning) this.applyCampaignOptions();
  }

  makeToy(index) {
    const toy = new Candy(random(width * .22, width * .78), random(height * .28, height * .77));
    toy.gold = index === 0;
    toy.r *= 1.35;
    Tuning.set(toy,"toy",this);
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
    Tuning.set(claw,"claw",this);
    const aim = this.clawAim.set(constrain(this.pointer.x, width * .19, width * .81),
      constrain(this.pointer.y, height * .24, height * .82));
    claw.applyForce(claw.arrive(this.drop === null ? aim : claw.pos));
    claw.update();
  }

  moveWorld() {
    this.toyGrid.rebuild(this.toys);
    this.centerAim.set(width / 2,height * .54);
    for (const toy of this.toys) {
      const forces = toy.flockForces(this.toyGrid.near(toy.pos,35), 35);
      toy.applyForce(forces.separation.mult(.36),1);
      const distance = toy.pos.dist(this.claw.pos);
      const inside = toy.pos.x > width * .18 && toy.pos.x < width * .82 &&
        toy.pos.y > height * .24 && toy.pos.y < height * .82;
      const cover = distance < 84 ? this.toys.find(other => other !== toy &&
        other.pos.dist(toy.pos) < 75 && other.pos.dist(this.claw.pos) < distance) : null;
      let steering = toy.wander(.28);
      if (!inside) steering = toy.arrive(this.centerAim);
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
    this.eaten++;
    this.score += points;
    this.biteEffects(toy, points);
    toy.pos.set(random(width * .22,width * .78),random(height * .28,height * .77));
    toy.vel.set(0,0);
    toy.gold = false;
    toy.motionStep = -1;
  }

  handlePickups() {}
  restock() {}
  click() {}
  nextLevel() { this.advance?.(this.gold); }

  resize(sx, sy) {
    this.paintCabinet();
    for (const actor of [this.claw, ...this.toys]) actor.pos.set(actor.pos.x * sx, actor.pos.y * sy);
  }

  paintCabinet() {
    this.cabinet?.remove();
    const pg = this.cabinet = createGraphics(width,height);
    pg.pixelDensity(pixelDensity());
    pg.rectMode(CENTER);
    const palette = SugarStyle.themes.claw;
    pg.stroke(palette[1]); pg.strokeWeight(min(width,height) * SugarStyle.lineRatio); pg.fill(palette[0]);
    pg.rect(width / 2,height * .53,width * .72,height * .72,25);
    pg.noFill(); pg.stroke("#fff4ff"); pg.strokeWeight(3);
    pg.rect(width / 2,height * .53,width * .68,height * .67,18);
    pg.stroke("#ffffff67"); pg.strokeWeight(8);
    pg.line(width*.23,height*.31,width*.30,height*.22);
    pg.line(width*.25,height*.36,width*.36,height*.22);
    pg.noStroke(); pg.fill("#d76ba4");
    pg.rect(width*.73,height*.91,49,19,8);
    pg.fill("#7778a4"); pg.rect(width*.73,height*.89,6,23,2);
    pg.fill("#b64f96"); pg.circle(width*.73,height*.872,16);
  }

  show() {
    this.scenery.show(undefined,100,false,2);
    image(this.cabinet,0,0);
    push();
    for (const toy of this.toys) {
      if (toy.gold) {
        noStroke();
        fill("#fff286");
        circle(toy.pos.x, toy.pos.y, 34);
      }
      toy.show(this.elapsed);
    }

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
