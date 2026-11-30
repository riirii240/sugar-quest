class PlayerCar extends ArcadeCar {
  constructor(track, slot = { position: track.start, heading: track.startHeading }) {
    super(track, slot.position, "#ff3945");
    this.heading = slot.heading;
  }
}
