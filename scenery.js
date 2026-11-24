class Scenery {
  constructor(vertexSource, fragmentSource) {
    this.rippleUniform = new Float32Array(12);
    this.resize();
    if (!vertexSource.length || !fragmentSource.length) return;
    try {
      const [w, h] = this.skySize();
      this.sky = createGraphics(w, h, WEBGL);
      this.sky.pixelDensity(1);
      this.sky.noStroke();
      this.skyFrame = document.createElement("canvas");
      this.resizeSkyFrame(w, h);
      this.cloud = this.sky.createShader(vertexSource.join("\n"), fragmentSource.join("\n"));
      this.sky.shader(this.cloud);
      const gl = this.sky.drawingContext;
      // p5 peut signaler un échec GLSL dans la console sans lever d'exception.
      if (!this.cloud._glProgram || !gl.getProgramParameter(this.cloud._glProgram, gl.LINK_STATUS)) {
        throw new Error("Impossible de lier le programme GLSL.");
      }
    } catch (error) {
      this.useFallback(error);
    }
  }

  skySize() {
    return [Math.max(1, Math.round(width * 0.5)), Math.max(1, Math.round(height * 0.5))];
  }

  useFallback(error) {
    console.warn("Sugar Quest · ciel 2D", error);
    if (this.sky) this.sky.remove();
    this.sky = null;
  }

  resize() {
    const gradient = drawingContext.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, "#ded0fa");
    gradient.addColorStop(0.52, "#fad0e7");
    gradient.addColorStop(1, "#ffe0c8");
    this.gradient = gradient;
    if (this.sky) {
      try {
        const [w, h] = this.skySize();
        this.sky.resizeCanvas(w, h);
        this.resizeSkyFrame(w, h);
      } catch (error) {
        this.useFallback(error);
      }
    }
    if (this.land) this.land.remove();
    this.land = createGraphics(width, height);
    this.land.pixelDensity(1);
    this.drawTerrain(this.land);
  }

  resizeSkyFrame(w, h) {
    this.skyFrame.width = w;
    this.skyFrame.height = h;
    this.lastSkyFrame = -Infinity;
  }

  renderSky(waves, now) {
    this.sky.shader(this.cloud);
    this.cloud.setUniform("u_time", now / 1000);
    this.cloud.setUniform("u_aspect", width / max(1, height));
    const ripples = this.rippleUniform;
    ripples.fill(-1);
    if (waves) {
      // Reprendre les ondes de Sugar Ribbon en coordonnées normalisées du ciel.
      const count = min(4, waves.length);
      for (let i = 0; i < count; i++) {
        const wave = waves[waves.length - 1 - i];
        ripples[i * 3] = wave.pos.x / width;
        ripples[i * 3 + 1] = 1 - wave.pos.y / height;
        ripples[i * 3 + 2] = wave.age / wave.duration;
      }
    }
    this.cloud.setUniform("u_ripples", ripples);
    this.sky.beginShape(TRIANGLE_STRIP);
    this.sky.vertex(-1, 1);
    this.sky.vertex(-1, -1);
    this.sky.vertex(1, 1);
    this.sky.vertex(1, -1);
    this.sky.endShape();
    const ctx = this.skyFrame.getContext("2d");
    ctx.drawImage(this.sky.canvas, 0, 0);
    this.lastSkyFrame = now;
  }

  show(waves, interval = 0) {
    if (this.sky) {
      try {
        if (this.sky.drawingContext.isContextLost()) throw new Error("Contexte WebGL perdu.");
        const now = millis();
        if (now - this.lastSkyFrame >= interval) this.renderSky(waves, now);
        drawingContext.drawImage(this.skyFrame, 0, 0, width, height);
      } catch (error) {
        this.useFallback(error);
      }
    }
    if (!this.sky) {
      push();
      drawingContext.fillStyle = this.gradient;
      drawingContext.fillRect(0, 0, width, height);
      pop();
    }
    image(this.land, 0, 0);
  }

  drawTerrain(pg) {
    pg.noStroke();
    const ground = height * 0.88;
    for (const [level, amplitude, waves, phase, tint] of [
      [0.75, 0.08, 2.1, 0.5, "#efadd7"],
      [0.83, 0.07, 2.7, 2.6, "#f897c0"],
      [0.87, 0.045, 3.4, 4.1, "#ffc0d8"]
    ]) {
      pg.fill(tint);
      pg.beginShape();
      for (let i = 0; i <= 100; i++) {
        const x = i / 100;
        pg.vertex(x * width, height * (level + amplitude * sin(x * TWO_PI * waves + phase)));
      }
      pg.vertex(width, height);
      pg.vertex(0, height);
      pg.endShape(CLOSE);
    }

    pg.fill("#e5b879");
    pg.rect(0, ground, width, height - ground);
    pg.stroke("#bb875a88");
    pg.strokeWeight(1.5);
    for (let x = 13; x < width; x += 26) pg.line(x, ground, x, height);
    for (let y = ground + 18; y < height; y += 18) pg.line(0, y, width, y);
    pg.noStroke();
    pg.fill("#fff0e3");
    pg.beginShape();
    pg.vertex(0, ground - 3);
    pg.vertex(width, ground - 3);
    const steps = Math.ceil(width / 4);
    for (let i = steps; i >= 0; i--) {
      const x = i * width / steps;
      pg.vertex(x, ground + 8 + 5 * sin(x * 0.065) + 8 * max(0, sin(x * 0.04)) ** 3);
    }
    pg.endShape(CLOSE);
  }
}
