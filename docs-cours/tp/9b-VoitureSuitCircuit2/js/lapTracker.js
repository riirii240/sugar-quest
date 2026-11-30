// Suivi chronométré d'UNE voiture pendant la course : checkpoints, secteurs, tours.
// Un passage n'est validé que s'il est le checkpoint ATTENDU, franchi DANS LE SENS de la course :
// un checkpoint sauté ou pris à contresens ne donne ni secteur ni tour.
class LapTracker {
  constructor(car, track, { name, color, isPlayer = false }, order = 0) {
    this.car = car;
    this.name = name;
    this.color = color;
    this.isPlayer = isPlayer;
    this.order = order;
    this.checkpoints = track.checkpoints;
    this.first = track.startCheckpointIndex;
    const n = this.checkpoints.length;
    this.sectorEnds = track.sectorEnds; // rang du dernier checkpoint de chaque secteur (partagé avec le rendu)
    this.count = 0;            // passages validés depuis le départ
    this.lap = 0;              // tours terminés
    this.sector = 0;           // secteur en cours (0, 1, 2)
    this.passTimes = [];       // instant de chaque passage validé (sert aux écarts)
    this.lapStart = 0;
    this.sectorStart = 0;
    this.lastPassTime = 0;
    this.sectorTimes = [null, null, null];
    this.sectorColors = [null, null, null]; // "purple" | "green" | "yellow"
    this.personalBest = [null, null, null];
    this.lastLap = null;
    this.bestLap = null;
    this.finishTime = null;
    this.dnf = null;           // raison de l'abandon
    this.lastPos = car.pos.copy();
  }

  get active() {
    return this.finishTime === null && this.dnf === null;
  }

  center(index) {
    const { a, b } = this.checkpoints[index];
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }

  get expectedIndex() {
    return (this.first + this.count) % this.checkpoints.length;
  }

  // Valeur de classement : passages validés, puis proximité du prochain checkpoint.
  progress() {
    const target = this.center(this.expectedIndex);
    return this.count * 1e5 - Math.hypot(this.car.pos.x - target.x, this.car.pos.y - target.y);
  }

  update(time, sessionBest, totalLaps) {
    const from = this.lastPos;
    const to = this.car.pos;
    if (this.active) {
      const n = this.checkpoints.length;
      const expected = this.checkpoints[this.expectedIndex];
      const before = this.center((this.expectedIndex + n - 1) % n);
      const after = this.center((this.expectedIndex + 1) % n);
      const forward = (to.x - from.x) * (after.x - before.x) + (to.y - from.y) * (after.y - before.y) > 0;
      if (forward && segmentsIntersect(from, to, expected.a, expected.b)) this.validate(time, sessionBest, totalLaps);
    }
    this.lastPos.set(to);
  }

  validate(time, sessionBest, totalLaps) {
    this.count++;
    this.passTimes.push(time);
    this.lastPassTime = time;
    const rank = this.count - this.lap * this.checkpoints.length;
    if (rank === this.sectorEnds[this.sector]) this.endSector(time, sessionBest);
    if (rank === this.sectorEnds[2]) {
      this.lastLap = time - this.lapStart;
      if (this.bestLap === null || this.lastLap < this.bestLap) this.bestLap = this.lastLap;
      this.lapStart = time;
      this.lap++;
      this.sector = 0;
      if (this.lap >= totalLaps) this.finishTime = time;
    }
  }

  // Compare le secteur aux références AVANT de les mettre à jour.
  endSector(time, sessionBest) {
    const index = this.sector;
    const duration = time - this.sectorStart;
    let tone = "yellow";
    if (sessionBest[index] === null || duration < sessionBest[index]) tone = "purple";
    else if (this.personalBest[index] === null || duration < this.personalBest[index]) tone = "green";
    if (sessionBest[index] === null || duration < sessionBest[index]) sessionBest[index] = duration;
    if (this.personalBest[index] === null || duration < this.personalBest[index]) this.personalBest[index] = duration;
    if (index === 0) {
      this.sectorTimes = [null, null, null];
      this.sectorColors = [null, null, null];
    }
    this.sectorTimes[index] = duration;
    this.sectorColors[index] = tone;
    this.sectorStart = time;
    this.sector = (index + 1) % 3;
  }

  // Écart (en secondes) par rapport à la même ligne de passage chez un autre pilote.
  gapTo(other) {
    const k = this.passTimes.length - 1;
    if (k < 0 || other.passTimes[k] === undefined) return null;
    return this.passTimes[k] - other.passTimes[k];
  }
}
