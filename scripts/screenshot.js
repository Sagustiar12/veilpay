const { chromium } = require("playwright-core");
const http = require("http");
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..", "web");
const mime = { ".html": "text/html", ".js": "text/javascript", ".wasm": "application/wasm", ".zkey": "application/octet-stream" };
const server = http.createServer((req, res) => {
  const p = path.join(root, req.url === "/" ? "index.html" : req.url.split("?")[0]);
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); return res.end("nf"); }
    res.writeHead(200, { "Content-Type": mime[path.extname(p)] || "application/octet-stream" });
    res.end(data);
  });
});
(async () => {
  await new Promise((r) => server.listen(0, r));
  const port = server.address().port;
  const browser = await chromium.launch({ executablePath: require("os").homedir() + "/.cache/ms-playwright/chromium_headless_shell-1255/chrome-linux/headless_shell" }).catch(async () => {
    const { execSync } = require("child_process");
    const exe = execSync("find ~/.cache/ms-playwright/chromium-1255 -name chrome -type f | head -1").toString().trim();
    return chromium.launch({ executablePath: exe });
  });
  const page = await browser.newPage({ viewport: { width: 1100, height: 1400 } });
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(__dirname, "..", "screenshot-demo.png") });
  console.log("screenshot saved");
  await browser.close();
  server.close();
})();
