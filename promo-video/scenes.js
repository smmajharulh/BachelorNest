// BachelorNest promo — every frame is a pure function of time, drawn on a 2D canvas.
// Works for both 1080x1920 (vertical) and 1920x1080 (landscape).

export const BPM = 112;
export const BEAT = 60 / BPM;
export const BAR = BEAT * 4;
export const BARS = { wall: 0, chat: 2, logo: 4, search: 6, map: 9, benefits: 11, home: 13, end: 16 };
export let DURATION = BAR * BARS.end + 0.6;

const C = {
  b50: "#eff7ff", b100: "#daecff", b200: "#b9dcff", b300: "#87c6fd", b400: "#4aa9fb", b500: "#1e8af2",
  b600: "#0567cc", b700: "#0552a6", b800: "#0a4485", b900: "#0c3a6c", b950: "#082447",
  amber: "#f59e0b", ink: "#0f172a", muted: "#5b6b80", border: "#dfe7f1", red: "#c8201f", white: "#ffffff",
};

/** "nofee" opens the promises with an extra "students and job holders" card, one bar longer. Call before reading DURATION. */
let variant = "";
export const setVariant = (v) => { variant = v ?? ""; const x = variant === "nofee" ? 1 : 0; BARS.home = 13 + x; BARS.end = 16 + x; DURATION = BAR * BARS.end + 0.6; };

let g, W, H, P; // context, width, height, portrait?

// ---------- timing ----------
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const seg = (t, a, d) => clamp((t - a) / d);
const out = (k) => 1 - Math.pow(1 - k, 4);
const inOut = (k) => (k < 0.5 ? 8 * k ** 4 : 1 - Math.pow(-2 * k + 2, 4) / 2);
const back = (k) => 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2);
const rnd = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

// ---------- drawing helpers ----------
const at = (x, y, fn, { s = 1, sx, sy, r = 0, a = 1 } = {}) => {
  if (a <= 0) return;
  g.save();
  g.translate(x, y);
  if (r) g.rotate(r);
  g.scale(sx ?? s, sy ?? s);
  g.globalAlpha *= a;
  fn();
  g.restore();
};
const rr = (x, y, w, h, r, fill, stroke, lw = 2) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); }
};
const rect = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
const circ = (x, y, r, f) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = f; g.fill(); };
const line = (pts, col, lw, cap = "round") => {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.strokeStyle = col; g.lineWidth = lw; g.lineCap = cap; g.lineJoin = "round"; g.stroke();
};
const poly = (pts, f) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = f; g.fill(); };
const shadow = (c, b, y, fn) => { g.save(); g.shadowColor = c; g.shadowBlur = b; g.shadowOffsetY = y; fn(); g.restore(); };
const font = (size, w = 700, fam = "Hind, InterV") => { g.font = `${w} ${size}px ${fam}`; };
const txt = (s, x, y, size, col, { w = 700, al = "left", fam } = {}) => {
  font(size, w, fam); g.textAlign = al; g.textBaseline = "alphabetic"; g.fillStyle = col; g.fillText(s, x, y);
};
const width = (s, size, w = 700, fam) => { font(size, w, fam); return g.measureText(s).width; };

/** Words rise into place one after another (never split inside a word: that breaks Bangla conjuncts). */
const rise = (s, x, y, size, col, t, t0, { al = "left", w = 700, step = 0.07, d = 0.45, hi = {} } = {}) => {
  const words = s.split(" ");
  const sp = width(" ", size, w);
  const ws = words.map((q) => width(q, size, w));
  const total = ws.reduce((a, b) => a + b, 0) + sp * (words.length - 1);
  let cx = al === "center" ? x - total / 2 : x;
  words.forEach((q, i) => {
    const k = seg(t, t0 + i * step, d);
    if (k > 0) {
      g.save();
      g.beginPath(); g.rect(cx - 20, y - size * 1.15, ws[i] + 40, size * 1.75); g.clip();
      txt(q, cx, y + (1 - out(k)) * size * 1.9, size, hi[i] ?? col, { w });
      g.restore();
    }
    cx += ws[i] + sp;
  });
};

const house = (x, y, s, box, roof) => at(x, y, () => {
  rr(-32, -32, 64, 64, 14, box);
  g.beginPath(); g.moveTo(0, -19); g.lineTo(-20, -2); g.lineTo(-14, -2); g.lineTo(-14, 18); g.lineTo(-3, 18); g.lineTo(-3, 6);
  g.lineTo(3, 6); g.lineTo(3, 18); g.lineTo(14, 18); g.lineTo(14, -2); g.lineTo(20, -2); g.closePath();
  g.fillStyle = roof; g.fill();
}, { s });

const pinShape = (x, y, s, col, a = 1) => at(x, y, () => {
  g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-8, -18, -26, -28, -26, -48); g.arc(0, -48, 26, Math.PI, 0); g.bezierCurveTo(26, -28, 8, -18, 0, 0);
  g.fillStyle = col; g.fill(); circ(0, -48, 10, "#fff");
}, { s, a });

const cursor = (x, y, press) => at(x, y, () => {
  shadow("rgba(8,36,71,.35)", 14, 6, () => {
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 62); g.lineTo(15, 49); g.lineTo(26, 73); g.lineTo(38, 67); g.lineTo(27, 44); g.lineTo(46, 43); g.closePath();
    g.fillStyle = C.ink; g.fill();
  });
  g.strokeStyle = "#fff"; g.lineWidth = 4; g.lineJoin = "round"; g.stroke();
}, { s: 1.15 - 0.18 * press });

// ---------- Dhaka buildings ----------
const building = (x, base, w, h, seed, pal, lit = 0) => {
  const top = base - h;
  rect(x, top, w, h, pal.wall[Math.floor(rnd(seed) * pal.wall.length)]);
  rect(x + w * 0.8, top, w * 0.2, h, pal.shade);
  rect(x - 6, top - 10, w + 12, 12, pal.trim);
  // roof: water tank, stair room, clothes line
  const tx = x + w * (0.12 + 0.4 * rnd(seed + 1));
  rect(tx + 6, top - 26, 5, 18, pal.trim); rect(tx + 39, top - 26, 5, 18, pal.trim);
  rr(tx, top - 72, 50, 48, 9, pal.tank); rect(tx, top - 56, 50, 4, pal.shade); rect(tx + 15, top - 79, 20, 8, pal.tank);
  if (rnd(seed + 2) > 0.4) rect(x + w * 0.68, top - 46, w * 0.24, 38, pal.trim);
  // floors with balcony grilles
  const fl = 74, cols = Math.max(2, Math.round(w / 74)), cw = w / cols;
  for (let f = 0; f * fl + 70 < h; f++) {
    for (let c = 0; c < cols; c++) {
      const wx = x + c * cw + cw * 0.2, wy = top + 22 + f * fl, on = rnd(seed * 7 + f * 13 + c * 5) < lit;
      rect(wx, wy, cw * 0.6, 36, on ? pal.on : pal.win);
      if ((c + Math.floor(seed)) % 2 === 0) {
        rect(wx - 5, wy + 34, cw * 0.6 + 10, 6, pal.trim);
        for (let q = 0; q < 6; q++) rect(wx + (q * cw * 0.6) / 5 - 1, wy + 18, 2, 18, pal.trim);
      } else rect(wx + cw * 0.3 - 1.5, wy, 3, 36, pal.trim);
    }
  }
};
const DAY = { wall: ["#e7f1fb", "#d3e6f8", "#f4e6cf", "#c4def6"], shade: "rgba(10,68,133,.13)", trim: "#9dbfe0", tank: "#33465f", win: "#6ea6d8", on: "#6ea6d8" };
const DUSK = { wall: ["#2a5c97", "#234f86", "#30659f", "#2b558c"], shade: "rgba(8,36,71,.3)", trim: "#17406f", tank: "#0f2c50", win: "#17406f", on: "#ffc65c" };
const FAR_DAY = { wall: ["#a9d3f9"], shade: "rgba(255,255,255,.12)", trim: "#98c8f4", tank: "#98c8f4", win: "#97c7f3", on: "#97c7f3" };
const FAR_DUSK = { wall: ["#174a83"], shade: "rgba(8,36,71,.15)", trim: "#144274", tank: "#144274", win: "#123c6b", on: "#d9a24a" };

const skyline = (base, off, seed, pal, scale, hMin, hMax, lit) => {
  let x = -200 - off; let i = 0;
  while (x < W + 200) {
    const w = (190 + rnd(seed + i) * 130) * scale, h = lerp(hMin, hMax, rnd(seed + i * 3.3));
    if (x + w > -60) building(x, base, w, h, seed + i, pal, lit);
    x += w + 14 * scale + rnd(seed + i * 9) * 26; i++;
  }
};
/** The tangle of overhead lines found on every Dhaka street. */
const wires = (y, col, n = 5) => {
  for (let i = 0; i < n; i++) {
    g.beginPath(); g.moveTo(-20, y + i * 13);
    const m = W * (P ? 0.62 : 0.42);
    g.quadraticCurveTo(m / 2, y + 62 + i * 19, m, y - 24 + i * 11);
    g.quadraticCurveTo((m + W) / 2, y + 50 + i * 16, W + 20, y - 8 + i * 15);
    g.strokeStyle = col; g.lineWidth = 3 + (i % 2) * 1.5; g.stroke();
  }
};
const cloud = (x, y, s, a) => at(x, y, () => { rr(-120, -26, 240, 52, 26, "#fff"); circ(-40, -28, 44, "#fff"); circ(32, -38, 56, "#fff"); }, { s, a });

// ---------- rickshaw with a bachelor moving house ----------
const limb = (ax, ay, bx, by, l1, l2, dir) => {
  const dx = bx - ax, dy = by - ay, d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.5);
  const a = Math.atan2(dy, dx), k = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  return [ax + Math.cos(a + dir * k) * l1, ay + Math.sin(a + dir * k) * l1];
};
const rickshaw = (x, y, s, dist, t) => at(x, y, () => {
  const R = 62, ang = dist / s / R, bob = Math.sin(dist / s / 34) * 2.2;
  const wheel = (wx) => {
    g.beginPath(); g.arc(wx, -R, R, 0, 7); g.strokeStyle = "#1c2430"; g.lineWidth = 8; g.stroke();
    g.beginPath(); g.arc(wx, -R, R - 7, 0, 7); g.strokeStyle = "#cfd8e3"; g.lineWidth = 3; g.stroke();
    for (let i = 0; i < 9; i++) { const q = ang + (i * Math.PI) / 9; line([[wx - Math.cos(q) * 54, -R - Math.sin(q) * 54], [wx + Math.cos(q) * 54, -R + Math.sin(q) * 54]], "#aebaca", 1.8); }
    circ(wx, -R, 9, C.amber);
  };
  g.beginPath(); g.ellipse(130, 4, 250, 10, 0, 0, 7); g.fillStyle = "rgba(4,18,40,.22)"; g.fill();
  // crank geometry
  const cx = 158, cy = -56, pa = ang * 0.9;
  const foot = (o) => [cx + Math.cos(pa + o) * 24, cy + Math.sin(pa + o) * 24];
  const hip = [138, -168 + bob * 0.5];
  const leg = (o, skin, cloth) => {
    const f = foot(o), k = limb(hip[0], hip[1], f[0], f[1] - 6, 66, 64, -1);
    line([[k[0], k[1]], [f[0], f[1] - 8]], skin, 15); line([hip, k], cloth, 25); line([[f[0] - 9, f[1] - 4], [f[0] + 15, f[1] - 4]], "#2b2f38", 9);
  };
  leg(Math.PI, "#7d4d30", "#27508a");
  wheel(300);
  // frame
  line([[0, -R], [cx, cy], [262, -146], [300, -R]], "#d3202b", 9);
  line([[cx, cy], [138, -138]], "#d3202b", 9); line([[138, -132], [262, -146]], "#d3202b", 8);
  line([[262, -146], [254, -186], [278, -196]], "#3a4452", 7);
  rr(114, -148, 48, 13, 6, "#1c2430");
  circ(cx, cy, 13, "#3a4452");
  // folded hood at the back, painted in rickshaw-art colours
  const hood = ["#e0218a", "#ffd23f", "#12a150", "#d3202b", "#1e8af2"];
  hood.forEach((c, i) => { g.beginPath(); g.arc(-36, -150 + bob, 92 - i * 14, Math.PI * 0.86, Math.PI * 1.5); g.strokeStyle = c; g.lineWidth = 15; g.lineCap = "butt"; g.stroke(); });
  // rolled mattress tied behind
  at(-108, -196 + bob, () => {
    rr(-30, -88, 60, 150, 28, "#f3ead9"); for (let i = 0; i < 6; i++) rect(-30, -66 + i * 21, 60, 8, i % 2 ? "#e98aa8" : "#7fb2e5");
    rect(-32, -40, 64, 7, "#7a5230"); rect(-32, 18, 64, 7, "#7a5230");
  }, { r: -0.24 });
  // passenger: a student with a backpack
  at(0, bob, () => {
    line([[-8, -156], [58, -150], [66, -96]], "#22314a", 30); line([[60, -88], [84, -88]], "#f4f6fa", 15);
    rr(-66, -248, 40, 84, 16, "#12a150"); rr(-62, -212, 26, 34, 8, "#0d7a3c");
    rr(-40, -252, 60, 104, 24, C.amber);
    rr(-20, -274, 22, 30, 8, "#a86a42");
    circ(-6, -296, 32, "#b97a4e"); circ(28, -292, 5, "#b97a4e");
    g.beginPath(); g.arc(-8, -302, 34, Math.PI * 0.82, Math.PI * 1.95); g.closePath(); g.fillStyle = "#17120f"; g.fill();
    circ(14, -298, 3.6, "#17120f"); g.beginPath(); g.arc(12, -288, 9, 0.15, 1.5); g.strokeStyle = "#5b2d16"; g.lineWidth = 3; g.stroke();
    const wv = Math.sin(t * 9) * 0.28;
    at(-4, -234, () => { line([[0, 0], [38, -34]], C.amber, 21); at(38, -34, () => { line([[0, 0], [16, -46]], "#b97a4e", 15); circ(18, -54, 11, "#b97a4e"); }, { r: wv }); });
  });
  // table fan on his lap side
  at(66, -178 + bob, () => {
    rect(-4, -4, 8, 26, "#3a4452"); rr(-20, 18, 40, 8, 4, "#3a4452"); circ(0, -26, 31, "rgba(255,255,255,.9)");
    for (let i = 0; i < 3; i++) at(0, -26, () => { g.beginPath(); g.ellipse(14, 0, 14, 8, 0, 0, 7); g.fillStyle = C.b500; g.fill(); }, { r: t * 5 + i * 2.094 });
    g.beginPath(); g.arc(0, -26, 31, 0, 7); g.strokeStyle = "#3a4452"; g.lineWidth = 4; g.stroke(); circ(0, -26, 6, "#3a4452");
  });
  // body: seat box with painted flower panel
  at(0, bob, () => {
    rr(-70, -160, 118, 26, 11, "#e0218a");
    g.beginPath(); g.moveTo(-76, -136); g.lineTo(52, -136); g.lineTo(80, -72); g.lineTo(104, -72); g.lineTo(104, -60); g.lineTo(-30, -60); g.quadraticCurveTo(-76, -76, -76, -136); g.fillStyle = "#0b7fc4"; g.fill();
    rect(-72, -134, 122, 6, "#ffd23f");
    [[-34, -104], [16, -104]].forEach(([fx, fy]) => { for (let i = 0; i < 6; i++) circ(fx + Math.cos(i * 1.047) * 12, fy + Math.sin(i * 1.047) * 12, 8, i % 2 ? "#ff5ba7" : "#fff"); circ(fx, fy, 7, "#ffd23f"); });
    line([[-10, -88], [-9, -118]], "#12a150", 5);
  });
  wheel(0);
  // puller
  leg(0, "#8f5a39", "#2f61a6");
  at(hip[0], hip[1], () => {
    line([[0, 2], [32, -84]], "#f1f5f9", 46); line([[0, 4], [3, -6]], "#2f61a6", 46);
    line([[22, -100], [14, -84], [36, -82]], "#d3202b", 12);
    circ(48, -124, 27, "#8f5a39"); g.beginPath(); g.arc(46, -129, 28, Math.PI * 0.86, Math.PI * 1.98); g.closePath(); g.fillStyle = "#17120f"; g.fill();
    circ(63, -125, 3.2, "#17120f"); circ(75, -119, 4.5, "#8f5a39");
    line([[30, -78], [74, -46]], "#dfe6ee", 20); line([[74, -46], [134, -27]], "#8f5a39", 14); circ(136, -27, 9, "#8f5a39");
  });
}, { s });

const road = (y, off, night) => {
  rect(0, y, W, H - y, night ? "#0b2038" : "#4b5a6d");
  rect(0, y, W, 16, night ? "#2b4a6e" : "#d7dee7");
  const s = P ? 1 : 0.8;
  for (let x = -((off % 260) + 260); x < W + 260; x += 260) rect(x, y + (P ? 170 : 104) , 140 * s, 12 * s, night ? "#5f7894" : "#f2f5f9");
};

// ---------- scene 1: the wall ----------
let plaster;
const wallTexture = () => {
  if (plaster && plaster.width === W && plaster.height === H) return plaster;
  plaster = new OffscreenCanvas(W, H);
  const o = plaster.getContext("2d");
  o.fillStyle = "#d9c7a3"; o.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) { o.fillStyle = `rgba(${rnd(i) > 0.5 ? "120,90,50" : "255,246,222"},${0.02 + rnd(i + 5) * 0.045})`; o.beginPath(); o.ellipse(rnd(i + 1) * W, rnd(i + 2) * H, 30 + rnd(i + 3) * 190, 20 + rnd(i + 4) * 110, rnd(i) * 3, 0, 7); o.fill(); }
  for (let i = 0; i < 9000; i++) { o.fillStyle = `rgba(70,48,22,${rnd(i) * 0.13})`; o.fillRect(rnd(i + 0.3) * W, rnd(i + 0.6) * H, 2, 2); }
  // patches where the plaster has come off the brick
  const patch = (px, py, pr, sd) => {
    o.save(); o.beginPath();
    for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI * 2, q = pr * (0.72 + 0.4 * rnd(sd + (i % 16))); o.lineTo(px + Math.cos(a) * q * 1.3, py + Math.sin(a) * q); }
    o.closePath(); o.lineWidth = 12; o.strokeStyle = "#efe2c4"; o.stroke(); o.clip(); o.fillStyle = "#c3aa86"; o.fillRect(px - 600, py - 600, 1200, 1200);
    for (let r = 0; r < 28; r++) for (let c = 0; c < 18; c++) { o.fillStyle = ["#a9492f", "#b65738", "#983f29"][Math.floor(rnd(r * 20 + c) * 3)]; o.fillRect(px - 560 + c * 74 + (r % 2) * 37, py - 420 + r * 34, 67, 28); }
    o.restore();
  };
  patch(W * 0.99, H * (P ? 0.36 : 0.12), 170, 3); patch(W * 0.02, H * (P ? 0.88 : 0.93), 200, 21); if (!P) patch(W * 0.4, H * 1.0, 120, 40);
  const gr = o.createLinearGradient(0, H * 0.8, 0, H); gr.addColorStop(0, "rgba(60,44,28,0)"); gr.addColorStop(1, "rgba(60,44,28,.5)"); o.fillStyle = gr; o.fillRect(0, H * 0.8, W, H * 0.2);
  return plaster;
};
const poster = (x, y, r, k, o) => {
  if (k <= 0) return;
  const s = lerp(1.7, 1, out(k)) * (o.s ?? 1);
  at(x, y, () => {
    shadow("rgba(50,30,10,.38)", 22, 10, () => rr(-215, -165, 430, 330, 3, o.bg));
    if (o.big) txt(o.big, 0, -46, o.bigSize ?? 118, o.col, { al: "center", w: o.lat ? 900 : 700, fam: o.lat ? "InterV" : undefined });
    rect(-185, -20, 370, 5, o.col);
    txt(o.l1, 0, 46, 48, "#1d2430", { al: "center" });
    txt(o.l2, 0, 116, 50, o.col, { al: "center" });
    // tape
    at(-196, -152, () => rect(-46, -14, 92, 28, "rgba(255,250,225,.75)"), { r: -0.7 }); at(196, -152, () => rect(-46, -14, 92, 28, "rgba(255,250,225,.75)"), { r: 0.7 });
  }, { s, r, a: clamp(k * 5) });
};
const sceneWall = (t) => {
  const b = t / BEAT;
  const st = seg(b, 5, 0.35), shake = b > 5.12 && b < 6 ? Math.exp(-(b - 5.12) * 6) : 0;
  g.save();
  g.translate(Math.sin(t * 90) * 16 * shake, Math.cos(t * 77) * 13 * shake);
  const z = 1.03 + 0.03 * (t / (BAR * 2));
  g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-W / 2, -H / 2);
  g.drawImage(wallTexture(), 0, 0);
  wires(P ? 90 : 20, "#2b2622", 5);
  // painted on the wall like Dhaka's hand-lettered signs
  const paint = "#0b3f86";
  if (P) { rise("ঢাকায় বাসা", 90, 430, 178, paint, t, -1, { step: 0.1 }); rise("খুঁজছেন?", 90, 630, 178, paint, t, -1); }
  else { rise("ঢাকায় বাসা", 110, 480, 168, paint, t, -1, { step: 0.1 }); rise("খুঁজছেন?", 110, 670, 168, paint, t, -1); }
  const p = P ? [[320, 900, -0.07], [770, 1010, 0.06], [350, 1290, 0.05], [765, 1400, -0.05]] : [[1130, 330, -0.06], [1600, 300, 0.05], [1160, 730, 0.05], [1620, 720, -0.05]];
  const set = [
    { big: "TO-LET", lat: 1, bigSize: 104, bg: "#fffdf5", col: C.red, l1: "২ রুমের বাসা ভাড়া", l2: "শুধু ফ্যামিলি" },
    { big: "টু-লেট", bg: "#ffe26b", col: "#14305c", l1: "ফ্ল্যাট ভাড়া হবে", l2: "ছোট ফ্যামিলি" },
    { big: "বাসা ভাড়া", bigSize: 98, bg: "#f7f3ea", col: "#0d6b3a", l1: "১ তারিখ হইতে", l2: "ফ্যামিলির জন্য" },
    { big: "টু-লেট", bg: "#ffd3dc", col: C.red, l1: "৩য় তলা, দক্ষিণমুখী", l2: "ফ্যামিলি বাসা" },
  ];
  set.forEach((o, i) => poster(...p[i], seg(b, i ? i : -1, 0.4), o));
  if (st > 0) at(P ? 540 : 1370, P ? 1150 : 520, () => {
    const s = lerp(2.6, 1, out(st));
    g.scale(s, s); g.globalAlpha *= clamp(st * 4);
    rr(-430, -135, 860, 270, 24, "#fffaf0", C.red, 16); rr(-406, -111, 812, 222, 14, null, C.red, 5);
    txt("ব্যাচেলর নয়!", 0, 50, 158, C.red, { al: "center" });
  }, { r: -0.1 });
  g.restore();
};

// ---------- scene 2: the reply everyone knows ----------
const sceneChat = (t) => {
  const b = t / BEAT;
  rect(0, 0, W, H, C.b950);
  const gr = g.createRadialGradient(W * (P ? 0.5 : 0.7), H * 0.6, 50, W * (P ? 0.5 : 0.7), H * 0.6, 1000); gr.addColorStop(0, "#114a89"); gr.addColorStop(1, "rgba(8,36,71,0)"); rect(0, 0, W, H, gr);
  if (P) { rise("প্রতিবার", 540, 350, 128, "#fff", t, 0, { al: "center" }); rise("একই উত্তর", 540, 500, 128, C.b300, t, 0.12, { al: "center" }); }
  else { rise("প্রতিবার", 130, 500, 160, "#fff", t, 0); rise("একই উত্তর", 130, 685, 160, C.b300, t, 0.12); }
  const pw = 760, ph = P ? 1010 : 900, px = P ? 160 : 1010, py = P ? 610 : 90;
  const inn = out(seg(t, 0, 0.55)), hit = b > 5 ? Math.exp(-(b - 5) * 3) * Math.sin(t * 60) * 12 : 0;
  at(px + hit, py + (1 - inn) * 700, () => {
    shadow("rgba(0,0,0,.45)", 60, 30, () => rr(0, 0, pw, ph, 64, "#0a1322"));
    rr(14, 14, pw - 28, ph - 28, 52, "#eef3f9");
    g.save(); g.beginPath(); g.roundRect(14, 14, pw - 28, ph - 28, 52); g.clip();
    rect(0, 0, pw, 142, "#fff"); rect(0, 140, pw, 2, C.border);
    circ(88, 82, 36, "#8a9bb1"); circ(88, 72, 13, "#fff"); g.beginPath(); g.arc(88, 108, 24, Math.PI, 0); g.fillStyle = "#fff"; g.fill();
    txt("বাড়িওয়ালা", 146, 96, 46, C.ink);
    const msg = (s, y, me, b0, col, tc) => {
      const k = seg(b, b0, 0.5); if (k <= 0) return;
      const w = width(s, 45, 500) + 64, x = me ? pw - 44 - w : 44;
      at(me ? x + w : x, y + 98, () => { rr(me ? -w : 0, -98, w, 98, [34, 34, me ? 8 : 34, me ? 34 : 8], col); txt(s, (me ? -w : 0) + 32, -33, 45, tc, { w: 500 }); }, { s: Math.max(0.01, back(k)), a: clamp(k * 4) });
    };
    const g0 = P ? 190 : 176, st = P ? 142 : 134;
    msg("ভাইয়া, বাসাটা কি খালি আছে?", g0, 1, 0.5, C.b600, "#fff");
    msg("জি, আছে। ফ্যামিলি তো?", g0 + st, 0, 1.5, "#fff", C.ink);
    msg("না ভাইয়া, আমি ব্যাচেলর।", g0 + st * 2, 1, 2.75, C.b600, "#fff");
    const ty = g0 + st * 3;
    if (b > 3.6 && b < 5) { rr(44, ty, 150, 90, 34, "#fff"); for (let i = 0; i < 3; i++) circ(84 + i * 34, ty + 46 - Math.max(0, Math.sin(t * 11 - i * 0.9)) * 13, 10, "#8a9bb1"); }
    msg("সরি, ব্যাচেলর ভাড়া দিই না।", ty, 0, 5, C.red, "#fff");
    const by = ph - 128; rr(44, by, pw - 88, 76, 38, "#fff", C.border); txt("আবার খুঁজতে হবে…", 82, by + 50, 38, "#8493a8", { w: 500 });
    g.restore();
  });
};

// ---------- scene 3: rickshaw pulls in the blue sky + logo ----------
const daySky = () => { const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, C.b600); s.addColorStop(0.55, C.b400); s.addColorStop(1, C.b200); rect(0, 0, W, H, s); };
const brand = (x, y, size, col) => txt("BachelorNest", x, y, size, col, { al: "center", w: 850, fam: "InterV" });
const sceneLogo = (t) => {
  daySky();
  const base = P ? 1500 : 850, pan = t * 60;
  circ(P ? 860 : 1600, P ? 1130 : 330, P ? 120 : 100, "#ffd98a");
  cloud(250 - pan * 0.4, P ? 1010 : 190, 1, 0.75); cloud(W * 0.72 - pan * 0.3, P ? 260 : 130, 0.8, 0.5);
  skyline(base, pan * 0.5, 31, FAR_DAY, 0.8, P ? 240 : 170, P ? 480 : 330, 0);
  skyline(base, pan, 7, DAY, 1, P ? 130 : 90, P ? 370 : 235, 0);
  road(base, pan * 4, false);
  const cy = P ? 445 : 195;
  const k = seg(t, 0.35, 0.55);
  if (k > 0) house(W / 2, cy - (1 - back(k)) * 220, (P ? 3.4 : 2.5), "#fff", C.b600);
  const q = out(seg(t, 0.6, 0.5));
  at(W / 2, (P ? 720 : 415) + (1 - q) * 50, () => brand(0, 0, P ? 138 : 132, "#fff"), { a: q });
  if (P) { rise("ব্যাচেলরদের বাসা খোঁজা", W / 2, 850, 84, "#fff", t, 1.0, { al: "center" }); rise("এখন সহজ", W / 2, 960, 84, "#ffe3a6", t, 1.25, { al: "center" }); }
  else rise("ব্যাচেলরদের বাসা খোঁজা এখন সহজ", W / 2, 530, 84, "#fff", t, 1.0, { al: "center", hi: { 3: "#ffe3a6", 4: "#ffe3a6" } });
};
/** Crosses the frame pulling the new scene over the old one. */
const rickshawWipe = (t, from, to) => {
  // t runs 0..1 across the wipe; the leading edge sits just behind the hood
  const s = P ? 1.5 : 1.35, x = lerp(-620, W + 760, t);
  from();
  g.save(); g.beginPath(); const e = x - 40 * s; g.moveTo(-10, -10); g.lineTo(e + 160, -10); g.quadraticCurveTo(e - 120, H / 2, e + 60, H + 10); g.lineTo(-10, H + 10); g.closePath(); g.clip(); to(); g.restore();
  rickshaw(x, P ? 1650 : 950, s, x, t * 2);
};

// ---------- scene 4: search → results ----------
const lightBg = () => {
  rect(0, 0, W, H, "#f4f8fd"); g.strokeStyle = "rgba(5,103,204,.07)"; g.lineWidth = 2; g.beginPath();
  for (let x = 0; x <= W; x += 72) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = 0; y <= H; y += 72) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke();
};
const field = (x, y, w, h, label, val, k) => {
  rr(x, y, w, h, 26, k > 0 ? "#fff" : "#f4f8fd", k > 0 ? C.b600 : C.border, k > 0 ? 4 : 3);
  if (k > 0 && k < 1) rr(x - 7, y - 7, w + 14, h + 14, 32, null, `rgba(5,103,204,${0.3 * (1 - k)})`, 12);
  g.save(); g.beginPath(); g.rect(x, y, w - 60, h); g.clip();
  const m = y + h / 2 + 15;
  if (k < 1) txt(label, x + 34, m - out(k) * h, 42, C.muted, { w: 500 });
  if (k > 0) txt(val, x + 34, m + (1 - out(k)) * h, 44, C.ink);
  g.restore();
  line([[x + w - 56, y + h / 2 - 6], [x + w - 43, y + h / 2 + 7], [x + w - 30, y + h / 2 - 6]], C.muted, 5);
};
const room = (w, h, v, t) => {
  // little illustrated mess rooms
  const wall = ["#cfe6fb", "#fbe3bd", "#d3ecd9"][v];
  rect(0, 0, w, h, wall); rect(0, h * 0.76, w, h * 0.24, ["#b9835a", "#c9d3de", "#a9764f"][v]);
  const wx = v === 1 ? w * 0.08 : w * 0.56; rect(wx, h * 0.12, w * 0.34, h * 0.36, "#fff"); rect(wx + 8, h * 0.12 + 8, w * 0.34 - 16, h * 0.36 - 16, C.b300);
  rect(wx + 8, h * 0.36, w * 0.34 - 16, h * 0.12 - 8, "#6fbf83"); rect(wx + w * 0.17 - 3, h * 0.12, 6, h * 0.36, "#fff");
  const bx = v === 1 ? w * 0.42 : w * 0.05, bw = w * 0.5, by = h * 0.62;
  rect(bx, by - h * 0.14, 12, h * 0.32, "#7a4f31"); rect(bx + bw - 12, by, 12, h * 0.18, "#7a4f31"); rr(bx, by, bw, h * 0.1, 8, "#fff");
  rr(bx + bw * 0.3, by - 6, bw * 0.7, h * 0.12, 8, [C.b600, "#d9486e", C.amber][v]); rr(bx + 16, by - h * 0.055, bw * 0.24, h * 0.07, 10, "#fff");
  // desk with books and lamp
  const dx = v === 1 ? w * 0.08 : w * 0.64; rect(dx, h * 0.62, w * 0.28, 10, "#7a4f31"); rect(dx + 6, h * 0.62, 8, h * 0.18, "#7a4f31"); rect(dx + w * 0.28 - 14, h * 0.62, 8, h * 0.18, "#7a4f31");
  [C.red, "#12a150", C.b700].forEach((c, i) => rect(dx + 20 + i * 15, h * 0.62 - 44 + i * 5, 12, 44 - i * 5, c));
  // ceiling fan
  const fx = w * 0.46; rect(fx - 2, 0, 4, h * 0.1, "#55657a"); const sp = Math.cos(t * 16 + v); rr(fx - 66 * Math.abs(sp) - 8, h * 0.1, 132 * Math.abs(sp) + 16, 7, 3, "#55657a"); circ(fx, h * 0.105, 10, "#55657a");
};
const listing = (x, y, w, o, v, t, k) => {
  if (k <= 0) return;
  const ih = w * (P ? 0.4 : 0.62), h = ih + (P ? 244 : 284);
  at(x, y + (1 - out(k)) * 500, () => {
    shadow("rgba(10,68,133,.2)", 40, 18, () => rr(0, 0, w, h, 36, "#fff"));
    g.save(); g.beginPath(); g.roundRect(0, 0, w, h, 36); g.clip(); room(w, ih, v, t); g.restore();
    rr(26, 26, 118, 62, 31, "#fff"); txt("সিট", 85, 70, 38, C.b800, { al: "center" });
    txt(o.p, 34, ih + 74, 64, C.b700); const pw = width(o.p, 64); txt("/মাস", 34 + pw + 12, ih + 72, 38, C.muted, { w: 500 });
    txt(o.n, 34, ih + 136, 43, C.ink);
    let cx = 34; o.c.forEach((c, i) => { const last = i === o.c.length - 1, cw = width(c, 34, last ? 700 : 500) + 44; rr(cx, ih + (P ? 164 : 180), cw, 56, 28, last ? C.b50 : "#f4f8fd", last ? C.b200 : C.border); txt(c, cx + 22, ih + (P ? 203 : 219), 34, last ? C.b800 : C.muted, { w: last ? 700 : 500 }); cx += cw + 12; });
  }, { a: clamp(k * 4) });
};
const sceneSearch = (t) => {
  const b = t / BEAT; lightBg();
  const ty = P ? [340, 480] : [190];
  const mode = inOut(seg(b, 4.6, 0.8)); // form gives way to results
  at(0, -mode * 260, () => {
    if (P) { rise("সিট, রুম বা ফ্ল্যাট", W / 2, ty[0], 122, C.ink, t, 0.05, { al: "center" }); rise("নিজের বাজেটেই", W / 2, ty[1], 122, C.b600, t, 0.25, { al: "center" }); }
    else rise("সিট, রুম বা ফ্ল্যাট — নিজের বাজেটেই", W / 2, 240, 104, C.ink, t, 0.05, { al: "center", hi: { 5: C.b600, 6: C.b600 } });
  }, { a: 1 - clamp(mode * 1.6) });
  const press = b > 4 && b < 4.5 ? Math.sin(((b - 4) / 0.5) * Math.PI) : 0;
  const kin = out(seg(t, 0.15, 0.6));
  const F = [["সব এলাকা", "ঢাকা", 1.4], ["সিট / রুম / ফ্ল্যাট", "সিট", 2.2], ["যেকোনো বাজেট", "৳৫,০০০ পর্যন্ত", 3]];
  if (mode < 1) at(0, (1 - kin) * 900 - mode * H, () => {
    if (P) {
      shadow("rgba(10,68,133,.28)", 70, 34, () => rr(80, 620, 920, 690, 56, "#fff"));
      F.forEach(([l, v, q], i) => field(124, 664 + i * 148, 832, 122, l, v, seg(b, q, 0.55)));
      at(540, 1190, () => { rr(-416, -66, 832, 132, 30, press ? C.b700 : C.b600); txt("খুঁজুন", 0, 20, 58, "#fff", { al: "center" }); }, { s: 1 - press * 0.04 });
    } else {
      shadow("rgba(10,68,133,.28)", 70, 34, () => rr(110, 430, 1700, 190, 52, "#fff"));
      F.forEach(([l, v, q], i) => field(146 + i * 450, 466, 430, 118, l, v, seg(b, q, 0.55)));
      at(1637, 525, () => { rr(-137, -59, 274, 118, 28, press ? C.b700 : C.b600); txt("খুঁজুন", 0, 19, 54, "#fff", { al: "center" }); }, { s: 1 - press * 0.05 });
    }
  });
  // cursor visits each field, then the button
  const stops = P ? [[900, 1560], [800, 740], [800, 888], [800, 1036], [640, 1200]] : [[1500, 900], [470, 540], [920, 540], [1370, 540], [1650, 535]];
  const times = [0.5, 1.35, 2.15, 2.95, 3.95];
  if (b > 0.5 && mode < 0.5) {
    let i = 0; while (i < 4 && b > times[i + 1]) i++;
    const n = Math.min(4, i + 1), k = i >= 4 ? 1 : inOut(seg(b, Math.max(times[i] + 0.15, times[n] - 0.65), 0.6));
    cursor(lerp(stops[i][0], stops[n][0], k), lerp(stops[i][1], stops[n][1], k) - mode * H, press);
  }
  if (b > 5) {
    if (P) rise("এখনই খালি আছে", W / 2, 300, 108, C.ink, t, BEAT * 5.1, { al: "center" }); else rise("এখনই খালি আছে", W / 2, 200, 108, C.ink, t, BEAT * 5.1, { al: "center" });
    const L = [{ p: "৳৪,৫০০", n: "শান্ত পরিবেশে সিট", c: ["ছাত্র/ছাত্রী", "এখনই খালি"] }, { p: "৳৫,০০০", n: "মিলসহ মেস সিট", c: ["খাবার", "এখনই খালি"] }, { p: "৳৩,৮০০", n: "চাকরিজীবীদের সিট", c: ["২টি সিট", "এখনই খালি"] }];
    const drift = -Math.max(0, b - 7) * (P ? 4 : 0);
    if (P) L.slice(0, 2).forEach((o, i) => listing(110, 420 + i * 630 + drift, 860, o, i, t, seg(b, 5.1 + i * 0.5, 0.9)));
    else L.forEach((o, i) => listing(120 + i * 580, 285, 520, o, i, t, seg(b, 5.1 + i * 0.5, 0.9)));
  }
};

// ---------- scene 5: near campus ----------
const sceneMap = (t) => {
  const b = t / BEAT; rect(0, 0, W, H, "#e4eef8");
  const z = 1.16 - 0.1 * out(seg(t, 0, BAR * 2));
  const cx = P ? 540 : 1260, cy = P ? 1130 : 560;
  g.save(); g.translate(cx, cy); g.scale(z, z); g.rotate(-0.1);
  // schematic city blocks, not a real map
  for (let i = -9; i < 9; i++) for (let j = -9; j < 9; j++) {
    const s = i * 31 + j * 17, bx = i * 190 + 12, by = j * 150 + 12;
    const c = rnd(s) > 0.86 ? "#bfe3c6" : rnd(s + 4) > 0.5 ? "#fff" : "#f5f9fd";
    rr(bx, by, 166, 126, 14, c);
    if (c !== "#bfe3c6") for (let q = 0; q < 4; q++) rr(bx + 14 + (q % 2) * 72, by + 14 + Math.floor(q / 2) * 52, 62, 42, 7, rnd(s + q) > 0.5 ? "#d5e4f4" : "#e3edf8");
  }
  g.beginPath(); g.moveTo(-1700, 470); g.bezierCurveTo(-600, 300, -200, 640, 500, 440); g.bezierCurveTo(900, 330, 1200, 500, 1800, 380); g.strokeStyle = "#a6d5fb"; g.lineWidth = 74; g.stroke();
  const pts = P ? [["NSU", 320, -290], ["IUB", 330, 290], ["AIUB", -330, -240]] : [["NSU", 390, -270], ["IUB", 370, 255], ["AIUB", -330, -210]];
  for (let i = 0; i < 3; i++) { const k = (t * 0.5 + i / 3) % 1; g.beginPath(); g.arc(0, 0, 60 + k * 330, 0, 7); g.strokeStyle = `rgba(5,103,204,${0.34 * (1 - k)})`; g.lineWidth = 6; g.stroke(); }
  pts.forEach(([, x, y], i) => {
    const k = inOut(seg(b, 1.2 + i * 0.8, 0.8)); if (k <= 0) return;
    const l1 = Math.abs(x), l2 = Math.abs(y), d = k * (l1 + l2), pa = [[0, 0], [Math.sign(x) * Math.min(d, l1), 0]]; if (d > l1) pa.push([x, Math.sign(y) * (d - l1)]);
    line(pa, "#fff", 24); line(pa, C.b600, 13);
  });
  g.restore();
  const tr = (x, y) => { const a = -0.1; return [cx + z * (x * Math.cos(a) - y * Math.sin(a)), cy + z * (x * Math.sin(a) + y * Math.cos(a))]; };
  house(cx, cy, 1.9 * Math.max(0.01, back(seg(b, 0.5, 0.6))), C.amber, "#fff");
  pts.forEach(([n, x, y], i) => {
    const k = seg(b, 1.9 + i * 0.8, 0.5); if (k <= 0) return; const [qx, qy] = tr(x, y);
    pinShape(qx, qy - (1 - out(k)) * 140, 1.5, C.b600, clamp(k * 3));
    at(qx, qy + (n === "IUB" ? 74 : -165), () => { const w = width(n, 62, 800, "InterV") + 64; shadow("rgba(10,68,133,.3)", 26, 10, () => rr(-w / 2, -50, w, 100, 50, C.b950)); txt(n, 0, 22, 62, "#fff", { al: "center", w: 800, fam: "InterV" }); }, { s: Math.max(0.01, back(k)), a: clamp(k * 3) });
  });
  if (P) {
    const f = g.createLinearGradient(0, 480, 0, 590); f.addColorStop(0, "#e4eef8"); f.addColorStop(1, "rgba(228,238,248,0)"); rect(0, 0, W, 480.5, "#e4eef8"); rect(0, 480, W, 110, f);
    rise("ক্যাম্পাসের", 540, 340, 140, C.ink, t, 0.05, { al: "center" }); rise("কাছেই থাকুন", 540, 500, 140, C.b600, t, 0.18, { al: "center" });
  } else {
    const f = g.createLinearGradient(560, 0, 900, 0); f.addColorStop(0, "#e4eef8"); f.addColorStop(1, "rgba(228,238,248,0)"); rect(0, 0, 560.5, H, "#e4eef8"); rect(560, 0, 340, H, f);
    rise("ক্যাম্পাসের", 110, 450, 138, C.ink, t, 0.05); rise("কাছেই থাকুন", 110, 610, 138, C.b600, t, 0.18);
  }
};

// ---------- scene 6: the promises, one bar each ----------
const promise = (i, t) => {
  const bg = [C.amber, C.b600, "#0b7a45"][i], fg = [C.b950, "#fff", "#fff"][i];
  rect(0, 0, W, H, bg);
  const ix = P ? 540 : 480, iy = P ? 720 : 540, k = Math.max(0.01, back(seg(t, 0.12, 0.5)));
  const T = [["ছাত্র বা চাকরিজীবী", "সবার জন্য"], ["সরাসরি", "বাড়িওয়ালার", "সাথে কথা"], ["প্রতিটি বিজ্ঞাপন", "যাচাই করা"]][i];
  circ(ix, iy, 300 * out(seg(t, 0, 0.6)), "rgba(255,255,255,.17)");
  at(ix, iy, () => {
    if (i === 0) { // graduation cap and office bag
      const a = Math.max(0.01, back(seg(t, 0.2, 0.45))), b = Math.max(0.01, back(seg(t, 0.62, 0.45)));
      at(-92, -62, () => {
        g.beginPath(); g.moveTo(-74, 6); g.lineTo(-74, 62); g.quadraticCurveTo(0, 104, 74, 62); g.lineTo(74, 6); g.closePath(); g.fillStyle = C.b800; g.fill();
        poly([[0, -62], [142, 0], [0, 62], [-142, 0]], C.b950); line([[0, 0], [112, 16], [112, 74]], "#fff", 7); rr(102, 70, 20, 38, 6, "#fff");
      }, { s: a, r: -0.08 });
      at(98, 96, () => {
        rr(-46, -104, 92, 60, 18, null, C.b950, 16); shadow("rgba(8,36,71,.3)", 24, 10, () => rr(-130, -72, 260, 172, 26, "#fff"));
        rect(-130, 4, 260, 10, C.b200); rr(-22, -10, 44, 38, 9, C.b600);
      }, { s: b });
    } else if (i === 1) { // two people, direct line
      const face = (x, c, hair, d) => { circ(x, 0, 112, "#fff"); g.save(); g.beginPath(); g.arc(x, 0, 100, 0, 7); g.clip(); rect(x - 110, -110, 220, 220, C.b200); rr(x - 72, 50, 144, 120, 50, c); rr(x - 18, 20, 36, 46, 12, "#a86a42"); circ(x, -8, 46, "#b97a4e"); g.beginPath(); g.arc(x, -16, 50, Math.PI * 0.98, Math.PI * 2.02); g.fillStyle = hair; g.fill(); if (d) { rr(x - 24, 12, 48, 11, 5, "#e8e8e8"); } g.restore(); };
      const q = out(seg(t, 0.45, 0.45)); g.setLineDash([26, 22]); g.lineDashOffset = -t * 90; line([[-150, 0], [lerp(-150, 150, q), 0]], "#fff", 11, "butt"); g.setLineDash([]);
      face(-190, C.amber, "#17120f", 0); face(190, "#e9eef5", "#c9d1db", 1);
      at(0, -150, () => { rr(-88, -56, 176, 112, 36, "#fff"); poly([[-20, 50], [20, 50], [0, 82]], "#fff"); for (let n = 0; n < 3; n++) circ(-44 + n * 44, 0, 13, C.b600); }, { s: Math.max(0.01, back(seg(t, 0.75, 0.4))) });
    } else { // verified badge
      g.beginPath(); for (let n = 0; n <= 96; n++) { const a = (n / 96) * Math.PI * 2, r = 190 + Math.cos(a * 12) * 13; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fillStyle = "#fff"; g.fill();
      const q = seg(t, 0.45, 0.35), a = [-86, 6], m = [-24, 70], z = [92, -62], q1 = clamp(q / 0.35), q2 = clamp((q - 0.35) / 0.65);
      if (q > 0) { const pts = [a, [lerp(a[0], m[0], q1), lerp(a[1], m[1], q1)]]; if (q2 > 0) pts.push([lerp(m[0], z[0], q2), lerp(m[1], z[1], q2)]); line(pts, "#0b7a45", 42); }
    }
  }, { s: k * (P ? 1.12 : 1) });
  const size = P ? (i === 0 ? 122 : 142) : i === 0 ? 116 : 142, lh = size * 1.18;
  const y0 = P ? 1230 : 540 - ((T.length - 1) * lh) / 2 + size * 0.3;
  T.forEach((s, n) => rise(s, P ? 540 : 920, y0 + n * lh, size, fg, t, 0.12 + n * 0.1, { al: P ? "center" : "left" }));
};
const sceneBenefits = (t) => {
  const i0 = variant === "nofee" ? 0 : 1, i = Math.min(2, i0 + Math.floor(t / BAR)), l = t - (i - i0) * BAR, k = inOut(seg(l, -0.0, 0.34));
  if (i > i0 && k < 1) { promise(i - 1, BAR); g.save(); g.beginPath(); if (P) g.rect(0, H * (1 - k), W, H); else g.rect(W * (1 - k), 0, W, H); g.clip(); promise(i, l); g.restore(); } else promise(i, l);
};

// ---------- scene 7: home ----------
const sceneHome = (t) => {
  const base = P ? 1560 : 880;
  const s = g.createLinearGradient(0, 0, 0, base); s.addColorStop(0, C.b950); s.addColorStop(0.5, C.b700); s.addColorStop(0.82, "#5d8fc4"); s.addColorStop(1, "#ffb65c"); rect(0, 0, W, H, s);
  for (let i = 0; i < 46; i++) circ(rnd(i) * W, rnd(i + 50) * base * 0.42, 1.5 + rnd(i + 9) * 2, `rgba(255,255,255,${0.3 + 0.4 * Math.abs(Math.sin(t * 1.5 + i))})`);
  const lit = 0.12 + 0.42 * seg(t, 0.4, 3.4);
  skyline(base, 60 + t * 5, 31, FAR_DUSK, 0.8, P ? 260 : 170, P ? 520 : 330, lit * 0.6);
  skyline(base, 120 + t * 9, 12, DUSK, 1, P ? 120 : 70, P ? 330 : 200, lit);
  // the new home, door open and waiting
  const hx = P ? 690 : 1420, hw = 300, hh = P ? 440 : 300;
  building(hx, base, hw, hh, 5, { ...DUSK, wall: ["#f4e6cf"], trim: "#b98d5b", shade: "rgba(120,70,20,.16)", win: "#7f97b2" }, seg(t, 1.6, 1.4) * 1.01);
  rect(hx + 96, base - 118, 108, 118, "#b98d5b"); rect(hx + 105, base - 109, 90, 109, "#ffcf73");
  at(hx + 150, base - 134, () => { rr(-104, -26, 208, 52, 10, C.b600); txt("স্বাগতম", 0, 14, 38, "#fff", { al: "center" }); });
  wires(base - (P ? 560 : 385), "rgba(8,36,71,.75)", 4);
  road(base, 0, true);
  const k = 1 - Math.pow(1 - seg(t, 0, 2.6), 3), rs = P ? 1.12 : 0.92, stop = P ? 230 : 960, x = lerp(-520, stop, k);
  rickshaw(x, base + (P ? 118 : 74), rs, x, t);
  // end card
  const q = Math.max(0.01, back(seg(t, 0.35, 0.5)));
  if (P) {
    house(540, 310, 2.7 * q, "#fff", C.b600); at(540, 520, () => brand(0, 0, 128, "#fff"), { a: seg(t, 0.55, 0.3) });
    rise("ঢাকা ও আশেপাশে ব্যাচেলরদের", 540, 640, 66, "#fff", t, 0.8, { al: "center" }); rise("সিট, রুম ও ফ্ল্যাট", 540, 730, 66, "#ffd98a", t, 1.05, { al: "center" });
  } else {
    house(960, 135, 2 * q, "#fff", C.b600); at(960, 305, () => brand(0, 0, 112, "#fff"), { a: seg(t, 0.55, 0.3) });
    rise("ঢাকা ও আশেপাশে ব্যাচেলরদের সিট, রুম ও ফ্ল্যাট", 960, 395, 58, "#fff", t, 0.8, { al: "center", hi: { 4: "#ffd98a", 5: "#ffd98a", 6: "#ffd98a", 7: "#ffd98a" } });
  }
  const c = seg(t, BAR, 0.5);
  if (c > 0) at(W / 2, P ? 875 : 500, () => { shadow("rgba(8,36,71,.5)", 40, 16, () => rr(-350, -70, 700, 140, 70, C.amber)); txt("আজই বাসা খুঁজুন", 0, 22, 70, C.b950, { al: "center" }); }, { s: Math.max(0.01, back(c)) * (P ? 1 : 0.86) * (1 + 0.025 * Math.max(0, Math.sin(((t - BAR) / BEAT) * Math.PI))), a: clamp(c * 4) });
};

// ---------- timeline ----------
export const WIPE = [BARS.logo * BAR - 0.75, 1.5];
export function draw(ctx, w, h, t) {
  g = ctx; W = w; H = h; P = h > w;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W, H); g.save();
  const S = (n) => t - BARS[n] * BAR;
  const push = (n, a, b, fromBottom) => { // quick directional push between scenes
    const k = inOut(seg(S(n), -0.18, 0.4));
    if (k <= 0) return a(); if (k >= 1) return b();
    const d = fromBottom ? [0, H] : [W, 0];
    g.save(); g.translate(-d[0] * k * 0.35, -d[1] * k * 0.35); a(); g.restore();
    g.save(); g.translate(d[0] * (1 - k), d[1] * (1 - k)); g.beginPath(); g.rect(0, 0, W, H); g.clip(); b(); g.restore();
  };
  const w0 = (t - WIPE[0]) / WIPE[1];
  if (w0 >= 0 && w0 < 1) rickshawWipe(w0, () => sceneChat(S("chat")), () => sceneLogo(Math.max(0, S("logo"))));
  else if (w0 < 0) push("chat", () => sceneWall(t), () => sceneChat(Math.max(0, S("chat"))), true);
  else if (S("search") < 0.3) push("search", () => sceneLogo(S("logo")), () => sceneSearch(Math.max(0, S("search"))), true);
  else if (S("map") < 0.3) push("map", () => sceneSearch(S("search")), () => sceneMap(Math.max(0, S("map"))), false);
  else if (S("benefits") < 0.3) push("benefits", () => sceneMap(S("map")), () => sceneBenefits(Math.max(0, S("benefits"))), false);
  else if (S("home") < 0.3) push("home", () => sceneBenefits(S("benefits")), () => sceneHome(Math.max(0, S("home"))), true);
  else sceneHome(S("home"));
  g.restore();
}

// ---------- shared with the other films ----------
export const bind = (ctx, w, h) => { g = ctx; W = w; H = h; P = h > w; };
export { rickshaw, g, W, H, P, C, clamp, lerp, seg, out, inOut, back, rnd, at, rr, rect, circ, line, poly, shadow, font, txt, width, rise, house, pinShape, cursor, building, skyline, DAY, DUSK, FAR_DAY, FAR_DUSK, wires, cloud, room, brand, lightBg };
