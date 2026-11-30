class BrainArchive {
  constructor() {
    this.entries = [];
  }

  capture(vehicles) {
    const ranked = vehicles.map((vehicle) => ({ score: vehicle.fitness, vehicle }));
    const best = [...ranked, ...this.entries].sort((a, b) => b.score - a.score).slice(0, AI_CONFIG.archiveSize);
    this.entries = best.map((entry) => entry.vehicle
      ? { score: entry.score, brain: entry.vehicle.controller.toJSON() }
      : entry);
  }

  export() {
    return {
      format: "grand-prix-brains",
      version: 1,
      activation: "sigmoid",
      input: "distances-rayons-normalisees",
      commands: [...AI_CONFIG.outputs],
      brains: this.entries
    };
  }

  import(data) {
    if (data?.version !== 1 || data.format !== "grand-prix-brains" || data.activation !== "sigmoid" ||
        data.input !== "distances-rayons-normalisees" ||
        !Array.isArray(data.commands) || data.commands.length !== AI_CONFIG.outputs.length ||
        !AI_CONFIG.outputs.every((command, i) => command === data.commands[i]) ||
        !Array.isArray(data.brains) || data.brains.length < 1 || data.brains.length > AI_CONFIG.archiveSize) {
      throw new Error("Format de cerveaux incompatible.");
    }

    const entries = data.brains.map((entry) => {
      const { score, brain } = entry ?? {};
      const inputs = AI_CONFIG.inputCount;
      const hidden = inputs * 2;
      const outputs = AI_CONFIG.outputs.length;
      const shapes = [[inputs, hidden], [hidden], [hidden, outputs], [outputs]];
      if (!Number.isFinite(score) || score < 0 || !brain || brain.inputs !== inputs ||
          brain.hidden !== hidden || brain.outputs !== outputs || !Array.isArray(brain.weights) ||
          brain.weights.length !== shapes.length) {
        throw new Error("Dimensions du cerveau invalides.");
      }
      const weights = brain.weights.map((weight, index) => {
        const shape = shapes[index];
        const length = shape.reduce((product, size) => product * size, 1);
        if (!Array.isArray(weight?.shape) || weight.shape.length !== shape.length ||
            !shape.every((size, i) => size === weight.shape[i]) ||
            !Array.isArray(weight.values) || weight.values.length !== length ||
            !Array.from(weight.values).every((value) => Number.isFinite(value) && Number.isFinite(Math.fround(value)))) {
          throw new Error("Poids du cerveau invalides.");
        }
        return { shape, values: [...weight.values] };
      });
      return { score, brain: { inputs, hidden, outputs, weights } };
    });
    this.entries = entries.sort((a, b) => b.score - a.score);
  }
}
