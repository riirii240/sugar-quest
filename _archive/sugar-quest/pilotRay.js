/**
 * Un capteur : un rayon lancé depuis la voiture, qui mesure la distance au premier mur ou obstacle.
 *
 * TP d'origine : 9 (Ray.distanceTo). La mesure renvoyée est normalisée : 0 = contact, 1 = rien à portée.
 */
class PilotRay {
  // Le cône est épaissi de la demi-largeur de la voiture : un rayon voisin ne passe pas juste à côté.
  static bodyMargin = 8;

  constructor() {
    this.directionX = 0;
    this.directionY = 0;
    this.distance = 0;
  }

  cast(origin, directionX, directionY, walls, range, obstacles) {
    this.directionX = directionX;
    this.directionY = directionY;
    let nearest = range;
    for (const wall of walls) {
      nearest = this.hitSegment(origin, wall, nearest);
    }
    for (const obstacle of obstacles) {
      nearest = this.hitCircle(origin, obstacle, nearest);
    }
    this.distance = nearest;
    return nearest / range;
  }

  /**
   * Intersection rayon-segment. On cherche t (le long du rayon) et u (le long du mur) tels que
   * origine + t * direction = wall.a + u * (wall.b - wall.a), avec t >= 0 et 0 <= u <= 1.
   */
  hitSegment(origin, wall, nearest) {
    const determinant = this.directionX * wall.dy - this.directionY * wall.dx;
    const isParallel = Math.abs(determinant) < 1e-8;
    if (isParallel) {
      return nearest;
    }
    const offsetX = wall.a.x - origin.x;
    const offsetY = wall.a.y - origin.y;
    const alongRay = (offsetX * wall.dy - offsetY * wall.dx) / determinant;
    if (alongRay < 0 || alongRay >= nearest) {
      return nearest;
    }
    const alongWall = (offsetX * this.directionY - offsetY * this.directionX) / determinant;
    const touchesWall = alongWall >= 0 && alongWall <= 1;
    return touchesWall ? alongRay : nearest;
  }

  // Intersection rayon-cercle : on projette le centre sur le rayon (produit scalaire du TP 5-1).
  hitCircle(origin, obstacle, nearest) {
    const radius = obstacle.r + PilotRay.bodyMargin;
    const offsetX = obstacle.pos.x - origin.x;
    const offsetY = obstacle.pos.y - origin.y;
    const alongRay = offsetX * this.directionX + offsetY * this.directionY;
    const gapSquared = offsetX ** 2 + offsetY ** 2 - alongRay ** 2;
    const halfChordSquared = radius ** 2 - gapSquared;
    if (alongRay <= 0 || halfChordSquared < 0) {
      return nearest;
    }
    const entry = Math.max(0, alongRay - Math.sqrt(halfChordSquared));
    return Math.min(nearest, entry);
  }
}
