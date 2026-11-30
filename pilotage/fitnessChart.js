// Courbe de fitness par génération : meilleure et moyenne, sur un seul axe. Dessin dans un canvas du panneau.
class FitnessChart {
  static series = [
    { key: "best", label: "meilleure", color: "#2a78d6" },
    { key: "mean", label: "moyenne", color: "#eb6834" }
  ];

  static ink = "#4a3a5c";
  static grid = "#e8dfee";
  static margin = { left: 30, right: 10, top: 8, bottom: 20 };

  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.history = [];
    this.hovered = null;
    canvas.addEventListener("mousemove", (event) => this.hover(event));
    canvas.addEventListener("mouseleave", () => this.hover(null));
  }

  update(history) {
    this.history = history;
    this.draw();
  }

  hover(event) {
    this.hovered = null;
    if (event && this.history.length > 0) {
      const box = this.canvas.getBoundingClientRect();
      const x = (event.clientX - box.left) * this.canvas.width / box.width;
      const ratio = (x - FitnessChart.margin.left) / this.plotWidth;
      const last = this.history.length - 1;
      this.hovered = Math.max(0, Math.min(last, Math.round(ratio * last)));
    }
    this.draw();
  }

  get plotWidth() {
    return this.canvas.width - FitnessChart.margin.left - FitnessChart.margin.right;
  }

  get plotHeight() {
    return this.canvas.height - FitnessChart.margin.top - FitnessChart.margin.bottom;
  }

  x(index) {
    return FitnessChart.margin.left + this.plotWidth * index / Math.max(1, this.history.length - 1);
  }

  y(value) {
    return FitnessChart.margin.top + this.plotHeight * (1 - value / this.maxValue);
  }

  get maxValue() {
    const tick = 100;
    const highest = Math.max(tick, ...this.history.map((point) => point.best));
    return Math.ceil(highest / tick) * tick;
  }

  draw() {
    const { ctx, canvas } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = "11px Fredoka, sans-serif";
    this.drawAxes();
    if (this.history.length === 0) {
      ctx.textAlign = "center";
      ctx.fillText("La courbe commence après la génération 1", canvas.width / 2, canvas.height / 2);
      return;
    }
    for (const series of FitnessChart.series) this.drawSeries(series);
    if (this.hovered !== null && this.hovered < this.history.length) this.drawTooltip();
  }

  drawAxes() {
    const { ctx } = this;
    ctx.lineWidth = 1;
    ctx.textBaseline = "middle";
    ctx.textAlign = "right";
    for (let value = 0; value <= this.maxValue; value += 100) {
      ctx.strokeStyle = FitnessChart.grid;
      ctx.beginPath();
      ctx.moveTo(FitnessChart.margin.left, this.y(value));
      ctx.lineTo(this.canvas.width - FitnessChart.margin.right, this.y(value));
      ctx.stroke();
      ctx.fillStyle = FitnessChart.ink;
      ctx.fillText(String(value), FitnessChart.margin.left - 5, this.y(value));
    }
    const bottom = this.canvas.height - 7;
    ctx.textAlign = "left";
    ctx.fillText("gén. 1", FitnessChart.margin.left, bottom);
    ctx.textAlign = "right";
    if (this.history.length > 1) {
      ctx.fillText(String(this.history.length), this.canvas.width - FitnessChart.margin.right, bottom);
    }
  }

  drawSeries({ key, color: couleur }) {
    const { ctx } = this;
    ctx.strokeStyle = couleur;
    ctx.fillStyle = couleur;
    ctx.lineWidth = 2;
    ctx.beginPath();
    this.history.forEach((point, i) => ctx.lineTo(this.x(i), this.y(point[key])));
    ctx.stroke();
    this.dot(this.history.length - 1, key);
  }

  dot(index, key) {
    const { ctx } = this;
    ctx.beginPath();
    ctx.arc(this.x(index), this.y(this.history[index][key]), 4, 0, 2 * Math.PI);
    ctx.fill();
  }

  drawTooltip() {
    const { ctx } = this;
    const x = this.x(this.hovered);
    ctx.strokeStyle = FitnessChart.ink;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, FitnessChart.margin.top);
    ctx.lineTo(x, FitnessChart.margin.top + this.plotHeight);
    ctx.stroke();
    for (const { key, color: couleur } of FitnessChart.series) {
      ctx.fillStyle = couleur;
      this.dot(this.hovered, key);
    }
    const { best, mean } = this.history[this.hovered];
    const label = `gén. ${this.hovered + 1} : ${best.toFixed(0)} / ${mean.toFixed(0)}`;
    const labelWidth = ctx.measureText(label).width + 10;
    const left = Math.max(FitnessChart.margin.left, Math.min(x + 6, this.canvas.width - labelWidth - 2));
    ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
    ctx.fillRect(left, 4, labelWidth, 18);
    ctx.fillStyle = FitnessChart.ink;
    ctx.textAlign = "left";
    ctx.fillText(label, left + 5, 14);
  }
}
