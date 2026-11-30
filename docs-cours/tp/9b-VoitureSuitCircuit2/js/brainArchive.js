class BrainArchive {
  constructor() {
    this.trained = [];
    this.imported = null;
  }

  get entries() {
    return [this.imported, ...this.trained].filter(Boolean).slice(0, AI.archiveSize);
  }

  capture(cars, track) {
    const previous = this.track === track ? this.trained : [];
    const ranked = cars.map((car) => ({ car, score: car.fitness }));
    this.trained = [...previous, ...ranked].sort((a, b) => b.score - a.score)
      .slice(0, AI.archiveSize)
      .map((entry) => entry.car ? {
        score: entry.score,
        weights: this.snapshot(entry.car.brain.model)
      } : entry);
    this.track = track;
  }

  snapshot(model) {
    return model.getWeights().map((tensor) => ({ shape: [...tensor.shape], values: tensor.dataSync().slice() }));
  }

  createBrain(entry) {
    const brain = new NeuralNetwork(CAR_CONFIG.rayCount + 1, CAR_CONFIG.hiddenNodes, AI.commands.length);
    try {
      tf.tidy(() => brain.model.setWeights(entry.weights.map(({ values, shape }) => tf.tensor(values, shape))));
      return brain;
    } catch (error) {
      brain.dispose();
      throw error;
    }
  }

  async download(entry) {
    const brain = this.createBrain(entry);
    try {
      brain.model.setUserDefinedMetadata({
        format: "grand-prix-9b", version: 1, inputs: "cinq-rayons-et-vitesse", commands: [...AI.commands]
      });
      await brain.model.save("downloads://grand-prix-9b");
    } finally {
      brain.dispose();
    }
  }

  async read(files) {
    const json = files.find((file) => /\.json$/i.test(file.name));
    const weights = files.find((file) => /\.bin$/i.test(file.name));
    if (files.length !== 2 || !json || !weights || files.some((file) => file.size < 1 || file.size > AI.fileBudget)) {
      throw new Error("Sélectionnez le fichier modèle .json et son fichier de poids .bin.");
    }
    const browserFiles = tf.io.browserFiles([json, weights]);
    const artifacts = await browserFiles.load();
    const topology = artifacts.modelTopology?.model_config ?? artifacts.modelTopology;
    const layers = topology?.config?.layers;
    const hiddenInput = layers?.[0]?.config?.batch_input_shape;
    const signature = artifacts.userDefinedMetadata;
    if (layers?.[1]?.config?.units === CAR_CONFIG.legacyOutputs) {
      throw new Error("Ancien modèle à deux sorties. La Course exige trois commandes.");
    }
    if (topology?.class_name !== "Sequential" || !Array.isArray(layers) || layers.length !== 2 ||
        !layers.every((layer) => layer.class_name === "Dense" && layer.config.activation === "sigmoid" &&
          layer.config.use_bias === true) ||
        hiddenInput?.length !== 2 || hiddenInput[1] !== CAR_CONFIG.rayCount + 1 ||
        layers[0].config.units !== CAR_CONFIG.hiddenNodes || layers[1].config.units !== AI.commands.length ||
        signature?.format !== "grand-prix-9b" || signature.version !== 1 ||
        signature.inputs !== "cinq-rayons-et-vitesse" ||
        JSON.stringify(signature.commands) !== JSON.stringify(AI.commands)) {
      throw new Error("Modèle incompatible avec les capteurs ou les trois commandes du 9b.");
    }
    // Vérifie les poids AVANT de construire le modèle : un échec dans loadLayersModel laisserait des variables en mémoire.
    const specs = artifacts.weightSpecs ?? [];
    const expectedBytes = specs.reduce((total, spec) => total + 4 * spec.shape.reduce((a, b) => a * b, 1), 0);
    const data = artifacts.weightData;
    // tfjs 4.x peut fournir les poids en plusieurs morceaux.
    const weightBytes = Array.isArray(data) ? data.reduce((total, chunk) => total + chunk.byteLength, 0) : data?.byteLength;
    if (specs.length !== 4 || specs.some((spec) => spec.dtype !== "float32") || weightBytes !== expectedBytes) {
      throw new Error("Fichier de poids .bin incomplet ou ne correspondant pas au fichier .json.");
    }
    const model = await tf.loadLayersModel({ load: async () => artifacts });
    try {
      const captured = this.snapshot(model);
      if (captured.some(({ values }) => !values.every(Number.isFinite))) throw new Error("Poids non finis.");
      return { name: json.name, weights: captured };
    } finally {
      model.dispose();
    }
  }
}
