/**
 * Grille spatiale : chaque mouton ne regarde que sa case et les huit voisines,
 * au lieu de se comparer à tout le troupeau.
 */
class SpatialGrid {
  constructor(worldWidth, worldHeight, cellSize) {
    this.cellSize = cellSize;
    this.cols = Math.ceil(worldWidth / cellSize);
    this.rows = Math.ceil(worldHeight / cellSize);
    this.cells = Array.from({ length: this.cols * this.rows }, () => []);
    this.found = [];
  }

  rebuild(vehicles) {
    for (const cell of this.cells) cell.length = 0;
    for (const vehicle of vehicles) {
      this.cells[this.row(vehicle) * this.cols + this.column(vehicle)].push(vehicle);
    }
  }

  column(vehicle) {
    return Math.max(0, Math.min(this.cols - 1, Math.floor(vehicle.pos.x / this.cellSize)));
  }

  row(vehicle) {
    return Math.max(0, Math.min(this.rows - 1, Math.floor(vehicle.pos.y / this.cellSize)));
  }

  // Le tableau retourné est réutilisé à chaque appel : ne pas le garder.
  neighbours(vehicle) {
    const column = this.column(vehicle);
    const row = this.row(vehicle);
    this.found.length = 0;
    for (let y = Math.max(0, row - 1); y <= Math.min(this.rows - 1, row + 1); y++) {
      for (let x = Math.max(0, column - 1); x <= Math.min(this.cols - 1, column + 1); x++) {
        for (const other of this.cells[y * this.cols + x]) this.found.push(other);
      }
    }
    return this.found;
  }
}
