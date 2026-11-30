// Un loup réglisse. Il rôde en lisière, chasse le mouton le plus isolé et fuit les dashs du berger.
class Wolf extends Vehicle {
  // Durées des états, en images
  static prowlFrames = 240;
  static huntFrames = 540;
  static scaredFrames = 240;
  static digestFrames = 360;

  static prowlSpeed = 1.2;
  static scaredSpeedScale = 1.4;
  static edgeWidth = 90;

  // Un mouton est isolé s'il a peu de voisins dans ce rayon.
  static isolationRadius = 90;
  static chooseEveryFrames = 30;

  static avoidWeight = 3;
  static wallWeight = 8;
  static boundariesWeight = 3;

  constructor(x, y) {
    super(x, y, Wolf.prowlSpeed, 0.14);
    this.r = 18;
    this.largeurZoneEvitementDevantVaisseau = this.r + 6;
    this.prey = null;
    this.facing = 1;
    this.setState("prowl", Wolf.prowlFrames * random(0.8, 1.2));
  }

  setState(state, frames) {
    this.state = state;
    this.stateLeft = frames;
    if (state !== "hunt") this.prey = null;
  }

  get isHunting() {
    return this.state === "hunt";
  }

  // =========================================================================
  // Choix des comportements, selon l'état
  // =========================================================================
  applyBehaviors(world) {
    this.changeState(world);
    if (this.state === "hunt") this.applyHunt(world);
    else if (this.state === "scared") this.applyScared(world);
    else this.applyProwl();

    this.applyWeighted(this.avoid(world.obstacles), Wolf.avoidWeight, "#ffd23f");
    this.applyWeighted(this.avoidWalls(world.pen.closedWalls), Wolf.wallWeight, "#8d5524");
    const borders = this.boundaries(0, 0, width, height, this.r + 10);
    this.applyWeighted(borders, Wolf.boundariesWeight, "#222222");
  }

  changeState(world) {
    if (world.shepherd.isDashingTowards(this)) {
      this.setState("scared", Wolf.scaredFrames);
      return;
    }
    if (this.stateLeft > 0) return;
    if (this.state === "prowl") this.setState("hunt", Wolf.huntFrames);
    else this.setState("prowl", Wolf.prowlFrames);
  }

  applyProwl() {
    this.maxSpeed = Wolf.prowlSpeed;
    this.applyWeighted(this.wander(), 1, "#4cc96f");
    this.applyWeighted(this.stayOnEdge(Wolf.edgeWidth), 1.5, "#3a86ff");
  }

  applyHunt(world) {
    this.maxSpeed = world.settings.wolfSpeed;
    const mustChoose = !this.prey || this.prey.isPenned || this.prey.isEaten;
    if (mustChoose || this.stateLeft % Wolf.chooseEveryFrames === 0) {
      this.prey = this.chooseIsolated(world);
    }
    if (this.prey) this.applyWeighted(this.pursue(this.prey), 1, "#d00000");
    else this.applyProwl();
  }

  applyScared(world) {
    this.maxSpeed = world.settings.wolfSpeed * Wolf.scaredSpeedScale;
    this.applyWeighted(this.flee(world.shepherd), 1.5, "#ff7b00");
  }

  // Comportement propre au loup : revenir vers le bord le plus proche s'il est trop au centre.
  stayOnEdge(edgeWidth) {
    const toBorder = [
      { distance: this.pos.x, x: 0, y: this.pos.y },
      { distance: width - this.pos.x, x: width, y: this.pos.y },
      { distance: this.pos.y, x: this.pos.x, y: 0 },
      { distance: height - this.pos.y, x: this.pos.x, y: height }
    ].reduce((best, border) => border.distance < best.distance ? border : best);
    if (toBorder.distance < edgeWidth) return createVector(0, 0);
    return this.seek(createVector(toBorder.x, toBorder.y));
  }

  // Le mouton libre qui a le moins de voisins ; à égalité, le plus proche.
  chooseIsolated(world) {
    let best = null;
    let bestScore = Infinity;
    const radiusSq = Wolf.isolationRadius ** 2;
    for (const sheep of world.freeSheep()) {
      const friends = world.neighbours(sheep)
        .filter((other) => other !== sheep && sheep.distanceSqTo(other) < radiusSq).length;
      const score = friends + Math.sqrt(this.distanceSqTo(sheep)) / width;
      if (score < bestScore) {
        bestScore = score;
        best = sheep;
      }
    }
    return best;
  }

  // Vrai si le loup touche sa proie ou un autre mouton libre pendant la chasse.
  catches(sheep) {
    const reach = this.r + sheep.r * 0.4;
    return this.isHunting && this.distanceSqTo(sheep) < reach * reach;
  }

  digest() {
    this.setState("digest", Wolf.digestFrames);
  }

  update() {
    super.update();
    this.stateLeft = Math.max(0, Math.floor(this.stateLeft - 1));
    if (Math.abs(this.vel.x) > 0.2) this.facing = Math.sign(this.vel.x);
  }

  // =========================================================================
  // Dessin
  // =========================================================================
  show() {
    this.showAlert();
    const step = Math.sin(frameCount * 0.3) * Math.min(5, this.vel.mag() * 1.6);
    push();
    translate(this.pos.x, this.pos.y);
    scale(this.facing, 1);
    this.drawBody(step);
    this.drawHead();
    pop();
    if (Vehicle.debug) this.drawDebug();
  }

  // Un symbole au-dessus du loup montre son intention au joueur.
  showAlert() {
    const symbols = { hunt: "!", scared: "?!", digest: "z z" };
    if (!symbols[this.state]) return;
    push();
    noStroke();
    fill(this.isHunting ? "#ff3d68" : "white");
    textSize(22);
    textStyle(BOLD);
    textAlign(CENTER, CENTER);
    text(symbols[this.state], this.pos.x, this.pos.y - 38);
    pop();
  }

  drawBody(step) {
    stroke("#2b1f36");
    strokeWeight(5);
    line(-10, 8, -10 + step, 20);
    line(-3, 9, -3 - step, 20);
    line(6, 9, 6 + step, 20);
    line(12, 8, 12 - step, 20);
    strokeWeight(2.5);
    fill("#5d4a73");
    // Queue roulée comme une spirale de réglisse
    push();
    noFill();
    strokeWeight(7);
    stroke("#5d4a73");
    arc(-22, -4, 18, 16, HALF_PI, TWO_PI);
    pop();
    ellipse(0, 0, 42, 25);
    noStroke();
    fill("#8d78a8");
    ellipse(2, 6, 26, 9);
  }

  drawHead() {
    stroke("#2b1f36");
    strokeWeight(2.5);
    fill("#5d4a73");
    triangle(10, -13, 13, -27, 19, -15);
    triangle(19, -15, 25, -26, 27, -11);
    ellipse(19, -7, 25, 22);
    fill("#8d78a8");
    ellipse(28, -3, 13, 9);
    noStroke();
    fill("#2b1f36");
    circle(33, -5, 5);
    fill(this.isHunting ? "#ff3d68" : "#ffe17a");
    ellipse(20, -10, 7, this.state === "digest" ? 2 : 7);
  }

  drawDebug() {
    super.drawDebug();
    if (!this.prey) return;
    push();
    stroke("#ff3d68");
    drawingContext.setLineDash([6, 6]);
    line(this.pos.x, this.pos.y, this.prey.pos.x, this.prey.pos.y);
    drawingContext.setLineDash([]);
    pop();
  }
}
