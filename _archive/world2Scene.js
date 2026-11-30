class World2Scene extends World1Scene {
  static colors = ["#ee6ca1","#98dce7","#bfe78e","#ffd09b","#c2a5ef","#8ddbc3","#f4e785"];
  static rivalFactors = [0,1.12,1.045,1,.965,.93,.88];

  enter() {
    this.ui.root.addClass("race-ui");
    this.ui.root.elt.hidden = false;
    if (this.path) this.path.resize();
    else this.path = new CaramelPath();
    super.enter();
  }

  roundGoal() { return 3; }
  canFinishRound() { return this.finishers.length === this.cars.length && this.place <= 3; }
  checkpointProgress() { return 0; }
  resultStars(passed) { return passed ? 4 - this.place : 0; }

  campaignOptions() {
    return [["raceSpeed","Vitesse du pilote (u/s)",36,88,.5,Tuning.profiles.racePlayer[0]],["raceForce","Agilité du pilote (s⁻¹)",4,17,.1,Tuning.profiles.racePlayer[1]],
      ["rivals","Nombre de rivaux",3,6,1,6],["obstacles","Cônes",0,3,1,3]];
  }

  applyCampaignOptions() {
    this.field.obstacles = this.allObstacles.slice(0,this.tuning?.obstacles ?? 3);
    this.cars = this.allCars.slice(0,(this.tuning?.rivals ?? 6) + 1);
    this.finishers = this.finishers.filter(car => this.cars.includes(car));
  }

  populate() {
    const path = this.path;
    this.carGrid ??= new SpatialHash(80);
    this.finishers = [];
    this.allCars = World2Scene.colors.map((color,i) => {
      const p = path.points[(198 - floor(i / 2) * 3) % 200];
      const direction = path.segments[198].direction;
      const lane = i % 2 ? -.38 : .38;
      const start = p.copy().add(-direction.y * lane * path.radius, direction.x * lane * path.radius);
      const car = new RaceCar(start,color,i === 0);
      car.driver = i;
      car.lane = lane * .76;
      car.fit(path);
      car.heading = direction.heading();
      path.project(car.pos,car,198,car.projection);
      car.progress = car.projection.position - 200;
      RaceCar.sprite(color);
      return car;
    });
    this.car = this.allCars[0];
    this.field = new ObstacleField([]);
    this.allObstacles = [20,77,133].map((index,i) => {
      const edge = path.segments[index];
      const gap = path.radius * (i % 2 ? -.62 : .66);
      return new CakeObstacle(edge.a.x - edge.direction.y * gap,
        edge.a.y + edge.direction.x * gap,path.radius * .24,"cone");
    });
    this.applyCampaignOptions();
    for (const car of this.allCars) this.field.place(car);
    this.trackDonuts = [13,44,85,114,157,185].map(index => {
      const p = path.points[index];
      const donut = new BouncingDonut(p.x,p.y);
      donut.setSize(path.radius / 67);
      return donut;
    });
    this.caramel = [31,99,167].map(index => path.points[index]);
    this.petals = Array.from({length: 22},()=>new CherryPetal(random(width),random(height)));
    this.place = 1;
    this.trackBoostUntil = 0;
    this.finishTime = null;
    this.stand = new RaceStand(path);
  }

  moveParty() {
    this.carGrid.rebuild(this.cars);
    for (const car of this.cars) {
      if (car.finished) continue;
      const human = car === this.car;
      if (human && !this.keyboard && !this.mouseDriving) continue;
      const boosted = human && this.elapsed < this.trackBoostUntil;
      const factor = human ? (boosted ? 1.22 : 1) : World2Scene.rivalFactors[car.driver];
      Tuning.set(car,human ? "racePlayer" : "raceRival",this,factor);
      const slippery = this.caramel.some(p => car.pos.dist(p) < this.path.radius * .68);
      car.drive(this.path, this.keyboard && human ? this.direction : null,this.pointer,
        this.carGrid.near(car.pos,car.r * 2.45),slippery);
      this.recordProgress(car);
      if (this.path.walls.enforce(car,car.projection) && this.elapsed >= (car.wallFxUntil ?? 0)) {
        car.wallFxUntil = this.elapsed + 270;
        this.biteEffects(car,0,"wall");
      }
    }
    const rank = this.finishers.indexOf(this.car);
    this.place = rank < 0 ? 1 + this.cars.reduce((count,car) =>
      count + Number(car !== this.car && (car.finished || car.progress > this.car.progress)),0) : rank + 1;
    this.eaten = constrain(floor(this.car.progress / CaramelPath.count),0,3);
  }

  recordProgress(car) {
    const count = CaramelPath.count;
    const previous = car.projection.position;
    this.path.project(car.pos,car,car.projection.index,car.projection);
    const delta = (car.projection.position - previous + count * 1.5) % count - count / 2;
    const lap = floor(car.progress / count);
    car.progress += delta;
    const completed = floor(car.progress / count);
    if (completed <= lap || completed < 0) return;
    if (completed > (car.completed ?? 0)) {
      car.bestLap = min(car.bestLap,this.elapsed - car.lapStarted);
      car.completed = completed;
    }
    car.lapStarted = this.elapsed;
    if (completed !== 3) return;
    car.finished = true;
    this.finishers.push(car);
    if (car === this.car) {
      this.finishTime = this.elapsed;
      this.ui.announce("Arrivée · les autres pilotes terminent");
    }
  }

  moveWorld() {
    for (const petal of this.petals) petal.drift();
  }

  capture() {
    if (this.car.finished) {
      if (this.finishers.length === this.cars.length && this.place > 3) this.finish(false);
      return;
    }
    for (let i = this.trackDonuts.length - 1; i >= 0; i--) {
      const donut = this.trackDonuts[i];
      if (!this.touches(this.car,donut,1.09)) continue;
      this.trackDonuts.splice(i,1);
      this.trackBoostUntil = this.elapsed + 1150;
      this.score += 100;
      this.biteEffects(donut,100);
    }
  }

  show() {
    this.path.show();
    this.stand.show(this.elapsed);
    this.field.show();
    push();
    noStroke(); fill("#a165539d");
    for (const p of this.caramel) ellipse(p.x,p.y,this.path.radius * 1.45,this.path.radius * .85);
    pop();
    for (const petal of this.petals) petal.show();
    for (const donut of this.trackDonuts) donut.show();
    for (const car of this.cars) car.show();
    for (const effect of this.explosions) effect.show();
    for (const popup of this.popups) popup.show();
  }

  objectiveText() {
    return "Tour " + min(3,this.eaten + 1) + "/3 · Position " + this.place + "/" + this.cars.length;
  }

  raceTiming() {
    const format = ms => {
      const total = floor(ms / 1000);
      return floor(total / 60) + ":" + String(total % 60).padStart(2,"0") + "." + floor(ms % 1000 / 100);
    };
    return "Total " + format(this.finishTime ?? this.elapsed) + " · Meilleur tour " +
      (Number.isFinite(this.car.bestLap) ? format(this.car.bestLap) : "—");
  }

  click() {
    this.mouseDriving = true;
    this.keyboard = false;
  }

  beginLevel() {
    this.mouseDriving = false;
    super.beginLevel();
  }

  handleDangers() {}
  handlePickups() {}
  restock() {}
  onVictory(stars) { this.progress.completeCaramel(stars,this.score); }
  nextLevel() { if (this.state === "victory") this.advance?.(); }

  resize(sx,sy) {
    const { scale,x,y } = this.path;
    this.path.resize();
    const ratio = this.path.scale / scale;
    this.stand = new RaceStand(this.path);
    for (const actor of [...this.allCars,...this.trackDonuts,...this.allObstacles]) {
      actor.pos.set((actor.pos.x - x) * ratio + this.path.x,(actor.pos.y - y) * ratio + this.path.y);
      actor.vel.mult(ratio);
      actor.motionStep = -1;
    }
    for (const car of this.allCars) {
      car.fit(this.path);
      this.field.clearOverlap(car);
      this.path.project(car.pos,car,car.projection.index,car.projection);
    }
    for (const donut of this.trackDonuts) donut.setSize(this.path.radius / 67);
    for (const obstacle of this.allObstacles) obstacle.r *= ratio;
    for (const petal of this.petals) petal.pos.set(petal.pos.x * sx,petal.pos.y * sy);
    this.caramel = [31,99,167].map(index => this.path.points[index]);
  }
}
