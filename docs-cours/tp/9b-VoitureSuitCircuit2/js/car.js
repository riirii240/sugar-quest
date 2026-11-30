class Car extends Vehicle {
  constructor(track, maxSpeed, brain, { legacyTraining = true, training = legacyTraining,
    start = track.start, outputs = CAR_CONFIG.legacyOutputs } = {}) {
    const offset = () => training ? random(-3, 3) : 0;
    super(start.x + offset(), start.y + offset(), maxSpeed,
      legacyTraining ? CAR_CONFIG.force : ARCADE.maxForce);
    this.legacyTraining = legacyTraining;
    this.training = training;
    this.heading = track.startAngle;
    this.vel.set(p5.Vector.fromAngle(this.heading, training ? 1 : 0));
    this.pathMaxLength = 0;

    this.width = 10;
    this.height = 20;
    this.dead = false;
    this.r = this.width / 2;
    if (!legacyTraining) {
      this.throttle = 0;
      this.brake = 0;
      this.drs = false;
      this.speedKmh = 0;
      this.gear = 1;
      this.rpm = ARCADE.idleRpm;
    }

    this.finished = false; // A-t-elle terminé le circuit ?
    this.score = 0;       // Score pur (temps)
    this.fitness = 0;     // Score calculé

    this.checkpointIndex = track.startCheckpointIndex; // Prochain checkpoint à valider
    this.wrongWayCount = 0;   // Détection de sens inverse
    this.laps = 0;            // Nombre de tours
    this.frameCount = 0; // Cycle de vie
    this.startPos = this.pos.copy();

    // Rendu fluide : position/cap du pas précédent, pour interpoler entre deux pas de simulation (voir interpolate).
    this.previousPos = this.pos.copy();
    this.previousHeading = this.heading;
    this.renderX = this.pos.x;
    this.renderY = this.pos.y;
    this.renderHeading = this.heading;
    this.steerForce = createVector(0, 0); // force de pilotage réutilisée à chaque pas (aucune allocation)
    this.inputs = new Array(CAR_CONFIG.rayCount + 1).fill(0);

    // Nouveaux compteurs pour anti-camping
    this.framesStalled = 0;
    this.framesSinceLastCheckpoint = 0;
    this.prevPos = this.pos.copy(); // Pour détecter les rotations sur place
    this.framesMovingSlowly = 0;

    if (!brain && !training) return;
    if (brain) {
      this.brain = brain.copy();
    } else {
      this.brain = new NeuralNetwork(CAR_CONFIG.rayCount + 1, CAR_CONFIG.hiddenNodes, outputs);
    }

    this.rays = [];
    for (let i = 0; i < CAR_CONFIG.rayCount; i++) {
      this.rays[i] = new Ray();
    }
  }

  dispose() {
    this.brain.dispose();
  }

  mutate(rate) {
    this.brain.mutate(rate);
  }

  // Position et cap à dessiner, entre le pas précédent (alpha = 0) et le pas courant (alpha = 1).
  interpolate(alpha) {
    this.renderX = this.previousPos.x + (this.pos.x - this.previousPos.x) * alpha;
    this.renderY = this.previousPos.y + (this.pos.y - this.previousPos.y) * alpha;
    this.renderHeading = this.previousHeading + (this.heading - this.previousHeading) * alpha;
  }

  update() {
    this.previousPos.set(this.pos);
    this.previousHeading = this.heading;
    if (this.dead) return;
    if (!this.training) {
      super.update();
      if (!this.legacyTraining) this.updateTransmission();
      return;
    }

    this.frameCount++;

    // COUP DE POUCE RADICAL : Si après 60 frames (1s) on n'a tjs pas bougé de 40px
    if (this.frameCount === 60) {
      if (p5.Vector.dist(this.pos, this.startPos) < 40) {
        this.dead = true;
        return;
      }
    }

    super.update();
    if (!this.legacyTraining) this.updateTransmission();

    // ANTI-CAMPING : On vérifie si la voiture progresse vraiment
    // Même si elle a de la vitesse, si elle tourne en rond elle n'avancera pas

    this.framesMovingSlowly++;
    if (this.framesMovingSlowly > 60) {
      let distMoved = p5.Vector.dist(this.pos, this.prevPos);
      if (distMoved < 20) { // Moins de 20px en 1 seconde = sur place ou toupie
        this.framesStalled += 60;
      } else {
        this.framesStalled = 0;
        this.prevPos = this.pos.copy();
      }
      this.framesMovingSlowly = 0;
    }

    this.framesSinceLastCheckpoint++;

    // Si bloqué 120 frames (~2s cumulées) ou pas de checkpoint en 1200 frames (~20s)
    if (this.framesStalled > TRAINING.stalledSteps || this.framesSinceLastCheckpoint > TRAINING.noCheckpointSteps) {
      this.dead = true;
    }
  }

  applyArcadeControls(track, controls) {
    const surface = track.surfaceAt(this.pos);
    const traction = ARCADE.surfaces[surface];
    const speed = this.vel.mag();
    this.throttle += (controls.throttle - this.throttle) * ARCADE.pedalResponse;
    this.brake += (controls.brake - this.brake) * ARCADE.pedalResponse;
    this.drs = Boolean(controls.drs && controls.throttle > 0 && controls.brake === 0 && surface === "asphalt");
    const turn = controls.steering * ARCADE.turnRate * Math.min(1, speed / ARCADE.steeringMinSpeed);
    this.heading += turn;
    const grip = traction.grip / (1 + Math.abs(turn) * speed);
    // Calcul en nombres simples (pas de p5.Vector temporaires) : 50 voitures × 60 pas/s ne créent aucun déchet.
    const directionX = Math.cos(this.heading);
    const directionY = Math.sin(this.heading);
    const longitudinal = this.vel.x * directionX + this.vel.y * directionY;
    const forward = Math.max(0, longitudinal);
    const drag = this.drs ? ARCADE.drsDrag : ARCADE.drag;
    const speedLimit = this.drs ? ARCADE.drsSpeed : traction.speed;
    const rollingLimit = Math.max(speedLimit, forward - ARCADE.offTrackDeceleration);
    const targetSpeed = constrain(forward + this.throttle * ARCADE.acceleration
      - this.brake * ARCADE.braking - drag * speed, 0, rollingLimit);
    // vitesse désirée = cap × vitesse cible + dérapage latéral atténué par l'adhérence
    const slip = 1 - grip;
    const desiredX = directionX * targetSpeed + (this.vel.x - directionX * longitudinal) * slip;
    const desiredY = directionY * targetSpeed + (this.vel.y - directionY * longitudinal) * slip;
    // force = vitesse désirée − vitesse actuelle, limitée
    this.steerForce.set(desiredX - this.vel.x, desiredY - this.vel.y).limit(this.maxForce);
    this.applyForce(this.steerForce);
  }

  updateTransmission() {
    const gears = ARCADE.gears;
    this.speedKmh = this.vel.mag() * ARCADE.kmhPerUnit;
    while (this.gear < gears.length && this.speedKmh >= gears[this.gear - 1]) this.gear++;
    while (this.gear > 1 && this.speedKmh < gears[this.gear - 2] - ARCADE.downshiftMargin) this.gear--;
    this.rpm = Math.round(constrain(this.speedKmh / gears[this.gear - 1] * ARCADE.shiftRpm,
      ARCADE.idleRpm, ARCADE.redlineRpm));
  }

  checkCheckpoints(cps) {
    if (this.dead || cps.length === 0) return;

    // 1. DÉTECTION SENS INVERSE (Anti-Triche Vérotielle)
    // On compare le vecteur vitesse de la voiture avec la direction théorique du circuit
    if (this.frameCount > 100 && this.vel.mag() > 0.5) {
      let cp1 = cps[this.checkpointIndex];
      let cp2 = cps[(this.checkpointIndex + 1) % cps.length];

      // Calcul du milieu des segments pour obtenir le vecteur direction du circuit
      let center1 = createVector((cp1.a.x + cp1.b.x) / 2, (cp1.a.y + cp1.b.y) / 2);
      let center2 = createVector((cp2.a.x + cp2.b.x) / 2, (cp2.a.y + cp2.b.y) / 2);
      let trackDir = p5.Vector.sub(center2, center1).normalize();

      // Si le produit scalaire est négatif, la voiture va à l'envers
      if (this.vel.dot(trackDir) < -0.3) {
        this.wrongWayCount++;
        if (this.wrongWayCount > 100) { // Environ 1.6s à l'envers cumulées
          this.dead = true;
          return;
        }
      } else if (this.vel.dot(trackDir) > 0.2) {
        this.wrongWayCount = max(0, this.wrongWayCount - 5); // Remontée rapide si on va dans le bon sens
      }
    }

    // 2. PROGRESSION NORMALE
    let goal = cps[this.checkpointIndex];
    let d = distPointToSegment(this.pos, goal.a, goal.b);

    if (d < 40) {
      this.checkpointIndex = (this.checkpointIndex + 1) % cps.length;
      this.score += 50;
      this.framesSinceLastCheckpoint = 0;
      this.wrongWayCount = 0; // Reset si on avance bien

      if (this.checkpointIndex === 0) {
        this.laps++;
        this.score += 200;
        this.finished = true;
        this.dead = true;
      }
    }
  }

  // Lit les capteurs : un tableau réutilisé de 5 distances normalisées + la vitesse. walls : murs proches (Track.wallsNear).
  look(walls) {
    const inputs = this.inputs;
    const heading = this.legacyTraining ? this.vel.heading() : this.heading;
    const numRays = CAR_CONFIG.rayCount;
    const sight = CAR_CONFIG.sight;

    for (let i = 0; i < numRays; i++) {
      const ray = this.rays[i];
      const angle = numRays === 1 ? heading : heading - CAR_CONFIG.fov / 2 + (i * CAR_CONFIG.fov) / (numRays - 1);
      ray.setDir(angle);
      ray.setPos(this.pos.x, this.pos.y);

      let record = sight;
      for (let w = 0; w < walls.length; w++) {
        const d = ray.distanceTo(walls[w]);
        if (d > 0 && d < record) record = d;
      }
      ray.setHit(record < sight ? record : -1);
      inputs[i] = 1 - record / sight;
    }

    // Le dernier input est la vitesse normalisée
    inputs[numRays] = this.vel.mag() / this.maxSpeed;
    return inputs;
  }

  applyBehaviors(track, maxSpeed) {
    // Ancien format : direction et vitesse cible. AICar pilote avec trois commandes.
    this.maxSpeed = maxSpeed;
    const inputs = this.look(track.wallsNear(this.pos));
    let outputs = this.brain.predict(inputs);

    let turnForce = map(outputs[0], 0, 1, -this.maxForce, this.maxForce);
    let thrust = map(outputs[1], 0, 1, 0, this.maxSpeed);

    // AIDE AU DÉMARRAGE : Première demi-seconde, on pousse forcément un peu
    if (this.frameCount < 30) {
      thrust = max(thrust, this.maxSpeed * 0.5);
    }

    let currentHeading = this.vel.heading();
    let desiredHeading = currentHeading + turnForce;
    let desiredVel = p5.Vector.fromAngle(desiredHeading);
    desiredVel.setMag(thrust);

    let steer = p5.Vector.sub(desiredVel, this.vel);
    steer.limit(this.maxForce);

    this.applyForce(steer);
  }

  checkTrack(track) {
    this.checkCheckpoints(track.checkpoints);
    if (!this.dead && track.hitsBoundary(this.pos, this.width / 1.8)) this.dead = true;
  }

  // Monoplace de Grand Prix vue de dessus (roues, ailerons, cockpit) ; le cockpit vert signale le DRS ouvert.
  drawFormula(bodyColor) {
    // Ombre portée, décalée dans le repère du monde
    push();
    translate(this.renderX + 2.5, this.renderY + 3);
    rotate(this.renderHeading);
    rectMode(CENTER);
    noStroke();
    fill(0, 0, 0, 70);
    rect(0, 0, 21, 9, 3);
    pop();

    push();
    translate(this.renderX, this.renderY);
    rotate(this.renderHeading);
    rectMode(CENTER);
    noStroke();
    fill("#121318");
    for (const x of [-7, 6]) {
      rect(x, -5, 5, 3, 1);
      rect(x, 5, 5, 3, 1);
    }
    fill(bodyColor);
    rect(-8, 0, 3, 13, 1);
    rect(9, 0, 2, 12, 1);
    rect(0, 0, 17, 6, 2);
    fill(this.drs ? "#67ffa1" : "#fff1ed");
    rect(1, 0, 6, 3, 1);
    pop();
  }

  show(isBest) {
    if (this.dead && !isBest) return; // Cache les morts sauf le meilleur passée

    push();
    translate(this.renderX, this.renderY);
    rotate(this.legacyTraining ? this.vel.heading() : this.renderHeading);
    rectMode(CENTER);

    if (isBest) {
      fill(0, 255, 0); // Vert pour le meilleur
      stroke(0, 255, 0);
    } else {
      fill(this.livery ?? color(255, 50));
      stroke(this.livery ?? color(255, 100));
    }

    if (this.dead) fill(255, 0, 0, 100); // Rouge si mort (mais affiché)

    rect(0, 0, this.height, this.width);
    pop();

    // Dessin des rayons
    // On dessine maintenant pour tout le monde, mais plus discret pour les non-best
    if (Vehicle.debug && !this.dead) {
      for (let r of this.rays) {
        if (r.end) {
          if (isBest) {
            stroke(255, 255, 0, 150); // Jaune vif pour le leader
            strokeWeight(1);
          } else {
            stroke(255, 255, 255, 20); // Gris très transparent pour les autres
            strokeWeight(0.5);
          }
          line(this.pos.x, this.pos.y, r.end.x, r.end.y);
        }
      }
    }
    strokeWeight(1);
    // Debug : fitness du leader affichée à côté de sa voiture.
    if (Vehicle.debug && isBest && !this.dead) {
      push();
      noStroke();
      fill(255, 255, 0);
      textSize(11);
      text("fitness " + this.fitness.toFixed(0), this.pos.x + 12, this.pos.y - 10);
      pop();
    }
  }
}

