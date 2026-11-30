const Tuning = {
  dt: 1 / 60,
  difficulty: [.85, 1, 1.15],
  response: 9,
  brakingResponse: 14,
  desiredBlend: .2,
  idleFriction: .98,
  dash: 2.15,
  // [vitesse, agilité]. Vitesse en unités du monde par seconde, agilité en s⁻¹.
  // Les proies et les ennemis sont réglés en fraction de la vitesse du joueur.
  profiles: {
    player: [26, 8.5],
    ally: [26 * 0.85, 7],
    baby: [26 * 1.12, 9],
    wing: [26 * 0.60, 6.5],
    wingFlee: [26 * 0.80, 6.5],
    bounce: [26 * 0.55, 5],
    candy: [26 * 0.25, 6],
    candyFlee: [26 * 0.45, 6],
    butterfly: [26 * 0.75, 7],
    slow: [26 * 0.50, 5.5],
    hunter: [26 * 0.80, 7],
    boss: [26 * 0.60, 5],
    bossCharge: [26 * 1.50, 7],
    pickup: [5.6, 6],
    rolling: [2.2, 5],
    text: [80, 6],
    particle: [74, 5],
    points: [5, 8]
  },
  relative: new Set([
    "ally", "baby", "wing", "wingFlee", "bounce", "candy", "candyFlee", "butterfly", "slow", "hunter",
    "boss", "bossCharge"
  ]),
  overrides: {},
  shared: {
    playerSpeed: ["player", "speed"],
    playerForce: ["player", "agility"],
    allySpeed: ["ally", "speed"]
  },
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
  // Comme set, mais la vitesse change en douceur : pas d'à-coup entre la balade et la fuite.
  ease(actor, profile, game, factor = 1) {
    const previous = actor.maxSpeed;
    this.set(actor, profile, game, factor);
    actor.maxSpeed = previous + (actor.maxSpeed - previous) * 0.12;
    actor.maxForce = actor.maxSpeed * actor.agility;
  },
  setOverride(profile, key, value) {
    (this.overrides[profile] ??= {})[key] = value;
  }
};
