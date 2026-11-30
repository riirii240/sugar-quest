// Écrans par-dessus le canvas : accueil, proposition du cerveau fourni, arrivée. Uniquement du DOM.
class Overlay {
  constructor(parentId, actions) {
    this.actions = actions;
    this.root = createDiv().parent(parentId).id("overlay");
    this.hide();
  }

  hide() {
    this.isVisible = false;
    this.root.html("");
    this.root.hide();
  }

  open(titleText, ...paragraphs) {
    this.isVisible = true;
    this.root.html("");
    this.root.style("display", "flex");
    createElement("h1", titleText).parent(this.root);
    for (const content of paragraphs) createP(content).parent(this.root);
    this.row = createDiv().parent(this.root).class("choices");
  }

  addButton(label, action, className = "") {
    const button = createButton(label).parent(this.row).class(className);
    button.elt.addEventListener("click", () => {
      button.elt.blur(); // sinon Espace ou Entrée cliquerait de nouveau
      action();
    });
  }

  showHome() {
    this.open("École de pilotage neuronale",
      "Des voitures apprennent seules à boucler le circuit. Toi, tu conduis la voiture rose.");
    this.addButton("<b>Entraîner les IA</b><span>Regarde-les apprendre, génération après génération</span>",
      this.actions.train, "big");
    this.addButton("<b>Course contre l'IA</b><span>Trois tours contre les meilleurs cerveaux</span>",
      this.actions.race, "big pink");
    createP("<kbd>Flèches</kbd> <kbd>ZQSD</kbd> <kbd>WASD</kbd> piloter · <kbd>M</kbd> clavier ou souris")
      .parent(this.root).class("small");
  }

  // Aucune IA n'a encore bouclé un tour : le cerveau fourni rend la course intéressante.
  showNoChampion(canRaceAnyway) {
    this.open("Tes IA ne savent pas encore rouler",
      "Aucune n'a bouclé un tour. Tu peux affronter des cerveaux déjà entraînés, livrés avec le jeu.");
    this.addButton("Utiliser le cerveau fourni", this.actions.raceProvided, "main");
    if (canRaceAnyway) this.addButton("Courir contre mes IA quand même", this.actions.raceAnyway);
    this.addButton("Entraîner les IA", this.actions.train);
  }

  showResult(race) {
    const { player, playerRank } = race;
    const seconds = (car) => `${(car.finishSteps / STEPS_PER_SECOND).toFixed(1)} s`;
    const lines = race.ranking.map((car, i) =>
      `${i + 1}. ${car.name} : ${car.finishSteps ? seconds(car) : `${car.laps.toFixed(1)} tours`}`);
    this.open(playerRank === 1 ? "Victoire !" : `Tu finis ${playerRank}e`,
      `Ton temps : ${seconds(player)}`, lines.join("<br>"));
    this.addButton("Rejouer", this.actions.replay, "main");
    this.addButton("Accueil", this.actions.home);
  }
}
