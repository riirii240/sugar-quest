// Voiture du joueur : le clavier ou la souris choisit une vitesse désirée, donc une force (R4).
class PlayerCar extends Car {
  constructor(track, slot) {
    super(track, slot, "#ff5d8f");
    this.maxForce = PLAYER.maxForce;
    this.controls = { left: false, right: false, up: false, down: false };
    this.wheel = 0; // position du volant, entre -1 et 1
    this.pedal = 0; // enfoncement de l'accélérateur, entre 0 et 1
  }

  // Appelé par sketch.js à chaque touche.
  press(name, isDown) {
    if (name in this.controls) this.controls[name] = isDown;
  }

  releaseAll() {
    for (const name of Object.keys(this.controls)) this.controls[name] = false;
  }

  applyBehaviors(world) {
    this.debugForces.length = 0;
    const force = world.isMouse ? this.driveTo(world.mouseTarget) : this.driveWithKeys();
    this.applyWeighted(force, 1, "#ff7b00");
    this.applyContacts(world);
  }

  // Le volant et la pédale bougent peu à peu : la conduite est progressive.
  driveWithKeys() {
    const { left, right, up, down } = this.controls;
    this.wheel = lerp(this.wheel, Number(right) - Number(left), PLAYER.wheelEase);
    this.pedal = lerp(this.pedal, Number(up), PLAYER.pedalEase);
    return this.handle(this.wheel, this.pedal, down);
  }

  // Vitesse désirée : yaw est l'angle tourné en un pas, plus petit à haute vitesse.
  handle(wheel, pedal, isBraking) {
    const speed = this.vel.mag();
    const ratio = speed / this.maxSpeed;
    const yaw = lerp(PLAYER.slowYaw, PLAYER.fastYaw, ratio);
    const gain = PLAYER.acceleration * pedal * (1 - PLAYER.topSpeedFade * ratio);
    const wanted = isBraking ? Math.max(0, speed - CAR.braking) : lerp(speed * PLAYER.coasting, speed, pedal) + gain;
    return this.steer(p5.Vector.fromAngle(this.heading + wheel * yaw, wanted));
  }

  /**
   * Mode souris : seek vers la cible, ou vers le dernier point de piste visible avant elle si un virage la cache.
   * Plus la cible est proche, ou de côté, plus on ralentit.
   */
  driveTo(target) {
    const ahead = target.pointsAhead;
    const point = this.visiblePoint(ahead);
    const gap = p5.Vector.sub(point, this.pos);
    const difference = gap.heading() - this.heading;
    const turn = Math.abs(Math.atan2(Math.sin(difference), Math.cos(difference)));
    const reach = constrain(ahead * this.track.spacing / PLAYER.mouseFullSpeedDistance, 0, 1);
    const corner = constrain(1 - PLAYER.cornerSlowdown * turn, PLAYER.cornerMinSpeed, 1);
    const change = constrain(CAR.maxSpeed * reach * corner - this.vel.mag(), -CAR.braking, PLAYER.acceleration);
    this.maxSpeed = Math.max(PLAYER.creepSpeed, this.vel.mag() + change);
    const force = this.seek(point);
    this.maxSpeed = CAR.maxSpeed;
    return force;
  }

  // Le plus loin des « ahead » points suivants que l'on peut viser sans sortir de la piste.
  visiblePoint(ahead) {
    const { centers, count } = this.track;
    const limit = TRACK.width / 2 - this.r - PLAYER.sightMargin;
    let best = centers[(this.index + Math.min(ahead, 2)) % count];
    for (let offset = 3; offset <= Math.min(ahead, MouseTarget.maxLead); offset++) {
      const point = centers[(this.index + offset) % count];
      for (let between = 1; between < offset; between++) {
        const center = centers[(this.index + between) % count];
        if (this.closestPointOnSegment(this.pos, point, center).dist(center) > limit) return best;
      }
      best = point;
    }
    return best;
  }

  // =========================================================================
  // Dessin : halo et flèche « TOI »
  // =========================================================================
  show() {
    this.showHalo();
    super.show();
    this.showArrow();
  }

  showHalo() {
    const pulse = 3 * Math.sin(frameCount * 0.1);
    push();
    noStroke();
    for (const [size, alpha] of [[58, 70], [44, 110]]) {
      fill(255, 93, 143, alpha);
      circle(this.pos.x, this.pos.y, size + pulse);
    }
    noFill();
    stroke("white");
    strokeWeight(3);
    circle(this.pos.x, this.pos.y, 44 + pulse);
    pop();
  }

  // Au-dessus de la voiture, ou dessous près du bord haut.
  showArrow() {
    const topMargin = 90;
    const side = this.pos.y < topMargin ? -1 : 1;
    push();
    translate(this.pos.x, this.pos.y + side * (4 * Math.sin(frameCount * 0.12) - 34));
    stroke("white");
    strokeWeight(3);
    strokeJoin(ROUND);
    fill("#e9487b");
    triangle(-10, -10 * side, 10, -10 * side, 0, 4 * side);
    rectMode(CENTER);
    rect(0, -23 * side, 50, 24, 10);
    noStroke();
    fill("white");
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    textSize(17);
    text("TOI", 0, -22 * side);
    pop();
  }
}
