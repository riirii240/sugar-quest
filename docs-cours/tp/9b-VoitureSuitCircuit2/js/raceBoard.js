// Affichage DOM de la course : feux, tour et chrono, secteurs, classement et podium.
// Les éléments sont mis en cache une fois ; la mise à jour ne fait que changer leur texte.
class RaceBoard {
  constructor() {
    const get = (id) => document.getElementById(id);
    this.panel = get("race-board");
    this.lights = Array.from(get("race-lights").children);
    this.lightsBox = get("race-lights");
    this.lap = get("race-lap");
    this.clock = get("race-clock");
    this.current = get("race-current");
    this.best = get("race-best");
    this.sectors = Array.from(get("race-sectors").children);
    this.standings = get("race-standings");
    this.podium = get("podium");
    this.podiumList = get("podium-list");
    this.podiumOthers = get("podium-others");
  }

  hide() {
    this.panel.hidden = true;
    this.lightsBox.hidden = true;
    this.podium.hidden = true;
  }

  update(race) {
    const player = race.player;
    this.panel.hidden = false;
    const showLights = race.state === "lights" || race.time < RACE.goDisplaySeconds;
    this.lightsBox.hidden = !showLights;
    const on = race.lightsOn;
    this.lights.forEach((light, index) => light.classList.toggle("on", index < on));
    this.lightsBox.classList.toggle("go", race.state !== "lights");
    this.lap.textContent = "Tour " + Math.min(player.lap + 1, race.totalLaps) + " / " + race.totalLaps;
    this.clock.textContent = formatTime(race.time);
    const lapTime = race.state === "lights" ? null : race.time - player.lapStart;
    this.current.textContent = formatTime(player.finishTime !== null ? player.lastLap : lapTime);
    this.best.textContent = formatTime(player.bestLap);
    this.sectors.forEach((cell, index) => {
      cell.className = player.sectorColors[index] ?? "";
      cell.textContent = "S" + (index + 1) + " " + formatTime(player.sectorTimes[index]);
    });
    const ranking = race.standings();
    const rows = ranking.map((tracker, index) => {
      const row = document.createElement("li");
      row.className = tracker.isPlayer ? "me" : "";
      const dot = document.createElement("i");
      dot.style.background = tracker.color;
      const name = document.createElement("span");
      name.textContent = (index + 1) + ". " + tracker.name;
      const gap = document.createElement("b");
      gap.textContent = race.gapLabel(tracker, ranking);
      row.append(dot, name, gap);
      return row;
    });
    this.standings.replaceChildren(...rows);
    if (race.state === "finished" && this.podium.hidden) this.showPodium(race);
    if (race.state !== "finished") this.podium.hidden = true;
  }

  showPodium(race) {
    const ranking = race.final;
    const finishers = ranking.filter((tracker) => tracker.finishTime !== null);
    const line = (tracker, text) => {
      const item = document.createElement("li");
      item.textContent = text;
      item.style.borderLeftColor = tracker.color;
      return item;
    };
    this.podiumList.replaceChildren(...finishers.slice(0, 3).map((tracker, index) =>
      line(tracker, (index + 1) + ". " + tracker.name + " — " + formatTime(tracker.finishTime) +
        " (meilleur tour " + formatTime(tracker.bestLap) + ")")));
    const others = ranking.filter((tracker) => !finishers.slice(0, 3).includes(tracker));
    this.podiumOthers.replaceChildren(...others.map((tracker) => line(tracker, tracker.name + " — " +
      (tracker.dnf ? "abandon (" + tracker.dnf.toLowerCase() + ")" : formatTime(tracker.finishTime)))));
    this.podium.hidden = false;
    if (finishers.length === 0) this.podiumList.replaceChildren(line(race.player, "Aucun pilote n'a terminé la course."));
  }
}
