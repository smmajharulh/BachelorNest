// "নতুন বাসায় প্রথম ঈদ": BachelorNest's Eid film, made of layered cut paper.
// Every sheet casts a soft shadow, people are jointed paper puppets, and each frame is a pure function of time.
import { bind, g, W, H, P, clamp, lerp, seg, out, inOut, back, rnd, at, rect, width } from "./scenes.js";

export const BEAT = 0.5;
export const AT = { moon: 0, night: 5, room: 11, door: 17, party: 23, house: 29, end: 34 };
export const DURATION = 42;

const K = { night: "#0f2f55", deep: "#0a2142", teal: "#0f766e", emerald: "#0b5d4e", mint: "#7fd6b8", gold: "#f6b93b", sun: "#ffd66b", coral: "#f2695c", red: "#d63a45", plum: "#6d2158", pink: "#f58ba8", cream: "#fff4dc", paper: "#fffaf0", sky: "#8fd3ea", blue: "#2f6fb8", brown: "#7d4a2d", ink: "#2b2140", orange: "#f58a3c", skin: "#d99a6c", skin2: "#b9774b", skin3: "#e6b088" };
const TAU = Math.PI * 2, pop = (k) => (k <= 0 ? 0.001 : Math.max(0.001, back(k)));

// ---------- paper ----------
const sh = (d, fn) => { g.save(); g.shadowColor = "rgba(24,12,40,.36)"; g.shadowBlur = d * 1.5; g.shadowOffsetX = d * 0.25; g.shadowOffsetY = d * 0.7; fn(); g.restore(); };
const cut = (path, col, d = 10) => sh(d, () => { g.beginPath(); path(); g.fillStyle = col; g.fill(); });
const flat = (path, col) => { g.beginPath(); path(); g.fillStyle = col; g.fill(); };
const poly = (pts) => () => { pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
const box = (x, y, w, h, r = 0) => () => g.roundRect(x, y, w, h, r);
const disc = (x, y, r) => () => { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); };
const stroke = (pts, col, lw) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.strokeStyle = col; g.lineWidth = lw; g.lineCap = g.lineJoin = "round"; g.stroke(); };
const starPath = (r, n = 8, q = 0.62) => () => { for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU - Math.PI / 2, d = i % 2 ? r * q : r; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.closePath(); };
const moonPath = (r) => () => { g.arc(0, 0, r, 0.725, TAU - 0.725, false); g.arc(r * 0.42, 0, r * 0.74, -1.11, 1.11, true); g.closePath(); };
const glow = (x, y, r, c = "255,214,107", a = 0.5) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
const crescent = (x, y, r, rot = -0.5) => { glow(x, y, r * 2.8); at(x, y, () => { cut(moonPath(r), K.gold, 14); at(-r * 0.05, 0, () => flat(moonPath(r * 0.86), K.sun)); }, { r: rot }); };

const cache = new Map();
const baked = (key, fn) => { const id = `${key}-${W}x${H}`; if (!cache.has(id)) { const c = new OffscreenCanvas(W, H), was = [g, W, H]; bind(c.getContext("2d"), W, H); fn(); bind(...was); cache.set(id, c); } return cache.get(id); };
const sheet = (key, fn, x = 0, y = 0) => g.drawImage(baked(key, fn), Math.round(x), Math.round(y));
const grain = () => sheet("grain", () => {
  for (let i = 0; i < 15000; i++) { g.fillStyle = rnd(i) > 0.5 ? `rgba(255,255,255,${rnd(i + 0.2) * 0.075})` : `rgba(50,25,50,${rnd(i + 0.2) * 0.075})`; g.fillRect(rnd(i + 0.4) * W, rnd(i + 0.7) * H, 1 + rnd(i + 3) * 3, 1 + rnd(i + 5) * 2); }
  for (let i = 0; i < 500; i++) { const x = rnd(i + 9) * W, y = rnd(i + 11) * H, a = rnd(i) * TAU; stroke([[x, y], [x + Math.cos(a) * 16, y + Math.sin(a) * 16]], `rgba(255,255,255,${0.03 + rnd(i + 2) * 0.06})`, 1.4); }
});

/** Cut-paper lettering: words flutter down one by one onto a backing sheet. Never split inside a word. */
const words = (s, x, y, size, col, t, t0, { edge = K.paper, step = 0.13, w = 700, fam, wave = 0, bw = 0.2 } = {}) => {
  const ws = s.split(" "), sp = width(" ", size, w, fam) * 1.1, wd = ws.map((q) => width(q, size, w, fam)); let cx = x - (wd.reduce((a, b) => a + b, 0) + sp * (ws.length - 1)) / 2;
  const each = (fn) => { let c = cx; ws.forEach((q, i) => { const k = seg(t, t0 + i * step, 0.6), m = c + wd[i] / 2; c += wd[i] + sp; if (k > 0) at(m, y - size * 0.3 - (1 - out(k)) * 160 + (wave ? Math.sin(t * 3 - i * 0.9) * wave * k : 0), () => { g.font = `${w} ${size}px ${fam ?? "Hind, InterV"}`; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.lineJoin = "round"; fn(q, size * 0.3); }, { r: (1 - back(k)) * (i % 2 ? 0.35 : -0.35), a: clamp(k * 5) }); }); };
  if (edge) each((q, b) => sh(12, () => { g.strokeStyle = edge; g.lineWidth = size * bw; g.strokeText(q, 0, b); }));
  each((q, b) => sh(edge ? 4 : 10, () => { if (Array.isArray(col)) { const l = g.createLinearGradient(0, b - size * 0.8, 0, b + size * 0.2); l.addColorStop(0, col[0]); l.addColorStop(1, col[1]); g.fillStyle = l; } else g.fillStyle = col; g.fillText(q, 0, b); }));
};
const bubble = (s, x, y, size, col, bg, t, t0, tail) => { const k = seg(t, t0, 0.45); if (k <= 0) return; const L = s.split("\n"), w = Math.max(...L.map((q) => width(q, size))) + size * 1.3, h = L.length * size * 1.3 + size * 0.7; at(x + tail, y, () => { g.translate(-tail, 0); cut(() => { g.roundRect(-w / 2, -h, w, h, size * 0.6); g.moveTo(tail - 34, -6); g.lineTo(tail + 34, -6); g.lineTo(tail, 50); g.closePath(); }, bg, 14); g.font = `700 ${size}px Hind, InterV`; g.textAlign = "center"; g.fillStyle = col; L.forEach((q, i) => g.fillText(q, 0, -h + size * 1.2 + i * size * 1.3)); }, { s: pop(k), r: Math.sin(t * 2.5) * 0.012 }); };

// ---------- decorations ----------
const lantern = (x, len, s, col, t, i = 0) => at(x, -10, () => {
  stroke([[0, 0], [0, len]], "rgba(255,240,205,.75)", 3); at(0, len, () => {
    glow(0, 90, 170, "255,205,110", 0.42); cut(box(-20, -12, 40, 20, 6), K.gold, 6); cut(poly([[-34, 8], [34, 8], [52, 36], [-52, 36]]), K.gold, 6); cut(poly([[-50, 36], [50, 36], [62, 96], [36, 158], [-36, 158], [-62, 96]]), col, 10);
    for (const d of [-1, 0, 1]) flat(() => { const w = d ? 12 : 17; g.moveTo(d * 32 - w, 134); g.lineTo(d * 32 - w, 78); g.quadraticCurveTo(d * 32 - w, 62, d * 32, 48); g.quadraticCurveTo(d * 32 + w, 62, d * 32 + w, 78); g.lineTo(d * 32 + w, 134); g.closePath(); }, "#ffe9a6"); cut(box(-42, 154, 84, 14, 4), K.gold, 6); for (const d of [-1, 0, 1]) stroke([[d * 16, 168], [d * 16, 196 + (d ? 0 : 10)]], K.gold, 5);
  }, { s });
}, { r: Math.sin(t * 1.6 + i * 1.7) * 0.05 });
const hangStar = (x, len, r, col, t, i = 0) => at(x, -10, () => { stroke([[0, 0], [0, len]], "rgba(255,240,205,.7)", 3); at(0, len + r, () => cut(starPath(r, 5, 0.45), col, 8), { sx: Math.cos(t * 1.4 + i * 2), sy: 1 }); }, { r: Math.sin(t * 1.4 + i) * 0.05 });
const bunting = (y, sag, t, n = P ? 9 : 16) => { const Y = (u) => y + Math.sin(u * Math.PI * 2) ** 2 * sag; const p = []; for (let i = 0; i <= 60; i++) p.push([(i / 60) * W, Y(i / 60)]); stroke(p, K.paper, 5); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; at(u * W, Y(u), () => cut(poly([[-40, 0], [40, 0], [0, 82]]), [K.coral, K.sun, K.mint, K.pink, K.sky][i % 5], 7), { r: Math.sin(t * 3 + i) * 0.07 }); } };
const bulbs = (y, sag, t, m = 2) => { const Y = (u) => y + Math.sin((u * m * Math.PI) % Math.PI) * sag, p = []; for (let i = 0; i <= 80; i++) p.push([(i / 80) * W, Y(i / 80)]); stroke(p, "rgba(30,20,50,.8)", 4); const n = P ? 14 : 24; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, on = 0.55 + 0.45 * Math.sin(t * 5 + i * 2.1), x = u * W, c = [["#ffd66b", "255,214,107"], ["#ff8fa3", "255,143,163"], ["#8ff0cf", "143,240,207"], ["#9bd8ff", "155,216,255"]][i % 4]; glow(x, Y(u) + 20, 56, c[1], 0.5 * on); g.globalAlpha = 0.55 + 0.45 * on; flat(() => g.ellipse(x, Y(u) + 18, 11, 16, 0, 0, TAU), c[0]); g.globalAlpha = 1; } };
const firework = (x, y, k, R, c1, c2) => { if (k <= 0 || k >= 1) return; const e = out(k), a = clamp((1 - k) * 2.4); at(x, y, () => { glow(0, 0, R * 1.1, "255,230,150", 0.35 * (1 - k)); for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 12; i++) at(0, 0, () => { const d = R * e * (ring ? 0.58 : 1), l = R * 0.24 * (1 - k * 0.6); flat(() => { g.moveTo(0, -d); g.quadraticCurveTo(l * 0.32, -d + l * 0.5, 0, -d + l); g.quadraticCurveTo(-l * 0.32, -d + l * 0.5, 0, -d); }, ring ? c2 : c1); }, { r: ((i + ring * 0.5) / 12) * TAU }); }, { a }); };
const confetti = (t, n = 70) => { if (t <= 0) return; for (let i = 0; i < n; i++) { const v = 170 + rnd(i) * 200, y = ((t * v + rnd(i + 40) * H * 1.2) % (H * 1.2)) - H * 0.1; if (t * v < y + H * 0.1 - 0.001 && t < 1.2 && rnd(i + 40) * H * 1.2 > t * v * 6) continue; at(rnd(i + 7) * W + Math.sin(t * 2 + i) * 40, y, () => flat(i % 3 ? box(-11, -7, 22, 14, 2) : disc(0, 0, 9), [K.coral, K.sun, K.mint, K.pink, K.sky, K.paper][i % 6]), { r: t * 3 + i, sx: 1, sy: Math.cos(t * 6 + i * 1.3) }); } };
const heart = (x, y, s, col, a = 1) => at(x, y, () => cut(() => { g.moveTo(0, 16); g.bezierCurveTo(-34, -8, -20, -34, 0, -16); g.bezierCurveTo(20, -34, 34, -8, 0, 16); }, col, 6), { s, a });
const bowl = (x, y, s, t, steam = 1) => at(x, y, () => { if (steam) for (let i = 0; i < 3; i++) { const k = (t * 0.6 + i / 3) % 1, p = []; for (let q = 0; q < 7; q++) p.push([(i - 1) * 24 + Math.sin(q * 1.1 + t * 3 + i) * 8, -46 - q * 9 - k * 26]); g.globalAlpha = 0.6 * Math.sin(k * Math.PI); stroke(p, K.paper, 6); g.globalAlpha = 1; } cut(() => g.ellipse(0, -28, 74, 20, 0, 0, TAU), K.paper, 6); flat(() => g.ellipse(0, -29, 62, 14, 0, 0, TAU), "#ffe3a3"); for (let i = 0; i < 9; i++) stroke([[-46 + i * 11, -30 + (i % 2) * 5], [-38 + i * 11, -26 - (i % 3) * 4]], "#e8a94b", 4); [[-26, -32], [6, -27], [30, -33]].forEach(([a, b], i) => flat(disc(a, b, 5), i % 2 ? "#7cc36a" : K.brown)); cut(() => { g.moveTo(-74, -28); g.quadraticCurveTo(-60, 34, 0, 34); g.quadraticCurveTo(60, 34, 74, -28); g.quadraticCurveTo(0, 0, -74, -28); }, K.coral, 8); for (let i = -2; i < 3; i++) flat(disc(i * 20, 8 - Math.abs(i) * 4, 5), K.sun); }, { s });

// ---------- puppets ----------
/** Jointed paper person standing on (x, y). Arms are angles: 0 hangs down, PI points straight up. */
const puppet = (x, y, s, o, t) => at(x, y, () => {
  const sk = o.skin ?? K.skin, c = o.col, hop = o.hop ?? 0, lean = o.lean ?? 0; g.save(); g.globalAlpha *= 0.25; flat(() => g.ellipse(0, 4, 78 - hop * 0.3, 12, 0, 0, TAU), K.ink); g.restore(); g.translate(0, -hop);
  for (const d of [-1, 1]) { at(d * 24, -104, () => { cut(box(-17, -10, 34, 100, 10), K.paper, 5); cut(() => { g.moveTo(-16, 88); g.lineTo(18, 88); g.quadraticCurveTo(36, 92, 34, 104); g.lineTo(-18, 104); g.closePath(); }, K.brown, 4); }, { r: hop > 6 ? d * -0.28 : 0, sx: o.flip ? -1 : 1, sy: 1 }); }
  g.rotate(lean);
  const arm = (d, a) => at(d * 50, -268, () => { cut(box(-17, -12, 34, 82, 16), o.dark, 6); at(0, 62, () => { cut(box(-15, -8, 30, 62, 14), o.dark, 5); cut(disc(0, 66, 17), sk, 4); }, { r: d * (a > 1.4 ? -0.22 : o.elbow ?? -0.35) }); }, { r: -d * a });
  arm(-1, o.la ?? 0.25); if (!o.front) arm(1, o.ra ?? 0.25);
  cut(() => { g.moveTo(-44, -292); g.quadraticCurveTo(0, -306, 44, -292); g.quadraticCurveTo(62, -280, 60, -250); g.lineTo(74, -76); g.quadraticCurveTo(0, -62, -74, -76); g.lineTo(-60, -250); g.quadraticCurveTo(-62, -280, -44, -292); }, c, 9);
  flat(box(-9, -290, 18, 92, 6), o.dark); for (let i = 0; i < 3; i++) flat(disc(0, -274 + i * 28, 5), K.sun); for (let i = -3; i < 4; i++) at(i * 20, -86 + Math.abs(i) * -1, () => flat(starPath(7, 4, 0.5), K.sun));
  cut(box(-15, -318, 30, 34, 10), sk, 4);
  at(0, -350, () => {
    cut(disc(-50, 4, 11), sk, 4); cut(disc(50, 4, 11), sk, 4); if (o.old) cut(() => { g.moveTo(-46, 6); g.quadraticCurveTo(-48, 66, 0, 84); g.quadraticCurveTo(48, 66, 46, 6); g.closePath(); }, "#f1f1f4", 6); cut(() => g.ellipse(0, 0, 49, 51, 0, 0, TAU), sk, 6);
    if (o.old) flat(() => { g.moveTo(-45, 20); g.quadraticCurveTo(-26, 26, -16, 20); g.quadraticCurveTo(0, 12, 16, 20); g.quadraticCurveTo(26, 26, 45, 20); g.quadraticCurveTo(34, 56, 0, 58); g.quadraticCurveTo(-34, 56, -45, 20); }, "#f1f1f4");
    g.save(); g.globalAlpha *= 0.55; flat(disc(-29, 13, 10), "#f2695c"); flat(disc(29, 13, 10), "#f2695c"); g.restore();
    const bl = o.joy ? 0 : 1; for (const d of [-1, 1]) { if (bl) { flat(disc(d * 18 + (o.look ?? 0) * 4, -3, 6), K.ink); flat(disc(d * 18 + (o.look ?? 0) * 4 + 2, -5, 2), K.paper); } else { g.beginPath(); g.arc(d * 19, 1, 10, Math.PI * 1.1, Math.PI * 1.9); g.strokeStyle = K.ink; g.lineWidth = 5; g.lineCap = "round"; g.stroke(); } stroke([[d * 10, -21], [d * 20, -25], [d * 29, -20]], o.old ? "#d5d5dc" : K.ink, 5); }
    flat(() => { g.moveTo(-17, 18); g.quadraticCurveTo(0, 22, 17, 18); g.quadraticCurveTo(13, 40, 0, 40); g.quadraticCurveTo(-13, 40, -17, 18); }, "#8e2136"); flat(() => { g.moveTo(-14, 19); g.quadraticCurveTo(0, 23, 14, 19); g.lineTo(12, 25); g.quadraticCurveTo(0, 28, -12, 25); g.closePath(); }, K.paper);
    if (o.cap) { cut(() => { g.moveTo(-49, -16); g.quadraticCurveTo(-50, -62, 0, -64); g.quadraticCurveTo(50, -62, 49, -16); g.quadraticCurveTo(0, -30, -49, -16); }, K.paper, 6); for (let i = -2; i < 3; i++) at(i * 17, -34 + Math.abs(i) * 3, () => flat(starPath(6, 4, 0.4), K.gold)); } else cut(() => { g.moveTo(-51, -4); g.bezierCurveTo(-60, -66, -14, -74, 6, -62); g.bezierCurveTo(44, -72, 60, -36, 51, -4); g.quadraticCurveTo(42, -30, 16, -31); g.quadraticCurveTo(-20, -26, -36, -34); g.quadraticCurveTo(-46, -22, -51, -4); }, o.hair ?? "#2a1d33", 6);
  }, { r: o.tilt ?? 0 });
  if (o.front) { o.front(); arm(1, o.ra ?? 0.25); }
}, { s });
const HERO = { col: K.sun, dark: K.gold, skin: K.skin }, NABIL = { col: K.mint, dark: "#4bb594", skin: K.skin2, cap: 1 }, RAFI = { col: K.coral, dark: K.red, skin: K.skin3 }, SHUVO = { col: K.sky, dark: "#5fb0d6", skin: K.skin2, hair: "#3a2430" }, CHACHA = { col: K.paper, dark: "#e9dcc0", skin: K.skin, old: 1, cap: 1 };
const jump = (t, i = 0, h = 46) => Math.abs(Math.sin((t * Math.PI) / BEAT / 2 + i * 0.6)) * h;

// ---------- places ----------
const city = (key, base, hi, col, win, sd, gap = 0) => sheet(key, () => { let x = -40, i = 0; while (x < W + 40) { const w = 90 + rnd(sd + i) * 110, h = hi * (0.5 + rnd(sd + i + 20) * 0.5); cut(box(x, base - h, w, h + H, 4), col, 16); cut(box(x + w * 0.6, base - h - 30, 38, 34, 5), col, 6); if (win) for (let r = 0; r < (h - 40) / 60; r++) for (let c = 0; c < Math.floor(w / 44); c++) if (rnd(sd + i * 31 + r * 7 + c) > 0.42) flat(box(x + 16 + c * 42, base - h + 24 + r * 60, 22, 32, 11), win); x += w + gap; i++; } });
const mosque = (key, base, s, col, win) => sheet(key, () => at(W / 2, base, () => {
  const dome = (x, y, r) => cut(() => { g.moveTo(x - r, y); g.bezierCurveTo(x - r * 1.25, y - r * 0.9, x - r * 0.35, y - r * 1.05, x, y - r * 1.6); g.bezierCurveTo(x + r * 0.35, y - r * 1.05, x + r * 1.25, y - r * 0.9, x + r, y); g.closePath(); }, col, 12), tip = (x, y) => { stroke([[x, y + 8], [x, y - 32]], K.gold, 5); at(x, y - 46, () => flat(moonPath(14), K.gold), { r: -0.9 }); };
  for (const d of [-1, 1]) { cut(box(d * 330 - 24, -430, 48, 1200, 4), col, 12); cut(box(d * 330 - 36, -330, 72, 20, 4), col, 6); cut(box(d * 330 - 36, -436, 72, 18, 4), col, 6); dome(d * 330, -434, 28); tip(d * 330, -480); dome(d * 178, -200, 76); tip(d * 178, -322); }
  dome(0, -250, 132); tip(0, -462); cut(box(-270, -204, 540, 1000, 4), col, 12); cut(box(-140, -256, 280, 70, 4), col, 8);
  for (let i = -2; i < 3; i++) flat(() => { const x = i * 100, w = i ? 26 : 38, h = i ? 0 : -30; g.moveTo(x - w, 0); g.lineTo(x - w, -90 + h); g.quadraticCurveTo(x - w, -124 + h, x, -148 + h); g.quadraticCurveTo(x + w, -124 + h, x + w, -90 + h); g.lineTo(x + w, 0); g.closePath(); }, win);
}, { s }));
const arch = (key, col, col2) => sheet(key, () => {
  const ap = P ? 70 : 26, shd = P ? 470 : 330, m = P ? 34 : 40, path = (e) => { g.moveTo(m + e, H + 40); g.lineTo(m + e, shd); g.bezierCurveTo(m + e, shd - (shd - ap) * 0.62, W * 0.3, ap + 90 + e, W / 2, ap + e); g.bezierCurveTo(W * 0.7, ap + 90 + e, W - m - e, shd - (shd - ap) * 0.62, W - m - e, shd); g.lineTo(W - m - e, H + 40); g.closePath(); };
  sh(26, () => { g.beginPath(); g.rect(-60, -60, W + 120, H + 160); path(26); g.fillStyle = col2; g.fill("evenodd"); }); sh(20, () => { g.beginPath(); g.rect(-60, -60, W + 120, H + 160); path(0); g.fillStyle = col; g.fill("evenodd"); });
  for (let i = 0; i < 90; i++) { const x = 40 + (i % 18) * (W / 17.2), y = 36 + Math.floor(i / 18) * 84 + (i % 2) * 40; g.beginPath(); path(-34); if (y < shd - 40 && !g.isPointInPath(x, y)) at(x, y, () => flat(starPath(15, 8, 0.6), K.gold)); }
});
const sky = (a, b, c) => { const l = g.createLinearGradient(0, 0, 0, H); l.addColorStop(0, a); l.addColorStop(0.6, b); l.addColorStop(1, c ?? b); rect(0, 0, W, H, l); };
const stars = (t, n = 44) => { for (let i = 0; i < n; i++) at(rnd(i) * W, rnd(i + 60) * H * 0.6, () => flat(starPath(6 + rnd(i + 3) * 8, 4, 0.35), K.paper), { a: 0.35 + 0.6 * Math.abs(Math.sin(t * 1.6 + i)) }); };

// ---------- 1. the moon is up ----------
const sceneMoon = (t) => {
  sky("#0a1f42", "#17507a", "#3d7f95"); stars(t); const k = out(seg(t, 0.1, 1.7)), mx = P ? 540 : 1400, my = P ? 480 : 285; crescent(mx, lerp(P ? 1500 : 900, my, k), P ? 150 : 118);
  const b = P ? 1390 : 800; mosque("m1", b - 20, P ? 0.95 : 0.8, "#1c5a78", "#ffd98a"); city("c1", b, P ? 360 : 250, "#154a6c", "#ffcf73", 3); city("c2", b + 110, P ? 300 : 210, "#103a5b", "#ffdf9a", 40); firework(P ? 230 : 1130, P ? 800 : 330, seg(t, 2, 1.1), 190, K.coral, K.sun); firework(P ? 860 : 1690, P ? 720 : 260, seg(t, 2.6, 1.1), 210, K.mint, K.paper); firework(P ? 540 : 700, P ? 1010 : 230, seg(t, 3.4, 1.1), 180, K.pink, K.sun);
  const ry = P ? 1690 : 960; cut(box(-40, ry, W + 80, 500), "#e58a5b", 22); cut(box(-40, ry - 24, W + 80, 34, 4), "#f3a878", 8); for (let i = 0; i < W / 60; i++) flat(box(i * 62 + 8, ry + 40, 44, 24, 4), "#d97a4c");
  const up = seg(t, 1.5, 0.4), J = (i) => (t > 1.9 ? jump(t, i) : 0), S = P ? 1.12 : 0.95, X = P ? [240, 540, 840] : [1130, 1400, 1670]; [RAFI, HERO, NABIL].forEach((o, i) => puppet(X[i], ry - 6, S, { ...o, joy: t > 1.8, hop: J(i), la: lerp(0.3, 2.6 + Math.sin(t * 9 + i) * 0.2, up), ra: lerp(0.3, 2.6 - Math.sin(t * 9 + i) * 0.2, up), tilt: Math.sin(t * 4 + i) * 0.06 }, t));
  const x = P ? 540 : 560; words("চাঁদ উঠেছে!", x, P ? 880 : 520, P ? 168 : 160, [K.sun, K.orange], t, 1.45); words("কাল ঈদ!", x, P ? 1080 : 730, P ? 168 : 170, K.coral, t, 2.5); arch("a1", "#0b2a50", "#d99a34");
};

// ---------- 2. chand raat ----------
const garment = () => { cut(() => { g.moveTo(-40, -120); g.lineTo(40, -120); g.lineTo(118, -52); g.lineTo(92, 4); g.lineTo(62, -22); g.lineTo(76, 124); g.lineTo(-76, 124); g.lineTo(-62, -22); g.lineTo(-92, 4); g.lineTo(-118, -52); g.closePath(); }, K.teal, 12); flat(box(-11, -118, 22, 120, 6), K.sun); for (let i = 0; i < 4; i++) flat(disc(0, -96 + i * 28, 6), K.coral); for (let i = -3; i < 4; i++) at(i * 21, 106, () => flat(starPath(9, 4, 0.5), K.sun)); stroke([[-50, -122], [0, -156], [50, -122]], K.brown, 9); stroke([[0, -156], [0, -170], [12, -178]], K.brown, 7); };
const henna = (t) => { cut(() => { g.moveTo(-54, 140); g.lineTo(-58, 20); g.bezierCurveTo(-98, -8, -112, -44, -94, -56); g.bezierCurveTo(-78, -62, -66, -30, -52, -30); [[-52, -122], [-18, -148], [18, -140], [50, -108]].forEach(([x, y]) => { g.lineTo(x - 2, y + 14); g.quadraticCurveTo(x + 14, y - 18, x + 30, y + 14); g.lineTo(x + 30, -28); }); g.bezierCurveTo(86, 20, 62, 60, 54, 140); g.closePath(); }, K.skin3, 12); const c = "#9c3a1c"; at(8, 26, () => { flat(starPath(34, 10, 0.62), c); flat(disc(0, 0, 15), K.skin3); flat(disc(0, 0, 7), c); }, { r: t * 0.4 }); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; flat(disc(8 + Math.cos(a) * 46, 26 + Math.sin(a) * 46, 5), c); } [[-38, -108], [-4, -134], [32, -126], [64, -94]].forEach(([x, y]) => { for (let i = 0; i < 3; i++) flat(disc(x, y + i * 18, 6 - i), c); }); stroke([[-54, 112], [54, 112]], c, 7); stroke([[-54, 128], [54, 128]], c, 5); };
const pot = (t) => { for (let i = 0; i < 3; i++) { const k = (t * 0.5 + i / 3) % 1, p = []; for (let q = 0; q < 8; q++) p.push([(i - 1) * 44 + Math.sin(q + t * 3 + i) * 11, -86 - q * 12 - k * 30]); g.globalAlpha = 0.7 * Math.sin(k * Math.PI); stroke(p, K.paper, 9); g.globalAlpha = 1; } at(20, -60, () => { cut(box(-7, -110, 14, 150, 7), K.brown, 6); }, { r: 0.4 + Math.sin(t * 4) * 0.16 }); cut(() => g.ellipse(0, -52, 116, 26, 0, 0, TAU), "#d9d9e2", 8); flat(() => g.ellipse(0, -52, 100, 18, 0, 0, TAU), "#ffe3a3"); for (let i = 0; i < 13; i++) stroke([[-80 + i * 12, -52 + (i % 3) * 5 - 5], [-70 + i * 12, -48 - (i % 2) * 8]], "#e8a94b", 5); cut(() => { g.moveTo(-116, -50); g.bezierCurveTo(-140, 120, 140, 120, 116, -50); g.quadraticCurveTo(0, -4, -116, -50); }, "#b9bccb", 10); flat(() => { g.moveTo(-104, 0); g.quadraticCurveTo(0, 48, 104, 0); g.lineTo(102, 18); g.quadraticCurveTo(0, 66, -102, 18); g.closePath(); }, K.coral); for (let i = 0; i < 3; i++) at((i - 1) * 40, 122, () => cut(() => { g.moveTo(-18, 18); g.quadraticCurveTo(-16, -14, 0, -32 - Math.sin(t * 12 + i) * 8); g.quadraticCurveTo(16, -14, 18, 18); }, i % 2 ? K.sun : K.orange, 4)); };
const sceneNight = (t) => {
  sky("#3f1550", "#a22c66", "#f07a63"); stars(t, 26); city("n1", P ? 1760 : 940, P ? 420 : 260, "#7d2462", "#ffcf73", 11); city("n2", P ? 1900 : 1060, P ? 300 : 200, "#571a50", "#ffdf9a", 70); bulbs(P ? 90 : 50, 70, t); bulbs(P ? 200 : 130, 60, t + 1, 3);
  words("চাঁদরাতের আনন্দ", W / 2, P ? 450 : 330, P ? 120 : 130, K.sun, t, 0.15, { edge: K.plum });
  [["নতুন পাঞ্জাবি", garment, K.cream, K.teal], ["হাতে মেহেদি", henna, "#ffd3c4", K.red], ["হাঁড়িতে সেমাই", pot, "#fff0b8", K.orange]].forEach(([s, fn, bg, col], i) => {
    const T = 0.8 + i * 1.3, k = seg(t, T, 0.55); if (k <= 0) return; const l = i % 2, x = P ? (l ? 770 : 310) : 400 + i * 560, y = P ? 760 + i * 390 : 610;
    at(x, y, () => { at(0, 0, () => cut(starPath(212, 16, 0.9), col, 18), { r: t * 0.25 * (l ? -1 : 1) }); cut(disc(0, 0, 178), bg, 8); at(0, 6, () => fn(t), { s: 0.94, r: Math.sin(t * 3 + i) * 0.05 }); }, { s: pop(k) * (P ? 0.92 : 0.98) }); words(s, P ? (l ? 330 : 770) : x, P ? y + 26 : 920, P ? 80 : 84, col, t, T + 0.25, { bw: 0.24 });
  });
};

// ---------- 3. first Eid in the new room ----------
const windowSun = (x, y, s, t) => at(x, y, () => { cut(box(-150, -190, 300, 380, [150, 150, 10, 10]), K.paper, 12); g.save(); g.beginPath(); g.roundRect(-128, -168, 256, 336, [128, 128, 4, 4]); g.clip(); rect(-140, -180, 280, 360, K.sky); at(20, -30, () => flat(starPath(78, 14, 0.76), K.sun), { r: t * 0.3 }); flat(disc(20, -30, 50), "#ffe9a6"); cut(() => { g.moveTo(-140, 80); g.quadraticCurveTo(-40, 20, 40, 80); g.quadraticCurveTo(90, 40, 140, 70); g.lineTo(140, 190); g.lineTo(-140, 190); }, "#69b578", 10); g.restore(); stroke([[0, -168], [0, 168]], K.paper, 14); stroke([[-128, 0], [128, 0]], K.paper, 14); cut(box(-170, 184, 340, 26, 6), K.paper, 8); }, { s });
const sceneRoom = (t) => {
  const f = P ? 1500 : 850; rect(0, 0, W, H, "#ffd58a"); sheet("wall", () => { for (let i = 0; i < 220; i++) { const x = (i % 11) * (W / 10) + (Math.floor(i / 11) % 2) * (W / 20), y = Math.floor(i / 11) * 110; at(x, y, () => flat(starPath(17, 8, 0.6), "rgba(245,138,60,.28)")); } });
  windowSun(P ? 250 : 330, P ? 960 : 520, P ? 1 : 0.86, t); cut(box(-40, f, W + 80, H), "#d96a57", 18); cut(() => g.ellipse(W / 2, f + (P ? 170 : 110), W * 0.42, P ? 110 : 70, 0, 0, TAU), K.teal, 12); flat(() => g.ellipse(W / 2, f + (P ? 170 : 110), W * 0.37, P ? 88 : 54, 0, 0, TAU), K.mint); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; at(W / 2 + Math.cos(a) * W * 0.32, f + (P ? 170 : 110) + Math.sin(a) * (P ? 70 : 42), () => flat(starPath(13, 8, 0.6), K.teal)); }
  const dx = P ? 850 : 1640, dh = P ? 560 : 500; cut(box(dx - 150, f - dh, 300, dh + 6, [20, 20, 0, 0]), K.brown, 14); flat(box(dx - 124, f - dh + 26, 248, dh - 20, [12, 12, 0, 0]), "#ffeec2"); glow(dx, f - dh / 2, 330, "255,240,190", 0.5);
  if (!P) { cut(box(620, 640, 330, 40, 8), K.brown, 8); cut(box(640, 676, 20, 180), K.brown, 6); cut(box(910, 676, 20, 180), K.brown, 6); [K.red, K.teal, K.blue, K.orange].forEach((c, i) => cut(box(650 + i * 34, 556 + i * 6, 28, 84 - i * 6, 3), c, 4)); bowl(860, 610, 0.7, t); }
  bunting(P ? 60 : 30, P ? 90 : 60, t); bulbs(P ? 230 : 150, 40, t);
  const S = P ? 1.2 : 1.02, y = f + (P ? 180 : 130), a1 = out(seg(t, 1.6, 0.8)), a2 = out(seg(t, 2.2, 0.8)), all = t > 3.1;
  if (a2 > 0) puppet(lerp(dx, P ? 830 : 1440, a2), y - (1 - a2) * 60, S * lerp(0.45, 1, a2), { ...NABIL, joy: 1, hop: a2 < 1 ? jump(t * 1.6, 0, 22) * (a2 > 0) : all ? jump(t, 1) : 0, la: all ? 2.5 : 1.0, ra: 2.5 + Math.sin(t * 10) * 0.25 }, t); if (a1 > 0) puppet(lerp(dx, P ? 560 : 1180, a1), y - (1 - a1) * 40 + 20, S * lerp(0.45, 1, a1), { ...RAFI, joy: 1, hop: a1 < 1 ? jump(t * 1.6, 0, 22) : all ? jump(t, 2) : 0, la: 2.4 + Math.sin(t * 9) * 0.25, ra: all ? 2.5 : 0.5 }, t);
  puppet(P ? 250 : 800, y + 10, S, { ...HERO, joy: t > 1.8, look: 1, hop: t > 1.8 ? jump(t, 0, all ? 46 : 20) : 0, la: t > 1.8 ? 2.5 - Math.sin(t * 9) * 0.2 : 0.3, ra: t > 1.8 ? 2.3 : 0.4 }, t);
  words("নতুন বাসায়", P ? 540 : 860, P ? 480 : 310, P ? 138 : 124, K.teal, t, 0.15); words("প্রথম ঈদ", P ? 540 : 860, P ? 650 : 455, P ? 150 : 132, K.red, t, 0.5); bubble("ঈদ মোবারক!", P ? 690 : 1500, P ? 985 : 440, P ? 78 : 74, K.red, K.paper, t, 2.7, P ? 60 : -50); confetti(t - 3.1, 60);
};

// ---------- 4. a knock at the door ----------
const sceneDoor = (t) => {
  const f = P ? 1520 : 880, dx = P ? 700 : 1240, dw = P ? 470 : 440, dh = P ? 800 : 640, op = inOut(seg(t, 1.0, 0.6)); rect(0, 0, W, H, "#57b8a0"); sheet("dw", () => { for (let i = 0; i < W / 90 + 1; i++) flat(box(i * 90, 0, 45, H), "rgba(255,255,255,.09)"); });
  cut(box(-40, f, W + 80, H), "#c9583f", 18); for (let i = 0; i < 8; i++) flat(box(0, f + 40 + i * 70, W, 5), "rgba(80,20,20,.18)");
  cut(box(dx - dw / 2 - 34, f - dh - 34, dw + 68, dh + 40, [34, 34, 0, 0]), K.paper, 16); rect(dx - dw / 2, f - dh, dw, dh + 2, "#ffe08a"); g.save(); g.beginPath(); g.rect(dx - dw / 2, f - dh, dw, dh + 4); g.clip(); at(dx, f - dh * 0.55, () => flat(starPath(dw * 0.75, 18, 0.72), "#ffd15c"), { r: t * 0.3 }); g.restore();
  at(dx, f - dh - 40, () => { for (let i = -5; i < 6; i++) cut(disc(i * (dw / 9.4), Math.cos(i * 0.32) * -10 + 34, 21), i % 2 ? K.orange : K.sun, 5); });
  const S = P ? 1.42 : 1.2, k2 = t > 1.5; if (op > 0.02) { puppet(dx + (P ? 24 : 20), f + 24, S, { ...CHACHA, joy: 1, la: 0.55, ra: 0.55, elbow: 1.25, hop: k2 ? jump(t, 0, 10) : 0, tilt: Math.sin(t * 3) * 0.06, front: () => bowl(0, -178, 0.95, t) }, t); }
  at(dx - dw / 2, 0, () => { cut(box(0, f - dh, dw, dh + 2), K.red, 14); for (const [a, b] of [[0.08, 0.05], [0.55, 0.05], [0.08, 0.5], [0.55, 0.5]]) cut(box(dw * a, f - dh + dh * b, dw * 0.37, dh * 0.4, 12), "#e8545c", 6); flat(disc(dw * 0.93, f - dh * 0.48, 15), K.sun); at(dw / 2, f - dh * 0.74, () => { cut(moonPath(50), K.gold, 6); }, { r: -0.5 }); }, { sx: lerp(1, 0.09, op), sy: 1 }); const kn = t < 1 && (t * 4) % 2 < 1 ? 6 : 0;
  puppet(P ? 235 : 840, f + (P ? 150 : 90), S * 1.02, { ...HERO, look: 1, joy: t > 1.7, hop: t > 3.2 ? jump(t, 0, 40) : 0, la: t > 3.2 ? 2.4 : 0.3, ra: t > 1.6 ? 2.2 + Math.sin(t * 8) * 0.2 : t > 0.4 ? 1.2 : 0.3, tilt: Math.sin(t * 3) * 0.05 }, t);
  for (let i = 0; i < 9; i++) { const a = (t - 3.7 - i * 0.22) / 1.8; if (a > 0 && a < 1) heart((P ? 330 : 780) + rnd(i) * (P ? 460 : 460), f - 330 - a * 520, 1 + rnd(i + 4), [K.red, K.pink, K.coral][i % 3], Math.sin(a * Math.PI)); }
  if (t < 1.35) { words("ঠক ঠক!", P ? 420 + kn : 560 + kn, P ? 460 : 300, 180, K.red, t, 0.05, { step: 0.28 }); } bubble("ঈদ মোবারক, বাবা!\nসেমাই এনেছি।", P ? 600 : 1270, P ? 560 : 262, P ? 88 : 72, K.emerald, K.paper, t, 1.6, P ? 120 : 40); bubble("ঈদ মোবারক, চাচা!", P ? 420 : 640, P ? 880 : 420, P ? 74 : 72, K.red, "#ffe9a6", t, 3.4, P ? -170 : 180);
};

// ---------- 5. hugs, semai and laughter ----------
const sceneParty = (t) => {
  const cy = P ? 1240 : 640, f = P ? 1660 : 930; rect(0, 0, W, H, K.orange); at(W / 2, cy, () => { [["#f79a4a", 1.35], ["#fbb35a", 1.05], ["#ffcb6e", 0.76], ["#ffe08f", 0.48]].forEach(([c, s], i) => at(0, 0, () => cut(starPath((P ? 1050 : 1150) * s, 22, 0.84), c, 20), { r: t * 0.12 * (i % 2 ? 1 : -1) })); });
  cut(() => { g.moveTo(-40, f - 30); g.quadraticCurveTo(W / 2, f - 100, W + 40, f - 30); g.lineTo(W + 40, H + 40); g.lineTo(-40, H + 40); }, K.teal, 20); for (let i = 0; i < 22; i++) at(rnd(i + 2) * W, f + 40 + rnd(i + 8) * (H - f), () => flat(starPath(13, 8, 0.6), K.mint)); bunting(P ? 50 : 24, P ? 100 : 60, t);
  const S = P ? 1.1 : 1.02, X = P ? [150, 930] : [330, 1590], sw = Math.sin((t * Math.PI) / BEAT) * 0.06;
  puppet(X[0], f - 10, S, { ...SHUVO, joy: 1, hop: jump(t, 0, 70), la: 2.6, ra: 2.4 + Math.sin(t * 10) * 0.3, tilt: sw }, t); puppet(X[1], f - 10, S, { ...CHACHA, joy: 1, hop: jump(t, 2.6, 40), la: 2.4 + Math.sin(t * 10) * 0.3, ra: 2.5, tilt: -sw }, t);
  if (!P) { puppet(610, f + 20, S, { ...RAFI, joy: 1, hop: jump(t, 1.4, 60), la: 2.5, ra: 1.1, elbow: -1, tilt: sw }, t); bowl(610 + 92, f - 206 - jump(t, 1.4, 60), 0.75, t); }
  // the hug
  const hx = P ? 540 : 1080, hk = out(seg(t, 0.3, 0.7)), hd = lerp(270, 70, hk); at(hx, f + 40, () => { puppet(-hd, 0, S * 1.16, { ...HERO, joy: 1, lean: 0.07 * hk, la: 0.12, ra: 1.15 * hk + 0.2, elbow: 0.1, tilt: 0.1 * hk }, t); puppet(hd, 6, S * 1.16, { ...NABIL, joy: 1, lean: -0.07 * hk, la: 1.15 * hk + 0.2, ra: 0.12, elbow: -0.5, tilt: -0.1 * hk }, t); }, { r: sw * 0.7 });
  for (let i = 0; i < 10; i++) { const a = (t * 0.5 + i / 10) % 1; heart(hx + (rnd(i) - 0.5) * 420, f - 420 - a * 420, 0.9 + rnd(i + 4) * 0.8, [K.red, K.pink, K.coral][i % 3], Math.sin(a * Math.PI) * clamp(t - 0.8)); } confetti(t + 2, 80);
  if (P) { words("কোলাকুলি, সেমাই", 540, 400, 124, K.red, t, 0.5, { step: 0.7 }); words("আর অনেক হাসি!", 540, 580, 136, K.teal, t, 2.1, { step: 0.18, wave: 8 }); } else { words("কোলাকুলি, সেমাই", 960, 250, 116, K.red, t, 0.5, { step: 0.7 }); words("আর অনেক হাসি!", 960, 400, 124, K.teal, t, 2.1, { step: 0.18, wave: 7 }); }
};

// ---------- 6. what a home means ----------
const sceneHouse = (t) => {
  sky("#7cc8ea", "#bfe7f0", "#fff0c9"); at(P ? 880 : 330, P ? 760 : 230, () => { cut(starPath(130, 16, 0.78), K.sun, 14); cut(disc(0, 0, 84), "#ffe9a6", 6); }, { r: t * 0.25 }); for (let i = 0; i < 4; i++) at(((i * W * 0.36 + t * 26) % (W * 1.3)) - 140, (P ? 640 : 120) + (i % 2) * 120, () => cut(() => { disc(-60, 0, 44)(); disc(0, -22, 60)(); disc(64, 0, 46)(); g.rect(-60, 0, 124, 44); }, K.paper, 10), { s: 0.9 });
  const base = P ? 1720 : 980; city("h1", base, P ? 460 : 340, "#9fd3c8", "#e8f7ee", 7); cut(box(-40, base, W + 80, 500), "#69b578", 16); const bx = P ? 200 : 1060, bw = 680, bh = P ? 830 : 800; cut(box(bx, base - bh, bw, bh + 10, 10), K.gold, 24); cut(box(bx - 26, base - bh - 34, bw + 52, 50, 10), K.red, 12);
  const F = [HERO, RAFI, NABIL, SHUVO, CHACHA, RAFI, HERO, SHUVO, NABIL]; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const i = r * 3 + c, k = seg(t, 0.5 + ((i * 4) % 9) * 0.16, 0.4), x = bx + 116 + c * 224, y = base - bh + 118 + r * 212; cut(box(x - 82, y - 92, 164, 172, [82, 82, 8, 8]), K.paper, 8); g.save(); g.beginPath(); g.roundRect(x - 68, y - 78, 136, 150, [68, 68, 2, 2]); g.clip(); rect(x - 80, y - 90, 160, 180, k > 0 ? "#ffe9a6" : "#8a6a4a"); if (k > 0) puppet(x, y + 330 - 330 * 0 + (1 - pop(k)) * 160 - 60, 0.86, { ...F[i], joy: 1, hop: jump(t, i, 14), la: i % 2 ? 2.7 + Math.sin(t * 9 + i) * 0.2 : 0.4, ra: i % 2 ? 0.4 : 2.7 + Math.sin(t * 9 + i) * 0.2, tilt: Math.sin(t * 5 + i) * 0.1 }, t); g.restore(); cut(box(x - 96, y + 76, 192, 22, 6), [K.coral, K.teal, K.blue][(r + c) % 3], 7); }
  cut(box(bx + bw / 2 - 62, base - 122, 124, 130, [62, 62, 0, 0]), K.brown, 8); flat(disc(bx + bw / 2 + 38, base - 56, 8), K.sun); for (let i = 0; i < 15; i++) cut(disc(bx + (i / 14) * bw, base - bh + 4 + Math.sin((i / 14) * Math.PI * 3) ** 2 * 14, 13), i % 2 ? K.orange : K.paper, 4);
  const x = P ? 540 : 540; words("ঘর মানে", x, P ? 230 : 430, P ? 128 : 120, K.blue, t, 0.15); words("একসাথে হাসার", x, P ? 400 : 590, P ? 128 : 116, K.red, t, 1.0); words("জায়গা।", x, P ? 570 : 750, P ? 128 : 120, K.red, t, 1.4);
};

// ---------- 7. Eid Mubarak ----------
const sceneEnd = (t) => {
  sky("#063b38", "#0f7668", "#58b38c"); stars(t, 40); const b = P ? 1500 : 860; at(W / 2, P ? 700 : 400, () => { for (let i = 0; i < 3; i++) at(0, 0, () => flat(starPath((P ? 700 : 760) - i * 150, 16, 0.8), "rgba(255,214,107,.07)"), { r: t * 0.08 * (i % 2 ? 1 : -1) }); });
  for (let i = 0; i < 9; i++) firework(W * (0.16 + rnd(i + 3) * 0.68), (P ? 560 : 260) + rnd(i + 12) * (P ? 700 : 300), seg(t, 0.8 + i * 0.75, 1.3), 170 + rnd(i) * 80, [K.coral, K.sun, K.mint, K.pink][i % 4], [K.paper, K.coral, K.sun][i % 3]);
  mosque("m7", b, P ? 1.12 : 0.92, "#0c5a50", "#ffd98a"); city("e1", b + 60, P ? 230 : 190, "#0a4a43", "#ffcf73", 23); cut(() => { g.moveTo(-40, b + 130); g.quadraticCurveTo(W / 2, b + 60, W + 40, b + 130); g.lineTo(W + 40, H + 40); g.lineTo(-40, H + 40); }, "#0a3d39", 18);
  const X = P ? [170, 360, 545, 730, 915] : [270, 440, 1480, 1650], n = P ? 5 : 4; [RAFI, HERO, CHACHA, NABIL, SHUVO].slice(0, n).forEach((o, i) => puppet(X[i], P ? 1810 - (i % 2) * 26 : 1040, P ? 0.82 : 0.68, { ...o, joy: 1, hop: jump(t, i, 34), la: 2.5 + Math.sin(t * 8 + i) * 0.22, ra: 2.5 - Math.sin(t * 8 + i) * 0.22, tilt: Math.sin(t * 4 + i) * 0.08 }, t));
  arch("a7", K.emerald, K.gold); const L = P ? [[140, 330, 0.95, K.coral], [940, 330, 0.95, K.plum]] : [[190, 210, 0.95, K.coral], [400, 90, 0.72, K.plum], [1520, 90, 0.72, K.blue], [1730, 210, 0.95, K.red]]; L.forEach(([x, l, s, c], i) => lantern(x, l * out(seg(t, 0.1 + i * 0.12, 0.9)), s, c, t, i)); if (P) { hangStar(300, 210, 36, K.sun, t, 1); hangStar(780, 210, 36, K.sun, t, 2); }
  crescent(W / 2, P ? 370 : 175, (P ? 112 : 80) * pop(seg(t, 0.2, 0.7))); words("ঈদ মোবারক", W / 2, P ? 760 : 460, P ? 178 : 200, [K.sun, K.orange], t, 0.6, { step: 0.3, wave: 6 }); const k = seg(t, 2.2, 0.55);
  if (k > 0) at(W / 2, P ? 950 : 600, () => { const w = P ? 760 : 780; cut(box(-w / 2, -72, w, 144, 72), K.paper, 16); at(-w / 2 + 84, 0, () => { cut(disc(0, 0, 50), "#0567cc", 5); flat(poly([[0, -30], [-32, -2], [-22, -2], [-22, 26], [-7, 26], [-7, 8], [7, 8], [7, 26], [22, 26], [22, -2], [32, -2]]), K.paper); }); g.font = `900 ${P ? 82 : 84}px InterV`; g.textAlign = "center"; g.fillStyle = "#0a4485"; g.fillText("BachelorNest", 56, 30); }, { s: pop(k) });
  if (P) { words("ঢাকায় ব্যাচেলরদের", 540, 1130, 76, K.paper, t, 2.9, { edge: null }); words("সিট, রুম ও ফ্ল্যাট", 540, 1240, 84, K.sun, t, 3.2, { edge: null }); } else words("ঢাকায় ব্যাচেলরদের সিট, রুম ও ফ্ল্যাট", 960, 755, 62, K.paper, t, 2.9, { edge: "#0a4a43", step: 0.08 });
};

// ---------- running order: coloured sheets of paper slide across between scenes ----------
const ORDER = [["moon", sceneMoon], ["night", sceneNight], ["room", sceneRoom], ["door", sceneDoor], ["party", sceneParty], ["house", sceneHouse], ["end", sceneEnd]], PAIR = [[], [K.plum, K.coral, K.sun], [K.teal, K.sun, K.coral], [K.red, K.paper, K.mint], [K.teal, K.sun, K.red], [K.blue, K.paper, K.sky], [K.emerald, K.gold, K.coral]];
export function draw(ctx, w, h, t) {
  bind(ctx, w, h); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; let i = 0; while (i < ORDER.length - 1 && t >= AT[ORDER[i + 1][0]]) i++;
  ctx.save(); ORDER[i][1](t - AT[ORDER[i][0]]); ctx.restore();
  const j = i < ORDER.length - 1 && AT[ORDER[i + 1][0]] - t < 0.5 ? i + 1 : t - AT[ORDER[i][0]] < 0.5 ? i : 0; if (j > 0) { const u = t - AT[ORDER[j][0]]; [2, 1, 0].forEach((q) => { const e = u / (0.3 + q * 0.09), x = Math.sign(e) * Math.abs(e) ** 2.2 * W * 1.35; cut(() => { const a = x - W * 0.24, b = x + W * 1.24, n = P ? 10 : 7, s = H / n; g.moveTo(a, -60); for (let r = -1; r <= n; r++) g.quadraticCurveTo(a - 70, (r + 0.5) * s, a, (r + 1) * s); g.lineTo(b, H + 60); for (let r = n; r >= -1; r--) g.quadraticCurveTo(b + 70, (r + 0.5) * s, b, r * s); g.closePath(); }, PAIR[j][q], 26); }); }
  grain();
}
