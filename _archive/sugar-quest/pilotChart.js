/**
 * La carte en bas à gauche : courbe de fitness par génération et réseau de la meilleure voiture, en direct.
 * Elle a son propre canvas, dessiné à la résolution de l'écran pour que le texte reste net.
 */
class PilotChart {
  static width = 300;
  static height = 238;
  static bestColor = "#a8327f";
  static averageColor = "#7a6aa8";

  constructor(root) {
    this.canvas = document.createElement("canvas");
    this.canvas.className = "pilot-chart";
    this.canvas.setAttribute("role", "img");
    this.canvas.setAttribute("aria-label", "Fitness par génération et réseau de la meilleure voiture");
    root.elt.append(this.canvas);
    this.context = this.canvas.getContext("2d");
  }

  draw(evolution, car) {
    const ratio = window.devicePixelRatio || 1;
    const pixelWidth = Math.round(PilotChart.width * ratio);
    const pixelHeight = Math.round(PilotChart.height * ratio);
    if (this.canvas.width !== pixelWidth || this.canvas.height !== pixelHeight) {
      this.canvas.width = pixelWidth;
      this.canvas.height = pixelHeight;
    }
    this.context.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.context.clearRect(0, 0, PilotChart.width, PilotChart.height);
    this.drawCurve(evolution);
    this.drawNetwork(car.brain);
  }

  label(text, x, y, color = "#573553", align = "left") {
    this.context.fillStyle = color;
    this.context.font = "12px Fredoka, sans-serif";
    this.context.textAlign = align;
    this.context.fillText(text, x, y);
  }

  // --- Courbe ---

  drawCurve({ history }) {
    const frame = { left: 40, right: 288, top: 28, bottom: 92 };
    this.label("Fitness / génération", 12, 18);
    this.label("meilleure", 190, 18, PilotChart.bestColor);
    this.label("moyenne", 244, 18, PilotChart.averageColor);
    const peak = Math.max(50, ...history.map(entry => entry.best));
    const ctx = this.context;
    ctx.strokeStyle = "#e2c9dd";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(frame.left, frame.top);
    ctx.lineTo(frame.left, frame.bottom);
    ctx.lineTo(frame.right, frame.bottom);
    ctx.stroke();
    this.label(Math.round(peak), frame.left - 5, frame.top + 8, "#573553", "right");
    this.label("0", frame.left - 5, frame.bottom, "#573553", "right");
    if (!history.length) {
      this.label("La courbe débute après la génération 1.", frame.left + 8, 64);
      return;
    }
    this.label("1", frame.left, frame.bottom + 13);
    this.label(history.length, frame.right, frame.bottom + 13, "#573553", "right");
    this.drawSeries(history.map(entry => entry.average), peak, frame, PilotChart.averageColor);
    this.drawSeries(history.map(entry => entry.best), peak, frame, PilotChart.bestColor);
  }

  drawSeries(values, peak, frame, color) {
    const ctx = this.context;
    const step = (frame.right - frame.left) / Math.max(1, values.length - 1);
    const pointY = value => frame.bottom - value / peak * (frame.bottom - frame.top);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    values.forEach((value, i) => ctx.lineTo(frame.left + i * step, pointY(value)));
    ctx.stroke();
    const lastX = frame.left + (values.length - 1) * step;
    ctx.beginPath();
    ctx.arc(lastX, pointY(values.at(-1)), 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // --- Réseau ---

  /**
   * Trait bleu = poids positif, trait rose = poids négatif. Plus le poids est fort, plus le trait est visible.
   * Un neurone est d'autant plus foncé que son activation est forte.
   */
  drawNetwork(brain) {
    this.label("Réseau de la meilleure voiture", 12, 126);
    const positions = brain.shape.map((_, layer) => this.layerPositions(brain.shape, layer));
    this.drawWeights(brain, positions);
    this.drawNeurons(brain, positions);
    const output = positions.at(-1);
    this.label("direction", output[0].x + 10, output[0].y + 4);
    this.label("vitesse", output[1].x + 10, output[1].y + 4);
  }

  layerPositions(shape, layer) {
    const left = 62;
    const right = 228;
    const top = 140;
    const bottom = 226;
    const count = shape[layer];
    const x = left + layer * (right - left) / (shape.length - 1);
    const gap = Math.min(24, (bottom - top) / Math.max(1, count - 1));
    const firstY = (top + bottom) / 2 - gap * (count - 1) / 2;
    return Array.from({ length: count }, (_, i) => ({ x, y: firstY + i * gap }));
  }

  drawWeights(brain, positions) {
    const ctx = this.context;
    ctx.lineWidth = 1;
    let geneIndex = 0;
    for (let layer = 1; layer < positions.length; layer++) {
      for (const target of positions[layer]) {
        geneIndex++;
        for (const source of positions[layer - 1]) {
          const weight = brain.genes[geneIndex++];
          const opacity = Math.min(0.85, Math.abs(weight) * 0.4 + 0.05);
          ctx.strokeStyle = weight < 0 ? "rgba(190,50,110," + opacity + ")" : "rgba(50,110,185," + opacity + ")";
          ctx.beginPath();
          ctx.moveTo(source.x, source.y);
          ctx.lineTo(target.x, target.y);
          ctx.stroke();
        }
      }
    }
  }

  drawNeurons(brain, positions) {
    const ctx = this.context;
    positions.forEach((neurons, layer) => neurons.forEach(({ x, y }, i) => {
      const strength = Math.min(1, Math.abs(brain.activations[layer][i]));
      ctx.fillStyle = "hsl(292, 45%, " + (90 - strength * 55) + "%)";
      ctx.strokeStyle = "#6d3f72";
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }));
    const inputs = positions[0];
    this.label("rayons", 8, inputs[0].y + 8);
    this.label("vitesse", 8, inputs.at(-1).y + 4);
  }
}
