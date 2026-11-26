class ProgressStore {
  constructor() {
    this.unlocked = 1;
    this.stars = 0;
    this.caramelStars = 0;
    this.forestStars = 0;
    this.skyStars = 0;
    this.champion = null;
    this.tutorialSeen = new Set();
    this.castleStars = 0;
    this.bonusScore = 0;
    this.scores = [0, 0, 0, 0, 0];
    try {
      const record = JSON.parse(localStorage.getItem("sugar-quest-worlds"));
      this.bonusScore = Math.max(0, Number(record?.bonusScore) || 0);
      if (Number.isInteger(record?.unlocked)) this.unlocked = Math.min(4, Math.max(1, record.unlocked));
      if (Number.isInteger(record?.stars)) this.stars = Math.min(3, Math.max(0, record.stars));
      if (Number.isInteger(record?.caramelStars)) this.caramelStars = Math.min(3, Math.max(0, record.caramelStars));
      if (Number.isInteger(record?.forestStars)) this.forestStars = Math.min(3, Math.max(0, record.forestStars));
      if (Number.isInteger(record?.skyStars)) this.skyStars = Math.min(3, Math.max(0, record.skyStars));
      if (Number.isInteger(record?.castleStars)) this.castleStars = Math.min(3, Math.max(0, record.castleStars));
      if (Array.isArray(record?.scores)) this.scores = this.scores.map((_, i) =>
        Number.isFinite(record.scores[i]) ? Math.max(0, record.scores[i]) : 0);
      if (Array.isArray(record?.tutorialSeen)) {
        this.tutorialSeen = new Set(record.tutorialSeen.filter(id => typeof id === "string"));
      }
      if (Number.isFinite(record?.champion?.fitness) && record.champion.fitness > 0) {
        this.champion = { fitness: record.champion.fitness };
      }
    } catch { /* La progression reste disponible en mémoire. */ }
  }

  completePrairie(stars, score = 0) {
    this.scores[0] = Math.max(this.scores[0], score);
    this.unlocked = Math.max(2, this.unlocked);
    this.stars = Math.max(this.stars, stars);
    this.save();
  }

  completeCaramel(stars, score = 0) {
    this.scores[1] = Math.max(this.scores[1], score);
    this.unlocked = Math.max(3, this.unlocked);
    this.caramelStars = Math.max(this.caramelStars, stars);
    this.save();
  }

  completeForest(stars, score = 0) {
    this.scores[2] = Math.max(this.scores[2], score);
    this.unlocked = Math.max(4, this.unlocked);
    this.forestStars = Math.max(this.forestStars, stars);
    this.save();
  }

  completeSky(stars, score = 0) {
    this.scores[3] = Math.max(this.scores[3], score);
    this.skyStars = Math.max(this.skyStars, stars);
    this.save();
  }

  completeArena(fitness) {
    if (!this.champion || fitness > this.champion.fitness) this.champion = { fitness };
    this.save();
  }

  completeCastle(stars, score) {
    this.castleStars = Math.max(this.castleStars, stars);
    this.scores[4] = Math.max(this.scores[4], score);
    this.save();
  }

  rewardBonus(score) {
    this.bonusScore = Math.max(this.bonusScore, score);
    this.save();
  }

  totalScore() {
    return this.scores.reduce((sum, score) => sum + score, this.bonusScore);
  }

  showedTutorial(id) {
    if (this.tutorialSeen.has(id)) return;
    this.tutorialSeen.add(id);
    this.save();
  }

  save() {
    try {
      localStorage.setItem("sugar-quest-worlds", JSON.stringify({ bonusScore: this.bonusScore, unlocked: this.unlocked, stars: this.stars, caramelStars: this.caramelStars, forestStars: this.forestStars, skyStars: this.skyStars, champion: this.champion, castleStars: this.castleStars, scores: this.scores, tutorialSeen: [...this.tutorialSeen] }));
    } catch { /* Le déblocage reste visible pendant la session. */ }
  }
}
