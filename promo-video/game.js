// "বাসা খোঁজার গেম": a BachelorNest promo played as a retro pixel game. Pictures are painted on a tiny
// canvas (one art pixel = 8 screen pixels) and blown up; every frame is a pure function of time.
export const BEAT = 0.5, BAR = 2;
export const AT = { title: 0, level: 4, over: 12, power: 16, collect: 20, win: 28, end: 32 };
export const HITS = [1.9, 4.3, 6.6]; // seconds into the level at which each excuse lands
export const DURATION = 38.6;

const K = { ink: "#14102b", white: "#fff7e8", red: "#ff3b5c", dred: "#a8173f", orange: "#ff9a3d", yellow: "#ffd93d", green: "#3ddc84", dgreen: "#12805c", teal: "#2ec4d6", blue: "#2f6bff", navy: "#1d1f5e", purple: "#6a35c9", pink: "#ff6bcb", skin: "#d98f5c", brown: "#7a4326", grey: "#8b8fb5", sand: "#f2c078" };
const U = 8;
let g, W, H, P, o, w, h; // screen context and size, portrait?, then the tiny canvas

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, seg = (t, a, d) => clamp((t - a) / d);
const rnd = (n) => { const x = Math.sin(n * 91.7 + 4.3) * 43758.5453; return x - Math.floor(x); };
const blink = (t, f = 2) => Math.floor(t * f) % 2 === 0;
const r = (x, y, a, b, c) => { o.fillStyle = c; o.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b)); };

// ---------- sprites ----------
const PAL = { H: "#2a1a3e", S: K.skin, K: K.ink, M: "#a3293d", O: K.orange, G: K.dgreen, g: K.green, B: K.blue, W: K.white, C: "#ffffff", Y: K.yellow, R: K.red, D: K.dred, T: K.teal, N: K.navy, P: K.pink, V: K.purple, Z: K.brown, A: K.grey, F: "#c98a1e" };
const TOP = ["....HHHHHH......", "...HHHHHHHH.....", "...HHHHHHHHH....", "...HHSSSSSS.....", "...HSSSKSSK.....", "...SSSSKSSK.....", "....SSSSSSS.....", "....SSSSMM......", "WP...SSSS.......", "WPGGOOOOOO......", "WPGGOOOOOOO.....", "WPGGOOOOOOSO....", "WPGGOOOOOOSS....", "WPGGOOOOOOO.....", "WPGGOOOOOO......", "..GGOOOOOO......", "....BBBBBB......", "....BBBBBB......"];
const UP = TOP.map((s, i) => (i === 8 ? "WP...SSSS..S...." : i === 7 ? "....SSSSMM.SS..." : i === 9 ? "WPGGOOOOOOO....." : i === 11 || i === 12 ? "WPGGOOOOOO......" : s));
const SAD = TOP.map((s, i) => (i === 4 ? "...HSSSSSSS....." : i === 6 ? "....SSSSSSST...." : s));
const LORD = ["....WWWWWW......", "...WWWWWWWW.....", "...ASSSSSSA.....", "...SSSSSSSS.....", "...SKSSSKSS.....", "...SKSSSKSS.....", "...SSSSSSSS.....", "...SWWWWWWS.....", "....SSMMSS......", ".....SSSS.......", "...CCCCCCCC.....", "..CCCCYCCCCC....", "..CCCCYCCCCC....", "..SCCCYCCCCS....", "..SCCCCCCCCS....", "...CCCCCCCC.....", "...CCCCCCCC.....", "...CCCCCCCC.....", "...CCCCCCCC.....", "....AA..AA......", "....AA..AA......", "....ZZZ.ZZZ....."];
const ART = {
  stand: [...TOP, "....BB..BB......", "....BB..BB......", "....BB..BB......", "....KKK.KKK....."],
  run0: [...TOP, "...BBB..BBB.....", "..BBB.....BB....", "..BB......BBB...", "..K.......KK...."], run1: [...TOP, "....BBBBB.......", ".....BBBB.......", ".....BB.BB......", ".....KKK........"],
  jump: [...UP, "....BB...BBB....", "...BB....BB.....", "...KK....KK.....", "................"], cheer: [...UP, "....BB..BB......", "....BB..BB......", "....BB..BB......", "....KKK.KKK....."],
  sad: [...SAD, "....BBBBBBBB....", "....BBBBBBBB....", "..........BB....", "..........KKK..."],
  lord: LORD, wave: LORD.map((s, i) => (i === 7 ? "...SWWWWWWS.S..." : i === 8 ? "....SMMMMS.SS..." : i === 9 ? ".....SSSS..CC..." : i === 10 ? "...CCCCCCCCCC..." : i === 13 || i === 14 ? "..SCCCYCCCC....." : s)),
  heart: [".RR.RR.", "RWRRRRR", "RRRRRRR", ".RRRRR.", "..RRR..", "...R..."], empty: [".NN.NN.", "NNNNNNN", "NNNNNNN", ".NNNNN.", "..NNN..", "...N..."],
  no: ["RRRRRRRRRR", "RWWRRRRWWR", "RWWWRRWWWR", "RRWWWWWWRR", "RRRWWWWRRR", "RRRWWWWRRR", "RRWWWWWWRR", "RWWWRRWWWR", "RWWRRRRWWR", "DDDDDDDDDD"],
  coin: ["...FFFFFF...", "..FYYYYYYF..", ".FYYWWYYYYF.", "FYYWYFFYYYYF", "FYWYYFYYYYYF", "FYYYFFFFYYYF", "FYYYYFYYYYYF", "FYYYYFYYFYYF", "FYYYYFFFYYYF", ".FYYYYYYYYF.", "..FYYYYYYF..", "...FFFFFF..."],
  bed: ["Z..............Z", "Z..............Z", "ZWWWW..........Z", "ZWWWWPPPPPPPPPPZ", "ZCCCCPPYPPPYPPPZ", "ZCCCCPPPPPPPPPPZ", "ZZZZZZZZZZZZZZZZ", "ZZ............ZZ", "ZZ............ZZ"],
  meal: ["....W..W..W.....", ".....W..W.......", "....W..W..W.....", "................", "....WWWYWWWW....", "...WWWYWWWGWW...", "..WWWWWWRWWWWW..", "TTTTTTTTTTTTTTTT", ".TTTTTTTTTTTTTT.", "..TTTTTTTTTTTT..", "....TTTTTTTT...."],
  chat: [".gggggggggggg.", "gggggggggggggg", "ggWWWWWWWWWggg", "gggggggggggggg", "ggWWWWWWggWggg", "gggggggggggggg", ".gggggggggggg.", "...ggg........", "...gg.........", "...g.........."],
  phone: ["KKKKKKKKKKKK", "KBBBBBBBBBBK", "KBBBBWWBBBBK", "KBBBWWWWBBBK", "KBBWWWWWWBBK", "KBWWWWWWWWBK", "KBBWWBBWWBBK", "KBBWWBBWWBBK", "KBBWWBBWWBBK", "KBBBBBBBBBBK", "KBYYYYYYYYBK", "KBBBBBBBBBBK", "KBWWWWWWBBBK", "KBBBBBBBBBBK", "KKKKKAAKKKKK", "KKKKKKKKKKKK"],
  key: [".YYYY.........", "YYFFYY........", "YF..FYYYYYYYYY", "YF..FYFFFFYFYF", "YYFFYY....Y.Y.", ".YYYY........."],
  q: ["FFFFFFFFFFFFFF", "FYYYYYYYYYYYYF", "FYKYYYYYYYYKYF", "FYYYYWWWWYYYYF", "FYYYWWYYWWYYYF", "FYYYYYYYWWYYYF", "FYYYYYYWWYYYYF", "FYYYYYWWYYYYYF", "FYYYYYWWYYYYYF", "FYYYYYYYYYYYYF", "FYYYYYWWYYYYYF", "FYKYYYYYYYYKYF", "FYYYYYYYYYYYYF", "FFFFFFFFFFFFFF"],
  crow: ["..KK....", ".KKKK...", "YKWKKKK.", "..KKKKKK", "...KKKK.", "....K..."],
  house: ["......WW......", ".....WWWW.....", "....WWWWWW....", "...WWWWWWWW...", "..WWWWWWWWWW..", ".WWWWWWWWWWWW.", "...WWWWWWWW...", "...WWWBBWWW...", "...WWWBBWWW...", "...WWWBBWWW..."],
};
ART.used = ART.q.map((s, i) => (i % 13 ? "Z" + "F".repeat(12) + "Z" : "Z".repeat(14)));
const baked = new Map();
/** Add a one-pixel outline around anything drawn on a small canvas. */
const outlined = (fill, cw, ch, n, col) => {
  const c = new OffscreenCanvas(cw + n * 2, ch + n * 2), x = c.getContext("2d"), src = fill, d = src.getContext("2d").getImageData(0, 0, cw, ch).data, m = new Uint8Array(cw * ch); for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 0;
  x.fillStyle = col; for (let q = 0; q < ch; q++) for (let p = 0; p < cw; p++) if (m[q * cw + p]) x.fillRect(p, q, n * 2 + 1, n * 2 + 1); x.drawImage(src, n, n); return c;
};
const sprite = (n) => {
  if (baked.has(n)) return baked.get(n); const a = ART[n], cw = Math.max(...a.map((s) => s.length)), c = new OffscreenCanvas(cw, a.length), x = c.getContext("2d");
  a.forEach((s, j) => [...s].forEach((ch, i) => { if (PAL[ch]) { x.fillStyle = PAL[ch]; x.fillRect(i, j, 1, 1); } })); const out = outlined(c, cw, a.length, 1, K.ink); baked.set(n, out); return out;
};
/** Draw a sprite by its bottom centre. */
const spr = (n, x, y, { flip, white, s = 1 } = {}) => {
  const c = sprite(n), X = Math.round(x), Y = Math.round(y); o.save(); o.translate(X, Y); o.scale((flip ? -1 : 1) * s, s); if (white) o.filter = "brightness(0) invert(1)"; o.drawImage(c, -Math.round(c.width / 2), 1 - c.height); o.restore();
};

// ---------- pixel lettering: rendered small, hardened, then blown up. Words are never split. ----------
const glyphs = new Map(), probe = new OffscreenCanvas(8, 8).getContext("2d");
const measure = (s, size, f) => { probe.font = `${f.w} ${size}px ${f.fam}`; return probe.measureText(s).width; };
const text = (s, x, y, size, col, { al = "center", out = K.ink, n, px, max, s: sc = 1, lat } = {}) => {
  if (sc <= 0) return; const f = lat ? { w: 900, fam: "InterV" } : { w: 700, fam: "Hind, InterV" }, lim = max ?? W - 130, full = measure(s, size, f); if (full > lim) size = Math.floor((size * lim) / full);
  px ??= size >= 96 ? 4 : size >= 80 ? 3 : 2; n ??= size >= 80 ? 3 : 4; const id = [s, size, col, out, n, px].join("|");
  if (!glyphs.has(id)) {
    const z = size / px, cw = Math.ceil(measure(s, z, f)) + 6, ch = Math.ceil(z * 1.75), c = new OffscreenCanvas(cw, ch), q = c.getContext("2d", { willReadFrequently: true }); q.font = `${f.w} ${z}px ${f.fam}`; q.fillStyle = "#fff"; q.fillText(s, 3, Math.round(z * 1.15));
    const im = q.getImageData(0, 0, cw, ch), [R, G, B] = [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16)), d = im.data; for (let i = 0; i < d.length; i += 4) { const on = d[i + 3] > 105, y0 = Math.floor(i / 4 / cw) / z > 0.86; d[i] = R * (y0 ? 0.84 : 1); d[i + 1] = G * (y0 ? 0.8 : 1); d[i + 2] = B * (y0 ? 0.86 : 1); d[i + 3] = on ? 255 : 0; }
    q.putImageData(im, 0, 0); glyphs.set(id, { c: out ? outlined(c, cw, ch, n, out) : c, b: Math.round(z * 1.15) + (out ? n : 0) });
  }
  const { c, b } = glyphs.get(id), cw = c.width * px, X = al === "center" ? x - cw / 2 : al === "right" ? x - cw : x; g.save(); g.translate(Math.round((X + cw / 2) / px) * px, Math.round(y / px) * px); g.scale(sc, sc); g.drawImage(c, -cw / 2, -b * px, cw, c.height * px); g.restore();
};
/** Arcade pop: a few hard steps rather than a smooth ease. */
const step = (t, a) => { const k = t - a; return k < 0 ? 0 : k < 0.05 ? 0.5 : k < 0.1 ? 1.2 : k < 0.15 ? 0.94 : 1; };

// ---------- scenery ----------
const sky = (id, cols, base) => {
  const key = `${id}${w}`; if (!baked.has(key)) { const c = new OffscreenCanvas(w, h), x = c.getContext("2d"), n = cols.length, b = base / n; for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) { const f = y / b, a = Math.min(n - 1, Math.floor(f)), k = f - a, th = [0.62, 0.86, 0.94, 0.74][(i % 2) + (y % 2) * 2]; x.fillStyle = cols[Math.min(n - 1, a + (k > th ? 1 : 0))]; x.fillRect(i, y, 1, 1); } baked.set(key, c); }
  o.drawImage(baked.get(key), 0, 0);
};
const cloud = (x, y, c) => { r(x, y, 22, 4, c); r(x + 4, y - 3, 12, 3, c); r(x + 8, y - 5, 6, 2, c); };
const block = (x, base, bw, bh, c, dark, sd, lit, win = "#33407a") => {
  r(x - 1, base - bh - 1, bw + 2, bh + 1, K.ink); r(x, base - bh, bw, bh, c); r(x + bw - 3, base - bh, 3, bh, dark); r(x + 3, base - bh - 6, 7, 5, dark); r(x + 4, base - bh - 7, 5, 1, K.ink);
  for (let q = 0; q < Math.floor((bh - 6) / 9); q++) for (let i = 0; i < Math.floor((bw - 5) / 7); i++) { const X = x + 3 + i * 7, Y = base - bh + 4 + q * 9, on = rnd(sd + q * 7 + i) < lit; r(X, Y, 4, 5, on ? K.yellow : win); r(X - 1, Y + 5, 6, 1, dark); }
};
const skyline = (base, off, cols, dark, lit, seed, hi, win) => { let x = -(off % 400), i = 0; while (x < w + 20) { const bw = 20 + Math.floor(rnd(seed + (i % 12)) * 18), bh = hi * (0.5 + rnd(seed + 30 + (i % 12)) * 0.5); if (x + bw > -10) block(x, base, bw, Math.round(bh), cols[i % cols.length], dark, seed + (i % 12) * 50, lit, win); x += bw + 2; i++; } };
const ground = (base, off, a = "#c8693f", b = "#9a4430", top = "#4fc26b") => {
  r(0, base, w, h - base, b); for (let y = 0; y < (h - base) / 8; y++) for (let x = -1; x < w / 12 + 1; x++) r(x * 12 - (off % 12) + (y % 2) * 6, base + 4 + y * 8, 11, 7, a); r(0, base, w, 4, top); r(0, base + 4, w, 1, K.ink); r(0, base - 1, w, 1, K.ink); for (let x = 0; x < w / 6 + 2; x++) r(x * 6 - (off % 6), base + 3, 3, 2, top);
};
const wires = (y) => { for (let i = 0; i < 3; i++) for (let x = 0; x < w; x++) { const u = (x % 64) / 64; r(x, y + i * 3 + 9 * 4 * u * (1 - u) * 0.6, 1, 1, K.ink); } };
const burst = (cx, cy, t, a, b) => { r(0, 0, w, h, a); o.fillStyle = b; const R = 300; for (let i = 0; i < 12; i++) { const q = (i / 12) * 6.2832 + Math.floor(t * 8) * 0.05; o.beginPath(); o.moveTo(cx, cy); o.lineTo(cx + Math.cos(q) * R, cy + Math.sin(q) * R); o.lineTo(cx + Math.cos(q + 0.26) * R, cy + Math.sin(q + 0.26) * R); o.fill(); } };
const spark = (x, y, k, c = K.yellow, n = 10, R = 26) => { if (k <= 0 || k >= 1) return; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 + 0.3, d = R * (1 - (1 - k) ** 2), s = k < 0.5 ? 2 : 1; r(x + Math.cos(a) * d, y + Math.sin(a) * d, s, s, i % 2 ? c : K.white); } };
const panel = (x, y, a, b, c, edge = K.ink) => { r(x + 1, y - 1, a - 2, b + 2, edge); r(x - 1, y + 1, a + 2, b - 2, edge); r(x, y, a, b, edge); r(x + 1, y + 1, a - 2, b - 2, c); };
const home = (x, base, lit, door) => { // the yellow building he is looking for
  r(x - 2, base - 69, 56, 69, K.ink); r(x - 1, base - 68, 54, 68, "#ffc94a"); r(x + 47, base - 68, 6, 68, "#e09a2c"); r(x - 4, base - 73, 60, 5, K.ink); r(x - 3, base - 72, 58, 3, K.red);
  for (let q = 0; q < 2; q++) for (let i = 0; i < 3; i++) { const X = x + 5 + i * 15, Y = base - 62 + q * 19; r(X - 1, Y - 1, 12, 12, K.ink); r(X, Y, 10, 10, lit > q * 3 + i ? K.white : "#4a4f9a"); r(X - 2, Y + 11, 14, 2, [K.pink, K.dgreen, K.blue][(q + i) % 3]); }
  r(x + 17, base - 23, 18, 23, K.ink); r(x + 18, base - 22, 16, 22, door ? K.white : K.brown); if (!door) r(x + 30, base - 11, 2, 2, K.yellow);
};
const flush = () => { g.imageSmoothingEnabled = false; g.drawImage(o.canvas, 0, 0, W, H); };
const run = (t) => (Math.floor(t * 9) % 2 ? "run0" : "run1");

const hud = (hearts, day, label, t) => { // art layer, then its lettering is added by hudText
  r(0, P ? 8 : 0, w, 16, K.ink); r(0, (P ? 8 : 0) + 16, w, 1, K.yellow); for (let i = 0; i < 3; i++) spr(i < hearts ? "heart" : "empty", (P ? 47 : 52) + i * 9, (P ? 19 : 11) + (i === hearts - 1 && blink(t, 3) ? -1 : 0));
};
const hudText = (day, label) => { const y = P ? 146 : 82; text("ব্যাচেলর", 40, y, 54, K.white, { al: "left", out: null }); text(label, P ? 690 : 960, y, 54, K.yellow, { out: null }); text(day, W - 40, y, 54, K.green, { al: "right", out: null }); };

// ---------- 1. title screen ----------
const title = (t) => {
  const base = P ? 196 : 112; sky("dusk", ["#2b1b6b", "#5a2a9c", "#a83c9e", "#f0607a", "#ff9a5c", "#ffd27a"], base); r(w * 0.66, base - 58, 24, 24, "#fff0b0"); r(w * 0.66 - 2, base - 54, 28, 16, "#fff0b0"); r(w * 0.66 + 4, base - 60, 16, 28, "#fff0b0");
  skyline(base, t * 5, ["#6b3a9e", "#7d3f94"], "#4d2a80", 0.35, 5, P ? 58 : 40, "#4a2a78"); skyline(base, t * 11, ["#3b2a7a", "#46307f", "#332468"], "#271a56", 0.45, 21, P ? 40 : 28, "#241a52"); wires(P ? base - 74 : base - 52); ground(base, t * 30);
  spr("crow", P ? 26 : 34, (P ? base - 66 : base - 45)); const x = P ? 46 : 78; spr(run(t), x + 6, base);
  for (let i = 0; i < 4; i++) { const q = ((i * 60 - t * 30) % 240 + 240) % 240; spr("coin", q, base - 26 - (i % 2) * 8); }
  flush();
  const bob = Math.round(Math.sin(t * 3) * 2) * 4;
  if (P) { text("বাসা খোঁজার", 540, 430 + bob, 172, K.yellow, { px: 6, n: 3, s: step(t, 0.05) }); text("গেম", 540, 700 + bob, 270, K.red, { px: 8, n: 3, s: step(t, 0.4) }); text("প্লেয়ার: ব্যাচেলর   শহর: ঢাকা", 540, 880, 70, K.white, { s: step(t, 0.9) }); }
  else { text("বাসা খোঁজার গেম", 960, 330 + bob, 220, K.yellow, { px: 6, n: 3, s: step(t, 0.05), max: 1700 }); text("প্লেয়ার: ব্যাচেলর   শহর: ঢাকা", 960, 462, 72, K.white, { s: step(t, 0.8) }); }
  if (t > 1.3 && (t < 3 ? blink(t, 2.5) : blink(t, 10))) text("▶ শুরু করুন", W / 2, P ? 1060 : 600, 92, K.white);
};

// ---------- 2. level one: every gate has an excuse ----------
const EXCUSE = ["বিয়ে করেছেন?", "রাত ১০টায় গেট বন্ধ!", "ব্যাচেলর? পরে আসেন।"], DAYS = ["২৮", "২৯", "৩০", "৩১"];
const level = (t) => {
  const base = P ? 186 : 110, v = 34, hx = P ? 36 : 74, lost = HITS.filter((x) => t >= x).length, last = lost ? t - HITS[lost - 1] : 9, hurt = last < 0.9;
  sky("day", ["#2a9fd8", "#4fbbe4", "#7dd3ec", "#b4e8f0", "#e4f5e4"], base); for (let i = 0; i < 4; i++) cloud(((i * 70 - t * 4) % 280 + 280) % 280 - 30, (P ? 60 : 32) + (i % 3) * 14, K.white);
  skyline(base, t * 8, ["#8fc3d9", "#9dcbe0"], "#79afc9", 0, 9, P ? 74 : 46, "#a9d6e6"); skyline(base, t * v, ["#e07a5f", "#5fa8a0", "#d9a441", "#a86fb0", "#5b8bd0"], "#4a3560", 0.12, 40, P ? 62 : 44); ground(base, t * v);
  HITS.forEach((T, i) => { const x = hx + 44 + (T - 0.35 - t) * v; if (x < -40 || x > w + 40) return; // gate and landlord
    r(x - 13, base - 33, 28, 33, K.ink); r(x - 12, base - 32, 26, 32, ["#c94f7c", "#3f7fbf", "#4f9d69"][i]); r(x - 9, base - 27, 20, 27, K.navy); for (let q = 0; q < 5; q++) r(x - 8 + q * 4, base - 27, 1, 27, K.grey); r(x - 14, base - 36, 30, 4, K.ink); r(x - 13, base - 35, 28, 2, K.yellow); spr("lord", x + 1, base, { flip: true });
    const k = (t - (T - 0.5)) / 0.5; if (k > 0 && k < 1) spr("no", lerp(x - 8, hx + 6, k), base - 9 - Math.sin(k * 3.14) * 14);
  });
  const back = hurt ? Math.max(0, 9 * Math.sin(Math.min(1, last / 0.45) * 3.14)) : 0; if (!hurt || blink(t, 14)) spr(hurt && last < 0.45 ? "jump" : run(t), hx - back, base - (hurt ? back * 0.8 : 0)); if (hurt) spark(hx, base - 12, last / 0.5, K.red);
  for (let i = 0; i < 3; i++) if (lost > i && t - HITS[i] < 0.8) { const q = (t - HITS[i]) / 0.8; spr("heart", hx + 4, base - 28 - q * 22); }
  const i = HITS.findIndex((T) => t > T - 1.05 && t < T + 1.05), bx = P ? 6 : 58, by = P ? 78 : 26, bw = P ? w - 12 : 124, bh = P ? 26 : 24; if (i >= 0) { panel(bx, by, bw, bh, K.white); const tx = clamp(hx + 44 + (HITS[i] - 0.35 - t) * v, bx + 12, bx + bw - 14); r(tx - 4, by + bh - 1, 9, 2, K.white); r(tx - 5, by + bh, 1, 3, K.ink); r(tx + 5, by + bh, 1, 3, K.ink); r(tx - 4, by + bh + 1, 9, 2, K.white); r(tx - 2, by + bh + 3, 5, 3, K.white); r(tx - 3, by + bh + 3, 1, 3, K.ink); r(tx + 3, by + bh + 3, 1, 3, K.ink); r(tx - 2, by + bh + 6, 5, 1, K.ink); }
  hud(3 - lost, 0, 0, t); if (last < 0.12) r(0, 0, w, h, "rgba(255,59,92,.4)"); flush();
  hudText(`তারিখ ${DAYS[lost]}`, "লেভেল ১"); if (i >= 0) text(EXCUSE[i], (bx + bw / 2) * U, (by + bh / 2) * U + 30, 98, i === 2 ? "#d11a45" : "#1d1f5e", { out: null, max: bw * U - 70 });
};

// ---------- 3. game over ----------
const over = (t) => {
  r(0, 0, w, h, "#0c0920"); const cx = P ? w / 2 : 62, base = P ? 168 : 108; for (let i = 0; i < 40; i++) if (blink(t + rnd(i) * 3, 1.4) || i % 3) r(rnd(i) * w, rnd(i + 60) * base * 0.9, 1, 1, i % 4 ? "#4a4585" : K.white);
  o.fillStyle = "#2a2350"; o.beginPath(); o.moveTo(cx + 22, base - 56); o.lineTo(cx + 34, base); o.lineTo(cx - 34, base); o.lineTo(cx + 14, base - 56); o.fill(); r(cx + 24, base - 58, 2, 58, K.grey); r(cx + 12, base - 60, 14, 3, K.grey); r(cx + 13, base - 57, 9, 2, K.yellow);
  r(0, base, w, 2, "#3a3370"); spr("sad", cx - 4, base + 1 + (Math.floor(t * 1.5) % 2)); const q = (t * 0.8) % 1; r(cx + 6, base - 14 + q * 12, 1, 2, K.teal); flush();
  const x = P ? 540 : 1250; text("গেম ওভার", x, P ? 470 : 330, P ? 210 : 190, K.red, { px: 6, n: 3, s: step(t, 0.1), max: P ? 960 : 1100 }); if (t > 0.8) text("মাস শেষ, বাসা নেই।", x, P ? 680 : 480, 84, K.white, { max: P ? 940 : 1100, s: step(t, 0.8) });
  if (t > 1.7) { const y = P ? 1540 : 660; text("আবার চেষ্টা করবেন?", x, y, 74, K.yellow, { s: step(t, 1.7) }); const yes = t > 2.6; text("না", x + 170, y + 130, 84, yes ? "#6b66a8" : K.white); text("হ্যাঁ", x - 130, y + 130, 84, yes ? K.green : "#6b66a8", { s: t > 3.1 && blink(t, 10) ? 1.12 : 1 }); text("▶", x + (yes ? -260 : 80), y + 126, 60, K.white); }
};

// ---------- 4. the power-up ----------
const power = (t) => {
  const base = P ? 186 : 114, cx = P ? w / 2 : 52, hit = 0.85, on = t > hit, top = base - (P ? 62 : 58), k = seg(t, hit, 0.6), jump = t > 0.45 && t < 1.25 ? Math.sin(((t - 0.45) / 0.8) * 3.14) * (P ? 24 : 21) : 0;
  if (on) burst(cx, top - 14, t, "#1d1f5e", "#2b2f86"); else sky("night", ["#0f0d33", "#1a1752", "#262270", "#343090"], base); for (let i = 0; i < 24; i++) if (blink(t + rnd(i) * 2, 2)) r(rnd(i + 7) * w, rnd(i + 70) * base * 0.9, 1, 1, K.white);
  ground(base, 0, "#4a3f9e", "#2f2870", K.teal); const bump = on && t < hit + 0.16 ? -3 : 0; for (const d of P ? [-2, -1, 1, 2] : [-1, 1]) { r(cx + d * 16 - 8, top - 14, 16, 16, K.ink); r(cx + d * 16 - 7, top - 13, 14, 14, "#b5533c"); r(cx + d * 16 - 7, top - 7, 14, 1, "#7d2f2a"); r(cx + d * 16, top - 13, 1, 6, "#7d2f2a"); r(cx + d * 16 - 4, top - 6, 1, 7, "#7d2f2a"); }
  if (on) spr("phone", cx, top - 12 - k * 6 + Math.round(Math.sin(t * 5)) * (k >= 1 ? 1 : 0) - bump, { white: k < 1 && blink(t, 16) }); spr(on ? "used" : "q", cx, top + 1 + bump + (on ? 0 : blink(t, 3) ? -1 : 0)); spr(jump > 0 ? "jump" : t > 1.25 ? "cheer" : "stand", cx, base - jump); spark(cx, top - 20, seg(t, hit, 0.8), K.yellow, 14, 34); if (t > hit && t < hit + 0.08) r(0, 0, w, h, K.white); flush();
  const x = P ? 540 : 1230; if (!on) text("ওটা কী?", P ? 540 : 1130, P ? 620 : 420, 110, K.white, { s: step(t, 0.15) }); else { text("পাওয়ার-আপ!", x, P ? 260 : 330, 130, K.yellow, { s: step(t, hit + 0.1) * (blink(t, 6) && t < 1.8 ? 1.05 : 1) }); text("BachelorNest", x, P ? 430 : 540, P ? 136 : 160, K.white, { lat: 1, px: 4, n: 4, out: "#0a3fd0", s: step(t, 1.35), max: P ? 940 : 1240 }); if (P) { text("ব্যাচেলরদের বাসা", 540, 555, 80, K.green, { s: step(t, 1.9) }); text("খোঁজার ওয়েবসাইট", 540, 660, 80, K.green, { s: step(t, 1.9) }); } else text("ব্যাচেলরদের বাসা খোঁজার ওয়েবসাইট", x, 690, 78, K.green, { s: step(t, 1.9), max: 1240 }); }
};

// ---------- 5. level two: collect what the site gives you ----------
const ITEMS = [["coin", ["বাজেট মিলিয়ে", "খুঁজুন"], K.yellow], ["bed", ["সিট, রুম", "বা ফ্ল্যাট"], K.pink], ["meal", ["খাবার আছে কি না", "দেখে নিন"], K.teal], ["chat", ["মালিককে কল", "বা মেসেজ দিন"], K.green]];
export const GET = 1.05; // seconds into each item at which it is picked up
const collect = (t) => {
  const base = P ? 186 : 114, v = 52, hx = P ? 40 : 76, i = Math.min(3, Math.floor(t / 2)), l = t - i * 2, got = t >= 0 ? i + (l > GET ? 1 : 0) : 0, [n, words, col] = ITEMS[i];
  sky("morn", ["#ff8fb1", "#ffab9e", "#ffc99a", "#ffe3a8", "#fff3c9"], base); for (let q = 0; q < 4; q++) cloud(((q * 70 - t * 7) % 280 + 280) % 280 - 30, (P ? 96 : 50) + (q % 3) * 12, K.white); skyline(base, t * 14, ["#f7a08c", "#f3ae86"], "#e58a80", 0, 9, P ? 60 : 40, "#ffd0a8"); skyline(base, t * v, ["#ff8a5c", "#46b3a6", "#ffc145", "#b678d6", "#5a93f0"], "#6a3f8a", 0.5, 40, P ? 46 : 32); ground(base, t * v, "#5aa9e0", "#2f6fb5", "#7be06a");
  const y0 = base - 24, x = hx + (GET - l) * v * 1.35, jm = Math.abs(l - GET) < 0.36 ? Math.cos(((l - GET) / 0.36) * 1.57) * 18 : 0; if (l < GET) spr(n, x, y0 - 6 + Math.round(Math.sin(t * 7) * 1.5));
  for (let q = 1; q < 4; q++) { r(hx - 8 - q * 5, base - 16 - jm * (1 - q * 0.2), 4, 8, [K.pink, K.yellow, K.teal][(q + Math.floor(t * 12)) % 3]); } spr(jm > 1 ? "jump" : run(t * 1.3), hx, base - jm); spark(hx, base - 34, (l - GET) / 0.55, col, 14, 26);
  hud(Math.min(3, got), 0, 0, t); // progress: four slots filling up
  const px = P ? 14 : 78, py = P ? 208 : 124; for (let q = 0; q < 4; q++) { panel(px + q * (P ? 28 : 22), py, P ? 23 : 18, 7, q < got ? ITEMS[q][2] : "#1d3a70"); } flush();
  hudText("তারিখ ২৮", "লেভেল ২"); const s = step(l, 0.08) * (l > GET && l < GET + 0.12 ? 1.1 : 1);
  if (P) { text(words[0], 540, 430, 132, K.white, { s, n: 4 }); text(words[1], 540, 610, 132, col, { s: s && step(l, 0.2) * (s > 1 ? s : 1), n: 4 }); } else text(words.join(" "), 960, 330, 122, col, { s, n: 4, max: 1700 }); if (l > GET && l < GET + 0.6) text("+১", hx * U + 40, (base - 44) * U - (l - GET) * 130, 84, K.white);
};

// ---------- 6. the door opens ----------
const win = (t) => {
  const base = P ? 186 : 114, bx = P ? 68 : 156, stop = P ? 30 : 116, go = seg(t, 0, 0.9), inn = seg(t, 2.05, 0.01); sky("noon", ["#36b5f0", "#6bcbf5", "#a5e2f7", "#d8f5ee"], base); cloud(14 + t * 2, P ? 92 : 40, K.white); cloud(w * 0.6 + t * 2, P ? 84 : 52, K.white); skyline(base, 30, ["#8fc3d9", "#9dcbe0"], "#79afc9", 0, 9, P ? 48 : 40, "#a9d6e6"); ground(base, 0);
  home(bx, base, 6, true); spr(t < 2 ? "wave" : "lord", bx + (P ? 8 : 6), base, { flip: !(blink(t, 4) && t < 2) }); const hop = t > 2 ? Math.abs(Math.sin((t - 2) * 7)) * 8 : 0, x = lerp(-12, stop, go); spr(go < 1 ? run(t) : t > 2 ? "cheer" : "stand", x, base - hop);
  if (inn) { const k = seg(t, 2, 0.35), kx = lerp(bx, x + 2, k); spr("key", kx, base - 28 - hop - Math.sin(k * 3.14) * 12 + (k >= 1 ? -1 : 0)); for (let i = 0; i < 46; i++) { const a = t - 2.2 - rnd(i) * 0.6; if (a > 0) r(rnd(i + 5) * w, (a * (30 + rnd(i + 8) * 40)) % base, 2, i % 2 ? 1 : 2, [K.red, K.yellow, K.green, K.pink, K.blue][i % 5]); } for (let i = 0; i < 3; i++) spark(w * (0.2 + 0.3 * i), (P ? 100 : 40) + (i % 2) * 12, seg(t, 2.1 + i * 0.45, 0.8), [K.red, K.yellow, K.pink][i], 14, 24); }
  const talk = t > 0.6 && t < 2.05, X = P ? 6 : 60, Y = P ? 60 : 12, A = P ? w - 12 : 126, B = 28; if (talk) { panel(X, Y, A, B, K.white); const q = bx + (P ? 8 : 0); r(q - 4, Y + B - 1, 8, 3, K.white); r(q - 2, Y + B + 2, 4, 3, K.white); r(q - 5, Y + B, 1, 3, K.ink); r(q + 4, Y + B, 1, 3, K.ink); r(q - 3, Y + B + 3, 1, 3, K.ink); r(q + 2, Y + B + 3, 1, 3, K.ink); r(q - 2, Y + B + 5, 4, 1, K.ink); } flush();
  if (talk) text("আসেন ভাই, রুম দেখে যান!", (X + A / 2) * U, (Y + B / 2) * U + 28, 86, "#0d6b4a", { out: null, max: A * U - 60 }); if (t > 2.05) { text("লেভেল পার!", P ? 540 : 780, P ? 430 : 230, P ? 190 : 180, K.yellow, { px: 6, n: 3, s: step(t, 2.1), max: 960 }); text("বাসার চাবি হাতে", P ? 540 : 780, P ? 620 : 390, 100, K.white, { s: step(t, 2.6), n: 4 }); }
};

// ---------- 7. end card ----------
const end = (t) => {
  const base = P ? 202 : 116, cx = P ? 540 : 760; sky("eve", ["#171247", "#2a1c6b", "#4d2a8f", "#8a3f9e", "#e0607e"], base); for (let i = 0; i < 34; i++) if (blink(t + rnd(i) * 3, 1.5) || i % 2) r(rnd(i + 3) * w, rnd(i + 44) * base * 0.6, 1, 1, i % 3 ? K.white : K.yellow); skyline(base, 60, ["#3b2a7a", "#46307f", "#332468"], "#271a56", 0.2 + 0.4 * seg(t, 0.3, 3), 21, P ? 46 : 34, "#241a52"); ground(base, 0, "#4a3f9e", "#2f2870", K.dgreen);
  const bx = P ? 74 : 178; home(bx, base, seg(t, 0.4, 2) * 7, true); spr(blink(t, 3) ? "cheer" : "stand", P ? 36 : 30, base); spr("key", P ? 38 : 32, base - 27 - (blink(t, 3) ? 1 : 0)); const q = step(t, 0.1); if (q) { const X = P ? w / 2 : 95, Y = P ? 31 : 16; panel(X - 11, Y - 13 + 2, 22, 22, K.blue); spr("house", X, Y + 6); }
  const y = P ? 940 : 690, bw = P ? 104 : 86; if (t > 2) panel(cx / U - bw / 2, y / U - 9, bw, 19, blink(t, 2) ? K.red : "#e02a4c", K.white); flush();
  text("BachelorNest", cx, P ? 480 : 380, P ? 136 : 160, K.white, { lat: 1, px: 4, n: 4, out: "#0a3fd0", s: step(t, 0.3), max: P ? 950 : 1180 }); if (P) { text("ঢাকায় ব্যাচেলরদের", 540, 640, 90, K.yellow, { s: step(t, 0.9) }); text("সিট, রুম ও ফ্ল্যাট", 540, 770, 90, K.yellow, { s: step(t, 1.1) }); } else text("ঢাকায় ব্যাচেলরদের সিট, রুম ও ফ্ল্যাট", cx, 520, 80, K.yellow, { s: step(t, 0.9), max: 1160 });
  if (t > 2) text("▶ আজই বাসা খুঁজুন", cx, y + 34, 76, K.white, { s: step(t, 2), max: bw * U - 50, out: null });
};

const ORDER = [["title", title], ["level", level], ["over", over], ["power", power], ["collect", collect], ["win", win], ["end", end]];
export function draw(ctx, sw, sh, t) {
  g = ctx; if (W !== sw || H !== sh) { W = sw; H = sh; P = H > W; w = Math.ceil(W / U); h = Math.ceil(H / U); o = new OffscreenCanvas(w, h).getContext("2d"); baked.clear(); }
  g.setTransform(1, 0, 0, 1, 0, 0); o.setTransform(1, 0, 0, 1, 0, 0); o.imageSmoothingEnabled = false; let i = 0; while (i < ORDER.length - 1 && t >= AT[ORDER[i + 1][0]]) i++; const s = t - AT[ORDER[i][0]], next = i < ORDER.length - 1 ? AT[ORDER[i + 1][0]] - t : 9;
  ORDER[i][1](s);
  // blocky wipe between screens
  const k = next < 0.2 ? 1 - next / 0.2 : i && s < 0.22 ? 1 - s / 0.22 : 0; if (k > 0) { const c = 120; g.fillStyle = K.ink; for (let y = 0; y < H / c; y++) for (let x = 0; x < W / c; x++) if (rnd(x * 13 + y * 7.7 + i * (next < 0.2 ? 1 : 0)) * 0.6 + ((x + y) / (W / c + H / c)) * 0.4 < k * 1.02) g.fillRect(x * c, y * c, c, c); }
  // old-screen scanlines
  g.fillStyle = "rgba(10,6,40,.13)"; for (let y = 6; y < H; y += 8) g.fillRect(0, y, W, 2);
}
