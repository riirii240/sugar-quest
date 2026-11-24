class SpatialHash {
  constructor(cellSize = 96) {
    this.cellSize = cellSize;
    this.cells = new Map();
    this.buckets = [];
  }

  rebuild(agents) {
    this.cells.clear();
    let used = 0;
    for (const agent of agents) {
      const key = this.key(Math.floor(agent.pos.x / this.cellSize), Math.floor(agent.pos.y / this.cellSize));
      let bucket = this.cells.get(key);
      if (!bucket) {
        bucket = this.buckets[used] ?? [];
        bucket.length = 0;
        this.buckets[used++] = bucket;
        this.cells.set(key, bucket);
      }
      bucket.push(agent);
    }
    this.buckets.length = used;
  }

  key(x, y) {
    return x + "," + y;
  }

  *near(position, radius) {
    const size = this.cellSize;
    const minX = Math.floor((position.x - radius) / size);
    const maxX = Math.floor((position.x + radius) / size);
    const minY = Math.floor((position.y - radius) / size);
    const maxY = Math.floor((position.y + radius) / size);
    if ((maxX - minX + 1) * (maxY - minY + 1) > this.cells.size) {
      for (const bucket of this.cells.values()) {
        const { x, y } = bucket[0].pos;
        const cellX = Math.floor(x / size);
        const cellY = Math.floor(y / size);
        if (cellX >= minX && cellX <= maxX && cellY >= minY && cellY <= maxY) yield* bucket;
      }
      return;
    }
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const bucket = this.cells.get(this.key(x, y));
        if (bucket) yield* bucket;
      }
    }
  }
}
