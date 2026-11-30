// Caméra : suit le joueur de près, ou montre le circuit entier (touche C).
// Les transitions sont adoucies : centre et zoom glissent vers leur cible à chaque image.
class Camera {
  constructor() {
    this.follow = true;
    this.center = createVector(WORLD.width / 2, WORLD.height / 2);
    this.goal = createVector(WORLD.width / 2, WORLD.height / 2); // centre visé (réutilisé à chaque image)
    this.zoom = 1;
  }


  toggle() {
    this.follow = !this.follow;
  }

  // target : le Vehicle à suivre (sa position interpolée), ou null (entraînement : toujours le circuit entier).
  // Le glissement dépend du temps écoulé, pas du nombre d'images : même ressenti à 30, 60 ou 144 Hz.
  update(track, target) {
    const fit = Math.min(width / track.width, height / track.height);
    let goalZoom = fit;
    this.goal.set(track.width / 2, track.height / 2);
    if (target && this.follow) {
      // Plus la voiture va vite, plus la caméra recule pour voir loin devant.
      const speedShare = constrain(target.vel.mag() / ARCADE.drsSpeed, 0, 1);
      goalZoom = fit * CAMERA.zoom * (1 - CAMERA.speedZoomOut * speedShare);
      this.goal.set(target.renderX + target.vel.x * CAMERA.lookAhead, target.renderY + target.vel.y * CAMERA.lookAhead);
    }
    const blend = 1 - Math.exp(-CAMERA.responsiveness * Math.min(deltaTime, SIM.maxFrameMs) / 1000);
    this.center.lerp(this.goal, blend);
    this.zoom = lerp(this.zoom, goalZoom, blend);
  }

  // À appeler entre push() et pop() : le dessin se fait ensuite en coordonnées du monde.
  apply() {
    translate(width / 2, height / 2);
    scale(this.zoom);
    translate(-this.center.x, -this.center.y);
  }
}
