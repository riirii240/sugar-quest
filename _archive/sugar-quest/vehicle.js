class Vehicle {
  static debug = false;
  static step = 0;
  static moving = [];
  static recording = false;

  static beginStep() {
    this.step++;
    this.moving.length = 0;
    this.recording = true;
  }

  static render(alpha, draw) {
    for (const actor of this.moving) {
      actor.savedX = actor.pos.x;
      actor.savedY = actor.pos.y;
      actor.savedHeading = actor.heading;
      if (Number.isFinite(actor.oldHeading) && Number.isFinite(actor.heading)) {
        const change = actor.heading - actor.oldHeading;
        actor.heading = actor.oldHeading + atan2(sin(change), cos(change)) * alpha;
      }
      actor.pos.set(actor.renderX(alpha), actor.renderY(alpha));
    }
    try { draw(); } finally {
      for (const actor of this.moving) {
        actor.pos.set(actor.savedX, actor.savedY);
        if (actor.savedHeading !== undefined) actor.heading = actor.savedHeading;
      }
    }
  }

  // Interpolation entre les deux derniers pas. Un saut de plus de 60 px est une téléportation : pas de lissage.
  renderX(alpha) {
    const isSmooth = this.motionStep === Vehicle.step && abs(this.pos.x - this.oldX) < 60;
    return isSmooth ? lerp(this.oldX, this.pos.x, alpha) : this.pos.x;
  }

  renderY(alpha) {
    const isSmooth = this.motionStep === Vehicle.step && abs(this.pos.y - this.oldY) < 60;
    return isSmooth ? lerp(this.oldY, this.pos.y, alpha) : this.pos.y;
  }

  smoothHeading(threshold = this.maxSpeed * .05) {
    if (this.vel.magSq() < threshold ** 2) return;
    const delta = this.vel.heading() - this.heading;
    this.heading += atan2(sin(delta), cos(delta)) * .22;
  }

  constructor(x, y) {
    this.pos = createVector(x, y);
    this.vel = createVector();
    this.acc = createVector();
    this.mass = 1;
    Tuning.set(this,"player");
    this.desiredVelocity = createVector();
    this.priorityForces = [createVector(),createVector(),this.acc,createVector()];
    this.acceleration = createVector();
    this.r = 16;
    this.slowRadius = 100;
  }

  // La force de pilotage corrige l'écart entre les deux vitesses.
  steer(desired) {
    if (!this.hasDesired) this.desiredVelocity.set(this.vel);
    // Le lissage agit sur le cap. Un arrêt demandé peut freiner immédiatement.
    const smooth = desired.magSq() < 1e-6 ? this.desiredVelocity.set(0,0)
      : this.desiredVelocity.lerp(desired,Tuning.desiredBlend);
    this.hasDesired = true;
    if (Vehicle.debug) this.debugDesired = smooth.copy();
    return p5.Vector.sub(smooth,this.vel).mult(desired.magSq() < 1e-6 ? Tuning.brakingResponse : Tuning.response);
  }

  // TP: 1-Seek
  seek(target) {
    const desired = p5.Vector.sub(target, this.pos).setMag(this.maxSpeed);
    return this.steer(desired);
  }

  // TP: 1-Seek
  flee(target) {
    // On inverse la direction désirée avant de soustraire la vitesse actuelle.
    const desired = p5.Vector.sub(this.pos, target).setMag(this.maxSpeed);
    return this.steer(desired);
  }

  // TP: 3-Arrival
  arrive(target, d = 0, showDebug = true) {
    const desired = p5.Vector.sub(target, this.pos);
    const distance = desired.mag();
    let speed = this.maxSpeed;
    if (distance <= d + min(2,Tuning.unit() * .14)) speed = 0;
    else if (distance < this.slowRadius) speed = map(distance, d, this.slowRadius, 0, this.maxSpeed);

    this.braking = speed === 0;
    if (Vehicle.debug && showDebug) this.arrivalDebug = { target, d };
    return this.steer(desired.setMag(speed));
  }

  showArrivalDebug() {
    if (!Vehicle.debug || !this.arrivalDebug) return;
    const { target, d } = this.arrivalDebug;
    push();
    noFill();
    strokeWeight(1);
    stroke("#65378799");
    circle(target.x, target.y, this.slowRadius * 2);
    if (d > 0) {
      drawingContext.setLineDash([3, 4]);
      circle(target.x, target.y, d * 2);
    }
    pop();
  }

  // TP: 4-Wander
  wander(jitter = 0.25, distance = 65, radius = 24) {
    if (this.wanderSettings) {
      jitter = this.wanderSettings.wanderJitter;
      distance = this.wanderSettings.wanderDistance;
      radius = this.wanderSettings.wanderRadius;
    }
    // Reynolds : un point perturbé sur un cercle placé devant le véhicule.
    this.wanderAngle ??= random(TWO_PI);
    this.wanderRate ??= 0;
    this.wanderUntil ??= 0;
    this.wanderUntil -= Tuning.dt;
    if (this.wanderUntil <= 0) {
      this.wanderRate = random(-jitter,jitter) * 8;
      this.wanderUntil += .18;
    }
    this.wanderAngle += this.wanderRate * Tuning.dt;
    const heading = this.vel.magSq() > 0.001 ? this.vel.heading() : this.heading ?? this.wanderAngle;
    const center = createVector(this.pos.x + distance * cos(heading), this.pos.y + distance * sin(heading));
    const angle = heading + this.wanderAngle;
    const target = createVector(center.x + radius * cos(angle), center.y + radius * sin(angle));
    if (Vehicle.debug) this.wanderDebug = { center, target, radius };
    const force = this.seek(target);
    force.priority = 3;
    return force;
  }

  // TP: 5-1-ScalarProjection — Projection sur l'axe unitaire du segment.
  projectOnSegmentAxis(point, a, direction) {
    return (point.x - a.x) * direction.x + (point.y - a.y) * direction.y;
  }

  // TP: 5-3-PathFollowingComplex — La correction ne s'applique que hors de la route.
  follow(path) {
    const predicted = this.vel.copy().setMag(25).add(this.pos);
    const projection = path.project(predicted, this);
    const target = p5.Vector.add(projection.point, p5.Vector.mult(projection.segment.direction, 25));
    if (Vehicle.debug) this.pathDebug = { predicted, target, ...projection };
    return projection.distanceSq > path.radius ** 2 ? this.seek(target) : createVector();
  }

  // TP: 5-2-PathFollowing — Sur un segment, projeter pos + vel × 20.
  followSegment(segment, radius) {
    const predicted = this.predictPosition(this, 1 / 3);
    const offset = this.projectOnSegmentAxis(predicted, segment.a, segment.direction);
    const point = p5.Vector.add(segment.a, p5.Vector.mult(segment.direction, offset));
    if (Vehicle.debug) this.pathDebug = { predicted, point, target: point, segment };
    return predicted.dist(point) > radius ? this.seek(point) : createVector();
  }

  clearSteeringDebug() {
    this.debugPrediction = null;
    this.debugDesired = null;
    this.wanderDebug = null;
    this.pathDebug = null;
    this.hideDebug = null;
  }

  predictPosition(target, seconds) {
    return p5.Vector.add(target.pos, p5.Vector.mult(target.vel, seconds));
  }

  // TP: 6-PursuitEvasion
  pursue(target, frames = 10) {
    const point = this.predictPosition(target, frames * Tuning.dt);
    this.markPrediction(point, "#08734a");
    return this.seek(point);
  }

  // TP: 6-PursuitEvasion
  evade(pursuer, frames = 10) {
    const point = this.predictPosition(pursuer, frames * Tuning.dt);
    this.markPrediction(point, "#c52142");
    return this.flee(point);
  }

  // Interception à vitesses constantes, d'après la poursuite parfaite de Monstres vs Donuts.
  // TP: 2-PursueEvade
  pursuePerfect(target) {
    const offset = p5.Vector.sub(target.pos, this.pos);
    const a = target.vel.magSq() - this.maxSpeed ** 2;
    const b = 2 * offset.dot(target.vel);
    const c = offset.magSq();
    const delta = b * b - 4 * a * c;
    const times = abs(a) < 1e-9 ? [-c / b] :
      [(-b - sqrt(delta)) / (2 * a), (-b + sqrt(delta)) / (2 * a)];
    const time = Math.min(...times.filter(t => Number.isFinite(t) && t >= 0));
    const point = Number.isFinite(time) ? this.predictPosition(target, time) : target.pos;
    this.markPrediction(point, "#08734a");
    return this.seek(point);
  }

  markPrediction(point, tint) {
    if (Vehicle.debug) this.debugPrediction = { point, tint };
  }

  applyForce(force, priority = force.priority ?? 2) {
    this.priorityForces[priority].add(force.x / this.mass,force.y / this.mass);
  }

  // TP: 7-Boids — Séparation courte, pondérée par l'inverse du carré de la distance.
  separateRibbon(neighbors, strength, index, heading) {
    let x = 0, y = 0;
    for (const other of neighbors) {
      if (other === this) continue;
      const dx = this.pos.x - other.pos.x;
      const dy = this.pos.y - other.pos.y;
      const sq = dx * dx + dy * dy;
      const range = (this.r + other.r) * 0.82;
      if (sq >= range * range) continue;
      if (sq < 0.0001) {
        const side = index % 2 === 0 ? -1 : 1;
        x += -sin(heading) * side;
        y += cos(heading) * side;
      } else {
        const weight = (1 - Math.sqrt(sq) / range) / sq;
        x += dx * weight;
        y += dy * weight;
      }
    }
    const force = this.ribbonSeparationForce ??= createVector();
    return force.set(x, y).mult(12).limit(this.maxForce * strength);
  }

  // TP: 7-Boids — Un seul parcours des voisins pour les trois comportements.
  flockForces(neighbors, radius) {
    let alignX = 0, alignY = 0, sepX = 0, sepY = 0;
    let centerX = 0, centerY = 0, close = 0, surrounding = 0;
    const nearSq = radius * radius;
    const farSq = 4 * nearSq;
    for (const neighbor of neighbors) {
      if (neighbor === this) continue;
      const dx = this.pos.x - neighbor.pos.x;
      const dy = this.pos.y - neighbor.pos.y;
      const distanceSq = dx * dx + dy * dy;
      if (distanceSq >= farSq) continue;
      centerX += neighbor.pos.x;
      centerY += neighbor.pos.y;
      surrounding++;
      if (distanceSq >= nearSq) continue;
      alignX += neighbor.vel.x;
      alignY += neighbor.vel.y;
      if (distanceSq > 0.0001) {
        sepX += dx / distanceSq;
        sepY += dy / distanceSq;
      }
      close++;
    }
    this.flock ??= { separation: createVector(), alignment: createVector(), cohesion: createVector() };
    this.flock.count = close;
    this.separation(sepX, sepY, close);
    this.alignment(alignX, alignY, close);
    this.cohesion(centerX, centerY, surrounding);
    return this.flock;
  }

  // TP: 7-Boids — Écart pondéré par l'inverse du carré de la distance.
  separation(x, y, count) {
    this.flockVector(this.flock.separation, x, y, count);
  }

  // TP: 7-Boids — Vitesse moyenne du voisinage proche.
  alignment(x, y, count) {
    this.flockVector(this.flock.alignment, x, y, count);
  }

  // TP: 7-Boids — Viser le barycentre du voisinage élargi.
  cohesion(x, y, count) {
    this.flockVector(this.flock.cohesion, count ? x / count - this.pos.x : 0,
      count ? y / count - this.pos.y : 0, count ? 1 : 0);
  }

  flockVector(force, x, y, count) {
    force.set(0, 0);
    if (count) force.set(x / count, y / count).setMag(this.maxSpeed).sub(this.vel).mult(Tuning.response);
  }

  // TP: 7-Boids — Remplacer la composante du cap qui pointe vers le bord.
  flockBoundary(margin) {
    let desired = null;
    if (this.pos.y < margin) desired = createVector(this.vel.x, this.maxSpeed);
    else if (this.pos.y > arenaHeight() - margin) desired = createVector(this.vel.x, -this.maxSpeed);
    else if (this.pos.x < margin) desired = createVector(this.maxSpeed, this.vel.y);
    else if (this.pos.x > arenaWidth() - margin) desired = createVector(-this.maxSpeed, this.vel.y);
    return desired && this.steer(desired.setMag(this.maxSpeed));
  }

  // TP: 6-ObstacleAvoidance — Antennes à 30 et 15 frames et origine du véhicule.
  avoid(obstacles, debug = Vehicle.debug, antenna = 30) {
    const { x, y } = this.pos;
    const vx = this.vel.x * antenna * Tuning.dt;
    const vy = this.vel.y * antenna * Tuning.dt;
    let obstacle = null;
    let nearest = Infinity;
    for (const candidate of obstacles) {
      if (candidate === this) continue;
      const distance = (candidate.pos.x - x) ** 2 + (candidate.pos.y - y) ** 2;
      if (distance < nearest) {
        nearest = distance;
        obstacle = candidate;
      }
    }
    this.avoidForce ??= createVector();
    const force = this.avoidForce.set(0, 0);
    let hit = null;
    if (obstacle) {
      const dx = x - obstacle.pos.x;
      const dy = y - obstacle.pos.y;
      const distanceAhead = (dx + vx) ** 2 + (dy + vy) ** 2;
      const distanceHalf = (dx + vx / 2) ** 2 + (dy + vy / 2) ** 2;
      const best = Math.min(distanceAhead, distanceHalf, nearest);
      if (best < (obstacle.r + this.r / 2) ** 2) {
        hit = obstacle;
        const offset = best === distanceAhead ? 1 : best === distanceHalf ? 0.5 : 0;
        force.set(dx + vx * offset, dy + vy * offset).setMag(this.maxForce / 2);
      }
    }
    if (debug) this.avoidDebug = {
      ahead: createVector(x + vx, y + vy),
      ahead2: createVector(x + vx / 2, y + vy / 2),
      hit,
      force: force.copy()
    };
    return force;
  }

  // Reynolds — Chercher un abri du côté opposé à la menace.
  hide(threat, obstacles) {
    let best = Infinity;
    let cover = null;
    let spot = null;
    for (const obstacle of obstacles) {
      const offset = p5.Vector.sub(obstacle.pos, threat.pos);
      if (offset.magSq() < 1 || offset.magSq() > 330 ** 2) continue;
      const target = offset.setMag(obstacle.r + this.r + 12).add(obstacle.pos);
      const outsideX = target.x < this.r || target.x > arenaWidth() - this.r;
      const outsideY = target.y < this.r || target.y > arenaHeight() - this.r;
      if (outsideX || outsideY) continue;
      if (obstacles.some(other => other !== obstacle && target.dist(other.pos) < this.r + other.r + 5)) continue;
      const distance = this.pos.dist(target) - (obstacle === this.hideCover ? 15 : 0);
      if (distance < best) {
        best = distance;
        cover = obstacle;
        spot = target;
      }
    }
    if (!cover) {
      this.hideCover = null;
      return null;
    }

    // Si la ligne droite coupe l'abri, longer son périmètre avant de viser l'arrière.
    const travel = p5.Vector.sub(spot, this.pos);
    const fromCenter = p5.Vector.sub(this.pos, cover.pos);
    const closestAt = constrain(-fromCenter.dot(travel) / Math.max(1, travel.magSq()), 0, 1);
    const nearest = p5.Vector.add(fromCenter, p5.Vector.mult(travel, closestAt));
    const radius = cover.r + this.r;
    let waypoint = spot;
    if (nearest.magSq() < radius ** 2) {
      const cross = fromCenter.x * travel.y - fromCenter.y * travel.x;
      if (cover !== this.hideCover || !this.hideSide) this.hideSide = cross < 0 ? -1 : 1;
      waypoint = fromCenter.setMag(radius + 15).rotate(this.hideSide * 0.53).add(cover.pos);
    }
    this.hideCover = cover;
    if (Vehicle.debug) this.hideDebug = { spot, waypoint };
    return waypoint === spot ? this.arrive(spot, 0, false) : this.seek(waypoint);
  }

  rememberMotion() {
    if (Vehicle.recording && this.motionStep !== Vehicle.step) {
      this.motionStep = Vehicle.step;
      this.oldX = this.pos.x;
      this.oldY = this.pos.y;
      this.oldHeading = this.heading;
      Vehicle.moving.push(this);
    }
  }

  update() {
    this.rememberMotion();
    if (this.obstacleField) this.obstacleField.steer(this);
    let remaining = this.maxForce;
    this.acceleration.set(0,0);
    for (const force of this.priorityForces) {
      const magnitude = force.mag();
      if (magnitude > 0 && remaining > 0) {
        const share = min(magnitude,remaining);
        this.acceleration.add(force.x * share / magnitude,force.y * share / magnitude);
        remaining -= share;
      }
      force.set(0,0);
    }
    const dt = Tuning.dt;
    if (!this.acceleration.magSq()) {
      this.vel.mult(Tuning.idleFriction);
      this.hasDesired = false;
    }
    this.vel.add(this.acceleration.x * dt,this.acceleration.y * dt).limit(this.maxSpeed);
    if (this.braking && this.vel.magSq() < (Tuning.unit() * .17) ** 2) this.vel.set(0,0);
    this.braking = false;
    if (this.obstacleField) this.obstacleField.integrate(this);
    else this.pos.add(this.vel.x * dt,this.vel.y * dt);
  }

  edges() {
    // Réapparition explicite une fois le véhicule entièrement sorti.
    if (this.pos.x > arenaWidth() + this.r) this.pos.x = -this.r;
    else if (this.pos.x < -this.r) this.pos.x = arenaWidth() + this.r;
    if (this.pos.y > arenaHeight() + this.r) this.pos.y = -this.r;
    else if (this.pos.y < -this.r) this.pos.y = arenaHeight() + this.r;
  }

  show() {
    push();
    noStroke();
    fill("#9a62d4");
    circle(this.pos.x, this.pos.y, this.r * 2);
    pop();
    this.showDebug();
  }

  showPathDebug() {
    if (!Vehicle.debug || !this.pathDebug) return;
    const { predicted, point, target, segment } = this.pathDebug;
    push();
    stroke("#82462799");
    strokeWeight(3);
    line(segment.a.x, segment.a.y, segment.b.x, segment.b.y);
    strokeWeight(1);
    line(this.pos.x, this.pos.y, predicted.x, predicted.y);
    line(predicted.x, predicted.y, point.x, point.y);
    line(point.x, point.y, target.x, target.y);
    noStroke();
    fill("#f5a035");
    circle(predicted.x, predicted.y, 7);
    fill("#49bfa2");
    circle(point.x, point.y, 8);
    fill("#a452bc");
    circle(target.x, target.y, 7);
    pop();
  }

  showAvoidDebug() {
    if (!Vehicle.debug || !this.avoidDebug) return;
    const { ahead, ahead2, hit, force } = this.avoidDebug;
    push();
    strokeWeight(1);
    stroke("#e69b35a8");
    line(this.pos.x, this.pos.y, ahead.x, ahead.y);
    stroke("#7448a6a8");
    line(this.pos.x, this.pos.y, ahead2.x, ahead2.y);
    noStroke();
    fill("#f6a821");
    circle(ahead.x, ahead.y, 5);
    fill("#9c6bd1");
    circle(ahead2.x, ahead2.y, 5);
    if (hit) {
      noFill();
      stroke("#bc2945");
      strokeWeight(2);
      circle(hit.pos.x, hit.pos.y, hit.r * 2 + 5);
      line(this.pos.x, this.pos.y, this.pos.x + force.x * .018, this.pos.y + force.y * .018);
    }
    pop();
  }

  showHideDebug() {
    if (!this.hideDebug) return;
    const { spot, waypoint } = this.hideDebug;
    push();
    stroke("#6c4097");
    line(this.pos.x, this.pos.y, waypoint.x, waypoint.y);
    noFill();
    circle(spot.x, spot.y, 12);
    pop();
  }

  showDebug() {
    if (!Vehicle.debug) return;
    this.showPathDebug();
    this.showAvoidDebug();
    this.showHideDebug();
    push();
    translate(this.pos.x, this.pos.y);
    noFill();
    stroke("#653787");
    circle(0, 0, this.r * 2);
    if (this.wanderDebug) {
      const { center, target, radius } = this.wanderDebug;
      const x = center.x - this.pos.x;
      const y = center.y - this.pos.y;
      stroke("#7557a0a0");
      line(0, 0, x, y);
      circle(x, y, radius * 2);
      fill("#e89b47");
      circle(target.x - this.pos.x, target.y - this.pos.y, 6);
    }
    if (this.debugPrediction) {
      const { point, tint } = this.debugPrediction;
      const x = point.x - this.pos.x;
      const y = point.y - this.pos.y;
      stroke(tint);
      strokeWeight(1);
      line(0, 0, x, y);
      fill(tint);
      circle(x, y, 8);
    }
    this.drawDebugArrow(this.vel, "#c52142");
    if (this.debugDesired) {
      drawingContext.setLineDash([4, 4]);
      this.drawDebugArrow(this.debugDesired, "#08734a");
    }
    pop();
  }

  drawDebugArrow(vector, tint) {
    if (vector.magSq() === 0) return;
    push();
    rotate(vector.heading());
    const length = vector.mag() / 6;
    const tip = min(6, length * 0.45);
    stroke(tint);
    strokeWeight(2);
    line(0, 0, length, 0);
    drawingContext.setLineDash([]);
    line(length, 0, length - tip, -tip * 0.55);
    line(length, 0, length - tip, tip * 0.55);
    pop();
  }
}
