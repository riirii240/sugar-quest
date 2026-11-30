// Schéma du réseau de la meilleure voiture. Bleu : positif, orange : négatif, gris : proche de zéro.
class NetworkView {
  static positive = "42, 120, 214";
  static negative = "235, 104, 52";
  static ink = "#4a3a5c";
  static radius = 7;

  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.columns = [62, canvas.width / 2 + 4, canvas.width - 60];
    this.inputLabels = this.createInputLabels();
    this.outputLabels = ["direction", "vitesse"];
  }

  createInputLabels() {
    const degrees = 180 / Math.PI;
    const labels = Array.from({ length: SENSORS.count }, (_, i) =>
      `${Math.round((-SENSORS.spread / 2 + i * SENSORS.spread / (SENSORS.count - 1)) * degrees)}°`);
    return [...labels, "vitesse"];
  }

  update(brain) {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.drawWeights(brain);
    this.drawNeurons(brain);
    this.drawLabels();
  }

  y(index, count) {
    return this.canvas.height * (index + 0.5) / count;
  }

  colorOf(value, alpha) {
    return `rgba(${value >= 0 ? NetworkView.positive : NetworkView.negative}, ${alpha})`;
  }

  // L'épaisseur montre l'importance du poids.
  drawWeights(brain) {
    const { ctx } = this;
    let index = 0;
    for (let l = 1; l < brain.layers.length; l++) {
      const from = brain.layers[l - 1].length;
      const to = brain.layers[l].length;
      for (let n = 0; n < to; n++) {
        index++; // le biais n'a pas de trait
        for (let i = 0; i < from; i++) {
          const weight = brain.weights[index++];
          const strength = Math.min(1, Math.abs(weight) / 2);
          ctx.strokeStyle = this.colorOf(weight, 0.12 + 0.6 * strength);
          ctx.lineWidth = 0.4 + 2.2 * strength;
          ctx.beginPath();
          ctx.moveTo(this.columns[l - 1], this.y(i, from));
          ctx.lineTo(this.columns[l], this.y(n, to));
          ctx.stroke();
        }
      }
    }
  }

  // Le remplissage montre l'activation du moment.
  drawNeurons(brain) {
    const { ctx } = this;
    brain.layers.forEach((layer, l) => {
      layer.forEach((value, i) => {
        ctx.beginPath();
        ctx.arc(this.columns[l], this.y(i, layer.length), NetworkView.radius, 0, 2 * Math.PI);
        ctx.fillStyle = "#f2f0f4";
        ctx.fill();
        ctx.fillStyle = this.colorOf(value, Math.min(1, Math.abs(value)));
        ctx.fill();
        ctx.strokeStyle = NetworkView.ink;
        ctx.lineWidth = 1;
        ctx.stroke();
      });
    });
  }

  drawLabels() {
    const { ctx } = this;
    ctx.fillStyle = NetworkView.ink;
    ctx.font = "11px Fredoka, sans-serif";
    ctx.textBaseline = "middle";
    ctx.textAlign = "right";
    this.inputLabels.forEach((label, i) => ctx.fillText(label, this.columns[0] - 12, this.y(i, NETWORK.inputs)));
    ctx.textAlign = "left";
    this.outputLabels.forEach((label, i) => ctx.fillText(label, this.columns[2] + 12, this.y(i, NETWORK.outputs)));
  }
}
