const Tuning = {
  dt: 1 / 60,
  difficulty: [.85, 1, 1.15],
  response: 9,
  brakingResponse: 14,
  desiredBlend: .2,
  idleFriction: .98,
  dash: 2.15,
  // Vitesses en unités du monde par seconde et agilité en s⁻¹.
  profiles: {
    player: [26, 8.5], ally: [26 * .85, 7], baby: [26 * 1.12, 9],
    wing: [26 * .82, 6.5], bounce: [26 * .74, 5], candy: [26 * .70, 6],
    butterfly: [26 * .90, 7], slow: [26 * .60, 5.5], hunter: [26 * .95, 7],
    boss: [26 * .75, 5], bossCharge: [26 * 1.50, 7], shot: [26 * 1.10, 7],
    flock: [26 * .20, 5], pickup: [5.6, 6], rolling: [2.2, 5],
    racePlayer: [58, 8.5], raceRival: [42, 11], claw: [50, 9], toy: [14, 7],
    petal: [7, 4], text: [80, 6], particle: [74, 5], points: [5, 8],
    arena: [29, 11], arenaBaby: [26, 8]
  },
  relative: new Set(["ally","baby","wing","bounce","candy","butterfly","slow","hunter","boss","bossCharge","shot","flock"]),
  overrides: {},
  shared: {playerSpeed:["player","speed"],playerForce:["player","agility"],allySpeed:["ally","speed"],
    raceSpeed:["racePlayer","speed"],raceForce:["racePlayer","agility"],clawSpeed:["claw","speed"],clawForce:["claw","agility"]},
  read(key,fallback) {
    const option = this.shared[key];
    return option ? this.overrides[option[0]]?.[option[1]] ?? fallback : fallback;
  },
  write(key,value) {
    const option = this.shared[key];
    if (option) this.setOverride(option[0],option[1],value);
  },
  unit() { return Math.min(arenaWidth(), arenaHeight()) / 100; },
  speed(profile, game, factor = 1) {
    const player = this.overrides.player?.speed ?? this.profiles.player[0];
    const defaults = this.profiles[profile][0];
    const relative = this.relative.has(profile);
    const base = this.overrides[profile]?.speed ?? (relative ? defaults * player / this.profiles.player[0] : defaults);
    return base * this.unit() * this.difficulty[(game?.difficulty ?? 0) + 1] * factor;
  },
  set(actor, profile, game, factor = 1, agility) {
    actor.maxSpeed = this.speed(profile, game, factor);
    actor.agility = agility ?? this.overrides[profile]?.agility ?? this.profiles[profile][1];
    actor.maxForce = actor.maxSpeed * actor.agility;
  },
  setOverride(profile, key, value) {
    (this.overrides[profile] ??= {})[key] = value;
  }
};
