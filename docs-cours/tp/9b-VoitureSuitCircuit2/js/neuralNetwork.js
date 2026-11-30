class NeuralNetwork {
    constructor(a, b, c, d) {
        if (a instanceof tf.Sequential) {
            this.model = a;
            this.input_nodes = b;
            this.hidden_nodes = c;
            this.output_nodes = d;
        } else {
            this.input_nodes = a;
            this.hidden_nodes = b;
            this.output_nodes = c;
            this.model = this.createModel();
        }
    }

    createModel() {
        const model = tf.sequential();

        // Couche cachée
        model.add(tf.layers.dense({
            units: this.hidden_nodes,
            inputShape: [this.input_nodes],
            activation: 'sigmoid' // ou 'relu'
        }));

        // Couche de sortie
        model.add(tf.layers.dense({
            units: this.output_nodes,
            activation: 'sigmoid' // Sortie entre 0 et 1 (pratique pour l'accélération)
        }));

        return model;
    }

    dispose() {
        this.cache = null;
        this.model.dispose();
    }

    // Copie des poids TF.js en tableaux simples : l'inférence ci-dessous évite ainsi
    // la création de tenseurs à chaque image (≈100 µs par appel avec TF.js, ≈1 µs ici).
    cacheWeights() {
        const [hiddenKernel, hiddenBias, outputKernel, outputBias] = this.model.getWeights().map((w) => w.dataSync());
        this.cache = {
            hiddenKernel, hiddenBias, outputKernel, outputBias,
            hidden: new Float32Array(this.hidden_nodes),
            output: new Float32Array(this.output_nodes)
        };
    }

    // Inférence : sigmoid(W2 · sigmoid(W1 · x + b1) + b2), identique à model.predict(). Le tableau retourné est réutilisé.
    predict(inputs) {
        if (!this.cache) this.cacheWeights();
        const { hiddenKernel, hiddenBias, outputKernel, outputBias, hidden, output } = this.cache;
        const hiddenCount = this.hidden_nodes;
        for (let j = 0; j < hiddenCount; j++) {
            let sum = hiddenBias[j];
            for (let i = 0; i < this.input_nodes; i++) sum += inputs[i] * hiddenKernel[i * hiddenCount + j];
            hidden[j] = 1 / (1 + Math.exp(-sum));
        }
        const outputCount = this.output_nodes;
        for (let k = 0; k < outputCount; k++) {
            let sum = outputBias[k];
            for (let j = 0; j < hiddenCount; j++) sum += hidden[j] * outputKernel[j * outputCount + k];
            output[k] = 1 / (1 + Math.exp(-sum));
        }
        return output;
    }

    // Référence : prédiction par tenseurs TF.js (sert à vérifier predict() et au débogage).
    predictWithTensors(inputs) {
        return tf.tidy(() => {
            const xs = tf.tensor2d([inputs]);
            const ys = this.model.predict(xs);
            const outputs = ys.dataSync(); // Récupère les données immédiatement
            return outputs;
        });
    }

    copy() {
        return tf.tidy(() => {
            const modelCopy = this.createModel();
            const weights = this.model.getWeights();
            const weightCopies = [];

            for (let i = 0; i < weights.length; i++) {
                weightCopies[i] = weights[i].clone();
            }

            modelCopy.setWeights(weightCopies);

            // On crée un nouveau NeuralNetwork avec ce modèle copié
            return new NeuralNetwork(
                modelCopy,
                this.input_nodes,
                this.hidden_nodes,
                this.output_nodes
            );
        });
    }

    mutate(rate) {
        tf.tidy(() => {
            const weights = this.model.getWeights();
            const mutatedWeights = [];

            for (let i = 0; i < weights.length; i++) {
                let tensor = weights[i];
                let shape = weights[i].shape;
                let values = tensor.dataSync().slice(); // Copie des valeurs

                for (let j = 0; j < values.length; j++) {
                    if (Math.random() < rate) {
                        // Mutation gaussienne
                        let w = values[j];
                        values[j] = w + randomGaussian(0, 0.1);
                        // On peut aussi limiter les poids ici si besoin
                    }
                }

                let newTensor = tf.tensor(values, shape);
                mutatedWeights[i] = newTensor;
            }

            this.model.setWeights(mutatedWeights);
        });
        this.cache = null; // les poids ont changé : l'inférence relira les nouveaux
    }
}
