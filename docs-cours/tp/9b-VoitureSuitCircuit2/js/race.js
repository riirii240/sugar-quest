// Déroulement d'un Grand Prix : feux de départ, horloge, tours, classement, écarts et arrivée.
// Les voitures restent immobiles tant que les feux ne sont pas éteints.
class Race {
  constructor(track, player, opponents, laps) {
    this.track = track;
    this.totalLaps = laps;
    this.state = "lights";        // "lights" -> "racing" -> "finished"
    this.lightFrames = 0;
    this.frames = 0;              // pas écoulés depuis l'extinction des feux
    this.time = 0;                // horloge de course (s)
    this.sessionBest = [null, null, null];
    this.finishOrder = [];
    this.firstFinish = null;
    this.final = null;            // classement figé à l'arrivée
    this.trackers = [new LapTracker(player, track, { name: "Vous", color: "#ff4355", isPlayer: true }, 0)];
    opponents.forEach((car, index) => this.trackers.push(new LapTracker(car, track,
      { name: "IA " + (index + 1), color: car.livery }, index + 1)));
    this.player = this.trackers[0];
  }

  get lightsOn() {
    if (this.state !== "lights") return 0;
    return Math.min(RACE.lightCount, Math.floor(this.lightFrames / RACE.lightInterval) + 1);
  }

  get lightsOutFrame() {
    return RACE.lightCount * RACE.lightInterval + RACE.lightsHold;
  }

  get canDrive() {
    return this.state === "racing";
  }

  step(playerControls) {
    if (this.state === "finished") return this.coast();
    if (this.state === "lights") {
      if (++this.lightFrames >= this.lightsOutFrame) this.state = "racing";
      return;
    }
    this.frames++;
    this.time = this.frames / RACE.fps;
    for (const tracker of this.trackers) {
      const { car } = tracker;
      if (tracker.dnf) continue;
      if (tracker.finishTime !== null) {
        this.brakeToStop(car);
      } else if (tracker.isPlayer) {
        car.applyBehaviors(this.track, playerControls);
      } else {
        car.applyBehaviors(this.track);
      }
      car.update();
      tracker.update(this.time, this.sessionBest, this.totalLaps);
      this.judge(tracker);
    }
    this.checkEnd();
  }

  brakeToStop(car) {
    car.applyArcadeControls(this.track, { throttle: 0, brake: 0.6, steering: 0, drs: false });
  }

  // Après l'arrivée, les voitures finissent de freiner.
  coast() {
    for (const { car, dnf } of this.trackers) {
      if (dnf) continue;
      this.brakeToStop(car);
      car.update();
    }
  }

  judge(tracker) {
    if (tracker.finishTime !== null && !this.finishOrder.includes(tracker)) {
      this.finishOrder.push(tracker);
      if (!this.firstFinish) this.firstFinish = this.time;
    }
    if (!tracker.active || tracker.isPlayer) return;
    if (this.track.hitsBoundary(tracker.car.pos, tracker.car.width / 1.8)) {
      this.abandon(tracker, "Sortie de piste");
    } else if (this.time - tracker.lastPassTime > RACE.stallSeconds) {
      this.abandon(tracker, "Immobilisée");
    }
  }

  abandon(tracker, reason) {
    tracker.dnf = reason;
    tracker.car.dead = true;
  }

  // La manche s'arrête quand plus personne ne roule, ou RACE.finishGrace secondes après le premier vainqueur.
  checkEnd() {
    const running = this.trackers.filter((tracker) => tracker.active);
    const timeOut = this.firstFinish !== null && this.time - this.firstFinish > RACE.finishGrace;
    if (running.length > 0 && !timeOut) return;
    for (const tracker of running) tracker.dnf = "Non classé";
    this.state = "finished";
    this.final = this.standings();
  }

  // Classement : arrivées (par temps), puis pilotes en course (par progression), puis abandons.
  standings() {
    if (this.final) return this.final;
    const group = (tracker) => tracker.finishTime !== null ? 0 : tracker.dnf ? 2 : 1;
    return [...this.trackers].sort((first, second) => {
      const diff = group(first) - group(second);
      if (diff) return diff;
      if (group(first) === 0) return first.finishTime - second.finishTime || first.order - second.order;
      return second.progress() - first.progress();
    });
  }

  // Écart au leader, issu du passage au même checkpoint : « +1 T » pour un pilote doublé.
  gapLabel(tracker, ranking = this.standings()) {
    const leader = ranking[0];
    if (tracker === leader) return "Leader";
    if (tracker.dnf) return "Abandon";
    const lapsBehind = Math.floor((leader.count - tracker.count) / this.track.checkpoints.length);
    if (lapsBehind >= 1) return "+" + lapsBehind + " T";
    const gap = tracker.gapTo(leader);
    return gap === null ? "—" : "+" + gap.toFixed(3);
  }
}
