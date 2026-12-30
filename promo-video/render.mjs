// Renders the promo with the installed Chrome (no ffmpeg needed).
//   node promo-video/render.mjs                         → both MP4s
//   node promo-video/render.mjs vertical                → one of them
//   node promo-video/render.mjs vertical 1.5,4 <dir>    → still frames at those seconds
//   add --nofee to any of these                         → the version that never mentions fees
//   add --friends to any of these                       → the two-friends story
//   add --friends --voice                              → the same story with spoken Bangla (voices/friends.wav)
//   add --rickshaw to any of these                      → the promo again, painted as rickshaw art
//   add --game to any of these                          → "the house-hunting game", a new script in pixel art
//   add --eid to any of these                           → the Eid film, in cut paper
//   add --modern to any of these                        → the modern Eid film
//   add --city to any of these                          → the modern everyday promo (no Eid)
//   add --ad to any of these                            → the Facebook ad (sizes: vertical, feed)
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const [size, stills, outDir = root] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const variant = ["nofee", "voice"].find((v) => process.argv.includes(`--${v}`));
const film = ["friends", "rickshaw", "game", "eid", "modern", "city", "ad"].find((f) => process.argv.includes(`--${f}`));
const chrome = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find((p) => p && existsSync(p));
if (!chrome) throw new Error("Chrome not found; set CHROME_PATH");
const types = { ".html": "text/html", ".js": "text/javascript", ".woff2": "font/woff2", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml" };
let finish;

const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  if (req.method === "POST") {
    const parts = []; for await (const c of req) parts.push(c); const body = Buffer.concat(parts);
    if (url.pathname === "/log") console.log(body.toString());
    if (url.pathname === "/save") { await mkdir(outDir, { recursive: true }); const f = join(outDir, basename(url.searchParams.get("name"))); await writeFile(f, body); console.log("saved", f, (body.length / 1e6).toFixed(1) + " MB"); }
    res.end(); if (url.pathname === "/done") finish(body.toString()); return;
  }
  const file = join(root, normalize(url.pathname === "/" ? "/index.html" : url.pathname));
  try { const data = await readFile(file); res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" }); res.end(data); } catch { res.writeHead(404).end(); }
}).listen(0, "127.0.0.1");
await new Promise((r) => server.once("listening", r));

let failed = false;
for (const s of size ? [size] : film === "ad" ? ["vertical", "feed"] : ["vertical", "landscape"]) {
  const profile = mkdtempSync(join(tmpdir(), "promo-"));
  const done = new Promise((r) => (finish = r));
  const p = spawn(chrome, ["--headless=new", "--no-first-run", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", `--user-data-dir=${profile}`, `http://127.0.0.1:${server.address().port}/?size=${s}${stills ? `&stills=${stills}` : ""}${variant ? `&variant=${variant}` : ""}${film ? `&film=${film}` : ""}`], { stdio: "ignore" });
  const exited = new Promise((r) => p.once("exit", r));
  if ((await Promise.race([done, exited.then(() => "error")])) === "error") failed = true;
  p.kill(); await exited;
  try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch {}
}
server.close();
process.exit(failed ? 1 : 0);
