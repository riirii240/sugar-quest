class ArenaDna {
  static lifetime = 300;

  constructor(genes) {
    this.genes = genes ?? new Float32Array(ArenaDna.lifetime * 2);
    if (!genes) {
      for (let i = 0; i < this.genes.length; i += 2) this.randomGene(i);
    }
  }

  randomGene(index) {
    const angle = random(TWO_PI);
    const strength = index === 0 ? 1 : random(0.1);
    this.genes[index] = Math.cos(angle) * strength;
    this.genes[index + 1] = Math.sin(angle) * strength;
  }

  // TP: 10-missiles genetic algo — Croisement en un point puis mutation par gène.
  child(partner, mutation) {
    const cut = 2 * (1 + floor(random(ArenaDna.lifetime - 1)));
    const genes = partner.genes.slice();
    genes.set(this.genes.subarray(cut), cut);
    const child = new ArenaDna(genes);
    for (let i = 0; i < genes.length; i += 2) {
      if (random() < mutation) child.randomGene(i);
    }
    return child;
  }
}
