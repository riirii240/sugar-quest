/**
 * Outil de test, non chargé par le jeu : sert le dépôt et pilote Chrome sans fenêtre (protocole DevTools).
 * Aucune dépendance : Node 22 ou plus récent suffit.
 */
const fs = require("fs");
const http = require("http");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");

const ROOT = path.join(__dirname, "..", "..");
const TYPES = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".ttf": "font/ttf", ".json": "application/json"
};
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";

function serve() {
  const server = http.createServer((request, response) => {
    let file = path.join(ROOT, decodeURIComponent(request.url.split("?")[0]));
    if (file.endsWith(path.sep)) file += "index.html";
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      response.writeHead(404);
      response.end();
      return;
    }
    response.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
    fs.createReadStream(file).pipe(response);
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

function waitForDebugPort(browser) {
  return new Promise((resolve, reject) => {
    let log = "";
    browser.stderr.on("data", (data) => {
      log += data;
      const match = log.match(/ws:\/\/127\.0\.0\.1:(\d+)/);
      if (match) resolve(Number(match[1]));
    });
    browser.on("exit", () => reject(new Error("Chrome ne démarre pas : " + log)));
  });
}

// Ouvre une page du dépôt et retourne de quoi l'interroger.
async function openPage(pagePath, { width = 1440, height = 900 } = {}) {
  const server = await serve();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "test-jeux-"));
  const browser = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`,
    `--window-size=${width},${height}`, "--no-first-run", "--mute-audio", "about:blank"]);
  const port = await waitForDebugPort(browser);
  const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const socket = new WebSocket(targets.find((target) => target.type === "page").webSocketDebuggerUrl);
  await new Promise((resolve) => { socket.onopen = resolve; });

  let nextId = 0;
  const pending = new Map();
  const errors = [];
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) {
      pending.get(message.id)(message);
      pending.delete(message.id);
    } else if (message.method === "Runtime.exceptionThrown") {
      const { exception, text } = message.params.exceptionDetails;
      errors.push(exception?.description || text);
    } else if (message.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(message.params.type)) {
      errors.push(message.params.args.map((arg) => arg.value || arg.description).join(" "));
    } else if (message.method === "Log.entryAdded" && message.params.entry.level === "error") {
      errors.push(message.params.entry.text + " " + (message.params.entry.url || ""));
    }
  };
  const send = (method, params = {}) => new Promise((resolve) => {
    const id = ++nextId;
    pending.set(id, resolve);
    socket.send(JSON.stringify({ id, method, params }));
  });

  const page = {
    errors,
    send,
    async evaluate(expression) {
      const { result } = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (result.exceptionDetails) {
        throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
      }
      return result.result.value;
    },
    async screenshot(file) {
      const { result } = await send("Page.captureScreenshot", { format: "png" });
      fs.writeFileSync(file, Buffer.from(result.data, "base64"));
    },
    async close() {
      socket.close();
      const exited = new Promise((resolve) => browser.once("exit", resolve));
      browser.kill();
      await exited;
      server.close();
      server.closeAllConnections();
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
    }
  };
  await send("Runtime.enable");
  await send("Log.enable");
  await send("Page.enable");
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/${pagePath}` });
  await new Promise((resolve) => setTimeout(resolve, 2500));
  return page;
}

module.exports = { openPage };
