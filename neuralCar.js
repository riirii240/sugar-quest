class NeuralCar extends RaceCar {
  static noObstacles=[];
  constructor(path,brain,color) {
    super(path.points[0],color,false);
    this.brain=brain;
    this.rays=Array.from({length:brain.shape[0]-1},()=>new PilotRay());
    this.inputs=new Float32Array(this.rays.length+1);
    this.wallCandidates=[];
    this.place(path);
  }

  place(path,offset=0) {
    const i=(200+offset)%200;
    this.pos.set(path.points[i]);
    this.heading=path.segments[i].direction.heading();
    this.fit(path);
    this.r*=.76;
    this.progress=offset;
    this.peak=offset;
    this.idle=0;
    this.velocityBonus=0;
    this.dead=false;
    this.finished=false;
    this.crashed=false;
    this.brainAge=0;
    this.vel.set(0,0);
    path.project(this.pos,this,i,this.projection);
  }

  sense(path,range,obstacles=NeuralCar.noObstacles) {
    const walls=path.walls.near(this.pos,range,this.wallCandidates);
    for(let i=0;i<this.rays.length;i++) {
      const angle=this.heading + (i/(this.rays.length-1)-.5)*PI;
      this.inputs[i]=this.rays[i].cast(this.pos,cos(angle),sin(angle),walls,range,obstacles);
    }
    this.inputs[this.rays.length]=min(1,this.vel.mag()/this.maxSpeed);
    return this.brain.predict(this.inputs);
  }

  stepPilot(path,range,pace,fatal=true,obstacles=NeuralCar.noObstacles) {
    if(this.dead||this.finished) return;
    this.rememberMotion();
    Tuning.set(this,"raceRival",undefined,pace);
    const prediction=this.sense(path,range,obstacles);
    this.heading+=(prediction[0]*2-1)*4.7*Tuning.dt;
    const throttle=.28+.72*prediction[1];
    this.applyForce(this.steer(this.aim.set(cos(this.heading),sin(this.heading)).mult(this.maxSpeed*throttle)));
    this.update();
    const old=this.projection.position;
    path.project(this.pos,this,this.projection.index,this.projection);
    this.progress+=(this.projection.position-old+300)%200-100;
    const collision=path.walls.enforce(this,this.projection) || path.walls.touchesExtra(this) || obstacles.some(o=>
      (o.pos.x-this.pos.x)**2+(o.pos.y-this.pos.y)**2<(o.r+this.r)**2);
    if(collision) {this.crashed=true;this.dead=fatal;}
    if(this.progress>this.peak+.25) {this.idle=0;this.peak=this.progress;}
    else this.idle+=Tuning.dt;
    this.brainAge+=Tuning.dt;
    this.velocityBonus+=this.vel.mag()/max(1,this.maxSpeed)*Tuning.dt;
    if(fatal && this.idle>3) this.dead=true;
    this.finished=this.progress>=200;
  }

  get fitness(){return max(.01,this.peak+this.velocityBonus*.30-(this.crashed?2:0)+(this.finished?40:0));}

  showSensors() {
    push();stroke("#8052ae85");strokeWeight(1);
    for(const ray of this.rays) line(this.pos.x,this.pos.y,this.pos.x+ray.x*ray.distance,this.pos.y+ray.y*ray.distance);
    pop();
  }
}
