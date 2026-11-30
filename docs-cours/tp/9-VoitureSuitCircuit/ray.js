

// Pour le raycasting, voir vidéo de Daniel Shiffman
// sur le sujet : https://www.youtube.com/watch?v=TOEi6T2mtHo
class Ray {
    constructor(pos, angle) {
      this.pos = pos;
      this.angle = angle;
      this.dir = p5.Vector.fromAngle(angle);
    }
  
    // On regarde dans une direction donnée
    lookAt(x, y) {
      this.dir.x = x - this.pos.x;
      this.dir.y = y - this.pos.y;
      this.dir.normalize();
    }
  
    rotate(offset) {
      const heading = this.angle + offset;
      this.dir.set(Math.cos(heading), Math.sin(heading));
    }

    // Distance le long du rayon unitaire, sans créer de vecteur d'intersection.
    distanceTo({ a, b }) {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const x = a.x - this.pos.x;
      const y = a.y - this.pos.y;
      const cross = this.dir.x * dy - this.dir.y * dx;
      if (cross === 0) return Infinity;
      const alongSegment = (x * this.dir.y - y * this.dir.x) / cross;
      const alongRay = (x * dy - y * dx) / cross;
      return alongSegment >= 0 && alongSegment <= 1 && alongRay >= 0 ? alongRay : Infinity;
    }
  
    // On dessine le rayon
    show() {
      stroke(0, 255, 0, 100);
      push();
      strokeWeight(3);
      translate(this.pos.x, this.pos.y);
      line(0, 0, this.dir.x * SIGHT, this.dir.y * SIGHT);
      pop();
    }
  
    // On regarde si le rayon intersecte un mur
    // si oui on renvoie le point d'intersection
    cast(wall) {
      const x1 = wall.a.x;
      const y1 = wall.a.y;
      const x2 = wall.b.x;
      const y2 = wall.b.y;
  
      const x3 = this.pos.x;
      const y3 = this.pos.y;
      const x4 = this.pos.x + this.dir.x;
      const y4 = this.pos.y + this.dir.y;
  
      const den = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
      if (den == 0) {
        return;
      }
  
      const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / den;
      const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / den;
      if (t > 0 && t < 1 && u > 0) {
        const pt = createVector();
        pt.x = x1 + t * (x2 - x1);
        pt.y = y1 + t * (y2 - y1);
        return pt;
      } else {
        return;
      }
    }
  }
