class CloudAlly extends Monster {
  constructor(x, y, role) {
    super(x, y);
    this.role = role;
    this.paint = "#91dce9";
  }

  show() {
    if (this.role === "driver" && !this.selected) {
      RaceCar.prototype.show.call(this);
      return;
    }
    super.show();
  }
}
