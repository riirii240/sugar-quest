class PlayerCar extends Car {
  constructor(track, start) {
    super(track, ARCADE.drsSpeed, null, { legacyTraining: false, start });
  }

  applyBehaviors(track, controls) {
    this.applyArcadeControls(track, controls);
  }

  // Traces de pneus sur l'asphalte : freinage appuyé ou fort dérapage. Les roues arrière tracent un trait par pas.
  leaveSkidMarks(track) {
    const dirX = Math.cos(this.heading);
    const dirY = Math.sin(this.heading);
    const sideSlip = Math.abs(this.vel.x * -dirY + this.vel.y * dirX);
    const skidding = this.vel.mag() > 2.5 && (this.brake > 0.55 || sideSlip > 0.9) &&
      track.surfaceAt(this.pos) === "asphalt";
    if (!skidding) {
      this.skidActive = false;
      return;
    }
    const leftX = this.pos.x - dirX * 7 - dirY * 5;
    const leftY = this.pos.y - dirY * 7 + dirX * 5;
    const rightX = this.pos.x - dirX * 7 + dirY * 5;
    const rightY = this.pos.y - dirY * 7 - dirX * 5;
    if (this.skidActive) {
      track.addSkid(this.skidLeftX, this.skidLeftY, leftX, leftY);
      track.addSkid(this.skidRightX, this.skidRightY, rightX, rightY);
    }
    this.skidActive = true;
    this.skidLeftX = leftX;
    this.skidLeftY = leftY;
    this.skidRightX = rightX;
    this.skidRightY = rightY;
  }

  show() {
    this.drawFormula("#ff4355");

    if (Vehicle.debug) {
      push();
      stroke("#ff6176");
      line(this.pos.x, this.pos.y, this.pos.x + this.vel.x * 8, this.pos.y + this.vel.y * 8);
      pop();
    }
  }
}
