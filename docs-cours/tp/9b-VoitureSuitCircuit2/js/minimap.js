// Mini-carte : le tracé est dessiné une fois dans un canvas hors écran, puis on y ajoute les voitures.
class Minimap {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.scale = Math.min(canvas.width / WORLD.width, canvas.height / WORLD.height);
    this.base = document.createElement("canvas");
    this.base.width = canvas.width;
    this.base.height = canvas.height;
    this.track = null;
  }

  rebuild(track) {
    const ctx = this.base.getContext("2d");
    ctx.clearRect(0, 0, this.base.width, this.base.height);
    ctx.save();
    ctx.translate((this.base.width - track.width * this.scale) / 2, (this.base.height - track.height * this.scale) / 2);
    ctx.scale(this.scale, this.scale);
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#e10600";
    ctx.lineWidth = 3 / this.scale * 1.6;
    ctx.stroke(track.roadShape);
    ctx.fillStyle = "#2b303c";
    ctx.fill(track.roadShape, "evenodd");
    ctx.restore();
    this.track = track;
  }

  // cars : [{ pos, color, isPlayer }]
  draw(track, cars) {
    if (track !== this.track) this.rebuild(track);
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.drawImage(this.base, 0, 0);
    const offsetX = (this.canvas.width - track.width * this.scale) / 2;
    const offsetY = (this.canvas.height - track.height * this.scale) / 2;
    for (const car of [...cars].sort((a, b) => a.isPlayer - b.isPlayer)) {
      ctx.fillStyle = car.color;
      ctx.beginPath();
      ctx.arc(offsetX + car.pos.x * this.scale, offsetY + car.pos.y * this.scale, car.isPlayer ? 5 : 3.5, 0, TWO_PI);
      ctx.fill();
      if (car.isPlayer) {
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
  }
}
