// Voiture du joueur : les flèches donnent les mêmes commandes que le réseau, donc la même force.
class PlayerCar extends Car {
  static coasting = 0.98;

  constructor(track, slot) {
    super(track, slot, "#ff5d8f");
    this.controls = { left: false, right: false, up: false, down: false };
  }

  // Appelé par sketch.js à chaque touche.
  press(name, isDown) {
    if (name in this.controls) this.controls[name] = isDown;
  }

  applyBehaviors(world) {
    this.debugForces.length = 0; // à ×50, on ne dessine que les forces du dernier pas
    const { left, right, up, down } = this.controls;
    const steering = Number(right) - Number(left);
    // Sans pédale, la voiture ralentit doucement.
    let throttle = 2 * PlayerCar.coasting * this.vel.mag() / this.maxSpeed - 1;
    if (up) throttle = 1;
    if (down) throttle = -1;
    this.applyWeighted(this.drive(steering, throttle), 1, "#ff7b00");
    this.applyContacts(world);
  }
}
