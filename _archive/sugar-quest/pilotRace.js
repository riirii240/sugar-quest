/**
 * La course : le joueur contre cinq cerveaux, sur trois tours.
 * Les réseaux n'apprennent plus ici. Une collision les ralentit, elle ne les élimine pas.
 */
class PilotRace {
  static laps = 3;
  static countdown = 3;
  static gridGap = 3;

  constructor(path, brains, range) {
    this.path = path;
    this.range = range;
    this.elapsed = 0;
    this.finished = false;
    this.input = createVector();
    // Grille de départ sur la ligne droite : le joueur part de la ligne, les IA sont devant lui.
    this.rivals = brains.map((brain, i) => {
      const car = new NeuralCar(path, brain.clone(), RaceCar.colors[i + 1]);
      car.name = "IA " + (i + 1);
      car.place(path, (brains.length - i) * PilotRace.gridGap);
      return car;
    });
    this.player = new RaceCar(path, RaceCar.colors[0]);
    this.cars = [...this.rivals, this.player];
    path.resetObstacles();
  }

  get secondsBeforeStart() {
    return max(0, ceil(PilotRace.countdown - this.elapsed));
  }

  get playerLap() {
    return constrain(floor(this.player.progress / CaramelPath.count) + 1, 1, PilotRace.laps);
  }

  // Classement : d'abord les voitures arrivées, dans l'ordre, puis les autres selon leur progression.
  get ranking() {
    const arrival = car => car.arrivedAt ?? Infinity;
    return this.cars.slice().sort((a, b) => {
      if (arrival(a) !== arrival(b)) {
        return arrival(a) - arrival(b);
      }
      return b.progress - a.progress;
    });
  }

  step() {
    if (this.finished) {
      return;
    }
    this.elapsed += Tuning.dt;
    if (this.elapsed < PilotRace.countdown) {
      return;
    }
    this.path.stepObstacles(this.elapsed - PilotRace.countdown);
    for (const rival of this.rivals) {
      rival.step(this.path, this.range, { fatal: false, laps: PilotRace.laps });
    }
    this.stepPlayer();
    this.recordArrivals();
  }

  // Flèches ou ZQSD.
  readKeys() {
    const isDown = (...codes) => Number(codes.some(code => keyIsDown(code)));
    const right = isDown(RIGHT_ARROW, 68);
    const left = isDown(LEFT_ARROW, 81);
    const down = isDown(DOWN_ARROW, 83);
    const up = isDown(UP_ARROW, 90);
    this.input.set(right - left, down - up);
  }

  stepPlayer() {
    const { player, path } = this;
    this.readKeys();
    const previousX = player.pos.x;
    const previousY = player.pos.y;
    player.driveWithKeys(this.input);
    if (path.obstacles.some(obstacle => player.overlaps(obstacle))) {
      player.pos.set(previousX, previousY);
      player.vel.mult(-0.15);
    }
    player.measureProgress(path);
    path.walls.enforce(player, player.projection);
  }

  recordArrivals() {
    for (const car of this.cars) {
      const hasArrived = car.progress >= PilotRace.laps * CaramelPath.count;
      if (hasArrived && car.arrivedAt === undefined) {
        car.arrivedAt = this.elapsed;
      }
    }
    this.finished = this.player.arrivedAt !== undefined;
  }

  show() {
    this.player.showHalo("#fff3a8");
    for (const car of this.cars) {
      car.show();
    }
  }
}
