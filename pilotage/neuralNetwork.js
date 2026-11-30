/**
 * Réseau de neurones à une couche cachée (TP 9 et 9b), en JavaScript pur.
 *
 * Tous les poids sont dans un seul tableau : c'est l'ADN de la voiture.
 * Pour chaque neurone : son biais, puis un poids par neurone de la couche précédente.
 * Sans tableau de poids, le réseau est entièrement aléatoire.
 */
class NeuralNetwork {
  static format = "ecole-de-pilotage";
  static version = 1;

  constructor(inputs, hidden, outputs, weights = null) {
    this.inputs = inputs;
    this.hidden = hidden;
    this.outputs = outputs;
    this.layers = [new Float32Array(inputs), new Float32Array(hidden), new Float32Array(outputs)];
    this.weights = weights ? Float32Array.from(weights) : this.randomWeights();
  }

  static random() {
    return new NeuralNetwork(NETWORK.inputs, NETWORK.hidden, NETWORK.outputs);
  }

  static weightCount(inputs, hidden, outputs) {
    return (inputs + 1) * hidden + (hidden + 1) * outputs;
  }

  randomWeights() {
    const count = NeuralNetwork.weightCount(this.inputs, this.hidden, this.outputs);
    const limit = NETWORK.initialWeight;
    return Float32Array.from({ length: count }, () => random(-limit, limit));
  }

  // Propagation avant : sortie = tanh(biais + somme des entrées pondérées). Le tableau retourné est réutilisé.
  predict(inputs) {
    this.layers[0].set(inputs);
    let index = 0;
    for (let l = 1; l < this.layers.length; l++) {
      const previous = this.layers[l - 1];
      const current = this.layers[l];
      for (let n = 0; n < current.length; n++) {
        let sum = this.weights[index++];
        for (let i = 0; i < previous.length; i++) sum += previous[i] * this.weights[index++];
        current[n] = Math.tanh(sum);
      }
    }
    return this.layers[this.layers.length - 1];
  }

  copy() {
    return new NeuralNetwork(this.inputs, this.hidden, this.outputs, this.weights);
  }

  // Chaque poids de l'enfant vient d'un parent tiré au sort.
  crossover(other) {
    const child = this.copy();
    for (let i = 0; i < child.weights.length; i++) {
      if (random() < 0.5) child.weights[i] = other.weights[i];
    }
    return child;
  }

  // Mutation gaussienne, comme dans les TP.
  mutate(rate) {
    for (let i = 0; i < this.weights.length; i++) {
      if (random() < rate) this.weights[i] += randomGaussian(0, EVOLUTION.mutationSigma);
    }
    return this;
  }

  toJSON() {
    return {
      format: NeuralNetwork.format,
      version: NeuralNetwork.version,
      inputs: this.inputs,
      hidden: this.hidden,
      outputs: this.outputs,
      weights: Array.from(this.weights)
    };
  }

  // Tout est vérifié avant de créer le réseau.
  static fromJSON(data) {
    if (!data || data.format !== NeuralNetwork.format || data.version !== NeuralNetwork.version) {
      throw new Error("Ce fichier n'est pas un cerveau de l'École de pilotage.");
    }
    const { inputs, hidden, outputs, weights } = data;
    if (inputs !== NETWORK.inputs || hidden !== NETWORK.hidden || outputs !== NETWORK.outputs) {
      throw new Error("Les dimensions de ce cerveau ne correspondent pas.");
    }
    const expected = NeuralNetwork.weightCount(inputs, hidden, outputs);
    if (!Array.isArray(weights) || weights.length !== expected || !weights.every(Number.isFinite)) {
      throw new Error("Les poids de ce cerveau sont invalides.");
    }
    return new NeuralNetwork(inputs, hidden, outputs, weights);
  }
}
