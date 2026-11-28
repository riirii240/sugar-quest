class CaramelPath {
  static count = 200;
  static roadRadius = 35;
  static layout = [[290,510],[520,510],[825,508],[930,451],[918,365],
    [815,325],[728,358],[650,313],[705,247],[827,223],[865,127],
    [773,74],[555,77],[383,107],[254,170],[172,149],[87,188],[89,296],[180,358],[140,455]];

  constructor(layout = CaramelPath.layout, night = false, maze = false) {
    this.layout = layout;
    this.night = night;
    this.maze = maze;
    this.model = Array.from({ length: 1400 }, (_, i) => this.sample(i / 1400));
    let length = 0;
    this.modelLength = this.model.map((p, i) => {
      const previous = this.model[i - 1];
      if (previous) length += p.dist(previous);
      return length;
    });
    const total = length + this.model[0].dist(this.model.at(-1));
    let i = 0;
    this.samples = Array.from({ length: CaramelPath.count }, (_, k) => {
      const distance = total * k / CaramelPath.count;
      while (i + 1 < this.model.length && this.modelLength[i + 1] < distance) i++;
      const edgeEnd = this.modelLength[i + 1] ?? total;
      return p5.Vector.lerp(this.model[i], this.model[(i + 1) % this.model.length],
        (distance - this.modelLength[i]) / (edgeEnd - this.modelLength[i]));
    });
    this.resize();
  }

  sample(fraction) {
    const layout = this.layout;
    const index = floor(fraction * layout.length);
    const t = fraction * layout.length - index;
    const node = delta => layout[(index + delta + layout.length) % layout.length];
    return createVector(curvePoint(node(-1)[0], node(0)[0], node(1)[0], node(2)[0], t),
      curvePoint(node(-1)[1], node(0)[1], node(1)[1], node(2)[1], t));
  }

  resize() {
    const roadRadius = this.maze ? 26 : CaramelPath.roadRadius;
    const pad = roadRadius + 4;
    const left = min(...this.samples.map(p => p.x)) - pad;
    const right = max(...this.samples.map(p => p.x)) + pad;
    const top = min(...this.samples.map(p => p.y)) - pad;
    const bottom = max(...this.samples.map(p => p.y)) + pad;
    const header = document.querySelector(".race-ui:not([hidden]) .status-bar");
    const reserved = max(width < 601 ? 96 : 72, (header?.getBoundingClientRect().bottom ?? 0) + 8);
    const areaHeight = max(height * .45, height - reserved);
    this.scale = min(width * .9 / (right - left), areaHeight * .9 / (bottom - top));
    this.x = width / 2 - (left + right) / 2 * this.scale;
    this.y = height - areaHeight / 2 - (top + bottom) / 2 * this.scale;
    this.radius = roadRadius * this.scale;
    this.points = this.samples.map(p => this.screen(p.x, p.y));
    this.segments = this.points.map((a, i) => {
      const b = this.points[(i + 1) % this.points.length];
      const direction = p5.Vector.sub(b, a);
      const length = direction.mag();
      return { a, b, direction: direction.normalize(), length };
    });
    this.walls = new RoadWalls(this);
    this.paint();
  }

  screen(x, y) { return createVector(x * this.scale + this.x, y * this.scale + this.y); }

  // Projection scalaire sur une fenêtre du chemin pour éviter les sauts aux épingles.
  project(position, vehicle, hint, result = {}) {
    const count = this.segments.length;
    const range = Number.isInteger(hint) ? 16 : count / 2;
    const base = hint ?? range;
    let best = Infinity;
    for (let i = base - range; i < base + range; i++) {
      const index = (i + count) % count;
      const segment = this.segments[index];
      const distance = vehicle.projectOnSegmentAxis(position, segment.a, segment.direction);
      const amount = constrain(distance, 0, segment.length);
      const x = segment.a.x + segment.direction.x * amount;
      const y = segment.a.y + segment.direction.y * amount;
      const gap = (position.x - x) ** 2 + (position.y - y) ** 2;
      if (gap >= best) continue;
      best = gap;
      result.index = index;
      result.position = index + amount / segment.length;
      result.x = x;
      result.y = y;
      result.segment = segment;
    }
    result.distanceSq = best;
    return result;
  }

  drawLine(pg) {
    pg.beginShape();
    for (const p of this.points) pg.vertex(p.x, p.y);
    pg.endShape(CLOSE);
  }

  paint() {
    this.layer?.remove();
    const pg = this.layer = createGraphics(width, height);
    pg.pixelDensity(pixelDensity());
    const palette = SugarStyle.themes.race;
    if(!this.night)pg.background(this.maze?"#edbddb":palette[0]);
    pg.noStroke();
    for (let i = 0; i < 3100; i++) {
      const x = ((i * 73.786) % 1013) / 1013 * width;
      const y = ((i * 31.173) % 997) / 997 * height;
      pg.fill(i % 3 ? "#e7efd159" : "#84b99639");
      pg.ellipse(x, y, i % 7 + 2, i % 5 + 1);
    }
    pg.push();
    pg.translate(this.x, this.y);
    pg.scale(this.scale);
    pg.fill("#93c9b1");
    pg.ellipse(438, 324, 270, 170);
    pg.fill(palette[2]);
    pg.ellipse(438, 318, 248, 151);
    pg.noFill();
    pg.stroke("#d9fbef");
    pg.strokeWeight(3);
    for (let i = 0; i < 6; i++) pg.arc(350 + i * 31, 300 + (i % 3) * 17, 30, 13, .2, 2.7);
    pg.noStroke();
    for (const [x,y,tint] of [[260,242,"#e4a8c9"],[580,192,"#e6ba8e"],[735,146,"#c6b3e9"],[366,425,"#a6d8e1"]]) {
      pg.fill("#87698338"); pg.ellipse(x + 8, y + 23, 54, 18);
      pg.fill(tint); pg.rect(x - 23, y - 10, 46, 34, 6);
      pg.fill("#ae628c"); pg.triangle(x - 30, y - 7, x, y - 33, x + 30, y - 7);
      pg.fill("#fff1b5"); pg.rect(x - 6, y + 4, 12, 20, 3);
    }
    for (let i = 0; i < 21; i++) {
      const x = 220 + ((i * 73) % 595);
      const y = 194 + ((i * 43) % 244);
      pg.fill("#a37b72"); pg.rect(x - 2, y - 6, 5, 18);
      if (i % 3) {
        pg.fill("#81aa92"); pg.triangle(x - 13,y + 5,x,y - 27,x + 13,y + 5);
        pg.fill("#a5ca9f"); pg.triangle(x - 10,y - 5,x,y - 27,x + 10,y - 5);
      } else {
        pg.fill("#eaa0bf"); pg.ellipse(x,y - 10,35,28);
        pg.fill("#ffd8e6"); pg.circle(x - 7,y - 15,13);
      }
    }
    pg.fill("#a47e9e"); pg.rect(430,412,164,48,7);
    const fans = ["#ef9bb2","#a89aea","#83d0bb","#ffd096"];
    for (let row = 0; row < 2; row++) {
      pg.fill("#eac3d4"); pg.rect(436,417+row*18,152,13,3);
      for (let i = 0; i < 10; i++) {
        const x = 444 + i * 15, y = 422 + row * 18;
        pg.fill(fans[(i + row) % fans.length]); pg.circle(x,y,10);
        pg.fill("#fff"); pg.circle(x,y-1,4);
        pg.fill("#65435e"); pg.circle(x,y-1,1.5);

      }
    }
    pg.fill("#f8a2ba");
    for (const [x,y] of [[288,381],[445,222],[531,382],[680,414],[810,282],[265,80]]) {
      pg.circle(x-4,y,9); pg.circle(x+4,y,9); pg.triangle(x-8,y+2,x+8,y+2,x,y+12);
    }
    pg.pop();

    pg.noFill(); pg.strokeJoin(ROUND); pg.strokeCap(ROUND);
    for (const [color, outline] of [["#9b647b48", 2.22], [this.night?"#ddb1f3":"#fff6ed", 2.03], ["#d477a4", 1.92], [this.night?"#382b59":palette[1], 1.72]]) {
      pg.stroke(color); pg.strokeWeight(this.radius * outline); this.drawLine(pg);
    }
    pg.drawingContext.setLineDash([9 * this.scale, 14 * this.scale]);
    pg.stroke("#fff2e5"); pg.strokeWeight(max(1, this.scale * 1.8)); this.drawLine(pg);
    pg.drawingContext.setLineDash([]);
    this.walls.draw(pg);
    const start = this.points[0];
    pg.push(); pg.translate(start.x, start.y); pg.rotate(this.segments[0].direction.heading());
    pg.noStroke();
    const tile = this.radius / 4;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 2; x++) {
      pg.fill((x + y) % 2 ? "#704565" : "#fff8eb");
      pg.rect((x - 1) * tile,(y - 4) * tile,tile + .25,tile + .25);
    }
    pg.pop();
    pg.textAlign(CENTER,CENTER); pg.textSize(14 * this.scale);
    for (const [j, xy] of [[1,[950,420]],[2,[620,310]],[3,[865,199]],[4,[860,90]],[5,[156,111]],[6,[119,390]]]) {
      const pos = this.screen(...xy);
      pg.noStroke(); pg.fill("#a35a8b"); pg.circle(pos.x,pos.y,23*this.scale);
      pg.fill("#fffaf2"); pg.text(j,pos.x,pos.y);
    }
  }

  show() {
    image(this.layer, 0, 0);
    if (!Vehicle.debug) return;
    push(); noFill(); stroke("#764465a0"); strokeWeight(1);
    beginShape();
    for (const p of this.points) vertex(p.x,p.y);
    endShape(CLOSE);
    pop();
  }
}
