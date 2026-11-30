// La cible de la tête. À la souris elle rejoint le curseur, au clavier elle avance devant la tête.
class CursorTarget extends Vehicle {
  static keyboardLead = 150;

  constructor(x, y) {
    super(x, y, 40, 12);
    this.r = 8;
    this.rayonZoneDeFreinage = 60;
    this.mouse = createVector(x, y);
    this.controls = { left: false, right: false, up: false, down: false };
  }

  // Appelés par sketch.js.
  aimAt(x, y) {
    this.mouse.set(constrain(x, 0, width), constrain(y, 0, height));
  }

  press(name, isDown) {
    if (name in this.controls) this.controls[name] = isDown;
  }

  releaseAll() {
    for (const name of Object.keys(this.controls)) this.controls[name] = false;
  }

  // Direction demandée par les touches : vecteur nul si aucune.
  get direction() {
    const { left, right, up, down } = this.controls;
    return createVector(Number(right) - Number(left), Number(down) - Number(up));
  }

  applyBehaviors(world) {
    if (world.settings.controls === "mouse") {
      this.applyForce(this.arrive(this.mouse));
      return;
    }
    const direction = this.direction;
    if (direction.magSq() === 0) this.applyForce(this.brake());
    else this.applyForce(this.arrive(direction.setMag(CursorTarget.keyboardLead).add(world.snake.head.pos)));
  }

  show() {
    push();
    noFill();
    stroke(255, 230);
    strokeWeight(3);
    circle(this.pos.x, this.pos.y, this.r * 2);
    noStroke();
    fill(255, 230);
    circle(this.pos.x, this.pos.y, 5);
    pop();
  }
}
