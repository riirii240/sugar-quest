const SugarStyle = {
  ink: "#553353",
  cream: "#fff6ed",
  light: .24,
  lineRatio: .025,
  baseRadius: 33,
  size: { candy: .40, enemy: .90, boss: 3, house: 4 },
  themes: {
    hills: ["#aadce8","#b6d99f","#e5a9c7","#ecc9a8","#f7e6cf","#ec92b7","#82ad92"],
    race: ["#bddcb3","#f0a0bc","#8ad6e8","#eac3d4","#fff2e5","#a35a8b","#81aa92"],
    city: ["#f6d792","#e8758e","#f2ab71","#9dd4ac","#fff4d7","#875477","#ba7bb6"],
    clouds: ["#3c456c","#62618e","#a998c9","#e1cfe9","#fff0ee","#e9bc89","#967fb1"],
    claw: ["#afe2ee","#e87db4","#d9b8e5","#fff4ff","#f3d5c3","#b64f96","#7778a4"]
  },
  outline(pg, tint, size) {
    pg.stroke(pg.lerpColor(pg.color(tint),pg.color(this.ink),.68));
    pg.strokeWeight(size * this.lineRatio);
  },
  gloss(pg,x,y,w,h) {
    pg.push();
    pg.noFill(); pg.stroke(255,252,247,185);
    pg.strokeWeight(max(1,w * .10)); pg.strokeCap(ROUND);
    pg.arc(x,y,w,h,PI * 1.07,PI * 1.56);
    pg.pop();
  },
  shadow(x,y,diameter) {
    if (!this.shadowSprite) {
      const pg = this.shadowSprite = createGraphics(64,32);
      pg.pixelDensity(1);
      const ctx = pg.drawingContext;
      ctx.save(); ctx.translate(32,16); ctx.scale(1,.45);
      const gradient = ctx.createRadialGradient(0,0,1,0,0,32);
      gradient.addColorStop(0,"#4d345344"); gradient.addColorStop(.6,"#4d345322");
      gradient.addColorStop(1,"#4d345300");
      ctx.fillStyle = gradient; ctx.fillRect(-32,-32,64,64); ctx.restore();
    }
    image(this.shadowSprite,x - diameter * .43,y + diameter * .24,diameter,diameter * .5);
  }
};
