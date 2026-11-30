class TelemetryHud {
  constructor(root) {
    this.root = root;
    this.fields = Object.fromEntries(
      Array.from(root.querySelectorAll("[data-telemetry]"), (element) => [element.dataset.telemetry, element])
    );
    this.sectors = Array.from(root.querySelectorAll("[data-sector]"));
    this.fields.rpmBar.max = PLAYER_CONFIG.redlineRpm;
    this.lastPaint = -Infinity;
  }

  setVisible(visible) {
    this.root.hidden = !visible;
    this.lastPaint = -Infinity;
  }

  formatTime(milliseconds) {
    if (milliseconds === null) return "—";
    const rounded = Math.floor(milliseconds);
    const minutes = Math.floor(rounded / 60000);
    const seconds = String(Math.floor(rounded / 1000) % 60).padStart(2, "0");
    const fraction = String(rounded % 1000).padStart(3, "0");
    return minutes + ":" + seconds + "." + fraction;
  }

  render(player, timer, now) {
    // La physique tourne à chaque image, le DOM est actualisé à 20 Hz.
    if (now - this.lastPaint < 50) return;
    this.lastPaint = now;

    const fields = this.fields;
    fields.speed.textContent = Math.round(player.speedKmh);
    fields.gear.textContent = player.gear;
    fields.rpm.textContent = player.rpm;
    fields.rpmBar.value = player.rpm;
    fields.throttle.value = player.throttle;
    fields.brake.value = player.brake;
    fields.drs.hidden = !player.drs;

    fields.lap.textContent = this.formatTime(timer.elapsed(now));
    fields.best.textContent = this.formatTime(timer.bestLap);
    const status = timer.invalid ? "Tour invalidé. Repassez la ligne de départ."
      : timer.startedAt === null ? "Franchissez la ligne de départ pour lancer le chrono."
      : "Secteur " + (timer.sector + 1) + " en cours";
    if (this.lastStatus !== status) {
      fields.status.textContent = status;
      this.lastStatus = status;
    }

    const labels = { record: "Record session", personal: "Record personnel", slower: "Sans amélioration" };
    for (const [index, row] of this.sectors.entries()) {
      const result = timer.sectors[index];
      row.dataset.result = result?.status ?? "";
      row.firstElementChild.textContent = this.formatTime(result?.duration ?? null);
      row.lastElementChild.textContent = result ? labels[result.status] : "";
    }
  }
}
