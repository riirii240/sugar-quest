class ProgressStore {
  constructor() {
    this.unlocked = 1;
    this.stars = 0;
    try {
      const record = JSON.parse(localStorage.getItem("sugar-quest-worlds"));
      if (Number.isInteger(record?.unlocked)) this.unlocked = Math.min(5, Math.max(1, record.unlocked));
      if (Number.isInteger(record?.stars)) this.stars = Math.min(3, Math.max(0, record.stars));
    } catch { /* La progression reste disponible en mémoire. */ }
  }

  completePrairie(stars) {
    this.unlocked = Math.max(2, this.unlocked);
    this.stars = Math.max(this.stars, stars);
    try {
      localStorage.setItem("sugar-quest-worlds", JSON.stringify({ unlocked: this.unlocked, stars: this.stars }));
    } catch { /* Le déblocage reste visible pendant la session. */ }
  }
}
