class Meringue extends Vehicle {
  static colors = ["#f68baf", "#a8a0ed", "#95dcde", "#fdad7c"];

  constructor(pos, strategy) {
    super(pos.x, pos.y);
    this.r = this.baseRadius = 12;
    this.strategy = strategy;
    this.home = pos.copy();
    this.repath = 0;
  }

  chase(game) {
    this.clearSteeringDebug();
    const frightened = game.elapsed < game.superUntil;
    Tuning.set(this,"hunter",game,min(1,game.tuning?.enemySpeed ?? 1));
    const maze = game.maze;
    if (!this.route.length || (game.elapsed >= this.repath && (this.route.length === 1 || this.pos.dist(this.route[0]) < 16))) {
      const projected = this.predictPosition(game.player,.2);
      if (Vehicle.debug && this.strategy === 1) this.markPrediction(projected, "#b55a8b");
      const projectedCell = maze.cell(projected);
      let goal = maze.cell(game.player.pos);
      if (this.strategy === 2) goal = maze.cell(floor(game.elapsed / 4800) % 2 ? this.home : game.exit);
      if (this.strategy === 1 && maze.open(projectedCell.x, projectedCell.y)) goal = projectedCell;
      if (this.strategy === 3) {
        const playerRoute = maze.route(goal, maze.cell(game.exit));
        goal = playerRoute[min(5, playerRoute.length - 1)];
      }
      if (frightened) {
        const away = this.evade(game.player, 10);
        const myCell = maze.cell(this.pos);
        const options = [[1,0], [-1,0], [0,1], [0,-1]]
          .map(([x,y]) => ({ x: myCell.x + x, y: myCell.y + y }))
          .filter(cell => maze.open(cell.x, cell.y));
        options.sort((a,b) => (b.x - a.x) * away.x + (b.y - a.y) * away.y);
        goal = options[0] ?? myCell;
      }
      this.route = maze.route(maze.cell(this.pos), goal).map(cell => maze.center(cell));
      if (this.route.length > 1 && this.pos.dist(this.route[0]) < 18) this.route.shift();
      this.repath = game.elapsed + 480 + this.strategy * 43;
    }
    if (this.route.length > 1 && this.pos.dist(this.route[0]) < 12) this.route.shift();
    if (this.route.length) this.applyForce(this.arrive(this.route[0]));
    this.slowRadius = max(25,this.maxSpeed * .10);
    this.update();
  }

  move(game) {
    this.clearSteeringDebug();
    Tuning.set(this,"hunter",game);
    this.applyForce(this.pos.dist(game.player.pos) < 250 ? this.pursue(game.player, 11) : this.wander(.43));
    this.update();
    this.edges();
  }

  show(frightened) {
    push();
    translate(this.pos.x, this.pos.y);
    const tint = frightened === true ? "#7ebbbc" : Meringue.colors[this.strategy];
    stroke(SugarStyle.ink);
    strokeWeight(25 * SugarStyle.lineRatio);
    fill(tint);
    ellipse(0, 0, 25, 24);
    for (const x of [-7, 0, 7]) ellipse(x, 8, 10, 9);
    noStroke();
    fill(SugarStyle.cream);
    ellipse(-5, -2, 7, 9);
    ellipse(5, -2, 7, 9);
    fill("#593645");
    circle(-4, -1, 3);
    circle(6, -1, 3);
    pop();
    this.showDebug();
  }
}
