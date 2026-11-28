class RoadWalls {
  constructor(path) {
    this.path = path;
    this.cell = max(18,path.radius * 1.5);
    this.grid = new Map();
    this.edges = [];
    this.extra = [];
    this.epoch = 0;
    for (const side of [-1,1]) {
      const rail = path.points.map((point,i) => {
        const dir = path.segments[i].direction;
        return createVector(point.x-dir.y*path.radius*side,point.y+dir.x*path.radius*side);
      });
      for (let i=0;i<rail.length;i++) this.insert(rail[i],rail[(i+1)%rail.length]);
    }
  }

  key(x,y) {return x*65536+y;}

  insert(a,b,added=false) {
    const edge = {a,b,dx:b.x-a.x,dy:b.y-a.y,stamp:0};
    this.edges.push(edge);
    if(added)this.extra.push(edge);
    const cell = this.cell;
    for (let x=floor(min(a.x,b.x)/cell);x<=floor(max(a.x,b.x)/cell);x++) {
      for (let y=floor(min(a.y,b.y)/cell);y<=floor(max(a.y,b.y)/cell);y++) {
        const key=this.key(x,y);
        if (!this.grid.has(key)) this.grid.set(key,[]);
        this.grid.get(key).push(edge);
      }
    }
  }

  near(pos,range,output) {
    output.length=0;
    const cell=this.cell, stamp=++this.epoch;
    for(let x=floor((pos.x-range)/cell);x<=floor((pos.x+range)/cell);x++) {
      for(let y=floor((pos.y-range)/cell);y<=floor((pos.y+range)/cell);y++) {
        const bucket=this.grid.get(this.key(x,y));
        if (!bucket) continue;
        for(const edge of bucket) {
          if(edge.stamp===stamp) continue;
          edge.stamp=stamp;
          output.push(edge);
        }
      }
    }
    return output;
  }

  touchesExtra(car) {
    for(const e of this.extra) {
      const dx=car.pos.x-e.a.x,dy=car.pos.y-e.a.y;
      const t=constrain((dx*e.dx+dy*e.dy)/max(.001,e.dx**2+e.dy**2),0,1);
      if((dx-e.dx*t)**2+(dy-e.dy*t)**2<car.r**2)return true;
    }
    return false;
  }

  enforce(car, projection) {
    const {x,y,distanceSq}=projection;
    const clearance=max(1,this.path.radius-car.r);
    if(distanceSq<=clearance**2) return false;
    const distance=sqrt(distanceSq), nx=(car.pos.x-x)/distance, ny=(car.pos.y-y)/distance;
    car.pos.set(x+nx*(clearance-.45),y+ny*(clearance-.45));
    const outward=max(0,car.vel.x*nx+car.vel.y*ny);
    car.vel.set((car.vel.x-nx*outward)*.6,(car.vel.y-ny*outward)*.6);
    return true;
  }

  steer(car) {
    car.edgePrediction ??= {};
    const ahead=car.predict.set(car.pos).add(car.vel.x*.16,car.vel.y*.16);
    this.path.project(ahead,car,car.projection.index,car.edgePrediction);
    const p=car.edgePrediction;
    if (p.distanceSq < (this.path.radius-car.r*1.2)**2) return;
    car.edgeForce ??= createVector();
    const force=car.edgeForce.set(p.x-ahead.x,p.y-ahead.y).setMag(car.maxForce*.6);
    car.applyForce(force,0);
  }

  draw(pg) {
    pg.strokeWeight(max(2,this.path.scale*3.6));
    for(let i=0;i<this.edges.length;i++) {
      pg.stroke(i%4<2?"#fff8f2":"#ed8db3");
      const {a,b}=this.edges[i];
      pg.line(a.x,a.y,b.x,b.y);
    }
  }
}
