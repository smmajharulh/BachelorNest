// BachelorNest promo, second look: Dhaka rickshaw art. Same words and story as scenes.js, everything repainted.
// Enamel colours, black outlines, lotus borders, hand-lettered signs. Every frame is a pure function of time.
import { BEAT, BAR, bind, g, W, H, P, clamp, lerp, seg, out, inOut, back, rnd, at, rr, rect, circ, line, poly, txt, width, rickshaw } from "./scenes.js";

export const BARS = { wall: 0, chat: 2, logo: 4, search: 6, map: 9, benefits: 11, home: 13, end: 16 };
export const DURATION = BAR * BARS.end + 0.6;

const K = { ink: "#1b1026", pink: "#e8197f", rose: "#ff6fb0", sun: "#ffc91f", orange: "#ff8a1c", green: "#0a8f4a", leaf: "#37b54a", red: "#e2231a", teal: "#0aa6b8", sky: "#5fd0e6", blue: "#1c3fa8", navy: "#1a1550", plum: "#4b1561", cream: "#fff3d6", white: "#ffffff" };
const TAU = Math.PI * 2;

// ---------- brushwork ----------
/** Fill a path, then outline it the way panel painters do. */
const ol = (path, fill, lw = 7, col = K.ink) => { g.beginPath(); path(); if (fill) { g.fillStyle = fill; g.fill(); } if (lw) { g.strokeStyle = col; g.lineWidth = lw; g.lineJoin = "round"; g.lineCap = "round"; g.stroke(); } };
const obox = (x, y, w, h, r, fill, lw = 7) => ol(() => g.roundRect(x, y, w, h, r), fill, lw);
const ocirc = (x, y, r, fill, lw = 7) => ol(() => g.arc(x, y, r, 0, TAU), fill, lw);
const opoly = (pts, fill, lw = 7) => ol(() => { pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); }, fill, lw);
const grad = (y0, y1, a, b) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
const pop = (k) => Math.max(0.001, back(k));

const burst = (cx, cy, a, b, rot = 0, n = 18) => {
  rect(0, 0, W, H, a); const R = Math.hypot(W, H);
  g.beginPath(); for (let i = 0; i < n; i++) { const q = rot + (i / n) * TAU; g.moveTo(cx, cy); g.lineTo(cx + Math.cos(q) * R, cy + Math.sin(q) * R); g.lineTo(cx + Math.cos(q + Math.PI / n) * R, cy + Math.sin(q + Math.PI / n) * R); g.closePath(); }
  g.fillStyle = b; g.fill();
};
const petal = (l, w, fill, hi, lw = 5) => {
  ol(() => { g.moveTo(0, 0); g.bezierCurveTo(-w, -l * 0.35, -w * 0.75, -l * 0.8, 0, -l); g.bezierCurveTo(w * 0.75, -l * 0.8, w, -l * 0.35, 0, 0); }, fill, lw);
  if (hi) for (const s of [-0.28, 0, 0.28]) { g.beginPath(); g.moveTo(w * s * 0.8, -l * 0.42); g.quadraticCurveTo(w * s * 1.1, -l * 0.66, w * s * 0.35, -l * 0.86); g.strokeStyle = hi; g.lineWidth = Math.max(2, l * 0.03); g.lineCap = "round"; g.stroke(); }
};
const flower = (x, y, r, c1, c2, n = 8, rot = 0, s = 1) => at(x, y, () => {
  for (let i = 0; i < n; i++) at(0, 0, () => petal(r, r * 0.42, c1, K.white, Math.max(3, r * 0.05)), { r: (i / n) * TAU });
  for (let i = 0; i < n; i++) at(0, 0, () => petal(r * 0.62, r * 0.28, c2, null, Math.max(2, r * 0.04)), { r: ((i + 0.5) / n) * TAU });
  ocirc(0, 0, r * 0.2, K.sun, Math.max(3, r * 0.05));
}, { r: rot, s });
const lotus = (x, y, s, k = 1, c1 = K.rose, c2 = K.pink) => at(x, y, () => {
  for (const d of [-1, 1]) at(0, 0, () => petal(120, 40, K.leaf, "#c9f08a"), { r: d * 1.42 });
  for (const a of [-1.05, 1.05, -0.7, 0.7]) at(0, 0, () => petal(112, 34, c2, K.white), { r: a * k });
  for (const a of [-0.36, 0.36]) at(0, 0, () => petal(122, 36, c1, K.white), { r: a * k });
  petal(128, 36, "#ffd3e6", K.pink);
}, { s });

/** Hand-lettered sign text: words pop in one by one, with an extruded shadow. Never split inside a word. */
const sign = (s, x, y, size, c, t, t0, { al = "center", step = 0.1, d = 0.42, w = 700, fam, ext = 0.09, edge = K.white, side = K.ink } = {}) => {
  const ws = s.split(" "), sp = width(" ", size, w, fam), wd = ws.map((q) => width(q, size, w, fam)), total = wd.reduce((a, b) => a + b, 0) + sp * (ws.length - 1);
  let cx = al === "center" ? x - total / 2 : x;
  ws.forEach((q, i) => {
    const k = seg(t, t0 + i * step, d), mid = cx + wd[i] / 2; cx += wd[i] + sp; if (k <= 0) return;
    at(mid, y - size * 0.3, () => {
      const by = size * 0.3, e = Math.round(size * ext); txt("", 0, 0, size, "#000", { al: "center", w, fam });
      g.lineJoin = "round"; g.strokeStyle = side; g.lineWidth = size * 0.17; for (let n = e; n >= 0; n -= 3) g.strokeText(q, n, by + n);
      if (edge) { g.strokeStyle = edge; g.lineWidth = size * 0.07; g.strokeText(q, 0, by); }
      g.fillStyle = Array.isArray(c) ? grad(by - size * 0.75, by + size * 0.2, c[0], c[1]) : c; g.fillText(q, 0, by);
    }, { s: pop(k), r: (1 - out(k)) * (i % 2 ? 0.5 : -0.5) });
  });
};
const GOLD = ["#fff27a", "#ffb300"], HOT = ["#ff5aa8", "#d3106a"], RED = ["#ff5a36", "#cf1414"], BLUE = ["#2f7bff", "#12329a"], LIME = ["#eaff8a", "#69c92f"];

const ribbon = (x, y, w, h, fill, dark, r = 0, s = 1) => at(x, y, () => {
  for (const d of [-1, 1]) { opoly([[d * (w / 2 - 50), -h / 2 + 26], [d * (w / 2 + 62), -h / 2 + 26], [d * (w / 2 + 28), 26], [d * (w / 2 + 62), h / 2 + 26], [d * (w / 2 - 50), h / 2 + 26]], dark); }
  obox(-w / 2, -h / 2, w, h, 12, fill, 8); g.setLineDash([2, 20]); line([[-w / 2 + 22, -h / 2 + 17], [w / 2 - 22, -h / 2 + 17]], K.sun, 8); line([[-w / 2 + 22, h / 2 - 17], [w / 2 - 22, h / 2 - 17]], K.sun, 8); g.setLineDash([]);
}, { r, s });

// ---------- the painted tin frame and enamel texture (drawn once per size and colour) ----------
const cache = new Map();
const baked = (key, fn) => {
  const id = `${key}-${W}x${H}`; if (cache.has(id)) return cache.get(id);
  const c = new OffscreenCanvas(W, H), o = c.getContext("2d"), was = [g, W, H]; bind(o, W, H); fn(o); bind(...was); cache.set(id, c); return c;
};
const frame = (a, b, c) => g.drawImage(baked(`f${a}${b}${c}`, (o) => {
  const m = 46; o.beginPath(); o.rect(0, 0, W, H); o.roundRect(m, m, W - 2 * m, H - 2 * m, 34); o.fillStyle = a; o.fill("evenodd");
  const step = (len) => { const n = Math.round((len - 2 * m) / 54); return [n, (len - 2 * m) / n]; };
  const side = (len, tf) => { const [n, d] = step(len); for (let i = 0; i < n; i++) tf(m + (i + 0.5) * d, i, d); };
  const scal = (x, y, r, i, d) => at(x, y, () => { ol(() => { g.arc(0, 0, d / 2 - 1, 0, Math.PI); g.closePath(); }, i % 2 ? b : c, 4); circ(0, 9, 5, K.white); circ(0, -22, 8, i % 2 ? c : b); }, { r });
  side(W, (x, i, d) => { scal(x, m, 0, i, d); scal(x, H - m, Math.PI, i, d); }); side(H, (y, i, d) => { scal(m, y, -Math.PI / 2, i, d); scal(W - m, y, Math.PI / 2, i, d); });
  o.strokeStyle = K.ink; o.lineWidth = 6; o.strokeRect(3, 3, W - 6, H - 6);
  for (const [x, y] of [[62, 62], [W - 62, 62], [62, H - 62], [W - 62, H - 62]]) flower(x, y, 74, b, c, 8, 0.2);
}), 0, 0);
const enamel = () => g.drawImage(baked("tex", (o) => {
  for (let i = 0; i < 900; i++) { const x = rnd(i) * W, y = rnd(i + 0.5) * H, l = 60 + rnd(i + 3) * 260; o.strokeStyle = rnd(i + 7) > 0.5 ? `rgba(255,255,255,${0.01 + rnd(i + 9) * 0.03})` : `rgba(40,10,40,${0.02 + rnd(i + 9) * 0.05})`; o.lineWidth = 2 + rnd(i + 4) * 7; o.lineCap = "round"; o.beginPath(); o.moveTo(x, y); o.quadraticCurveTo(x + l / 2, y + rnd(i + 5) * 22 - 11, x + l, y + rnd(i + 6) * 16 - 8); o.stroke(); }
  for (let i = 0; i < 260; i++) { o.fillStyle = `rgba(40,15,30,${0.08 + rnd(i) * 0.14})`; o.beginPath(); o.arc(rnd(i + 21) * W, rnd(i + 22) * H, 0.8 + rnd(i + 23) * 2.2, 0, TAU); o.fill(); }
  const v = o.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.5, W / 2, H / 2, Math.hypot(W, H) * 0.56); v.addColorStop(0, "rgba(30,5,40,0)"); v.addColorStop(1, "rgba(30,5,40,.28)"); o.fillStyle = v; o.fillRect(0, 0, W, H);
}), 0, 0);

// ---------- cast ----------
/** Film-poster portrait in a petal medallion. mood -1 sad … 1 happy; open = mouth. */
const portrait = (x, y, r, o, t) => at(x, y, () => {
  for (let i = 0; i < 16; i++) at(0, 0, () => petal(136, 24, i % 2 ? o.a : o.b, null, 4), { r: (i / 16) * TAU + t * 0.25 });
  ocirc(0, 0, 104, o.bg); g.save(); g.beginPath(); g.arc(0, 0, 100, 0, TAU); g.clip();
  const sk = o.skin, m = o.mood, blink = Math.sin(t * 1.7 + (o.old ? 2 : 0)) > 0.985 ? 0.15 : 1;
  ol(() => { g.moveTo(-96, 120); g.quadraticCurveTo(-88, 52, -26, 46); g.lineTo(26, 46); g.quadraticCurveTo(88, 52, 96, 120); }, o.shirt, 5);
  obox(-20, 22, 40, 40, 12, sk, 5); opoly([[-24, 46], [0, 74], [-34, 70]], K.white, 4); opoly([[24, 46], [0, 74], [34, 70]], K.white, 4);
  ocirc(-51, -10, 11, sk, 5); ocirc(51, -10, 11, sk, 5);
  ol(() => { g.moveTo(-50, -30); g.bezierCurveTo(-52, 22, -26, 46, 0, 46); g.bezierCurveTo(26, 46, 52, 22, 50, -30); g.bezierCurveTo(46, -76, -46, -76, -50, -30); }, sk, 5);
  g.globalAlpha *= 0.5; circ(-30, 10, 13, "#ff6f61"); circ(30, 10, 13, "#ff6f61"); g.globalAlpha *= 2;
  if (o.old) { ol(() => { g.arc(0, -34, 52, Math.PI * 0.98, Math.PI * 1.24); g.quadraticCurveTo(-46, -40, -44, -18); g.closePath(); }, o.hair, 4); ol(() => { g.arc(0, -34, 52, Math.PI * 1.76, Math.PI * 2.02); g.lineTo(44, -18); g.quadraticCurveTo(46, -40, 36, -66); g.closePath(); }, o.hair, 4); ol(() => { g.moveTo(-46, -52); g.quadraticCurveTo(0, -104, 46, -52); g.quadraticCurveTo(0, -66, -46, -52); }, K.white, 5); }
  else ol(() => { g.moveTo(-54, -22); g.bezierCurveTo(-66, -90, -10, -100, 6, -88); g.bezierCurveTo(48, -100, 62, -52, 53, -22); g.quadraticCurveTo(44, -50, 20, -52); g.quadraticCurveTo(-14, -48, -30, -58); g.quadraticCurveTo(-46, -48, -54, -22); }, o.hair, 5);
  for (const d of [-1, 1]) {
    at(d * 21, -13, () => { ol(() => { g.moveTo(-15, 2); g.quadraticCurveTo(0, -14, 15, 2); g.quadraticCurveTo(0, 12, -15, 2); }, K.white, 3.5); circ((o.look ?? 0) * 4, 0, 6, K.ink); circ((o.look ?? 0) * 4 + 2, -2, 2, K.white); }, { sx: 1, sy: blink });
    line([[d * 8, -30 - m * 2 + (m < 0 ? -(o.old ? -6 : 6) : 0)], [d * 22, -36 - m * 2], [d * 38, -29 + (m < 0 && !o.old ? 5 : 0)]], o.old ? "#8d8d99" : K.ink, 6);
  }
  line([[0, -8], [6, 10], [-3, 11]], "#7a3b1e", 4);
  if (o.old) ol(() => { g.moveTo(0, 15); g.quadraticCurveTo(-16, 10, -31, 24); g.quadraticCurveTo(-14, 27, 0, 22); g.quadraticCurveTo(14, 27, 31, 24); g.quadraticCurveTo(16, 10, 0, 15); }, "#e9e9ef", 3.5);
  const op = o.open * (0.5 + 0.5 * Math.abs(Math.sin(t * 13)));
  if (op > 0.1) ol(() => g.ellipse(0, 32, 11, 3 + op * 7, 0, 0, TAU), "#a3122a", 3.5); else { g.beginPath(); g.moveTo(-14, 30 - m * 2); g.quadraticCurveTo(0, 30 + m * 11, 14, 30 - m * 2); g.strokeStyle = "#a3122a"; g.lineWidth = 6; g.lineCap = "round"; g.stroke(); }
  if (o.tear > 0) ol(() => { g.moveTo(26, -2 + o.tear * 22); g.quadraticCurveTo(18, 16 + o.tear * 22, 26, 18 + o.tear * 22); g.quadraticCurveTo(34, 16 + o.tear * 22, 26, -2 + o.tear * 22); }, K.sky, 3);
  g.restore(); ol(() => g.arc(0, 0, 104, 0, TAU), null, 7);
}, { s: (r / 136) * (o.s ?? 1) });
const HERO = { skin: "#d98a52", hair: "#1d1430", shirt: K.orange, bg: K.sky, a: K.pink, b: K.sun, mood: 1, open: 0 };
const LORD = { skin: "#c67a48", hair: "#e4e4ec", shirt: K.white, bg: K.leaf, a: K.sun, b: K.teal, mood: 0, open: 0, old: 1 };

const peacock = (x, y, s, dir, k, t) => at(x, y, () => {
  const n = 13;
  for (let i = 0; i < n; i++) { const a = lerp(-0.5, -0.5 - 2.0 * k, i / (n - 1)) + Math.sin(t * 2 + i * 0.5) * 0.02; at(0, 0, () => { line([[0, 0], [0, -250]], K.ink, 9); line([[0, 0], [0, -250]], K.leaf, 4); for (let q = 0; q < 5; q++) for (const d of [-1, 1]) line([[0, -90 - q * 28], [d * 17, -112 - q * 28]], K.leaf, 5); ol(() => g.ellipse(0, -262, 27, 38, 0, 0, TAU), K.leaf, 5); ol(() => g.ellipse(0, -258, 18, 25, 0, 0, TAU), K.sun, 0); ol(() => g.ellipse(0, -254, 11, 15, 0, 0, TAU), K.blue, 0); }, { r: a, s: i % 2 ? 1 : 0.82 }); }
  line([[-6, 40], [-10, 96], [-26, 100]], K.ink, 9); line([[16, 40], [18, 96], [2, 100]], K.ink, 9);
  ol(() => { g.moveTo(-60, -6); g.bezierCurveTo(-50, 62, 60, 66, 66, -4); g.bezierCurveTo(68, -50, 42, -78, 60, -118); g.bezierCurveTo(72, -146, 34, -160, 22, -132); g.bezierCurveTo(4, -88, 6, -50, -60, -6); }, K.blue, 7);
  g.beginPath(); for (let i = 0; i < 9; i++) g.roundRect(-30 + (i % 3) * 26 + Math.floor(i / 3) * 6, -8 + Math.floor(i / 3) * 14, 16, 7, 4); g.fillStyle = K.sky; g.fill();
  opoly([[62, -138], [92, -128], [60, -122]], K.sun, 5); circ(46, -134, 9, K.white); circ(48, -134, 5, K.ink);
  for (let i = -1; i < 2; i++) { line([[40, -152], [38 + i * 16, -188]], K.ink, 5); ocirc(38 + i * 16, -192, 7, K.pink, 4); }
}, { sx: s * dir, sy: s });

/** The shared rickshaw, given a painter's outline and a string of flowers. */
let ride;
const rick = (x, y, s, dist, t) => {
  const w = Math.ceil(760 * s), h = Math.ceil(460 * s), was = [g, W, H]; if (!ride || ride.a.width !== w) ride = { a: new OffscreenCanvas(w, h), b: new OffscreenCanvas(w, h) };
  const a = ride.a.getContext("2d"), b = ride.b.getContext("2d"); a.clearRect(0, 0, w, h);
  bind(a, W, H); rickshaw(230 * s, h - 24 * s, s, dist, t); bind(...was);
  b.globalCompositeOperation = "copy"; b.drawImage(ride.a, 0, 0); b.globalCompositeOperation = "source-in"; b.fillStyle = K.ink; b.fillRect(0, 0, w, h);
  const X = x - 230 * s, Y = y - h + 24 * s; for (let i = 0; i < 12; i++) g.drawImage(ride.b, X + Math.cos((i / 12) * TAU) * 5, Y + Math.sin((i / 12) * TAU) * 5); g.drawImage(ride.a, X, Y);
};

const pond = (y, t) => {
  for (let r = 0; r < 4; r++) ol(() => { g.moveTo(-20, H + 20); for (let x = -20; x <= W + 60; x += 60) g.quadraticCurveTo(x - 30, y + r * 44 - 24, x, y + r * 44 + Math.sin(t * 2 + r) * 4); g.lineTo(W + 20, H + 20); }, [K.sky, K.teal, "#0b86b0", K.blue][r], 5);
  const n = P ? 3 : 5; for (let i = 0; i < n; i++) lotus((W * (i + 0.5)) / n, y + 66 + (i % 2) * 34 + Math.sin(t * 2 + i) * 5, P ? 1.05 : 0.72);
};
const emblem = (x, y, s, t, k = 1) => at(x, y, () => {
  for (let i = 0; i < 14; i++) at(0, 0, () => petal(168, 34, i % 2 ? K.pink : K.teal, K.white), { r: (i / 14) * TAU + t * 0.3 });
  ocirc(0, 0, 108, K.sun, 8); ocirc(0, 0, 86, K.blue, 6);
  opoly([[0, -58], [-60, -6], [-42, -6], [-42, 48], [-13, 48], [-13, 14], [13, 14], [13, 48], [42, 48], [42, -6], [60, -6]], K.white, 6);
}, { s: s * pop(k) });

// ---------- scene 1: signs on the wire ----------
const sceneWall = (t) => {
  const b = t / BEAT, st = seg(b, 5, 0.35), shake = b > 5.12 && b < 6 ? Math.exp(-(b - 5.12) * 6) : 0;
  g.save(); g.translate(Math.sin(t * 90) * 15 * shake, Math.cos(t * 77) * 12 * shake);
  burst(P ? 540 : 620, P ? 1100 : 560, K.sun, "#ffb01f", t * 0.05);
  pond(P ? 1650 : 930, t);
  if (P) { sign("ঢাকায় বাসা", 540, 330, 164, HOT, t, -1); sign("খুঁজছেন?", 540, 530, 164, BLUE, t, -1); } else { sign("ঢাকায় বাসা", 500, 440, 156, HOT, t, -1); sign("খুঁজছেন?", 500, 640, 156, BLUE, t, -1); }
  const p = P ? [[300, 700], [780, 740], [300, 1130], [780, 1170]] : [[1170, 130], [1630, 130], [1170, 540], [1630, 540]];
  const wy = P ? 630 : 92, x0 = P ? 40 : 930; line([[x0, wy - 10], [P ? 540 : 1400, wy + 14], [W - 40, wy - 10]], K.ink, 9);
  const set = [
    { big: "TO-LET", lat: 1, sz: 82, bg: K.white, col: K.red, l1: "২ রুমের বাসা ভাড়া", l2: "শুধু ফ্যামিলি" }, { big: "টু-লেট", sz: 112, bg: "#a8ecf5", col: K.blue, l1: "ফ্ল্যাট ভাড়া হবে", l2: "ছোট ফ্যামিলি" },
    { big: "বাসা ভাড়া", sz: 84, bg: "#d8f5a6", col: "#07703a", l1: "১ তারিখ হইতে", l2: "ফ্যামিলির জন্য" }, { big: "টু-লেট", sz: 112, bg: "#ffd0e4", col: K.pink, l1: "৩য় তলা, দক্ষিণমুখী", l2: "ফ্যামিলি বাসা" },
  ];
  set.forEach((o, i) => {
    const k = seg(b, i ? i : -1, 0.8); if (k <= 0) return; const [x, y] = p[i], sw = Math.sin(t * 2.4 + i * 1.3) * 0.025 + Math.exp(-Math.max(0, b - (i ? i : -1)) * 1.1) * Math.sin(t * 9) * 0.12;
    at(x, y - (1 - out(k)) * 900, () => {
      line([[-150, -80], [-150, 34]], K.ink, 7); line([[150, -80], [150, 34]], K.ink, 7);
      obox(-216, 26, 432, 336, 20, o.col, 8); obox(-196, 46, 392, 296, 12, o.bg, 5); for (const [q, w] of [[-172, 70], [172, 70], [-172, 318], [172, 318]]) flower(q, w, 26, o.col, K.sun, 6);
      txt(o.big, 0, 162, o.sz, o.col, { al: "center", w: o.lat ? 900 : 700, fam: o.lat ? "InterV" : undefined }); g.setLineDash([2, 18]); line([[-160, 194], [160, 194]], o.col, 8); g.setLineDash([]);
      txt(o.l1, 0, 252, 44, K.ink, { al: "center" }); txt(o.l2, 0, 318, 48, o.col, { al: "center" });
    }, { r: sw });
  });
  if (st > 0) at(P ? 540 : 1400, P ? 1110 : 520, () => { ribbon(0, 0, 800, 250, K.red, "#9c0f12"); sign("ব্যাচেলর নয়!", 0, 50, 146, K.white, t, -9, { edge: null }); }, { r: -0.1, s: lerp(2.6, 1, out(st)), a: clamp(st * 4) });
  g.restore();
};

// ---------- scene 2: the same reply every time ----------
const sceneChat = (t) => {
  const b = t / BEAT, no = b > 5; burst(W / 2, H * 0.4, K.plum, "#5e1f78", -t * 0.05);
  for (let i = 0; i < 16; i++) flower(rnd(i + 3) * W, rnd(i + 40) * H, 24 + rnd(i) * 16, "#7c2f96", "#93409f", 6, t * 0.3 + i);
  if (P) { sign("প্রতিবার", 540, 260, 118, GOLD, t, 0, { edge: K.red }); sign("একই উত্তর", 540, 410, 118, HOT, t, 0.12); } else { sign("প্রতিবার", 500, 270, 138, GOLD, t, 0, { edge: K.red }); sign("একই উত্তর", 500, 440, 138, HOT, t, 0.12); }
  const A = P ? [280, 640] : [300, 700], B = P ? [800, 640] : [715, 700], r = P ? 175 : 165, sad = seg(b, 5.1, 0.8), talk = (a, d = 1.1) => (b > a && b < a + d ? 1 : 0);
  portrait(...A, r, { ...HERO, look: 1, s: pop(seg(t, 0.1, 0.5)), mood: lerp(0.8, -1, sad), open: talk(0.5) || talk(2.75), tear: seg(b, 5.8, 1.6) }, t);
  portrait(...B, r, { ...LORD, look: -1, s: pop(seg(t, 0.25, 0.5)), mood: lerp(0.4, -1, seg(b, 3.6, 0.6)), open: talk(1.5) || talk(5, 1.6), bg: no ? K.red : K.leaf }, t);
  at(B[0], B[1] + r + 24, () => { obox(-140, -38, 280, 76, 38, K.sun, 6); txt("বাড়িওয়ালা", 0, 16, 46, K.ink, { al: "center" }); }, { s: pop(seg(t, 0.4, 0.4)) });
  const x0 = P ? 100 : 990, x1 = P ? 980 : 1820, y0 = P ? 910 : 130, st = P ? 170 : 178;
  [["ভাইয়া, বাসাটা কি খালি আছে?", 1, 0.5, "#ffe48a"], ["জি, আছে। ফ্যামিলি তো?", 0, 1.5, K.white], ["না ভাইয়া, আমি ব্যাচেলর।", 1, 2.75, "#ffe48a"], ["সরি, ব্যাচেলর ভাড়া দিই না।", 0, 5, K.red]].forEach(([s, me, at0, col], i) => {
    const k = seg(b, at0, 0.5), w = width(s, 52) + 84, x = me ? x0 : x1; if (k <= 0) return; const j = i === 3 ? Math.sin(t * 60) * 10 * Math.exp(-(b - 5) * 3) : 0;
    at(x + j, y0 + i * st + 60, () => { const d = me ? 1 : -1, L = me ? 0 : -w; ol(() => { g.roundRect(L, -60, w, 120, 40); }, col, 8); poly([[d * 50, 52], [d * 100, 52], [d * 34, 92]], col); line([[d * 52, 60], [d * 34, 92], [d * 98, 60]], K.ink, 8); poly([[d * 56, 46], [d * 94, 46], [d * 75, 62]], col); txt(s, L + 42, 18, 52, i === 3 ? K.white : K.ink); }, { s: pop(k) });
  });
  if (b > 3.6 && b < 5) at(x1, y0 + 3 * st + 60, () => { obox(-190, -50, 190, 100, 40, K.white, 8); for (let i = 0; i < 3; i++) flower(-145 + i * 50, 4 - Math.max(0, Math.sin(t * 11 - i * 0.9)) * 14, 18, K.pink, K.sun, 6); });
  const q = seg(b, 6.3, 0.5); if (q > 0) at(P ? 540 : 1405, y0 + 4 * st + (P ? 90 : 48), () => { g.setLineDash([16, 14]); ol(() => g.roundRect(-260, -52, 520, 104, 52), "#6d2a88", 6, K.rose); g.setLineDash([]); txt("আবার খুঁজতে হবে…", 0, 17, 50, "#ffd3e6", { al: "center" }); }, { s: pop(q) });
};

// ---------- scene 3: the name, between two peacocks ----------
const sceneLogo = (t) => {
  burst(W / 2, P ? 420 : 215, K.teal, "#12b8c4", t * 0.12, 22);
  const by = P ? 1700 : 960; ol(() => { g.moveTo(-20, by); g.quadraticCurveTo(W / 2, by - 50, W + 20, by); g.lineTo(W + 20, H + 20); g.lineTo(-20, H + 20); }, K.green, 8);
  const k = out(seg(t, 0.5, 1.1));
  if (P) { peacock(300, 1390, 1.12, 1, k, t); peacock(780, 1390, 1.12, -1, k, t + 1); lotus(540, 1500, 1.35, out(seg(t, 0.6, 0.8))); } else { peacock(330, 700, 1.02, 1, k, t); peacock(1590, 700, 1.02, -1, k, t + 1); }
  emblem(W / 2, P ? 380 : 220, P ? 1.15 : 0.82, t, seg(t, 0.25, 0.5));
  sign("BachelorNest", W / 2, P ? 740 : 500, P ? 116 : 146, GOLD, t, 0.55, { w: 900, fam: "InterV", edge: K.red });
  if (P) { sign("ব্যাচেলরদের বাসা খোঁজা", 540, 890, 82, K.white, t, 1.0, { edge: null }); sign("এখন সহজ", 540, 1030, 104, HOT, t, 1.3); } else { sign("ব্যাচেলরদের বাসা খোঁজা", 960, 635, 78, K.white, t, 1.0, { edge: null }); sign("এখন সহজ", 960, 770, 100, HOT, t, 1.3); }
  const x = lerp(-420, W + 420, seg(t, 0.2, BAR * 2 - 0.1)); rick(x, P ? 1800 : 1022, P ? 1.05 : 0.6, x, t);
};

// ---------- scene 4: search, then rooms ----------
const hand = (x, y, press) => at(x, y, () => {
  ol(() => { g.moveTo(-14, 8); g.quadraticCurveTo(0, -12, 14, 8); g.lineTo(16, 62); g.lineTo(62, 74); g.quadraticCurveTo(82, 82, 78, 108); g.lineTo(68, 158); g.lineTo(-6, 158); g.lineTo(-46, 104); g.quadraticCurveTo(-44, 84, -24, 92); g.lineTo(-14, 100); g.closePath(); }, "#d98a52", 7);
  for (let i = 0; i < 3; i++) line([[24 + i * 17, 84 + i * 3], [23 + i * 17, 104 + i * 3]], K.ink, 4); obox(-16, 154, 94, 44, 8, K.pink, 6); circ(0, 14, 6, "#ffd9c0");
}, { s: 1.15 - 0.16 * press, r: -0.28 });
const roomArt = (w, h, v, t) => {
  rect(0, 0, w, h, [K.sky, "#ffb74a", "#a6e07a"][v]); for (let i = 0; i < 40; i++) circ(((i % 10) + (Math.floor(i / 10) % 2) * 0.5) * (w / 9.5), 30 + Math.floor(i / 10) * h * 0.18, 5, "rgba(255,255,255,.55)");
  g.save(); g.beginPath(); g.rect(0, h * 0.76, w, h * 0.3); g.clip(); for (let i = 0; i < 14; i++) rect((i * w) / 14, h * 0.76, w / 14 + 1, h, i % 2 ? K.red : K.sun); g.restore(); line([[0, h * 0.76], [w, h * 0.76]], K.ink, 6);
  const f = v === 1; at(f ? w : 0, 0, () => {
    const wx = w * 0.6, ww = w * 0.32, wh = h * 0.42; obox(wx, h * 0.12, ww, wh, 6, "#ffe98a", 6); circ(wx + ww / 2, h * 0.12 + wh * 0.62, wh * 0.2, K.orange); rect(wx + 4, h * 0.12 + wh * 0.66, ww - 8, wh * 0.3, K.leaf); line([[wx + ww / 2, h * 0.12], [wx + ww / 2, h * 0.12 + wh]], K.ink, 5); line([[wx, h * 0.12 + wh / 2], [wx + ww, h * 0.12 + wh / 2]], K.ink, 5);
    for (const d of [0, 1]) ol(() => { const q = wx + d * ww, s = d ? -1 : 1; g.moveTo(q - s * 12, h * 0.09); g.lineTo(q + s * ww * 0.3, h * 0.09); g.quadraticCurveTo(q + s * ww * 0.24, h * 0.4, q - s * 12, h * 0.56); g.closePath(); }, K.pink, 5);
    const bx = w * 0.05, bw = w * 0.5, by = h * 0.6; obox(bx, by - h * 0.18, 18, h * 0.42, 6, "#9a4d1c", 5); obox(bx + bw - 18, by - h * 0.04, 18, h * 0.28, 6, "#9a4d1c", 5); obox(bx + 8, by, bw - 16, h * 0.13, 8, K.white, 5); obox(bx + bw * 0.3, by - 8, bw * 0.68, h * 0.15, 10, [K.pink, K.blue, K.orange][v], 5); for (let i = 0; i < 4; i++) flower(bx + bw * (0.4 + i * 0.155), by + h * 0.065, 15, K.sun, K.white, 6); obox(bx + 20, by - h * 0.06, bw * 0.2, h * 0.09, 12, K.sun, 5);
    obox(w * 0.66, h * 0.66, w * 0.28, 12, 3, "#9a4d1c", 5); [K.red, K.green, K.blue].forEach((c, i) => obox(w * 0.7 + i * 20, h * 0.66 - 50 + i * 6, 17, 50 - i * 6, 2, c, 4)); for (const q of [0.68, 0.92]) line([[w * q, h * 0.68], [w * q, h * 0.86]], K.ink, 9);
  }, { sx: f ? -1 : 1, sy: 1 });
  const c = Math.cos(t * 16 + v), fx = w * 0.45; line([[fx, 0], [fx, h * 0.1]], K.ink, 6); obox(fx - 70 * Math.abs(c) - 8, h * 0.1, 140 * Math.abs(c) + 16, 13, 6, K.white, 4); ocirc(fx, h * 0.12, 11, K.red, 4);
};
const card = (x, y, w, ih, o, v, t, k) => {
  if (k <= 0) return; const h = ih + (P ? 236 : 262), col = [K.pink, K.blue, K.orange][v];
  at(x + w / 2, y + h / 2, () => { g.translate(-w / 2, -h / 2);
    obox(10, 14, w, h, 30, K.ink, 6); obox(0, 0, w, h, 30, col, 8); obox(16, 16, w - 32, h - 32, 18, K.cream, 5);
    g.save(); g.beginPath(); g.roundRect(18, 18, w - 36, ih, [16, 16, 0, 0]); g.clip(); g.translate(18, 18); roomArt(w - 36, ih, v, t); g.restore(); line([[18, ih + 18], [w - 18, ih + 18]], K.ink, 6);
    at(88, 74, () => { flower(0, 0, 74, K.sun, K.orange, 10, t * 0.4); circ(0, 0, 41, K.white); txt("সিট", 0, 13, 40, K.red, { al: "center" }); });
    txt(o.p, 42, ih + 88, 66, K.red); const pw = width(o.p, 66); txt("/মাস", 54 + pw, ih + 86, 38, K.ink); txt(o.n, 42, ih + 146, 45, K.ink);
    let cx = 42; o.c.forEach((c, i) => { const l = i === o.c.length - 1, cw = width(c, 33) + 40; obox(cx, ih + (P ? 163 : 172), cw, 52, 26, l ? K.leaf : "#ffe48a", 4); txt(c, cx + 20, ih + (P ? 200 : 209), 33, l ? K.white : K.ink); cx += cw + 12; });
  }, { s: pop(k), r: (1 - out(k)) * (v % 2 ? 0.4 : -0.4) });
};
const sceneSearch = (t) => {
  const b = t / BEAT, res = b > 4.85; burst(W / 2, H / 2, K.green, "#0d9d53", t * 0.06);
  const mode = seg(b, 4.55, 0.35), press = b > 4 && b < 4.5 ? Math.sin(((b - 4) / 0.5) * Math.PI) : 0;
  if (!res) at(W / 2, H / 2, () => { g.translate(-W / 2, -H / 2);
    if (P) { sign("সিট, রুম বা ফ্ল্যাট", 540, 320, 118, K.white, t, 0.05, { edge: null }); sign("নিজের বাজেটেই", 540, 490, 126, GOLD, t, 0.3, { edge: K.red }); } else { sign("সিট, রুম বা ফ্ল্যাট", 960, 220, 112, K.white, t, 0.05, { edge: null }); sign("নিজের বাজেটেই", 960, 370, 118, GOLD, t, 0.3, { edge: K.red }); }
    const F = [["সব এলাকা", "ঢাকা", 1.4, K.pink], ["সিট / রুম / ফ্ল্যাট", "সিট", 2.2, K.blue], ["যেকোনো বাজেট", "৳৫,০০০ পর্যন্ত", 3, K.orange]];
    F.forEach(([l, v, q0, c], i) => {
      const k = pop(seg(t, 0.2 + i * 0.1, 0.45)), q = seg(b, q0, 0.5), w = P ? 840 : 540, h = 150, x = P ? 540 : 390 + i * 570, y = P ? 700 + i * 190 : 560;
      at(x, y, () => { obox(-w / 2 + 8, -h / 2 + 12, w, h, 26, K.ink, 5); obox(-w / 2, -h / 2, w, h, 26, c, 8); obox(-w / 2 + 14, -h / 2 + 14, w - 28, h - 28, 16, K.cream, 5); flower(-w / 2 + 74, 0, 42, c, K.sun, 8, q * 3 + t * 0.3);
        at(20, 0, () => (q < 0.5 ? txt(l, 0, 17, 48, "#8a6a55", { al: "center" }) : txt(v, P ? 0 : -6, 18, P ? 60 : 50, i === 2 ? "#cf4f00" : c, { al: "center" })), { sx: 1, sy: Math.max(0.02, Math.abs(1 - 2 * q)) });
        if (q >= 1) at(w / 2 - 62, 0, () => line([[-17, 0], [-4, 14], [19, -16]], K.green, 12), { s: pop(seg(b, q0 + 0.5, 0.3)) }); }, { s: k });
    });
    at(W / 2, P ? 1310 : 780, () => { const w = P ? 840 : 560; obox(-w / 2 + 8, -68, w, 160, 80, K.ink, 5); obox(-w / 2, -80 + press * 10, w, 160, 80, press ? "#b5101a" : K.red, 8); txt("খুঁজুন", 0, 24 + press * 10, 76, K.white, { al: "center" }); for (const d of [-1, 1]) flower(d * (w / 2 - 90), press * 10, 44, K.sun, K.white, 8, t); }, { s: pop(seg(t, 0.55, 0.45)) });
    const S = P ? [[900, 1640], [800, 720], [800, 910], [800, 1100], [640, 1320]] : [[1500, 960], [540, 590], [1110, 590], [1680, 590], [1100, 800]], T = [0.5, 1.35, 2.15, 2.95, 3.95];
    if (b > 0.5) { let i = 0; while (i < 4 && b > T[i + 1]) i++; const n = Math.min(4, i + 1), k = i >= 4 ? 1 : inOut(seg(b, Math.max(T[i] + 0.15, T[n] - 0.65), 0.6)); hand(lerp(S[i][0], S[n][0], k), lerp(S[i][1], S[n][1], k), press); }
  }, { s: 1 - 0.95 * mode ** 2, r: mode ** 2 * 0.8 });
  if (b > 4.6) {
    const q = b * BEAT; sign("এখনই খালি আছে", W / 2, P ? 250 : 205, P ? 116 : 112, GOLD, q, BEAT * 5, { edge: K.red });
    const L = [{ p: "৳৪,৫০০", n: "শান্ত পরিবেশে সিট", c: ["ছাত্র/ছাত্রী", "এখনই খালি"] }, { p: "৳৫,০০০", n: "মিলসহ মেস সিট", c: ["খাবার", "এখনই খালি"] }, { p: "৳৩,৮০০", n: "চাকরিজীবীদের সিট", c: ["২টি সিট", "এখনই খালি"] }];
    if (P) L.slice(0, 2).forEach((o, i) => card(110, 350 + i * 730, 860, 420, o, i, t, seg(b, 5.1 + i * 0.5, 0.8))); else L.forEach((o, i) => card(126 + i * 570, 300, 528, 330, o, i, t, seg(b, 5.1 + i * 0.5, 0.8)));
  }
};

// ---------- scene 5: a painted map ----------
const palm = (x, y, s, t, i) => at(x, y, () => { line([[0, 0], [8, -50], [2, -100]], K.ink, 20); line([[0, 0], [8, -50], [2, -100]], "#a5622a", 11); for (let q = 0; q < 7; q++) at(2, -100, () => petal(66, 13, q % 2 ? K.leaf : K.green, null, 4), { r: -1.9 + q * 0.63 + Math.sin(t * 2 + i) * 0.06 }); }, { s });
const hut = (x, y, s, c) => at(x, y, () => { obox(-36, -46, 72, 46, 3, K.cream, 5); obox(-10, -30, 20, 30, 2, "#9a4d1c", 4); opoly([[-52, -42], [0, -88], [52, -42]], c, 5); }, { s });
const campus = (x, y, name, c, k, t) => at(x, y, () => {
  obox(-104, -96, 208, 96, 4, K.cream, 7); for (let i = 0; i < 5; i++) obox(-92 + i * 41, -78, 20, 78, 3, c, 4); opoly([[-120, -92], [0, -158], [120, -92]], c, 7); ocirc(0, -116, 14, K.sun, 4); line([[0, -158], [0, -206]], K.ink, 7); opoly([[0, -206], [52 + Math.sin(t * 6) * 5, -192], [0, -176]], K.red, 4);
  const w = width(name, 60, 900, "InterV") + 60; obox(-w / 2, -14, w, 84, 16, K.ink, 5); obox(-w / 2 + 7, -7, w - 14, 70, 12, K.sun, 0); txt(name, 0, 50, 60, K.ink, { al: "center", w: 900, fam: "InterV" });
}, { s: pop(k) });
const sceneMap = (t) => {
  const b = t / BEAT; rect(0, 0, W, H, "#bfe04a"); const cx = P ? 540 : 1270, cy = P ? 1130 : 570;
  for (let i = 0; i < 260; i++) { const x = rnd(i) * W, y = rnd(i + 90) * H; line([[x, y], [x + 7, y - 15]], i % 3 ? "#8fbf2c" : "#e6f58a", 5); }
  const riv = () => { if (P) { g.moveTo(-60, 1610); g.bezierCurveTo(260, 1480, 520, 1760, 760, 1640); g.bezierCurveTo(900, 1570, 1000, 1640, 1160, 1560); } else { g.moveTo(-60, 860); g.bezierCurveTo(300, 760, 620, 1010, 1000, 930); g.bezierCurveTo(1300, 870, 1500, 1040, 2000, 960); } };
  for (const [c, w] of [[K.ink, 154], [K.teal, 140], [K.sky, 84]]) { g.beginPath(); riv(); g.strokeStyle = c; g.lineWidth = w; g.stroke(); } g.setLineDash([46, 60]); g.lineDashOffset = -t * 50; g.beginPath(); riv(); g.strokeStyle = K.white; g.lineWidth = 7; g.stroke(); g.setLineDash([]);
  at(P ? 300 + t * 34 : 420 + t * 40, P ? 1590 : 868, () => { opoly([[-6, -14], [-6, -118], [68, -40]], K.pink, 6); ol(() => { g.moveTo(-96, -18); g.quadraticCurveTo(0, 14, 96, -18); g.quadraticCurveTo(58, 38, 0, 38); g.quadraticCurveTo(-58, 38, -96, -18); }, "#9a4d1c", 7); circ(74, -2, 6, K.white); }, { r: Math.sin(t * 2.4) * 0.05 });
  const D = P ? [[480, 830], [170, 1400], [420, 1470], [900, 700], [330, 1820], [720, 1840]] : [[840, 790], [820, 240], [1800, 640], [1130, 830], [160, 1010], [1330, 250]]; D.forEach(([x, y], i) => (i % 2 ? hut(x, y, 1.1, [K.red, K.blue, K.pink][i % 3]) : palm(x, y, 1.15, t, i)));
  const pts = P ? [["NSU", 290, -250, K.red], ["IUB", 280, 330, K.blue], ["AIUB", -310, -160, K.pink]] : [["NSU", 390, -200, K.red], ["IUB", 370, 260, K.blue], ["AIUB", -240, -215, K.pink]];
  pts.forEach(([, x, y], i) => {
    const k = inOut(seg(b, 1.2 + i * 0.8, 0.8)); if (k <= 0) return; const pa = [], n = 30; for (let q = 0; q <= n * k; q++) { const u = q / n; pa.push([cx + x * u + Math.sin(u * Math.PI) * (i % 2 ? -50 : 50), cy + y * u + Math.sin(u * TAU) * 24]); }
    line(pa, K.ink, 46); line(pa, K.cream, 34); g.setLineDash([20, 22]); line(pa, K.red, 7, "butt"); g.setLineDash([]);
  });
  at(cx, cy, () => { flower(0, 0, 150, K.pink, K.orange, 14, t * 0.4); ocirc(0, 0, 80, K.sun, 7); opoly([[0, -52], [-56, -4], [-40, -4], [-40, 44], [-12, 44], [-12, 14], [12, 14], [12, 44], [40, 44], [40, -4], [56, -4]], K.white, 6); }, { s: pop(seg(b, 0.5, 0.6)) * (1 + 0.03 * Math.sin(t * 6)) });
  pts.forEach(([n, x, y, c], i) => { const k = seg(b, 1.9 + i * 0.8, 0.5); if (k > 0) campus(cx + x, cy + y + 30, n, c, k, t); });
  if (P) { sign("ক্যাম্পাসের", 540, 290, 134, HOT, t, 0.05); sign("কাছেই থাকুন", 540, 470, 134, BLUE, t, 0.2); } else { sign("ক্যাম্পাসের", 470, 400, 124, HOT, t, 0.05); sign("কাছেই থাকুন", 470, 575, 124, BLUE, t, 0.2); }
};

// ---------- scene 6: two promises, one bar each ----------
const promise = (i, t) => {
  const lines = (T, c, z, y0) => T.forEach((s, n) => sign(s, P ? 540 : 1330, (P ? 1210 : y0) + n * z * 1.24, z, n === 1 && T.length > 2 ? GOLD : c, t, 0.12 + n * 0.12, { edge: n === 1 && T.length > 2 ? K.red : null }));
  if (i === 0) {
    burst(P ? 540 : 520, P ? 700 : 540, K.pink, "#f5328f", t * 0.1); const A = P ? [290, 740] : [300, 580], B = P ? [790, 740] : [750, 580], r = P ? 215 : 200, m = (A[0] + B[0]) / 2, q = seg(t, 0.4, 0.4);
    portrait(...A, r, { ...HERO, look: 1, mood: 1, a: K.sun, b: K.teal, open: t < 1.1 ? 1 : 0, s: pop(seg(t, 0.05, 0.45)) }, t); portrait(...B, r, { ...LORD, look: -1, mood: 1, a: K.blue, b: K.sun, open: t > 1.1 ? 1 : 0, s: pop(seg(t, 0.15, 0.45)) }, t);
    at(m, A[1] - r - 60, () => { obox(-130, -72, 260, 132, 46, K.white, 8); poly([[-26, 54], [26, 54], [0, 92]], K.white); line([[-28, 60], [0, 92], [28, 60]], K.ink, 8); for (let n = 0; n < 3; n++) flower(-72 + n * 72, -6 - Math.max(0, Math.sin(t * 9 - n)) * 12, 28, [K.red, K.green, K.blue][n], K.sun, 6); }, { s: pop(q) });
    lines(["সরাসরি", "বাড়িওয়ালার", "সাথে কথা"], K.white, P ? 142 : 140, 420);
  } else {
    burst(P ? 540 : 480, P ? 700 : 540, K.blue, "#2650c8", -t * 0.1); const x = P ? 540 : 480, y = P ? 690 : 540;
    at(x, y, () => { flower(0, 0, 350, K.sun, K.orange, 16, t * 0.3); flower(0, 0, 268, K.pink, K.teal, 14, -t * 0.4); ocirc(0, 0, 165, K.white, 9); const q = seg(t, 0.4, 0.35), p = [[-82, 6], [-24, 68], [90, -64]], q1 = clamp(q / 0.35), q2 = clamp((q - 0.35) / 0.65), u = [p[0], [lerp(p[0][0], p[1][0], q1), lerp(p[0][1], p[1][1], q1)]]; if (q2 > 0) u.push([lerp(p[1][0], p[2][0], q2), lerp(p[1][1], p[2][1], q2)]); if (q > 0) { line(u, K.ink, 58); line(u, K.leaf, 40); } }, { s: pop(seg(t, 0.05, 0.5)) * (P ? 1 : 0.95) });
    lines(["প্রতিটি বিজ্ঞাপন", "যাচাই করা"], K.white, P ? 124 : 122, 510);
  }
};

// ---------- scene 7: home ----------
const tower = (x, base, w, h, c, sd, lit) => {
  obox(x, base - h, w, h + 20, 4, c, 6); obox(x + w * 0.6, base - h - 38, 44, 38, 6, "#3b2f7a", 5); const n = Math.max(2, Math.round(w / 62)), f = Math.floor((h - 40) / 78), d = w / n;
  for (let r = 0; r < f; r++) for (let q = 0; q < n; q++) obox(x + d * q + d * 0.24, base - h + 30 + r * 78, d * 0.52, 42, 4, rnd(sd + r * 9 + q) < lit ? K.sun : "#2a2468", 4);
};
const sceneHome = (t) => {
  const base = P ? 1610 : 900; rect(0, 0, W, H, grad(0, base, K.navy, "#7a1f8e"));
  for (let i = 0; i < 34; i++) { const x = 70 + rnd(i) * (W - 140), y = 80 + rnd(i + 50) * base * 0.55; flower(x, y, 9 + rnd(i + 9) * 9, "#ffe98a", K.white, 5, i, 0.6 + 0.4 * Math.abs(Math.sin(t * 1.8 + i))); }
  const mx = P ? 200 : 300, my = P ? 1090 : 300; for (let i = 3; i > 0; i--) circ(mx, my, 100 + i * 34, "rgba(255,221,110,.12)"); ocirc(mx, my, 100, "#ffe56b", 7); for (const [x, y, r] of [[-34, -22, 17], [30, 24, 22], [26, -42, 11]]) circ(mx + x, my + y, r, "#ffc94a");
  const lit = 0.15 + 0.55 * seg(t, 0.4, 3); let x = -20; for (let i = 0; x < W; i++) { const w = 130 + rnd(i + 5) * 90; tower(x, base, w, (P ? 210 : 130) + rnd(i + 31) * (P ? 270 : 170), ["#4a2f9e", "#6a2a8e", "#2f4aa8", "#873084"][i % 4], i * 40, lit); x += w + 6; }
  // the new home
  const hx = P ? 650 : 1390, hw = 340, hh = P ? 470 : 350, fl = P ? 4 : 3; obox(hx, base - hh, hw, hh + 10, 6, K.sun, 8); obox(hx - 16, base - hh - 28, hw + 32, 34, 8, K.red, 7); const l2 = seg(t, 1.3, 1.4);
  for (let r = 0; r < fl - 1; r++) for (let q = 0; q < 3; q++) { const X = hx + 28 + q * 102, Y = base - hh + 34 + r * 104; obox(X, Y, 80, 60, 26, (r * 3 + q) / ((fl - 1) * 3) < l2 ? "#fff6b0" : "#5b4a9a", 5); obox(X - 6, Y + 58, 92, 16, 4, [K.pink, K.green, K.blue][(r + q) % 3], 4); }
  obox(hx + 116, base - 112, 108, 122, [50, 50, 0, 0], "#fff6b0", 6); obox(hx + 44, base - 170, 252, 62, 12, K.pink, 6); txt("স্বাগতম", hx + 170, base - 125, 46, K.white, { al: "center" });
  for (let i = 0; i <= 12; i++) { const u = i / 12; ocirc(hx + u * hw, base - hh + 4 + Math.sin(u * Math.PI * 3) ** 2 * 26, 11, i % 2 ? K.orange : K.sun, 3); }
  ol(() => g.rect(-10, base, W + 20, H), "#2a2468", 8); for (let i = 0; i < W / 90 + 1; i++) petalRow(i * 90, base + 6, i); g.setLineDash([90, 70]); line([[-20, base + (P ? 200 : 100)], [W + 20, base + (P ? 200 : 100)]], K.sun, 12, "butt"); g.setLineDash([]);
  const k = 1 - Math.pow(1 - seg(t, 0, 2.6), 3), rx = lerp(-560, P ? 200 : 250, k); rick(rx, base + (P ? 110 : 62), P ? 1.12 : 0.92, rx, t);
  emblem(W / 2, P ? 270 : 165, P ? 0.86 : 0.55, t, seg(t, 0.2, 0.5)); sign("BachelorNest", W / 2, P ? 565 : 375, P ? 116 : 136, GOLD, t, 0.4, { w: 900, fam: "InterV", edge: K.red });
  if (P) { sign("ঢাকা ও আশেপাশে ব্যাচেলরদের", 540, 695, 68, K.white, t, 0.8, { edge: null, step: 0.07 }); sign("সিট, রুম ও ফ্ল্যাট", 540, 800, 80, LIME, t, 1.1, { edge: null }); } else { sign("ঢাকা ও আশেপাশে ব্যাচেলরদের", 960, 475, 60, K.white, t, 0.8, { edge: null, step: 0.07 }); sign("সিট, রুম ও ফ্ল্যাট", 960, 565, 70, LIME, t, 1.1, { edge: null }); }
  const c = seg(t, BAR, 0.5); if (c > 0) at(W / 2, P ? 930 : 670, () => { ribbon(0, 0, 640, P ? 150 : 128, K.pink, "#a00d57"); txt("আজই বাসা খুঁজুন", 0, 24, 76, K.white, { al: "center" }); }, { s: pop(c) * (1 + 0.025 * Math.sin((t - BAR) * 7)) });
};
const petalRow = (x, y, i) => at(x, y, () => ol(() => { g.arc(0, 0, 43, 0, Math.PI); g.closePath(); }, i % 2 ? K.pink : K.teal, 5));

// ---------- running order: each scene blooms open through a flower ----------
const ORDER = [["wall", sceneWall, [K.red, K.sun, K.green]], ["chat", sceneChat, [K.teal, K.pink, K.sun]], ["logo", sceneLogo, [K.pink, K.sun, K.green]], ["search", sceneSearch, [K.red, K.sun, K.sky]], ["map", sceneMap, [K.blue, K.pink, K.sun]], ["benefits", (t) => promise(0, t), [K.green, K.sun, K.teal]], ["b2", (t) => promise(1, t), [K.red, K.sun, K.leaf]], ["home", sceneHome, [K.pink, K.sun, K.teal]]];
const startOf = (n) => (n === "b2" ? BARS.benefits + 1 : BARS[n]) * BAR;
const show = ([, fn, f], t) => { g.save(); fn(t); g.restore(); enamel(); frame(...f); };
export function draw(ctx, w, h, t) {
  bind(ctx, w, h); ctx.setTransform(1, 0, 0, 1, 0, 0); let i = 0; while (i < ORDER.length - 1 && t >= startOf(ORDER[i + 1][0]) - 0.22) i++;
  const s0 = startOf(ORDER[i][0]), k = i ? seg(t, s0 - 0.22, 0.55) : 1; if (k < 1) show(ORDER[i - 1], t - startOf(ORDER[i - 1][0]));
  g.save();
  if (k < 1) {
    const R = Math.hypot(W, H) * 0.78 * k * k + 4, rot = k * 1.1, n = 10, path = (q) => { g.beginPath(); for (let a = 0; a <= 160; a++) { const u = (a / 160) * TAU, r = R * q * (0.82 + 0.18 * Math.abs(Math.cos((u * n) / 2))); g.lineTo(W / 2 + Math.cos(u + rot) * r, H / 2 + Math.sin(u + rot) * r); } g.closePath(); };
    const [a, b, c] = ORDER[i][2]; [[1.2, K.ink], [1.18, a], [1.12, K.ink], [1.105, b], [1.05, K.ink], [1.035, c], [1.01, K.ink]].forEach(([q, col]) => { path(q); g.fillStyle = col; g.fill(); }); path(1); g.clip();
  }
  show(ORDER[i], Math.max(0, t - s0)); g.restore();
}
