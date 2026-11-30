// Les meilleurs cerveaux rencontrés, et le cerveau chargé depuis un fichier.
class BrainArchive {
  static size = 5;
  static maxFileBytes = 100000;

  constructor() {
    this.entries = [];
    this.imported = null;
  }

  capture(cars, generation) {
    const candidates = cars.map((car) => ({ fitness: car.fitness, generation, brain: car.brain.copy() }));
    const sorted = [...this.entries, ...candidates].sort((a, b) => b.fitness - a.fitness);
    // Les élites reviennent à chaque génération : on garde une seule fois chaque cerveau.
    const unique = [];
    for (const entry of sorted) {
      const isKnown = unique.some((other) => other.brain.weights.every((w, i) => w === entry.brain.weights[i]));
      if (!isKnown) unique.push(entry);
      if (unique.length === BrainArchive.size) break;
    }
    this.entries = unique;
  }

  // Un cerveau appris n'a plus de sens après un changement de circuit ; le cerveau importé reste.
  clear() {
    this.entries = [];
  }

  get champion() {
    return this.entries[0] || null;
  }

  // Adversaires de la course : le cerveau importé d'abord, puis les meilleurs.
  opponents(count) {
    return [this.imported, ...this.entries].filter(Boolean).slice(0, count);
  }

  // Faux tant qu'aucun adversaire n'a bouclé un tour.
  get hasLapChampion() {
    return this.imported !== null || this.entries.some((entry) => entry.fitness >= EVOLUTION.pointsPerLap);
  }

  // Cerveaux livrés avec le jeu (outils/exporteCerveaux.js). Ils n'entrent jamais dans la population.
  static provided(circuit, count) {
    return PROVIDED_BRAINS[circuit].slice(0, count).map((data) => ({ brain: NeuralNetwork.fromJSON(data) }));
  }

  download() {
    const { fitness, generation, brain } = this.champion;
    const data = { ...brain.toJSON(), fitness, generation };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: "application/json" }));
    createA(url, "").attribute("download", `cerveau-generation-${generation}.json`).hide().elt.click();
    const revokeDelay = 1000;
    setTimeout(() => URL.revokeObjectURL(url), revokeDelay);
  }

  // Lance une erreur lisible si le fichier ne convient pas ; l'ancien cerveau reste alors en place.
  importText(text) {
    let data;
    try {
      data = JSON.parse(text);
    } catch (error) {
      throw new Error("Ce fichier n'est pas du JSON valide.");
    }
    this.imported = { fitness: Number(data && data.fitness) || 0, brain: NeuralNetwork.fromJSON(data) };
  }
}
