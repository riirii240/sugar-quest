/**
 * Classe mère de tout élément animé (R2).
 *
 * Elle vient de docs-cours/vehicle-du-cours.js, limitée aux comportements utiles aux jeux du dépôt.
 * Cinq points sont corrigés pour suivre docs-cours/ARCHITECTURE.md, prioritaire :
 *   1. flee et evade : force = vitesse désirée − vitesse (le cours renvoyait l'opposé de seek) ;
 *   2. flock retourne une force, elle n'est pas appliquée dans la méthode (R4) ;
 *   3. la masse existe et applyForce la prend en compte (R5) ;
 *   4. avoid utilise le rayon réel d'un obstacle qui est un Vehicle (R2) ;
 *   5. applyBehaviors est redéfini par chaque sous-classe (R3).
 *
 * Par rapport à berger/vehicle.js, deux comportements du cours sont ajoutés : le paramètre d de arrive
 * (TP 3-Arrival) et follow (TP 5-3-PathFollowingComplex). keepOut est propre à ce jeu.
 */
class Vehicle {
  static debug = false;

  constructor(x, y, maxSpeed = 4, maxForce = 0.2) {
    this.pos = createVector(x, y);
    this.vel = createVector(0, 0);
    this.acc = createVector(0, 0);
    this.mass = 1;
    this.maxSpeed = maxSpeed;
    this.maxForce = maxForce;
    this.r = 16;

    // 3-Arrival : zone de freinage
    this.rayonZoneDeFreinage = 100;

    // 2-PursueEvade : on ne prédit jamais plus loin que ce nombre d'images
    this.maxPrediction = 30;

    // 4-Wander : cercle placé devant le véhicule
    this.distanceCercle = 80;
    this.wanderRadius = 40;
    this.wanderTheta = random(TWO_PI);
    this.displaceRange = 0.3;

    // 6-ObstacleAvoidance : on regarde aheadFrames images devant soi
    this.aheadFrames = 30;
    this.largeurZoneEvitementDevantVaisseau = 20;
    this.wallMargin = 30;

    // 7-Boids : perception et poids du flocking
    this.perceptionRadius = 45;
    this.alignWeight = 1;
    this.cohesionWeight = 1;
    this.separationWeight = 1.5;

    // Forces de la dernière image, gardées pour le dessin en mode debug
    this.debugForces = [];
  }

  // =========================================================================
  // Choix des comportements : redéfini par les sous-classes (R3)
  // =========================================================================
  applyBehaviors() {}

  // Ajoute une force pondérée. En debug, elle est gardée pour être dessinée.
  applyWeighted(force, weight, debugColor) {
    force.mult(weight);
    this.applyForce(force);
    if (Vehicle.debug && debugColor) this.debugForces.push({ force, debugColor });
  }

  // =========================================================================
  // 1-Seek et 3-Arrival
  // =========================================================================

  // Accepte un Vehicle ou un p5.Vector.
  positionOf(target) {
    return target.pos ? target.pos : target;
  }

  // Formule de Reynolds : force = vitesse désirée − vitesse actuelle, limitée à maxForce (R4).
  steer(desired) {
    return p5.Vector.sub(desired, this.vel).limit(this.maxForce);
  }

  seek(target) {
    const desired = p5.Vector.sub(this.positionOf(target), this.pos).setMag(this.maxSpeed);
    return this.steer(desired);
  }

  // Au-delà de distanceDeDetection, la cible ne fait pas peur : force nulle.
  flee(target, distanceDeDetection = Infinity) {
    const desired = p5.Vector.sub(this.pos, this.positionOf(target));
    if (desired.magSq() > distanceDeDetection * distanceDeDetection) {
      return createVector(0, 0);
    }
    return this.steer(desired.setMag(this.maxSpeed));
  }

  /**
   * Comme seek, mais la vitesse diminue dans la zone de freinage.
   * d : distance où l'on veut s'arrêter derrière la cible. Plus près que d, le véhicule recule.
   */
  arrive(target, slowRadius = this.rayonZoneDeFreinage, d = 0) {
    const desired = p5.Vector.sub(this.positionOf(target), this.pos);
    const ratio = (desired.mag() - d) / Math.max(1, slowRadius - d);
    return this.steer(desired.setMag(this.maxSpeed * Math.max(-1, Math.min(1, ratio))));
  }

  // Vitesse désirée nulle : le véhicule s'arrête en douceur.
  brake() {
    return this.steer(createVector(0, 0));
  }

  // =========================================================================
  // 2-PursueEvade
  // =========================================================================

  // Position future de la cible, T proportionnel à la distance.
  predict(vehicle) {
    const distance = p5.Vector.dist(this.pos, vehicle.pos);
    const frames = Math.min(distance / Math.max(this.maxSpeed, 0.01), this.maxPrediction);
    return p5.Vector.mult(vehicle.vel, frames).add(vehicle.pos);
  }

  pursue(vehicle) {
    const future = this.predict(vehicle);
    if (Vehicle.debug) this.drawPoint(future, "#ff4f8b");
    return this.seek(future);
  }

  evade(vehicle, distanceDeDetection = Infinity) {
    if (this.distanceSqTo(vehicle) > distanceDeDetection * distanceDeDetection) {
      return createVector(0, 0);
    }
    return this.flee(this.predict(vehicle));
  }

  // =========================================================================
  // 4-Wander (Craig Reynolds, GDC 1999)
  // =========================================================================
  wander() {
    const heading = this.vel.magSq() > 1e-4 ? this.vel.heading() : this.wanderTheta;
    const centre = p5.Vector.fromAngle(heading, this.distanceCercle).add(this.pos);
    const point = p5.Vector.fromAngle(heading + this.wanderTheta, this.wanderRadius).add(centre);
    this.wanderTheta += random(-this.displaceRange, this.displaceRange);

    if (Vehicle.debug) this.drawWander(centre, point);
    return this.seek(point);
  }

  // =========================================================================
  // 5-PathFollowing
  // =========================================================================

  // path : { points, radius }, une boucle de points. Au-delà de radius, seek un peu en avant de la projection.
  // Dans le rayon, on avance le long du chemin : le véhicule démarre aussi à l'arrêt.
  follow(path) {
    const ahead = 25;
    const { points } = path;
    const future = this.vel.copy().setMag(ahead).add(this.pos);
    let closest = null;
    let bestSq = Infinity;
    let segment = 0;
    points.forEach((a, i) => {
      const projection = this.closestPointOnSegment(a, points[(i + 1) % points.length], future);
      const distanceSq = (projection.x - future.x) ** 2 + (projection.y - future.y) ** 2;
      if (distanceSq >= bestSq) return;
      bestSq = distanceSq;
      closest = projection;
      segment = i;
    });
    const target = this.advanceOnPath(points, segment, closest, ahead);
    if (Vehicle.debug) this.drawPoint(target, "#d00000");
    if (bestSq > path.radius * path.radius) return this.seek(target);
    return this.steer(p5.Vector.sub(target, closest).setMag(this.maxSpeed));
  }

  // Point situé plus loin sur la boucle : au bout d'un segment, on continue sur le suivant.
  advanceOnPath(points, segment, from, distance) {
    const corner = points[(segment + 1) % points.length];
    const toCorner = p5.Vector.sub(corner, from);
    const left = distance - toCorner.mag();
    if (left <= 0) return toCorner.setMag(distance).add(from);
    const after = points[(segment + 2) % points.length];
    return p5.Vector.sub(after, corner).setMag(left).add(corner);
  }

  // =========================================================================
  // 6-ObstacleAvoidance
  // =========================================================================

  // On teste trois points : la position, ahead et ahead2 (deux fois plus près).
  avoid(obstacles) {
    const ahead = p5.Vector.mult(this.vel, this.aheadFrames);
    const samples = [
      this.pos,
      p5.Vector.mult(ahead, 0.5).add(this.pos),
      p5.Vector.add(this.pos, ahead)
    ];
    if (Vehicle.debug && obstacles.length > 0) this.drawAhead(ahead);

    // Chaque obstacle trop proche repousse d'autant plus fort qu'il est près.
    const push = createVector(0, 0);
    for (const obstacle of obstacles) {
      const threshold = obstacle.r + this.largeurZoneEvitementDevantVaisseau;
      let closest = null;
      let bestSq = threshold * threshold;
      for (const sample of samples) {
        const dx = sample.x - obstacle.pos.x;
        const dy = sample.y - obstacle.pos.y;
        const distanceSq = dx * dx + dy * dy;
        if (distanceSq < bestSq) {
          bestSq = distanceSq;
          closest = sample;
        }
      }
      if (!closest) continue;
      const away = p5.Vector.sub(closest, obstacle.pos);
      push.add(away.setMag(threshold / Math.max(1, Math.sqrt(bestSq))));
      if (Vehicle.debug) this.drawVector(obstacle.pos, away.copy().setMag(threshold), "#ffd23f");
    }
    if (push.magSq() === 0) return push;
    return this.steer(push.setMag(this.maxSpeed));
  }

  /**
   * Contact : retire la part de la vitesse qui ferait entrer le véhicule dans un obstacle. Force = désirée − vitesse (R4).
   * À appliquer en dernier : la vitesse tient compte des forces déjà reçues. Rien n'est ajouté loin des obstacles.
   */
  keepOut(obstacles, margin) {
    const softness = 0.3;
    const velocity = p5.Vector.add(this.vel, this.acc).limit(this.maxSpeed);
    const desired = velocity.copy();
    for (const obstacle of obstacles) {
      const away = p5.Vector.sub(this.pos, obstacle.pos);
      const room = away.mag() - obstacle.r - this.r - margin;
      if (room > this.maxSpeed / softness) continue;
      away.normalize();
      const excess = -desired.dot(away) - room * softness;
      if (excess > 0) desired.add(away.mult(excess));
    }
    if (desired.equals(velocity)) return createVector(0, 0);
    return desired.sub(this.vel).sub(this.acc);
  }

  // Même idée pour des segments { a, b } : on s'éloigne du point le plus proche de chaque clôture.
  avoidWalls(walls) {
    const push = createVector(0, 0);
    for (const wall of walls) {
      const away = p5.Vector.sub(this.pos, this.closestPointOnSegment(wall.a, wall.b));
      const distance = away.mag();
      if (distance > 0 && distance < this.wallMargin) {
        push.add(away.setMag(1 - distance / this.wallMargin));
      }
    }
    if (push.magSq() === 0) return push;
    return this.steer(push.setMag(this.maxSpeed));
  }

  closestPointOnSegment(a, b, position = this.pos) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const t = ((position.x - a.x) * dx + (position.y - a.y) * dy) / (dx * dx + dy * dy);
    const clamped = Math.max(0, Math.min(1, t));
    return createVector(a.x + clamped * dx, a.y + clamped * dy);
  }

  // =========================================================================
  // 7-Boids : confinement, alignement, cohésion, séparation
  // =========================================================================

  // À moins de d pixels d'un bord, la vitesse désirée est renvoyée vers l'intérieur.
  boundaries(bx, by, bw, bh, d) {
    const desired = this.vel.copy();
    let outside = true;
    if (this.pos.x < bx + d) desired.x = this.maxSpeed;
    else if (this.pos.x > bx + bw - d) desired.x = -this.maxSpeed;
    else outside = false;

    if (this.pos.y < by + d) desired.y = this.maxSpeed;
    else if (this.pos.y > by + bh - d) desired.y = -this.maxSpeed;
    else if (!outside) return createVector(0, 0);

    return this.steer(desired.setMag(this.maxSpeed));
  }

  align(boids) {
    const desired = createVector(0, 0);
    const radiusSq = this.perceptionRadius * this.perceptionRadius;
    for (const other of boids) {
      if (other === this || this.distanceSqTo(other) > radiusSq) continue;
      desired.add(other.vel);
    }
    if (desired.magSq() === 0) return desired;
    return this.steer(desired.setMag(this.maxSpeed));
  }

  // Comme dans le TP 7, la cohésion voit deux fois plus loin que l'alignement.
  cohesion(boids) {
    const centre = createVector(0, 0);
    const radiusSq = 4 * this.perceptionRadius * this.perceptionRadius;
    let total = 0;
    for (const other of boids) {
      if (other === this || this.distanceSqTo(other) > radiusSq) continue;
      centre.add(other.pos);
      total++;
    }
    return total === 0 ? centre : this.seek(centre.div(total));
  }

  // Répulsion en 1/d de chaque voisin trop proche.
  separate(boids, desiredSeparation = this.perceptionRadius) {
    const push = createVector(0, 0);
    const radiusSq = desiredSeparation * desiredSeparation;
    for (const other of boids) {
      const distanceSq = this.distanceSqTo(other);
      if (other === this || distanceSq === 0 || distanceSq > radiusSq) continue;
      push.add((this.pos.x - other.pos.x) / distanceSq, (this.pos.y - other.pos.y) / distanceSq);
    }
    if (push.magSq() === 0) return push;
    return this.steer(push.setMag(this.maxSpeed));
  }

  // Somme pondérée des trois forces de groupe.
  flock(boids) {
    return this.align(boids).mult(this.alignWeight)
      .add(this.cohesion(boids).mult(this.cohesionWeight))
      .add(this.separate(boids).mult(this.separationWeight));
  }

  distanceSqTo(other) {
    const dx = this.pos.x - other.pos.x;
    const dy = this.pos.y - other.pos.y;
    return dx * dx + dy * dy;
  }

  // =========================================================================
  // Physique (R5) : masse ponctuelle, intégration d'Euler
  // =========================================================================
  applyForce(force) {
    this.acc.add(force.x / this.mass, force.y / this.mass);
  }

  update() {
    this.vel.add(this.acc);
    this.vel.limit(this.maxSpeed);
    this.pos.add(this.vel);
    this.acc.set(0, 0);
  }

  // Filet de sécurité, seule exception permise par R2 : un véhicule sorti du monde est replacé au bord.
  edges() {
    const x = constrain(this.pos.x, this.r, width - this.r);
    const y = constrain(this.pos.y, this.r, height - this.r);
    if (x !== this.pos.x) this.vel.x = 0;
    if (y !== this.pos.y) this.vel.y = 0;
    this.pos.set(x, y);
  }

  // =========================================================================
  // Dessin et debug (R7)
  // =========================================================================
  show() {
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.vel.heading());
    noStroke();
    fill("white");
    triangle(-this.r, -this.r / 2, -this.r, this.r / 2, this.r, 0);
    pop();
    if (Vehicle.debug) this.drawDebug();
  }

  // Vitesse en rouge, puis chaque force de la dernière image.
  drawDebug() {
    const velocityScale = 12;
    const forceScale = 90;
    this.drawVector(this.pos, p5.Vector.mult(this.vel, velocityScale), "#e63946");
    for (const { force, debugColor } of this.debugForces) {
      this.drawVector(this.pos, p5.Vector.mult(force, forceScale), debugColor);
    }
    this.debugForces.length = 0;
  }

  drawVector(from, v, couleur) {
    if (v.magSq() < 1) return;
    const arrowSize = 5;
    push();
    stroke(couleur);
    strokeWeight(1.5);
    line(from.x, from.y, from.x + v.x, from.y + v.y);
    translate(from.x + v.x, from.y + v.y);
    rotate(v.heading());
    noStroke();
    fill(couleur);
    triangle(0, 0, -arrowSize, arrowSize / 2, -arrowSize, -arrowSize / 2);
    pop();
  }

  drawCircle(radius, couleur) {
    push();
    noFill();
    stroke(couleur);
    strokeWeight(1);
    circle(this.pos.x, this.pos.y, radius * 2);
    pop();
  }

  drawPoint(point, couleur) {
    push();
    noStroke();
    fill(couleur);
    circle(point.x, point.y, 7);
    pop();
  }

  drawWander(centre, point) {
    push();
    noFill();
    stroke(255, 160);
    circle(centre.x, centre.y, this.wanderRadius * 2);
    line(this.pos.x, this.pos.y, point.x, point.y);
    pop();
    this.drawPoint(point, "#4cc96f");
  }

  // Zone d'évitement : un couloir devant le véhicule.
  drawAhead(ahead) {
    push();
    stroke(255, 210, 63, 45);
    strokeWeight(this.largeurZoneEvitementDevantVaisseau * 2);
    line(this.pos.x, this.pos.y, this.pos.x + ahead.x, this.pos.y + ahead.y);
    pop();
  }
}
