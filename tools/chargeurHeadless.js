/**
 * Charge les vrais fichiers du jeu dans Node, sans navigateur ni dessin.
 * Le vrai p5.min.js est utilisé : mêmes vecteurs et même générateur aléatoire que dans la page.
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "..");
const sources = [
  "config/tuning.js",
  "vehicle.js",
  "raceCar.js",
  "pilotRay.js",
  "pilotBrain.js",
  "neuralCar.js",
  "roadWalls.js",
  "pilotCone.js",
  "caramelPath.js",
  "pilotEvolution.js"
];
const p5Names = [
  "random", "randomSeed", "randomGaussian", "createVector", "curvePoint", "constrain", "floor", "sqrt",
  "abs", "min", "max", "sin", "cos", "atan2", "lerp", "map"
];
const globalNames = [...p5Names, "p5", "PI", "width", "height", "arenaWidth", "arenaHeight", "Math"];
const exportedNames = ["Tuning", "PilotBrain", "NeuralCar", "CaramelPath", "PilotEvolution", "PilotRay"];

// Un faux DOM : toute propriété lue ou appelée renvoie un objet inerte.
function createFakeDocument() {
  const inert = new Proxy(function () {}, {
    get: (_, key) => key === Symbol.toPrimitive ? () => "" : key === "length" ? 0 : inert,
    set: () => true,
    apply: () => inert,
    construct: () => inert
  });
  return inert;
}

function createSandbox() {
  const ignore = () => {};
  const sandbox = { console, performance, width: 1440, height: 900, addEventListener: ignore };
  sandbox.document = createFakeDocument();
  sandbox.navigator = { userAgent: "node", language: "fr", languages: ["fr"] };
  Object.assign(sandbox, { setTimeout, clearTimeout, Promise, requestAnimationFrame: ignore });
  sandbox.location = { search: "", href: "http://localhost/", pathname: "/", protocol: "http:" };
  sandbox.screen = { width: 1440, height: 900 };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  return vm.createContext(sandbox);
}

// Les fonctions p5 utilisées par la simulation sont exposées comme en mode global.
function exposeP5(sandbox) {
  const instance = Object.create(sandbox.p5.prototype);
  instance._setProperty = () => {};
  instance._renderer = { _curveTightness: 0 };
  instance._angleMode = "radians";
  for (const name of p5Names) {
    if (typeof instance[name] === "function") {
      sandbox[name] = instance[name].bind(instance);
    }
  }
  sandbox.PI = Math.PI;
  sandbox.arenaWidth = () => sandbox.width;
  sandbox.arenaHeight = () => sandbox.height;
}

// Les classes sont réunies dans une seule fonction : dans un contexte « vm », les variables locales sont
// beaucoup plus rapides que les variables globales.
function loadGame() {
  const sandbox = createSandbox();
  const read = file => fs.readFileSync(path.join(root, file), "utf8");
  vm.runInContext(read("libraries/p5.min.js"), sandbox, { filename: "p5.min.js" });
  exposeP5(sandbox);
  const locals = "const { " + globalNames.join(", ") + " } = globalThis;";
  const exported = "return { " + exportedNames.join(", ") + " };";
  const program = ["(() => {", locals, ...sources.map(read), exported, "})()"].join(String.fromCharCode(10));
  return vm.runInContext(program, sandbox, { filename: "sugar-quest.js" });
}

module.exports = { loadGame, root };
