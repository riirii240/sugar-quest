// Rayon de capteur. Aucune allocation pendant le tir : la direction et le point d'impact sont réutilisés.
class Ray {
    constructor(pos, angle) {
        this.pos = pos || createVector(0, 0);
        this.dir = p5.Vector.fromAngle(angle || 0);
        this.endPoint = createVector(0, 0); // point d'impact réutilisé
        this.end = null;                    // = endPoint s'il y a un impact, sinon null
    }

    setPos(x, y) {
        this.pos.x = x;
        this.pos.y = y;
    }

    setDir(angle) {
        this.dir.x = Math.cos(angle);
        this.dir.y = Math.sin(angle);
    }

    // Distance jusqu'au mur touché, ou -1 si le rayon le manque.
    distanceTo(wall) {
        const x1 = wall.a.x;
        const y1 = wall.a.y;
        const x2 = wall.b.x;
        const y2 = wall.b.y;

        const x3 = this.pos.x;
        const y3 = this.pos.y;
        const x4 = x3 + this.dir.x;
        const y4 = y3 + this.dir.y;

        const den = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
        if (den === 0) return -1;

        const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / den;
        const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / den;
        // La direction est unitaire : u est directement la distance le long du rayon.
        return t > 0 && t < 1 && u > 0 ? u : -1;
    }

    // Enregistre le point d'impact à la distance donnée (ou aucun impact si distance < 0).
    setHit(distance) {
        if (distance < 0) {
            this.end = null;
            return;
        }
        this.endPoint.set(this.pos.x + this.dir.x * distance, this.pos.y + this.dir.y * distance);
        this.end = this.endPoint;
    }
}
