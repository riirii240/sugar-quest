/**
 * Le cerveau d'une voiture : un petit réseau de neurones dense.
 *
 * TP d'origine : 9b (voiture qui suit un circuit, version 2). On garde le calcul dense couche par couche,
 * mais les poids sont rangés dans un seul tableau, « genes », pour que l'algorithme génétique les traite
 * comme l'ADN des TP 8 et 10.
 *
 * Aucun poids n'est réglé à la main : sans « genes », le réseau est entièrement aléatoire.
 */
class PilotBrain {
  // Version 2 : activation tanh. La version 1 (sigmoïde, poids semés à la main) n'est plus lisible.
  static formatVersion = 2;

  // Poids initiaux tirés uniformément entre -1 et 1.
  static initialWeight = 1;

  // Écart-type de la perturbation gaussienne appliquée à un gène muté.
  static mutationSigma = 0.35;

  // Exemple de forme : [8, 10, 2] = 8 entrées, 10 neurones cachés, 2 sorties.
  constructor(shape, genes = null) {
    this.shape = shape.slice();
    this.activations = shape.map(neuronCount => new Float32Array(neuronCount));
    this.genes = genes ? Float32Array.from(genes) : PilotBrain.randomGenes(shape);
  }

  // Chaque neurone possède un biais et un poids par neurone de la couche précédente.
  static geneCount(shape) {
    let total = 0;
    for (let layer = 1; layer < shape.length; layer++) {
      total += (shape[layer - 1] + 1) * shape[layer];
    }
    return total;
  }

  static randomGenes(shape) {
    const limit = PilotBrain.initialWeight;
    return Float32Array.from({ length: PilotBrain.geneCount(shape) }, () => random(-limit, limit));
  }

  /**
   * Propagation avant : sortie = tanh(biais + somme des entrées pondérées).
   * Les entrées sont déjà normalisées entre 0 et 1. Les sorties sont entre -1 et 1.
   */
  predict(inputs) {
    this.activations[0].set(inputs);
    let geneIndex = 0;
    for (let layer = 1; layer < this.shape.length; layer++) {
      const previous = this.activations[layer - 1];
      const current = this.activations[layer];
      for (let neuron = 0; neuron < current.length; neuron++) {
        let sum = this.genes[geneIndex++];
        for (let input = 0; input < previous.length; input++) {
          sum += previous[input] * this.genes[geneIndex++];
        }
        current[neuron] = Math.tanh(sum);
      }
    }
    return this.activations.at(-1);
  }

  clone() {
    return new PilotBrain(this.shape, this.genes);
  }

  // Croisement à un point (TP 10) : le début vient de ce parent, la fin vient de l'autre.
  crossover(other) {
    const child = this.clone();
    const cut = floor(random(child.genes.length));
    child.genes.set(other.genes.subarray(cut), cut);
    return child;
  }

  // Mutation gaussienne : chaque gène a une probabilité « rate » d'être légèrement décalé.
  mutate(rate) {
    for (let i = 0; i < this.genes.length; i++) {
      if (random() < rate) {
        this.genes[i] += randomGaussian(0, PilotBrain.mutationSigma);
      }
    }
    return this;
  }

  // « training » note d'où vient le cerveau : circuit, graine, nombre de générations.
  toJSON() {
    return {
      version: PilotBrain.formatVersion,
      shape: this.shape,
      training: this.training ?? null,
      genes: Array.from(this.genes)
    };
  }

  static fromJSON(data) {
    if (data?.version !== PilotBrain.formatVersion) {
      throw Error("Format de cerveau non reconnu (version " + PilotBrain.formatVersion + " attendue).");
    }
    const { shape, genes } = data;
    const validShape = Array.isArray(shape)
      && (shape.length === 3 || shape.length === 4)
      && shape.every(count => Number.isInteger(count) && count >= 2 && count <= 24)
      && shape[0] >= 6 && shape[0] <= 12
      && shape.at(-1) === 2;
    if (!validShape) {
      throw Error("Forme de réseau invalide.");
    }
    const validGenes = Array.isArray(genes)
      && genes.length === PilotBrain.geneCount(shape)
      && genes.every(gene => Number.isFinite(gene) && Math.abs(gene) < 100);
    if (!validGenes) {
      throw Error("Poids invalides.");
    }
    const brain = new PilotBrain(shape, genes);
    brain.training = data.training ?? null;
    return brain;
  }
}
