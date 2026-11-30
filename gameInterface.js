class GameInterface {
  constructor(game) {
    this.game = game;
    this.root = createDiv().addClass("game-ui");
    this.hud = createDiv().addClass("game-hud").parent(this.root);
    const status = createDiv().addClass("status-bar").parent(this.hud);
    this.level = createSpan().addClass("level-tag").parent(status);
    this.objective = createSpan().parent(status);
    this.score = createSpan().addClass("score-tag").parent(status);
    const vital = this.vital = createDiv().addClass("vital-bar").parent(this.hud);
    this.status = status;
    this.hearts = createSpan().addClass("hearts").parent(vital);
    this.clock = createDiv().addClass("clock").parent(vital);
    this.time = createSpan().parent(this.clock);
    this.dash = createElement("progress").attribute("max", "1").parent(vital);
    this.dash.attribute("aria-label", "Recharge du dash");
    this.boss = createDiv().addClass("boss-status").parent(this.hud);
    createDiv("Baron Réglisse · touche-le avec un dash (Espace)").parent(this.boss);
    this.bossMeter = createElement("progress").attribute("aria-label", "Vie du Baron Réglisse").parent(this.boss);
    this.combo = createDiv().addClass("combo").parent(this.hud);
    this.notice = createDiv().addClass("campaign-notice").parent(this.hud);
    this.notice.elt.hidden = true;
    this.power = createDiv().addClass("power-status").parent(this.hud);
    this.modal = createDiv().addClass("game-overlay").parent(this.root);
    this.card = createDiv().addClass("game-card").parent(this.modal);
    this.card.attribute("role", "dialog");
    this.card.attribute("aria-modal", "true");
    this.root.elt.hidden = true;
  }

  enablePrairieHud() {
    this.root.addClass("prairie-ui");
    const objective = createDiv().addClass("prairie-objective").parent(this.status);
    objective.elt.append(this.objective.elt);
    this.goalMeter = createElement("progress").attribute("aria-label", "Progression de l’objectif").parent(objective);
    this.status.elt.append(this.score.elt, this.vital.elt);
    this.damageLayer = createDiv().addClass("damage-vignette").attribute("aria-hidden", "true").parent(this.root);
  }

  countdown(seconds) {
    if (seconds) this.setText(this.notice, "Prêt ? " + seconds);
    this.notice.elt.hidden = !seconds && millis() >= (this.noticeUntil ?? 0);
  }

  announce(message) {
    this.noticeUntil = millis() + 2200;
    this.setText(this.notice, message);
    this.notice.elt.hidden = false;
  }

  flashDamage() {
    if (!this.damageLayer || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    this.damageEffect?.cancel();
    this.damageEffect = this.damageLayer.elt.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 560 });
  }

  button(label, action) {
    const button = createButton(label).parent(this.actions);
    button.elt.addEventListener("click", action);
    if (this.actions.elt.childElementCount === 1) button.elt.focus({ preventScroll: true });
    return button;
  }

  open(kind, title, subtitle = "") {
    this.modal.elt.hidden = false;
    this.modal.elt.dataset.kind = kind;
    this.card.elt.replaceChildren();
    createElement("h1", title).parent(this.card);
    if (subtitle) createP(subtitle).parent(this.card);
    this.actions = createDiv().addClass("game-actions").parent(this.card);
  }

  playing() {
    this.hud.elt.hidden = false;
    if (this.modal.elt.contains(document.activeElement)) document.activeElement.blur();
    this.modal.elt.hidden = true;
  }

  pause() {
    this.open("pause", "Pause");
    this.button("Reprendre", () => this.game.resume());
    this.button("Recommencer", () => this.game.restart());
    this.button("Réglages", () => this.settings());
    this.button("Menu", () => this.game.exitToTitle());
  }

  settings(back = () => this.pause()) {
    this.open("settings", "Réglages");
    const game = this.game;
    const quality = createSelect();
    for (const [label, value] of [["Haute", "high"], ["Standard", "standard"], ["Légère", "low"]]) {
      quality.option(label, value);
    }
    quality.selected(game.settings.quality);
    this.setting("Qualité graphique", quality);
    quality.changed(() => {
      game.settings.quality = quality.value();
      applyRenderQuality();
    });
    const difficulty = createSelect();
    for (const [label, value] of [["Facile", "-1"], ["Normal", "0"], ["Difficile", "1"]]) {
      difficulty.option(label, value);
    }
    difficulty.selected(String(game.difficulty));
    this.setting("Difficulté", difficulty);
    difficulty.changed(() => game.setDifficulty(Number(difficulty.value())));
    const scale = createSlider(0.65, 1.3, game.settings.scale, 0.05);
    this.setting("Taille des personnages", scale);
    scale.input(() => { game.settings.scale = Number(scale.value()); });
    const effects = createElement("input").attribute("type", "checkbox");
    effects.elt.checked = game.settings.effectsEnabled;
    this.setting("Effets sonores", effects);
    effects.changed(() => {
      game.settings.effectsEnabled = effects.elt.checked;
      game.effects?.sync();
      if (game.settings.effectsEnabled) game.effects?.unlock();
    });
    const volume = createSlider(0, 1, game.settings.volume, 0.05);
    this.setting("Volume des effets", volume);
    volume.input(() => {
      game.settings.volume = Number(volume.value());
      game.effects?.sync();
    });
    this.button("Retour", back);
  }

  setting(label, input) {
    const row = createElement("label").addClass("game-setting").parent(this.actions);
    createSpan(label).parent(row);
    input.parent(row);
  }

  result(passed, stars) {
    const game = this.game;
    this.open("result", passed ? "Victoire !" : "Partie terminée", game.resultText(passed));
    createP(game.score + " points · Record " + game.bestScore).parent(this.card);
    this.card.elt.append(this.actions.elt);
    const rating = createDiv("★".repeat(stars) + "☆".repeat(3 - stars)).addClass("rating").parent(this.card);
    rating.attribute("aria-label", stars + " étoiles sur 3");
    this.card.elt.insertBefore(rating.elt, this.actions.elt);
    if (!passed && game.checkpoint) this.button(game.checkpointLabel(), () => game.restartCheckpoint());
    this.button("Rejouer", () => game.restart());
    this.button("Menu", () => game.exitToTitle());
  }

  renderHud() {
    const game = this.game;
    const remaining = Math.max(0, game.timeLimit - game.elapsed);
    const label = Math.ceil(remaining / 1000);
    this.setText(this.level, "Collines");
    this.setText(this.objective, game.objectiveText());
    if (this.goalMeter) {
      this.goalMeter.elt.max = 1;
      this.goalMeter.elt.value = game.roundProgress();
      const shown = this.shownScore ?? 0;
      this.shownScore = shown > game.score || game.state !== "play" ? game.score
        : Math.min(game.score, shown + Math.ceil((game.score - shown) * 0.38));
    }
    this.setText(this.score, (this.shownScore ?? game.score).toLocaleString("fr-FR") + " pts");
    this.setText(this.hearts, "♥".repeat(game.lives) + "♡".repeat(3 - game.lives));
    this.setText(this.time, label);
    this.clock.elt.style.setProperty("--time", Math.floor(remaining / game.timeLimit * 100) + "%");
    this.dash.elt.value = Math.min(1, (game.elapsed - game.player.sprintStart) / 2000);
    this.combo.elt.hidden = game.combo < 2;
    const pulse = this.lastCombo !== game.combo && game.combo >= 2;
    this.lastCombo = game.combo;
    this.setText(this.combo, "×" + game.combo);
    if (pulse && this.goalMeter && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      this.combo.elt.animate([{ transform: "scale(.78)", opacity: .65 }, { transform: "scale(1.12)" },
        { transform: "scale(1)", opacity: 1 }], { duration: 320, easing: "ease-out" });
    }
    this.boss.elt.hidden = !game.boss;
    if (game.boss) {
      this.bossMeter.elt.max = PrairieBoss.maxHealth;
      this.bossMeter.elt.value = game.boss.health;
    }
    const powers = [];
    if (game.active("magnet")) powers.push("Aimant");
    if (game.active("speed")) powers.push("Vitesse");
    if (game.active("freeze")) powers.push("Temps gelé");
    this.power.elt.hidden = powers.length === 0;
    this.setText(this.power, powers.join(" · "));
  }

  setText(element, text) {
    const value = String(text);
    if (element.elt.textContent !== value) element.elt.textContent = value;
  }
}
