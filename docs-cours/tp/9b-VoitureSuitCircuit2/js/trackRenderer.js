// Rendu du circuit. Les formes fixes (damier, cases de grille, repères de secteurs, bandes de tonte) sont
// construites UNE fois en Path2D ; chaque image se résume à une douzaine d'appels canvas bon marché.
// Mesures (GPU Intel Iris Xe) : recopier une image pré-dessinée coûtait 4 à 12 ms ; les opérations vectorielles
// ci-dessous coûtent quelques ms. On évite donc les ombres floues, les halos larges, les motifs et les drawImage.
class TrackRenderer {
  constructor(track) {
    this.track = track;
    this.stripes = this.buildStripes();
    this.checkerWhite = new Path2D();
    this.checkerBlack = new Path2D();
    this.buildFinishLine();
    this.gridBoxes = this.buildGrid();
    this.sectors = this.buildSectorLines();
    // Traces de pneus : deux Path2D qui se relaient, la plus ancienne est dessinée plus pâle puis oubliée.
    this.skidRecent = new Path2D();
    this.skidOlder = new Path2D();
    this.skidSegments = 0;
  }

  // Bandes de tonte alternées de l'herbe.
  buildStripes() {
    const path = new Path2D();
    for (let x = 0; x < this.track.width; x += 140) path.rect(x, 0, 70, this.track.height);
    return path;
  }

  // Rectangle orienté (centre, cap, demi-longueur, demi-largeur) ajouté à un Path2D.
  static addOrientedRect(path, cx, cy, angle, halfLength, halfWidth) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const corners = [[-halfLength, -halfWidth], [halfLength, -halfWidth], [halfLength, halfWidth], [-halfLength, halfWidth]];
    corners.forEach(([x, y], index) => {
      const px = cx + x * cos - y * sin;
      const py = cy + x * sin + y * cos;
      if (index === 0) path.moveTo(px, py); else path.lineTo(px, py);
    });
    path.closePath();
  }

  // Damier de la ligne d'arrivée, aligné sur le dernier checkpoint de la boucle.
  buildFinishLine() {
    const track = this.track;
    const { a, b } = track.checkpoints[track.finishIndex];
    const center = track.checkpointCenter(track.finishIndex);
    const angle = track.checkpointAngle(track.finishIndex);
    const size = 7;
    const columns = Math.floor(a.dist(b) / size);
    for (let column = 0; column < columns; column++) {
      for (let row = 0; row < 2; row++) {
        // case (row, column) dans le repère de la piste : row le long du sens de course, column en travers
        const along = -size / 2 + row * size;
        const across = (column - columns / 2 + 0.5) * size;
        const cx = center.x + along * Math.cos(angle) - across * Math.sin(angle);
        const cy = center.y + along * Math.sin(angle) + across * Math.cos(angle);
        const target = (column + row) % 2 === 0 ? this.checkerWhite : this.checkerBlack;
        TrackRenderer.addOrientedRect(target, cx, cy, angle, size / 2, size / 2);
      }
    }
  }

  // Cases de grille peintes (une par emplacement de Track.gridSlot).
  buildGrid() {
    const path = new Path2D();
    for (let index = 0; index < RACE.gridSlots; index++) {
      const slot = this.track.gridSlot(index);
      TrackRenderer.addOrientedRect(path, slot.x, slot.y, slot.angle, 11, 6);
    }
    return path;
  }

  // Lignes de début de secteur S2 et S3 (S1 commence à la ligne d'arrivée) avec leur étiquette.
  buildSectorLines() {
    const track = this.track;
    return track.sectorLines.map(({ label, color, index }) => {
      const { a, b } = track.checkpoints[index];
      const path = new Path2D();
      path.moveTo(a.x, a.y);
      path.lineTo(b.x, b.y);
      const outside = p5.Vector.sub(b, a).setMag(a.dist(b) / 2 + 16).add(track.checkpointCenter(index));
      return { label, color, path, x: outside.x, y: outside.y };
    });
  }

  // À appeler dans le repère du monde (après Camera.apply).
  show() {
    const track = this.track;
    const ctx = drawingContext;
    ctx.save();
    // Herbe rayée
    ctx.fillStyle = "#2b5839";
    ctx.fillRect(0, 0, track.width, track.height);
    ctx.fillStyle = "rgba(255, 255, 255, 0.035)";
    ctx.fill(this.stripes);
    // Gravier
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#b3a580";
    ctx.lineWidth = 2 * ARCADE.gravelWidth;
    ctx.stroke(track.renderShape);
    // Asphalte et lignes de bord
    ctx.fillStyle = "#363941";
    ctx.fill(track.renderShape, "evenodd");
    ctx.strokeStyle = "#e9edf2";
    ctx.lineWidth = 1.5;
    ctx.stroke(track.renderShape);
    // Traces de pneus (sous les vibreurs et le damier)
    ctx.lineCap = "round";
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = "rgba(10, 10, 14, 0.12)";
    ctx.stroke(this.skidOlder);
    ctx.strokeStyle = "rgba(10, 10, 14, 0.24)";
    ctx.stroke(this.skidRecent);
    // Vibreurs rouge et blanc
    ctx.lineCap = "butt";
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#e10600";
    ctx.stroke(track.kerbPaths.red);
    ctx.strokeStyle = "#ffffff";
    ctx.stroke(track.kerbPaths.white);
    // Cases de grille, damier, secteurs
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
    ctx.stroke(this.gridBoxes);
    ctx.fillStyle = "#ffffff";
    ctx.fill(this.checkerWhite);
    ctx.fillStyle = "#111111";
    ctx.fill(this.checkerBlack);
    ctx.lineWidth = 3;
    ctx.font = "700 13px 'Titillium Web', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const { label, color, path, x, y } of this.sectors) {
      ctx.strokeStyle = color;
      ctx.stroke(path);
      ctx.fillStyle = color;
      ctx.fillText(label, x, y);
    }
    ctx.restore();
  }

  // Trace de pneu : un trait ajouté à la trace récente ; au-delà de la limite, la trace récente devient l'ancienne.
  addSkid(x1, y1, x2, y2) {
    this.skidRecent.moveTo(x1, y1);
    this.skidRecent.lineTo(x2, y2);
    if (++this.skidSegments >= TRACK_CONFIG.skidSegments) {
      this.skidOlder = this.skidRecent;
      this.skidRecent = new Path2D();
      this.skidSegments = 0;
    }
  }
}
