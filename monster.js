class Monster extends Vehicle {
  constructor(x, y) {
    super(x, y);
    Monster.sprite ??= Monster.createSprite();
    this.baseRadius = 43;
    this.setSize(1);
    this.heading = 0;
    this.sprintStart = -Infinity;
    this.blinkOffset = (x + y) % 1700;
  }

  // Sélection, sprint et pilotage repris de Monstres vs Donuts.
  trySprint(now) {
    if (now - this.sprintStart < 2000) return false;
    this.sprintStart = now;
    return true;
  }

  isDashing(now) {
    return now - this.sprintStart < 220;
  }

  pilot(pointer, direction, now) {
    if (this.isDashing(now)) {
      this.maxSpeed *= Tuning.dash;
      this.maxForce = this.maxSpeed * this.agility * 1.35;
    }
    this.arrivalDebug = null;
    this.controlVelocity ??= createVector();
    const force = direction
      ? this.steer(this.controlVelocity.set(direction).setMag(this.maxSpeed))
      : this.arrive(pointer, this.stopDistance ?? 0);
    this.applyForce(force);
  }

  pursueNearest(targets, frames, range, angle, jitter = 0.3, patrol) {
    this.arrivalDebug = null;
    this.vision = Number.isFinite(range) ? { range, angle } : null;
    let nearest = null;
    let best = range ** 2;
    const forwardX = cos(this.heading);
    const forwardY = sin(this.heading);
    const threshold = cos(angle / 2) - 1e-9;
    for (const target of targets) {
      const dx = target.pos.x - this.pos.x;
      const dy = target.pos.y - this.pos.y;
      const distance = dx * dx + dy * dy;
      if (distance < best && dx * forwardX + dy * forwardY >= threshold * sqrt(distance)) {
        nearest = target;
        best = distance;
      }
    }
    if (nearest) {
      this.applyForce(this.pursue(nearest, frames));
    } else if (patrol) {
      this.applyForce(patrol());
    } else {
      const margin = this.r + 35;
      const nextX = this.pos.x + .25 * this.vel.x;
      const nextY = this.pos.y + .25 * this.vel.y;
      const close = nextX < margin || nextX > arenaWidth() - margin || nextY < margin || nextY > arenaHeight() - margin;
      const force = close ? this.seek(createVector(arenaWidth() / 2, arenaHeight() / 2)) : this.wander(jitter);
      this.applyForce(force);
    }
    return nearest;
  }

  update() {
    super.update();
    this.smoothHeading();
  }

  constrainEdges() {
    // Le monstre bute sur le bord et perd seulement la composante sortante.
    const x = min(this.r, arenaWidth() / 2);
    const y = min(this.r, arenaHeight() / 2);
    if ((this.pos.x <= x && this.vel.x < 0) || (this.pos.x >= arenaWidth() - x && this.vel.x > 0)) this.vel.x = 0;
    if ((this.pos.y <= y && this.vel.y < 0) || (this.pos.y >= arenaHeight() - y && this.vel.y > 0)) this.vel.y = 0;
    this.pos.x = constrain(this.pos.x, x, arenaWidth() - x);
    this.pos.y = constrain(this.pos.y, y, arenaHeight() - y);
    this.obstacleField?.clearOverlap(this);
  }

  contains(x, y) {
    return dist(this.pos.x, this.pos.y, x, y) <= max(this.r, 24);
  }

  setSize(scale) {
    this.r = this.baseRadius * scale;
  }

  static sprite;

  static makeRegalia() {
    const pg = createGraphics(104, 134);
    pg.pixelDensity(1);
    pg.translate(52, 80);
    pg.noStroke();
    pg.fill("#f6bffb52");
    pg.circle(0, 0, 92);
    pg.fill("#ffdf9266");
    pg.circle(0, 0, 79);
    pg.translate(0, -43);
    pg.fill("#ffda7c");
    pg.stroke("#985384");
    pg.strokeWeight(1.8);
    pg.beginShape();
    for (const [x, y] of [[-18,-7],[-20,-19],[-9,-13],[0,-23],[9,-13],[20,-19],[18,-7]]) pg.vertex(x, y);
    pg.endShape(CLOSE);
    pg.noStroke();
    pg.fill("#f080b8");
    pg.circle(0, -14, 6);
    return pg;
  }

  static makeShadow() {
    const pg = createGraphics(56, 28);
    pg.pixelDensity(1);
    const ctx = pg.drawingContext;
    ctx.translate(28, 14);
    ctx.scale(1, 0.48);
    const shade = ctx.createRadialGradient(0, 0, 3, 0, 0, 28);
    shade.addColorStop(0, "#4e295d58");
    shade.addColorStop(1, "#4e295d00");
    ctx.fillStyle = shade;
    ctx.fillRect(-28, -28, 56, 56);
    return pg;
  }

  static createSprite(blinking = false) {
    const pg = createGraphics(104, 120);
    pg.pixelDensity(1);
    pg.translate(52, 65);
    const r = 43;
    for (const side of [-1, 1]) {
      pg.push();
      pg.translate(side * r * 0.55, -r * 0.8);
      pg.rotate(side * 0.35);
      pg.stroke("#ffffff");
      pg.strokeWeight(2);
      pg.fill("#ffe3ee");
      pg.rect(-6, -18, 12, 23, 6);
      pg.noStroke();
      pg.fill("#ffc2d9");
      pg.rect(-5, -17, 10, 6, 4);
      pg.pop();
    }

    pg.stroke("#fff7ff");
    SugarStyle.outline(pg,"#ad70ee",86);
    const ctx = pg.drawingContext;
    const satin = ctx.createRadialGradient(-18, -24, 1, 0, 7, 52);
    satin.addColorStop(0, "#edc6ff");
    satin.addColorStop(0.52, "#ad70ee");
    satin.addColorStop(1, "#7440bd");
    pg.fill("#a36bea");
    ctx.fillStyle = satin;
    pg.ellipse(0, 0, r * 2.1, r * 1.9);
    SugarStyle.gloss(pg,-17,-14,32,24);
    pg.noStroke();
    pg.fill(255, 255, 255, 120);
    pg.ellipse(-21, -21, 20, 10);
    pg.stroke("#754aa1");
    pg.strokeWeight(2);
    pg.fill("#ffffff");
    pg.ellipse(0, -8, 36, blinking ? 5 : 36);
    pg.noStroke();

    pg.fill("#6b1030");
    pg.rect(-16, 15, 32, 14, 6);
    pg.fill("#ffffff");
    pg.triangle(-11, 15, -4, 15, -7, 21);
    pg.triangle(4, 15, 11, 15, 7, 21);
    return pg;
  }

  static paintSerpent(blink) {
    const pg = createGraphics(104, 120);
    pg.pixelDensity(1);
    pg.translate(52, 63);
    SugarStyle.outline(pg,"#ea77ad",90);
    pg.fill("#ea77ad");
    pg.ellipse(0, 3, 90, 76);
    SugarStyle.gloss(pg,-19,-8,31,22);
    pg.noStroke();
    pg.fill("#ffacd0");
    pg.ellipse(-8, -7, 67, 53);
    pg.fill("#de5097");
    pg.ellipse(-15, -38, 32, 23);
    pg.ellipse(15, -38, 32, 23);
    pg.fill("#f7bb7f");
    pg.circle(0, -37, 13);
    for (const side of [-1, 1]) {
      const x = side * 15;
      pg.fill("#fffaf5");
      pg.ellipse(x, -10, 23, blink ? 3 : 29);

      const cheek = side * 28;
      pg.fill("#df558e");
      pg.circle(cheek - 3, 10, 8);
      pg.circle(cheek + 3, 10, 8);
      pg.triangle(cheek - 6, 12, cheek + 6, 12, cheek, 19);
    }
    pg.noFill();
    pg.stroke("#92235c");
    pg.strokeWeight(3);
    pg.arc(0, 9, 17, 12, 0, PI);
    return pg;
  }

  showPupils(sizeScale, squash) {
    const x = this.pos.x + cos(this.heading) * 4 * sizeScale;
    const y = this.pos.y + (sin(this.heading) * 3 - 8) * sizeScale * squash;
    push();
    noStroke();
    for (const offset of (this.serpentStyle ? Monster.doubleEyes : Monster.singleEye)) {
      const eyeX = x + offset * sizeScale / squash;
      fill("#572d67");
      ellipse(eyeX, y, 11 * sizeScale, 15 * sizeScale);
      fill("#fff9ff");
      circle(eyeX - 2 * sizeScale, y - 4 * sizeScale, 4 * sizeScale);
    }
    pop();
  }

  static doubleEyes = [-15, 15];
  static singleEye = [0];

  show() {
    const now = millis();
    SugarStyle.shadow(this.pos.x,this.pos.y,this.r * 2.12);
    const bite = this.prairieStyle ? Math.max(0, (this.capturePoseUntil ?? 0) - now) / 190 : 0;
    const stretch = this.prairieStyle ? this.vel.mag() * Tuning.dt * 0.009 + bite * 0.17 : 0;
    const squash = constrain(1 + 0.045 * sin(now * 0.004) - stretch, 0.7, 1.16);
    if (this.prairieStyle) {
      push();
      noStroke();

      if (this.selected) {
        Monster.regalia ??= Monster.makeRegalia();
        const ratio = this.r / 32;
        image(Monster.regalia, this.pos.x - 52 * ratio, this.pos.y - 80 * ratio, 104 * ratio, 134 * ratio);
      }
      pop();
    }
    if (this.selected) {
      push();
      noFill();
      stroke("#ffffff");
      strokeWeight(4);
      ellipse(this.pos.x, this.pos.y, this.r * 2.3, this.r * 2.1);
      pop();
    }
    const blink = this.prairieStyle && (now + this.blinkOffset) % 2700 < 125;
    if (blink) Monster.blinkSprite ??= Monster.createSprite(true);
    if (this.serpentStyle && !Monster.serpentSprites) {
      Monster.serpentSprites = [Monster.paintSerpent(false), Monster.paintSerpent(true)];
    }
    const allySprite = blink ? Monster.blinkSprite : Monster.sprite;
    const sprite = this.serpentStyle ? Monster.serpentSprites[Number(blink)] : allySprite;
    const sizeScale = this.r / this.baseRadius;
    image(sprite, this.pos.x - 52 * sizeScale / squash, this.pos.y - 65 * sizeScale * squash,
      sprite.width * sizeScale / squash, sprite.height * sizeScale * squash);
    if (!blink) this.showPupils(sizeScale, squash);
    if (Vehicle.debug && this.vision) {
      const { range, angle } = this.vision;
      push();
      noFill();
      stroke("#8554a788");
      arc(this.pos.x, this.pos.y, range * 2, range * 2, this.heading - angle / 2, this.heading + angle / 2, PIE);
      pop();
    }
    this.showArrivalDebug();
    this.showDebug();
  }
}
