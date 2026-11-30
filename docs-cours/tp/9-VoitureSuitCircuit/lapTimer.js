class LapTimer {
  constructor(track, sessionBest, position, now) {
    this.track = track;
    this.sessionBest = sessionBest;
    this.previousPosition = position.copy();
    this.previousTime = now;
    this.bestLap = null;
    this.completedLaps = 0;
    this.personalBest = track.sectorEnds.map(() => Infinity);
    this.sectors = track.sectorEnds.map(() => null);
    this.startedAt = null;
    this.invalid = false;
  }

  update(position, now, onPass) {
    const crossings = this.track.checkpointCrossings(this.previousPosition, position);
    for (const { index, fraction, forward } of crossings) {
      const time = Math.floor(this.previousTime + fraction * (now - this.previousTime));
      if (this.cross(index, forward, time)) onPass?.(index, time);
    }
    this.previousPosition.set(position);
    this.previousTime = now;
  }

  cross(index, forward, time) {
    if (!forward || (this.startedAt !== null && index !== this.nextCheckpoint)) {
      this.startedAt = null;
      this.invalid = true;
    }

    if (!forward) return false;
    if (this.startedAt === null) {
      if (index === 0) this.startLap(time, true);
      return index === 0;
    }
    if (this.awaitingLine) {
      this.awaitingLine = false;
      this.nextCheckpoint = 1;
      return true;
    }

    if (index === this.track.sectorEnds[this.sector]) {
      const duration = time - this.sectorStartedAt;
      let status = "slower";
      if (duration < this.sessionBest[this.sector]) status = "record";
      else if (duration < this.personalBest[this.sector]) status = "personal";
      this.sectors[this.sector] = { duration, status };
      this.sessionBest[this.sector] = Math.min(this.sessionBest[this.sector], duration);
      this.personalBest[this.sector] = Math.min(this.personalBest[this.sector], duration);
      this.sector++;
      this.sectorStartedAt = time;
    }

    if (index === 0) {
      const duration = time - this.startedAt;
      this.bestLap = Math.min(this.bestLap ?? Infinity, duration);
      this.completedLaps++;
      this.startLap(time, false);
    } else {
      this.nextCheckpoint = (index + 1) % this.track.checkpoints.length;
    }
    return true;
  }

  startLap(time, clearSectors) {
    this.startedAt = time;
    this.sectorStartedAt = time;
    this.nextCheckpoint = 1;
    this.sector = 0;
    this.invalid = false;
    this.awaitingLine = false;
    if (clearSectors) this.sectors.fill(null);
  }

  beginRace(time) {
    this.startLap(time, true);
    this.previousTime = time;
    this.nextCheckpoint = 0;
    this.awaitingLine = true;
  }

  elapsed(now) {
    return this.startedAt === null ? null : now - this.startedAt;
  }
}
