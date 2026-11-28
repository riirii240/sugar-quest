class RaceCar extends Vehicle {
  static sprites = new Map();

  constructor(pos, color, isPlayer) {
    super(pos.x,pos.y);
    this.paint = color;
    this.isPlayer = isPlayer;
    this.heading = 0;
    this.progress = 0;
    this.lapStarted = 0;
    this.bestLap = Infinity;
    this.projection = {};
    this.future = {};
    this.predict = createVector();
    this.aim = createVector();
  }

  fit(path) {
    this.visualScale = path.radius * (this.isPlayer ? .49 : .40) / 10;
    this.r = path.radius * (this.isPlayer ? .37 : .31);
  }

  drive(path,input,pointer,neighbors,slippery) {
    this.rememberMotion();
    this.clearSteeringDebug();
    const scale = path.scale;
    const offRoad = this.projection.distanceSq > path.radius ** 2;
    const targetSpeed = this.maxSpeed * (offRoad ? .5 : 1);
    this.maxSpeed = max(targetSpeed,this.vel.mag() - Tuning.unit() * 1.7);
    this.maxForce = targetSpeed * this.agility * (slippery || offRoad ? .42 : 1);
    if (this.isPlayer) {
      this.pilot(input, pointer, targetSpeed, scale);
    } else {
      const future = this.predict.set(this.pos).add(this.vel.x * .115, this.vel.y * .115);
      path.project(future, this, this.projection.index, this.future);
      const count = path.points.length;
      const i = (this.future.index + 3) % count;
      const next = path.points[i];
      const axis = path.segments[i].direction;
      const lateral = this.lane * path.radius;
      const aim = this.aim.set(next.x - axis.y * lateral, next.y + axis.x * lateral);
      if (this.future.distanceSq > (path.radius * .72) ** 2) this.applyForce(this.seek(aim));
      else this.applyForce(this.steer(this.aim.sub(this.pos).setMag(targetSpeed)));
      this.applyForce(this.flockForces(neighbors,this.r * 2.45).separation.mult(.28),1);
      path.walls.steer(this);
      this.smoothHeading();
      if (Vehicle.debug) this.markPrediction(future, "#764465");
    }
    this.update();
    const margin = 25 * this.visualScale;
    this.pos.x = constrain(this.pos.x, margin, width - margin);
    this.pos.y = constrain(this.pos.y, margin, height - margin);
  }

  pilot(input, pointer, speed, scale) {
    const moving = this.vel.mag() / max(1,speed);
    let throttle = input ? -input.y : .72;
    let turn = input?.x ?? 0;
    if (!input) {
      const dx = pointer.x - this.pos.x, dy = pointer.y - this.pos.y;
      const angle = atan2(dy, dx) - this.heading;
      turn = constrain(atan2(sin(angle),cos(angle)) * 1.4,-1,1);
      throttle *= constrain(Math.hypot(dx,dy) / (70 * scale),0,1) * (1 - abs(turn) * .56);
    }
    this.heading += turn * (1.8 + min(1,moving) * 3.3) * Tuning.dt;
    const desired = this.aim.set(cos(this.heading), sin(this.heading)).mult(speed * throttle);
    if (throttle === 0) desired.set(this.vel).mult(.93);
    this.applyForce(this.steer(desired));
  }

  static sprite(color) {
    if (this.sprites.has(color)) return this.sprites.get(color);
    const pg = createGraphics(48,32);
    pg.pixelDensity(1); pg.translate(24,16);
    pg.noStroke(); pg.fill("#533e59");
    for (const x of [-13,8]) for (const y of [-12,7]) pg.rect(x,y,9,5,2);
    SugarStyle.outline(pg,color,38); pg.fill(color); pg.rect(-19,-10,38,20,7);
    pg.noFill(); pg.stroke("#fff9ee"); pg.strokeWeight(1); pg.rect(-18,-9,36,18,6);
    SugarStyle.gloss(pg,-10,-3,13,8);
    pg.noStroke(); pg.fill("#fff8e8"); pg.rect(8,-8,6,16,2);
    pg.fill("#9466c6"); pg.ellipse(-5,0,15,14);
    pg.fill("#fff"); pg.circle(-2,-2,6); pg.fill("#442e59"); pg.circle(-1,-2,2.8);
    this.sprites.set(color,pg);
    return pg;
  }

  show() {
    const size = this.visualScale ?? 1;
    SugarStyle.shadow(this.pos.x,this.pos.y,34 * size);
    push();
    translate(this.pos.x, this.pos.y);
    if (this.isPlayer) {
      noStroke(); fill("#fff6b799"); circle(0,0,50*size);
      stroke("#9d4b76"); strokeWeight(1.5); fill("#fff5dc");
      triangle(-6*size,-21*size,6*size,-21*size,0,-13*size);
    }
    rotate(this.heading);
    image(RaceCar.sprite(this.paint),-24*size,-16*size,48*size,32*size);
    pop();
    this.showDebug();
  }
}
