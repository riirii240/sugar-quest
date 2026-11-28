class Scenery {
  constructor(vertexSource, fragmentSource) {
    this.rippleUniform = new Float32Array(12);
    this.mood = 0;
    this.backdrop = document.createElement("canvas");
    this.backdropContext = this.backdrop.getContext("2d", { alpha: false });
    this.resize();
    if (!vertexSource.length || !fragmentSource.length) return;
    try {
      const [w, h] = this.skySize();
      this.sky = createGraphics(w, h, WEBGL);
      this.sky.pixelDensity(1);
      this.sky.noStroke();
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
    const density = pixelDensity() * (adaptiveQuality ? .32 : .5);
    return [Math.max(1, Math.round(width * density)), Math.max(1, Math.round(height * density))];
  }

  useFallback(error) {
    console.warn("Sugar Quest · ciel 2D", error);
    if (this.sky) this.sky.remove();
    this.sky = null;
    this.lastSkyFrame = -Infinity;
  }

  resize() {
    const density = pixelDensity();
    this.backdrop.width = Math.max(1, Math.round(width * density));
    this.backdrop.height = Math.max(1, Math.round(height * density));
    this.lastSkyFrame = -Infinity;
    this.staticBackdrop = false;
    this.updateSkyResolution();
    if (this.land) this.land.remove();
    this.land = createGraphics(width, height);
    this.land.pixelDensity(density);
    this.drawTerrain(this.land);
    this.hills?.remove();
    this.hills = createGraphics(width, height);
    this.hills.pixelDensity(density);
    this.paintHills(this.hills);
    this.paintKingdom();
  }

  updateSkyResolution() {
    if (!this.sky) return;
    const [w, h] = this.skySize();
    if (this.sky.width === w && this.sky.height === h) return;
    try {
      this.sky.resizeCanvas(w, h);
      this.lastSkyFrame = -Infinity;
    } catch (error) { this.useFallback(error); }
  }

  cacheBackdrop(withShader = Boolean(this.sky)) {
    const ctx = this.backdropContext;
    const { width: w, height: h } = this.backdrop;
    if (withShader) {
      ctx.drawImage(this.sky.canvas, 0, 0, w, h);
    } else {
      const gradient = ctx.createLinearGradient(0, 0, w, h);
      const colors = [
        ["#ded0fa", "#fad0e7", "#ffe0c8"], ["#beb5ed", "#f4aad4", "#ffdaae"],
        ["#9a78be", "#e588ac", "#ffc080"], SugarStyle.themes.clouds.slice(0,3), ["#9edfeb", "#d4edf5", "#fff2e1"]
      ][this.mood];
      colors.forEach((color, i) => gradient.addColorStop(i / 2, color));
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, w, h);
      if (this.mood === 3) {
        for (let i = 0; i < 8; i++) {
          const x = ((i * .39) % 1) * w;
          const y = ((i * .57) % 1) * h;
          const wash = ctx.createRadialGradient(x,y,0,x,y,w*.37);
          wash.addColorStop(0,i % 2 ? "#bda3d955" : "#dfb8c84a");
          wash.addColorStop(1,"#d7b9e000");
          ctx.fillStyle = wash; ctx.fillRect(0,0,w,h);
        }
      }
    }
    const terrain = this.mood === 4 ? this.hills : this.land;
    if (this.mood !== 3) ctx.drawImage(terrain.canvas,0,0,w,h);
  }

  renderSky(waves, now) {
    this.sky.shader(this.cloud);
    this.cloud.setUniform("u_time", now / 1000);
    this.cloud.setUniform("u_aspect", width / max(1, height));
    this.cloud.setUniform("u_mood", this.mood);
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
    this.cacheBackdrop();
    this.lastSkyFrame = now;
  }

  show(waves, interval = waves?.length ? 65 : 100, animate = true, mood = 0) {
    if (this.mood !== mood) {
      this.mood = mood;
      this.staticBackdrop = false;
      this.lastSkyFrame = -Infinity;
    }
    if (!animate || mood === 4) {
      if (!this.staticBackdrop) this.cacheBackdrop(false);
      this.staticBackdrop = true;
      drawingContext.drawImage(this.backdrop, 0, 0, width, height);
      return;
    }
    if (this.staticBackdrop) {
      this.staticBackdrop = false;
      this.lastSkyFrame = -Infinity;
    }
    if (this.sky) {
      try {
        if (this.sky.drawingContext.isContextLost()) throw new Error("Contexte WebGL perdu.");
        const now = millis();
        const latestWave = waves?.at(-1);
        if (latestWave !== this.lastWave || now - this.lastSkyFrame >= interval) this.renderSky(waves, now);
        this.lastWave = latestWave;
      } catch (error) {
        this.useFallback(error);
      }
    }
    if (!this.sky && this.lastSkyFrame === -Infinity) {
      this.cacheBackdrop();
      this.lastSkyFrame = 0;
    }
    drawingContext.drawImage(this.backdrop, 0, 0, width, height);
  }

  paintKingdom() {
    for (const layer of this.cloudLayers ?? []) layer.remove();
    this.cloudLayers = Array.from({ length: 3 }, () => {
      const pg = createGraphics(width,height);
      pg.pixelDensity(pixelDensity());
      return pg;
    });
    const [far,mid,front] = this.cloudLayers;
    const palette = SugarStyle.themes.clouds;
    far.noStroke();
    far.drawingContext.filter = "blur(2.5px)";
    far.push();
    far.translate(width * .68,height * .31);
    const buildingScale = constrain(min(width,height) / 630,.55,1.4);
    far.scale(buildingScale);
    far.fill("#c2b3d58c");
    far.rect(-62,-24,124,60,11);
    for (const side of [-1,1]) {
      const x = side * 57;
      far.fill("#bcacd499"); far.rect(x-15,-49,30,87,7);
      far.fill("#d8bddf99"); far.triangle(x-22,-41,x,-82,x+22,-41);
      far.fill("#ffecd39e"); far.rect(x-3,-20,6,15,4);
    }
    far.fill("#dec3db78"); far.ellipse(0,44,205,37);
    far.pop();
    far.drawingContext.filter = "none";
    far.fill("#fff0db77");
    for (let i = 0; i < 35; i++) {
      const x = width * ((i * .168) % .94 + .03);
      const y = height * (.10 + (i * .073) % .78);
      const r = i % 6 ? 2 : 6;
      far.quad(x-r,y,x,y-r*1.4,x+r,y,x,y+r*1.4);
    }
    mid.noStroke();
    for (const [x,y,w] of [[.14,.30,.17],[.89,.39,.24],[.46,.28,.15],[.70,.61,.15],[.14,.77,.20]]) {
      mid.fill("#eee1f030");
      mid.ellipse(width*x,height*y,width*w,34);
      mid.ellipse(width*(x-.014),height*y-10,width*w*.53,35);
    }
    for (const [x,y,s] of [[.19,.55,.8],[.81,.66,1],[.59,.86,.88]]) {
      mid.push(); mid.translate(width*x,height*y); mid.scale(buildingScale*s);
      this.cloudIsland(mid,palette,168,29);
      mid.noStroke();
      for (const dx of [-31,22]) {
        mid.fill("#e2c4da"); mid.rect(dx-10,-42,20,37,5);
        SugarStyle.outline(mid,"#c692b8",40);
        mid.fill("#cf9bbd"); mid.arc(dx,-33,43,37,PI,TWO_PI,CHORD);
        SugarStyle.gloss(mid,dx-6,-39,20,11);
        mid.noStroke(); mid.fill("#fff0dc"); mid.circle(dx+4,-40,5);
      }
      mid.pop();
    }
    for (const [x,y,s] of [[.12,.83,.85],[.88,.88,1],[.48,.95,1.25]]) {
      front.push(); front.translate(width*x,height*y); front.scale(buildingScale*s);
      this.cloudIsland(front,palette,184,37);
      for (const hx of [-24,8,36]) {
        SugarStyle.outline(front,palette[5],12); front.fill(palette[5]); front.ellipse(hx,-14,10,14);
        SugarStyle.gloss(front,hx-1,-14,8,9);
      }
      front.pop();
    }
  }

  cloudIsland(pg,palette,w,h) {
    pg.noStroke(); pg.fill("#4d345337"); pg.ellipse(9,12,w,h*.82);
    SugarStyle.outline(pg,palette[6],h);
    pg.fill(palette[6]); pg.ellipse(2,7,w,h);
    pg.fill(palette[3]); pg.ellipse(0,0,w,h*.88);
    SugarStyle.gloss(pg,-w*.24,-1,w*.36,h*.54);
  }

  showKingdom(camera) {
    const dx = ((camera?.x ?? 0) / max(1,width) - 1) * width;
    const dy = ((camera?.y ?? 0) / max(1,height) - 1) * height;
    for (let i = 0; i < this.cloudLayers.length; i++) {
      const depth = .035 + i * .045;
      image(this.cloudLayers[i],-dx*depth,-dy*depth,width,height);
    }
  }

  paintHills(pg) {
    pg.noStroke();
    pg.fill("#fff9ef");
    for (const x of [.13, .32, .65, .88]) {
      pg.ellipse(x * width, height * .17, width * .13, 32);
      pg.ellipse((x - .02) * width, height * .15, width * .07, 30);
    }
    const palette = SugarStyle.themes.hills;
    pg.fill(palette[1]);
    pg.ellipse(width * .24, height * .89, width * .91, height * .66);
    pg.fill(palette[2]);
    pg.ellipse(width * .81, height * .91, width * .89, height * .58);
    pg.fill("#cba27e");
    pg.ellipse(width * .43, height * 1.06, width * .98, height * .42);
    pg.fill("#ebc7a8");
    pg.ellipse(width * .43, height * 1.055, width * .88, height * .36);
    for (let i = 0; i < 16; i++) {
      const x = (i + 1) * width / 17;
      const y = height * (.72 + sin(i * 2.13) * .052);
      pg.fill("#946c65");
      pg.rect(x - 2, y, 4, 15, 2);
      pg.fill(i % 2 ? "#79b994" : "#a7ca87");
      pg.circle(x, y - 4, 26);
      pg.fill("#fff4c4");
      pg.circle(x + 12, y + 24, 6);
      pg.circle(x + 16, y + 16, 4);
    }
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
