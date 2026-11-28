// Intersection inspirée de Ray.distanceTo du TP 9. Les vecteurs sont réutilisés.
class PilotRay {
  constructor() {this.x=0;this.y=0;this.distance=0;}
  cast(pos,dx,dy,walls,range,obstacles) {
    this.x=dx; this.y=dy;
    let best=range;
    for(const e of walls) {
      const cross=dx*e.dy-dy*e.dx;
      if(Math.abs(cross)<1e-8) continue;
      const x=e.a.x-pos.x,y=e.a.y-pos.y;
      const t=(x*e.dy-y*e.dx)/cross;
      if(t<0||t>=best) continue;
      const u=(x*dy-y*dx)/cross;
      if(u>=0&&u<=1) best=t;
    }
    for(const o of obstacles) {
      const x=o.pos.x-pos.x,y=o.pos.y-pos.y;
      const along=x*dx+y*dy;
      const discriminant=o.r**2-(x*x+y*y-along*along);
      if(along>0&&discriminant>=0)best=min(best,max(0,along-sqrt(discriminant)));
    }
    this.distance=best;
    return best/range;
  }
}
