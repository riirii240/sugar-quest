// Couches denses sigmoïdes et poids contigus, comme l'inférence mise en cache du TP 9b.
class PilotBrain {
  constructor(shape, genes) {
    this.shape=shape.slice();
    this.activations=shape.map(n=>new Float32Array(n));
    let size=0;
    for(let i=1;i<shape.length;i++) size+=(shape[i-1]+1)*shape[i];
    this.genes=genes ? Float32Array.from(genes) : Float32Array.from({length:size},()=>random(-.6,.6));
  }

  predict(input) {
    this.activations[0].set(input);
    let index=0;
    for(let l=1;l<this.shape.length;l++) {
      const before=this.activations[l-1], after=this.activations[l];
      for(let i=0;i<after.length;i++) {
        let sum=this.genes[index++];
        for(let j=0;j<before.length;j++) sum+=before[j]*this.genes[index++];
        after[i]=1/(1+Math.exp(-sum));
      }
    }
    return this.activations.at(-1);
  }

  child(other,rate) {
    const genes=this.genes.slice();
    const cross=floor(random(genes.length));
    genes.set(other.genes.subarray(cross),cross);
    for(let i=0;i<genes.length;i++) if(random()<rate) genes[i]+=randomGaussian(0,.24);
    return new PilotBrain(this.shape,genes);
  }

  toJSON(){return {version:1,shape:this.shape,genes:Array.from(this.genes)};}

  static fromJSON(data) {
    const s=data?.shape,g=data?.genes;
    if(data?.version!==1||!Array.isArray(s)||s.length<3||s.length>4||s[0]<8||s[0]>10||s.at(-1)!==2||
      !s.every(n=>Number.isInteger(n)&&n>=2&&n<=24)||!Array.isArray(g)) throw Error("Format de cerveau invalide");
    let size=0;
    for(let i=1;i<s.length;i++) size+=(s[i-1]+1)*s[i];
    if(g.length!==size||!g.every(x=>Number.isFinite(x)&&Math.abs(x)<100)) throw Error("Poids invalides");
    return new PilotBrain(s,g);
  }

  static seed(shape) {
    const brain=new PilotBrain(shape);
    brain.genes.fill(0);
    const rays=shape[0]-1,middle=(rays-1)/2;
    for(let i=0;i<rays;i++) {
      const side=i-middle;
      const weight=Math.abs(side/middle)>.85?.71:Math.abs(side/middle)>.45?1.1:1.5;
      brain.genes[i+1]=Math.sign(side)*weight;
    }
    let offset=0;
    for(let l=1;l<shape.length-1;l++) {
      offset+=(shape[l-1]+1)*shape[l];
      if(l<shape.length-2) {brain.genes[offset]=-2;brain.genes[offset+1]=4;}
    }
    brain.genes[offset]=-3.1; brain.genes[offset+1]=6.2;
    brain.genes[offset+shape.at(-2)+1]=.75;
    return brain;
  }
}
