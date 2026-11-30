/**
 * Calcule la distance entre un point p et un segment [a, b].
 * Utilise la projection vectorielle pour trouver le point le plus proche sur le segment.
 */
function distPointToSegment(p, a, b) {
  const x = p.x - a.x;
  const y = p.y - a.y;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  if (lengthSquared === 0) return Math.hypot(x, y);
  const t = Math.max(0, Math.min(1, (x * dx + y * dy) / lengthSquared));
  return Math.hypot(x - t * dx, y - t * dy);
}

/**
 * Vrai si le segment [a, b] traverse le segment [c, d].
 * Les côtés sont comparés de façon semi-ouverte : un passage exactement sur la ligne est compté une seule fois.
 */
function segmentsIntersect(a, b, c, d) {
  const side = (o, p, q) => (p.x - o.x) * (q.y - o.y) - (p.y - o.y) * (q.x - o.x) >= 0;
  return side(c, d, a) !== side(c, d, b) && side(a, b, c) !== side(a, b, d);
}

/** Formate des secondes en m:ss.mmm (ou « — » si la valeur est absente). */
function formatTime(seconds) {
  if (seconds === null || seconds === undefined) return "—";
  const total = Math.max(0, seconds);
  const minutes = Math.floor(total / 60);
  return minutes + ":" + (total - minutes * 60).toFixed(3).padStart(6, "0");
}

/** Retarde fn tant que les appels continuent (pour ne régénérer le circuit qu'à la fin du glissement d'un curseur). */
function debounce(fn, delayMs) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delayMs);
  };
}
