/**
 * Une voiture pilotée par un réseau de neurones.
 *
 * TP d'origine : 9 et 9b (capteurs et réseau), 5-1 (projection sur le chemin), 1-Seek (force de pilotage).
 * À chaque pas : capteurs -> réseau -> vitesse désirée -> force -> progression sur le chemin.
 */
class NeuralCar extends RaceCar {
  static turnRate = 4.7;

  // La voiture meurt si elle ne gagne pas au moins un point du chemin en deux secondes.
  static stallSeconds = 2;

  // Poids de la fitness. La distance reste le terme principal.
  static lapBonus = 60;
  static speedBonus = 0.05;

  constructor(path, brain, color) {
    super(path, color);
    this.brain = brain;
    const rayCount = brain.shape[0] - 1;
    this.rays = Array.from({ length: rayCount }, () => new PilotRay());
    this.inputs = new Float32Array(rayCount + 1);
    this.nearbyWalls = [];
  }

  // Remise au départ. « offset » décale la voiture sur la grille d'une course.
  place(path, offset = 0) {
    super.place(path, offset);
    this.bestProgress = offset;
    this.stallTime = 0;
    this.age = 0;
    this.dead = false;
    this.finished = false;
    this.crashed = false;
    this.lapTime = null;
  }

  // 1. Capteurs : des rayons en éventail sur 180°, plus la vitesse. Tout est compris entre 0 et 1.
  sense(path, range) {
    const walls = path.walls.near(this.pos, range, this.nearbyWalls);
    const lastRay = this.rays.length - 1;
    for (let i = 0; i <= lastRay; i++) {
      const angle = this.heading + (i / lastRay - 0.5) * PI;
      this.inputs[i] = this.rays[i].cast(this.pos, cos(angle), sin(angle), walls, range, path.obstacles);
    }
    this.inputs[lastRay + 1] = min(1, this.vel.mag() / this.maxSpeed);
  }

  // 2. Réseau : la première sortie (tanh) braque à gauche ou à droite, la seconde règle l'accélération.
  think() {
    const [steering, throttle] = this.brain.predict(this.inputs);
    this.heading += steering * NeuralCar.turnRate * Tuning.dt;
    const speed = this.maxSpeed * (throttle + 1) / 2;
    const desired = this.aim.set(cos(this.heading), sin(this.heading)).mult(speed);
    this.applyForce(this.steer(desired));
  }

  // 3. Un pas complet. « fatal » : en entraînement, une collision ou un blocage arrête l'essai.
  step(path, range, { fatal, laps }) {
    if (this.dead || this.finished) {
      return;
    }
    this.rememberMotion();
    this.sense(path, range);
    this.think();
    this.update();
    this.measureProgress(path);
    this.checkCollisions(path, fatal);
    this.checkProgress(fatal);
    this.age += Tuning.dt;
    if (!this.dead && this.progress >= CaramelPath.count) {
      this.lapTime ??= this.age;
    }
    if (!this.dead && this.progress >= laps * CaramelPath.count) {
      this.bestProgress = this.progress;
      this.finished = true;
    }
  }

  checkCollisions(path, fatal) {
    const hitsWall = path.walls.enforce(this, this.projection);
    const hitsObstacle = path.obstacles.some(obstacle => this.overlaps(obstacle));
    if (hitsWall || hitsObstacle) {
      this.crashed = true;
      this.dead = fatal;
    }
  }

  checkProgress(fatal) {
    if (this.progress >= this.bestProgress + 1) {
      this.bestProgress = this.progress;
      this.stallTime = 0;
    } else {
      this.stallTime += Tuning.dt;
    }
    if (fatal && this.stallTime > NeuralCar.stallSeconds) {
      this.dead = true;
    }
  }

  /**
   * Fitness = distance projetée sur le chemin + bonus par tour + petit bonus de vitesse.
   * La vitesse est mesurée sur la distance utile : tourner sur place ne rapporte rien.
   */
  get fitness() {
    const distance = max(0, this.bestProgress);
    const laps = floor(distance / CaramelPath.count);
    const averageSpeed = this.age > 0 ? distance * this.unitsPerPoint / this.age : 0;
    const speedRatio = min(1, averageSpeed / this.maxSpeed);
    return distance + laps * NeuralCar.lapBonus + distance * speedRatio * NeuralCar.speedBonus;
  }

  // Affiché avec le debug (touche ² ou F3).
  showSensors() {
    push();
    stroke("#8052ae85");
    strokeWeight(1);
    for (const ray of this.rays) {
      const endX = this.pos.x + ray.directionX * ray.distance;
      const endY = this.pos.y + ray.directionY * ray.distance;
      line(this.pos.x, this.pos.y, endX, endY);
    }
    pop();
  }
}
