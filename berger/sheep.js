// Un mouton-bonbon : il suit son troupeau et fuit le berger et les loups.
class Sheep extends Vehicle {
  static calmSpeed = 0.5;
  static wolfFearRadius = 150;

  // La peur monte vite et redescend lentement (variation par image).
  static fearRise = 0.15;
  static fearFall = 0.012;

  // Poids des comportements (somme pondérée)
  static fleeWeight = 1.6;
  static evadeWeight = 1.8;
  static wanderWeight = 0.25;
  static calmFlockScale = 0.4;
  static avoidWeight = 3;
  static wallWeight = 9;
  static boundariesWeight = 4;
  static boundariesDistance = 35;

  // Comportement dans l'enclos
  static penSpeed = 1.6;
  static penSeparation = 26;

  static palettes = ["#ffd6e6", "#d9f0ff", "#fff2c2", "#e2d8ff", "#d5f5dd"];

  // Images des moutons, dessinées une seule fois
  static sprites = new Map();

  constructor(x, y) {
    super(x, y, Sheep.calmSpeed, 0.2);
    this.r = 14;
    this.vel = p5.Vector.random2D().mult(Sheep.calmSpeed);
    this.aheadFrames = 20;
    this.distanceCercle = 40;
    this.wanderRadius = 20;
    this.largeurZoneEvitementDevantVaisseau = this.r + 4;
    this.fear = 0;
    this.slot = null;
    this.facing = this.vel.x < 0 ? -1 : 1;
    this.stepOffset = random(TWO_PI);
    this.wool = random(Sheep.palettes);
  }

  get isPenned() {
    return this.slot !== null;
  }

  // Appelé quand le mouton passe la porte : il reçoit une place dans l'enclos.
  enterPen(slot) {
    this.slot = slot;
    this.fear = 0;
  }

  // =========================================================================
  // Choix des comportements
  // =========================================================================
  applyBehaviors(world) {
    if (this.isPenned) {
      this.applyPenBehaviors(world);
      return;
    }
    this.readSettings(world.settings);
    this.updateFear(world);
    this.applyFlockBehaviors(world);
    this.applyDangerBehaviors(world);
    this.applyTerrainBehaviors(world);
  }

  applyPenBehaviors(world) {
    this.maxSpeed = Sheep.penSpeed;
    this.applyWeighted(this.arrive(this.slot, 60), 1, "#2f9e6e");
    this.applyWeighted(this.separate(world.neighbours(this), Sheep.penSeparation), 0.4, "#3a86ff");
  }

  readSettings(settings) {
    this.alignWeight = settings.alignWeight;
    this.cohesionWeight = settings.cohesionWeight;
    this.separationWeight = settings.separationWeight;
    // La vitesse maximale suit la peur : pas de freinage brutal.
    this.maxSpeed = lerp(Sheep.calmSpeed, settings.sheepSpeed, this.fear);
  }

  updateFear(world) {
    const { shepherd, wolves } = world;
    const nearShepherd = this.distanceSqTo(shepherd) < shepherd.fearRadius ** 2;
    const nearWolf = wolves.some((wolf) => wolf.isHunting &&
      this.distanceSqTo(wolf) < Sheep.wolfFearRadius ** 2);
    const change = nearShepherd || nearWolf ? Sheep.fearRise : -Sheep.fearFall;
    this.fear = constrain(this.fear + change, 0, 1);
  }

  applyFlockBehaviors(world) {
    const isCalm = this.fear === 0;
    const flockForce = this.flock(world.neighbours(this));
    this.applyWeighted(flockForce, isCalm ? Sheep.calmFlockScale : 1, "#3a86ff");
    if (isCalm) this.applyWeighted(this.wander(), Sheep.wanderWeight, "#4cc96f");
  }

  applyDangerBehaviors(world) {
    const { shepherd, wolves } = world;
    this.applyWeighted(this.flee(shepherd, shepherd.fearRadius), Sheep.fleeWeight, "#ff7b00");
    for (const wolf of wolves) {
      if (!wolf.isHunting) continue;
      this.applyWeighted(this.evade(wolf, Sheep.wolfFearRadius), Sheep.evadeWeight, "#d00000");
    }
  }

  applyTerrainBehaviors(world) {
    this.applyWeighted(this.avoid(world.obstacles), Sheep.avoidWeight, "#ffd23f");
    this.applyWeighted(this.avoidWalls(world.pen.walls), Sheep.wallWeight, "#8d5524");
    const borders = this.boundaries(0, 0, width, height, Sheep.boundariesDistance);
    this.applyWeighted(borders, Sheep.boundariesWeight, "#222222");
  }

  // =========================================================================
  // Dessin
  // =========================================================================
  update() {
    super.update();
    if (Math.abs(this.vel.x) > 0.15) this.facing = Math.sign(this.vel.x);
  }

  show() {
    const speed = this.vel.mag();
    const step = Math.sin(frameCount * 0.35 + this.stepOffset) * Math.min(3, speed * 1.5);
    push();
    translate(this.pos.x, this.pos.y);
    scale(this.facing, 1);
    stroke("#8a6a72");
    strokeWeight(3);
    line(-6, 8, -6 + step, 16);
    line(5, 8, 5 - step, 16);
    imageMode(CENTER);
    image(Sheep.sprite(this.wool, this.fear > 0.3), 0, -Math.abs(step) * 0.6, 48, 48);
    pop();
    if (Vehicle.debug) this.drawDebug();
  }

  drawDebug() {
    super.drawDebug();
    this.drawCircle(this.perceptionRadius, "rgba(58, 134, 255, 0.6)");
  }

  // Une image par couleur et par visage, réutilisée par tous les moutons.
  static sprite(wool, isScared) {
    const key = wool + isScared;
    if (!Sheep.sprites.has(key)) {
      const layer = createGraphics(48, 48);
      layer.translate(24, 24);
      Sheep.drawWool(layer, wool);
      Sheep.drawHead(layer, isScared);
      Sheep.sprites.set(key, layer);
    }
    return Sheep.sprites.get(key);
  }

  // Laine en barbe à papa, avec un tourbillon de bonbon.
  static drawWool(layer, wool) {
    const curls = 8;
    layer.stroke("#8a6a72");
    layer.strokeWeight(3);
    layer.fill(wool);
    for (let i = 0; i < curls; i++) {
      const angle = i * TWO_PI / curls;
      layer.circle(Math.cos(angle) * 11 - 2, Math.sin(angle) * 8, 13);
    }
    layer.noStroke();
    layer.ellipse(-2, 0, 27, 21);
    layer.noFill();
    layer.stroke(255, 230);
    layer.strokeWeight(2.5);
    layer.arc(-4, 0, 14, 12, 0.4, TWO_PI - 0.6);
    layer.arc(-4, 0, 6, 5, PI, TWO_PI + 1);
  }

  static drawHead(layer, isScared) {
    layer.stroke("#8a6a72");
    layer.strokeWeight(2);
    layer.fill("#fff6ee");
    layer.ellipse(12, -1, 15, 16);
    layer.ellipse(5, -5, 8, 5);
    layer.noStroke();
    layer.fill("#ff9fbf");
    layer.circle(9, 3, 4);
    layer.circle(17, 3, 3.5);
    layer.fill("#4a3540");
    if (isScared) {
      layer.circle(11, -2, 5);
      layer.circle(17, -2, 5);
      layer.ellipse(14, 4, 3, 4);
      layer.fill("white");
      layer.circle(11.5, -3, 2);
      layer.circle(17.5, -3, 2);
    } else {
      layer.circle(11, -2, 3);
      layer.circle(16, -2, 3);
    }
  }
}
