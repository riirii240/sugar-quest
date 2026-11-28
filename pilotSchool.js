class PilotSchool {
  static circuits = [
    ["Circuit du Cœur",CaramelPath.layout],
    ["Circuit Fraise expert",[[145,424],[290,485],[450,492],[622,475],[816,504],[914,407],[779,326],[864,244],[910,144],[781,90],[618,137],[462,78],[261,126],[174,183],[225,268],[110,329]]],
    ["Nuit des Néons",[[121,423],[285,510],[514,477],[661,503],[897,452],[942,287],[810,183],[924,105],[755,72],[590,104],[505,237],[432,160],[477,78],[285,85],[159,164],[284,282],[389,315],[347,408],[218,359]]],
    ["Labyrinthe neuronal",[[106,425],[294,425],[294,172],[441,172],[441,407],[603,407],[603,170],[774,170],[774,442],[903,439],[908,65],[95,65]]]
  ];

  constructor(scenery,back) {
    this.scenery=scenery;this.back=back;
    this.populationSize=100;this.sensorCount=7;this.layers=1;this.hidden=10;
    this.rangeFactor=4.8;this.mutation=.12;this.rate=1;this.circuit=0;
    this.archive=[];this.history=[];this.walls=[];
    this.inputsByLabel=new Map();
    this.root=createDiv().addClass("pilot-school");
    this.empty=[];
    const head=createDiv().addClass("pilot-header").parent(this.root);
    createElement("h1","École de pilotage neuronale").parent(head);
    this.stats=createSpan().parent(head).attribute("aria-live","off");
    this.panel=createElement("details").parent(this.root);
    this.panel.elt.open=true;
    createElement("summary","Entraînement et circuits").parent(this.panel);
    const controls=createDiv().addClass("pilot-controls").parent(this.panel);
    this.choices(controls,"Circuit",PilotSchool.circuits.map(([label])=>label),i=>{this.circuit=i;this.restart();});
    this.choices(controls,"Population",["100","75","50"],i=>{this.populationSize=[100,75,50][i];this.restart();});
    this.choices(controls,"Rayons",["7","8","9"],i=>{this.importShape=null;this.sensorCount=7+i;this.restart();});
    this.choices(controls,"Couches",["1","2"],i=>{this.importShape=null;this.layers=1+i;this.restart();});
    this.slider(controls,"Neurones",4,20,10,1,n=>{this.importShape=null;this.hidden=n;this.restart();});
    this.slider(controls,"Portée",2,7,4.8,.1,n=>this.rangeFactor=n);
    this.slider(controls,"Mutation",0,.5,.12,.01,n=>this.mutation=n);
    for(const speed of [1,10,50]) this.button(controls,"×"+speed,()=>{this.rate=speed;});
    this.button(controls,"Relancer",()=>this.restart());
    this.button(controls,"Défi contre 5 cerveaux",()=>this.challenge());
    this.button(controls,"Cerveau fourni",()=>this.useArchive());
    this.button(controls,"Sauvegarder",()=>this.save());
    this.button(controls,"Charger JSON",()=>this.file.elt.click());
    this.button(controls,"Reprendre sauvegarde",()=>this.load());
    this.button(controls,"Effacer les murs",()=>{this.walls=[];this.restart();});
    this.button(controls,"Retour",back);
    this.file=createFileInput(file=>this.load(file.file)).parent(this.root);
    this.file.elt.hidden=true;
    this.message=createSpan().addClass("pilot-message").parent(this.root);
    this.leave();
  }

  button(parent,label,click){const b=createButton(label).parent(parent);b.elt.addEventListener("click",click);}

  choices(parent,label,values,change){
    const row=createElement("label",label+" ").parent(parent);
    const input=createSelect().parent(row);
    this.inputsByLabel.set(label,input);
    values.forEach((value,i)=>input.option(value,String(i)));
    input.changed(()=>change(Number(input.value())));
  }

  slider(parent,label,minValue,maxValue,value,step,change){
    const row=createElement("label",label+" ").parent(parent);
    const input=createSlider(minValue,maxValue,value,step).parent(row);
    this.inputsByLabel.set(label,input);
    input.changed(()=>change(Number(input.value())));
  }

  enter() {
    this.root.elt.hidden=false;
    this.restart();
    this.requestArchive().then(()=>{if(!this.root.elt.hidden) this.message.elt.textContent="D : capteurs · Défi : flèches/ZQSD";});
  }

  leave(){this.root.elt.hidden=true;this.firstWall=null;}

  requestArchive(){
    this.loading ??= fetch("assets/brains/coeurneuronal.json").then(r=>r.ok?r.json():null).then(data=>{
      if(data) this.imported=PilotBrain.fromJSON(data);
    }).catch(()=>{});
    return this.loading;
  }

  async useArchive(){
    await this.requestArchive();
    if(!this.imported){this.message.elt.textContent="Cerveau fourni indisponible";return;}
    this.install(this.imported);
  }

  shape(){return this.importShape??[this.sensorCount+1,...Array(this.layers).fill(this.hidden),2];}

  install(brain){
    this.seeded=brain;this.importShape=brain.shape;
    this.sensorCount=brain.shape[0]-1;this.hidden=brain.shape[1];this.layers=brain.shape.length-2;
    this.inputsByLabel.get("Rayons").selected(String(this.sensorCount-7));
    this.inputsByLabel.get("Couches").selected(String(this.layers-1));
    this.inputsByLabel.get("Neurones").value(this.hidden);
    this.restart();
  }

  restart() {
    const [,layout]=PilotSchool.circuits[this.circuit];
    this.path?.layer?.remove();
    this.path=new CaramelPath(layout,this.circuit===2,this.circuit===3);
    if(this.circuit===3) {
      for(const [a,b] of this.walls) this.path.walls.insert(this.path.screen(...a),this.path.screen(...b),true);
    }
    this.generation=1;this.elapsed=0;this.history=[];this.archive=[];this.firstLap=null;
    this.mode="train";this.tickBank=0;this.best=null;this.finishedCount=0;
    this.obstacles=this.circuit===1 ? [48,116].map(i=>{
      const p=this.path.points[i];
      const o=new CakeObstacle(p.x,p.y,this.path.radius*.15,"cone",true);
      o.anchor=p; o.axis=this.path.segments[i].direction; return o;
    }) : [];
    const shape=this.shape();
    const candidate=this.seeded ?? (this.circuit===1 ? this.imported : null);
    const seed=candidate && candidate.shape.join()===shape.join() ? candidate : PilotBrain.seed(shape);
    this.cars=Array.from({length:this.populationSize},(_,i)=>{
      const brain=i===0 ? new PilotBrain(shape,seed.genes) : i<14 ? new PilotBrain(shape) : seed.child(seed,.15);
      const car=new NeuralCar(this.path,brain,World2Scene.colors[i%7]);
      car.driver=i%5;
      return car;
    });
  }

  resize(){
    if(!this.path)return;
    const old={x:this.path.x,y:this.path.y,scale:this.path.scale};
    this.path.resize();
    const scale=this.path.scale/old.scale;
    for(const car of this.cars) {
      car.pos.set((car.pos.x-old.x)*scale+this.path.x,(car.pos.y-old.y)*scale+this.path.y);
      car.vel.mult(scale);car.fit(this.path);if(car instanceof NeuralCar)car.r*=.76;
      this.path.project(car.pos,car,car.projection.index,car.projection);
    }
    if(this.circuit===3)for(const [a,b] of this.walls)this.path.walls.insert(this.path.screen(...a),this.path.screen(...b),true);
    if(this.circuit===1)this.obstacles.forEach((o,i)=>{const index=i?116:48;o.anchor=this.path.points[index];o.axis=this.path.segments[index].direction;o.r=this.path.radius*.15;o.pos.set(o.anchor);});
  }

  breed(){
    const ranked=this.cars.slice().sort((a,b)=>b.fitness-a.fitness);
    this.history.push(ranked[0].fitness);
    if(this.history.length>100)this.history.shift();
    this.archive=ranked.slice(0,5).map(c=>c.brain);
    const parents=ranked.map(c=>({brain:c.brain,fitness:c.fitness}));
    const total=parents.reduce((s,c)=>s+c.fitness,0);
    const choose=()=>{
      let r=random(total);
      for(const car of parents){r-=car.fitness;if(r<=0)return car.brain;}
      return parents.at(-1).brain;
    };
    for(let i=0;i<this.cars.length;i++) {
      const first=choose();
      this.cars[i].brain=i===0 ? new PilotBrain(first.shape,parents[0].brain.genes) : first.child(choose(),this.mutation);
      this.cars[i].place(this.path);
    }
    this.generation++;this.elapsed=0;
  }

  advance(){
    this.elapsed+=Tuning.dt;
    const range=this.path.radius*this.rangeFactor*(this.circuit===2?.70:1);
    for(let i=0;i<this.obstacles.length;i++){
      const o=this.obstacles[i];
      const d=sin(this.elapsed*1.25+i*2)*this.path.radius*.49;
      o.waveAim??=createVector();
      o.waveAim.set(o.anchor.x-o.axis.y*d,o.anchor.y+o.axis.x*d);
      o.applyForce(o.arrive(o.waveAim,0,false));
      o.update();
    }
    let alive=0;this.best=null;
    for(const car of this.cars) {
      if(car===this.human&&this.mode==="challenge")continue;
      car.stepPilot(this.path,range,this.circuit===1?.62+car.driver*.047:.82,this.mode==="train",this.obstacles);
      if(this.circuit===3 && !car.dead && car.progress>=145)car.finished=true;
      if(car.finished&&this.firstLap===null)this.firstLap=this.generation;
      if(!car.finished&&!car.dead)alive++;
      if(!this.best||car.fitness>this.best.fitness)this.best=car;
    }
    this.alive=alive;
    if(this.mode==="train"){
      if(!alive||this.elapsed>=(this.circuit===0?24:34))this.breed();
    }else this.updateHuman();
  }

  challenge(){
    const brains=this.archive.length ? this.archive : this.imported && this.circuit===1
      ? Array.from({length:5},()=>this.imported)
      : this.cars.filter(c=>c.brain).sort((a,b)=>b.fitness-a.fitness).slice(0,5).map(c=>c.brain);
    this.cars=brains.map((b,i)=>{const c=new NeuralCar(this.path,b,World2Scene.colors[i+1]);c.place(this.path,-(i+1)*2);c.driver=i;return c;});
    this.human=new RaceCar(this.path.points[0],World2Scene.colors[0],true);
    this.human.fit(this.path);
    this.human.heading=this.path.segments[0].direction.heading();
    this.path.project(this.human.pos,this.human,0,this.human.projection);
    this.cars.push(this.human);
    this.mode="challenge";this.elapsed=0;this.rate=1;
    this.challengeDone=false;
  }

  updateHuman(){
    if(this.challengeDone)return;
    const c=this.human,p=this.path;
    this.input ??= createVector();
    this.input.set(Number(keyIsDown(39)||keyIsDown(68))-Number(keyIsDown(37)||keyIsDown(81)),
      Number(keyIsDown(40)||keyIsDown(83))-Number(keyIsDown(38)||keyIsDown(90)));
    Tuning.set(c,"racePlayer",undefined,.75);
    const x=c.pos.x,y=c.pos.y;
    c.drive(p,this.input,c.pos,this.empty,false);
    if(p.walls.touchesExtra(c) || this.obstacles.some(o=>c.pos.dist(o.pos)<c.r+o.r)) {
      c.pos.set(x,y);c.vel.mult(-.15);
    }
    const old=c.projection.position;
    p.project(c.pos,c,c.projection.index,c.projection);
    c.progress+=(c.projection.position-old+300)%200-100;
    p.walls.enforce(c,c.projection);
    this.rank=1+this.cars.filter(r=>r!==c&&(r.finished||r.progress>c.progress)).length;
    if(c.progress>=(this.circuit===3?145:200)){
      this.challengeDone=true;
      this.message.elt.textContent="Arrivée · "+this.rank+"ᵉ / 6";
    }
  }

  click(x,y){
    if(this.circuit!==3 || y<95 || this.mode!=="train")return;
    const p=this.path;
    const point=[(x-p.x)/p.scale,(y-p.y)/p.scale];
    if(!this.firstWall){this.firstWall=point;return;}
    this.walls.push([this.firstWall,point]);this.firstWall=null;
    if(this.best?.brain)this.seeded=this.best.brain;
    this.restart();
  }

  frame(x,y,dt,now){
    this.tickBank+=min(dt,80);
    let ticks=0;
    while(this.tickBank>=1000/60){this.tickBank-=1000/60;ticks++;}
    const limit=performance.now()+12;
    for(let i=0;i<ticks*this.rate;i++){
      if(this.rate>1 && i>0 && performance.now()>limit)break;
      this.advance();
    }
    if(!this.lastHud||now-this.lastHud>160){
      this.lastHud=now;
      this.stats.elt.textContent=this.mode==="train" ? "Génération "+this.generation+" · "+
        this.alive+"/"+this.cars.length+" vivantes · fitness "+(this.best?.fitness??0).toFixed(1)+
        (this.firstLap===null?"":" · objectif G"+this.firstLap) : "Défi · "+(this.rank??1)+"/6";
      if(this.circuit===3&&this.mode==="train") this.message.elt.textContent="Deux clics dessinent un mur. Relance automatique du groupe.";
    }
    if(this.circuit===2)this.scenery.show(undefined,145,true,3);
    this.path.show();
    if(this.path.walls.extra.length) {
      push();stroke("#8d458a");strokeWeight(5);
      for(const {a,b} of this.path.walls.extra)line(a.x,a.y,b.x,b.y);
      pop();
    }
    for(const o of this.obstacles)o.show();
    if(this.circuit===3){
      const exit=this.path.points[145];
      push();fill("#fff3c5");stroke("#a05299");circle(exit.x,exit.y,26);noStroke();fill("#673962");textAlign(CENTER,CENTER);text("➜",exit.x,exit.y);pop();
    }
    for(const car of this.cars) {
      if(car.dead)continue;
      if(this.circuit===2)this.headlights(car);
      if(this.circuit===3 && Monster.sprite) image(Monster.sprite,car.pos.x-8,car.pos.y-9,16,18);
      else car.show();
    }
    if(Vehicle.debug)this.best?.showSensors();
    this.drawCharts();
  }

  headlights(car){
    push();translate(car.pos.x,car.pos.y);rotate(car.heading);noStroke();
    fill("#fff4c83d");triangle(8,0,56,-17,56,17);
    pop();
  }

  drawCharts(){
    const brain=this.best?.brain;
    if(!brain)return;
    push();translate(12,height-136);
    noStroke();fill("#fff2faed");rect(0,0,235,124,12);
    fill("#684471");textSize(11);text("Fitness / génération",9,14);
    noFill();stroke("#b14e96");beginShape();
    const peak=max(1,...this.history);
    for(let i=0;i<this.history.length;i++)
      vertex(9+i*212/max(1,this.history.length-1),48-this.history[i]*25/peak);
    endShape();
    let k=0;
    for(let l=1;l<brain.shape.length;l++){
      const a=brain.shape[l-1],b=brain.shape[l];
      for(let j=0;j<b;j++){
        k++;
        for(let i=0;i<a;i++){
          const w=brain.genes[k++];stroke(w<0?186:77,w<0?58:129,w<0?111:177,min(190,abs(w)*88+15));
          line(14+(l-1)*202/(brain.shape.length-1),59+i*55/max(1,a-1),14+l*202/(brain.shape.length-1),59+j*55/max(1,b-1));
        }
      }
    }
    noStroke();
    for(let l=0;l<brain.shape.length;l++)for(let i=0;i<brain.shape[l];i++){
      fill(lerp(205,107,brain.activations[l][i]),82,153);
      circle(14+l*202/(brain.shape.length-1),59+i*55/max(1,brain.shape[l]-1),4.3);
    }
    pop();
  }

  save(){
    const brain=this.best?.finished?this.best.brain:this.archive[0]??this.best?.brain??this.seeded;
    if(!brain)return;
    const data=brain.toJSON();
    try{localStorage.setItem("sugar-pilot-brain",JSON.stringify(data));}catch{}
    saveJSON(data,"cerveau-sugar-quest.json");
  }

  async load(file){
    try{
      const raw=file?await file.text():localStorage.getItem("sugar-pilot-brain");
      const brain=PilotBrain.fromJSON(JSON.parse(raw));
      this.install(brain);
      this.message.elt.textContent="Cerveau chargé";
    }catch(error){this.message.elt.textContent=error.message;}
  }

  keyDown(event){
    if(event.key==="Escape"){this.back();return false;}
    if(event.key.toLowerCase()==="l"){this.load();return false;}
    return true;
  }
}
