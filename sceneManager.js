/**
 * Passe d'un écran à l'autre : titre, École de pilotage neuronale et Collines du Serpent.
 */
class SceneManager {
  constructor(scenery, font) {
    const back = () => this.change(this.title);
    this.world = new World1Scene(scenery, back);
    this.world.effects = new SoundEffects(this.world.settings);
    this.school = new PilotSchool(back);
    this.title = new TitleScene(font, scenery, this.world, {
      openSchool: () => this.change(this.school),
      openHills: () => this.showIntro()
    });
    this.activeWorld = this.world;
    this.transition = createDiv().addClass("scene-transition").attribute("aria-hidden", "true");
    this.buildIntro();
    this.change(this.title);
  }

  buildIntro() {
    this.intro = createDiv().addClass("game-overlay campaign-intro");
    const card = createDiv().addClass("game-card").parent(this.intro);
    createElement("h1", "Collines du Serpent").parent(card);
    const lines = [
      "Tiens cinq vagues, mange des donuts pour grandir, puis touche le Baron Réglisse trois fois au dash.",
      "Flèches, ZQSD ou souris : se déplacer · Espace : dash · F : formation V",
      "Tab : réglages · ² ou F3 : debug · P ou Échap : pause",
      "Évite de te mordre la queue : tu perdrais la moitié de tes anneaux.",
      "Comportements : arrive · seek · pursue · evade · wander · hide · avoid · separation"
    ];
    for (const copy of lines) {
      createP(copy).parent(card);
    }
    const begin = createButton("Commencer").addClass("campaign-button").parent(card);
    begin.elt.addEventListener("click", () => this.change(this.world));
    const cancel = createButton("Retour").addClass("campaign-button").parent(card);
    cancel.elt.addEventListener("click", () => {
      this.intro.elt.hidden = true;
      this.title.enter();
    });
    this.introButton = begin;
    this.intro.elt.hidden = true;
  }

  showIntro() {
    this.title.leave();
    this.intro.elt.hidden = false;
    this.introButton.elt.focus();
  }

  change(scene) {
    this.intro.elt.hidden = true;
    this.current?.leave();
    this.current = scene;
    // Les Collines sont trois fois plus grandes que l'écran. Les autres scènes tiennent dans la fenêtre.
    arenaFactor = scene === this.world ? 3 : 1;
    applyRenderQuality(this);
    scene.enter();
    this.playTransition();
  }

  playTransition() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    this.fade?.cancel();
    this.fade = this.transition.elt.animate([{ opacity: 0.8 }, { opacity: 0 }], { duration: 300, easing: "ease-out" });
  }

  frame(...args) {
    this.current.frame(...args);
  }

  click(x, y) {
    const camera = this.current.camera;
    this.current.click?.(camera?.worldX(x) ?? x, camera?.worldY(y) ?? y);
  }

  // ² (à gauche du 1 sur un clavier AZERTY) ou F3.
  isDebugKey(event) {
    return event.key === "²" || event.key === "F3" || event.code === "Backquote";
  }

  keyDown(event) {
    if (this.isDebugKey(event)) {
      if (!event.repeat) {
        Vehicle.debug = !Vehicle.debug;
        this.world.practicePanel.write("debug", Vehicle.debug);
      }
      return false;
    }
    if (!this.intro.elt.hidden) {
      return true;
    }
    return this.current.keyDown?.(event) ?? true;
  }

  resize(scaleX, scaleY) {
    this.title.resize();
    if (this.current === this.title) {
      return;
    }
    this.current.resize?.(scaleX, scaleY);
    if (this.current.camera) {
      this.current.cameraNeedsSnap = true;
    }
  }
}
