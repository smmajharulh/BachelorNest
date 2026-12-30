// "এবার ঈদ আমার বাসায়!": BachelorNest's modern Eid film. Big type, glossy balls, app-style screens.
// Scenes open out of a circle, like the moon that starts the film. Each frame is a pure function of time.
import { bind, g, W, H, P, clamp, lerp, seg, out, inOut, rnd, at, rect, width } from "./scenes.js";

export const BEAT = 0.5;
export const AT = { moon: 0, chat: 4, mine: 10, bento: 14, app: 20, trio: 26, end: 32 };
export const DURATION = 39;

const K = { ink: "#07130f", ink2: "#10231c", off: "#f5f2e9", lime: "#d6ff3f", green: "#00a870", orange: "#ff6a2b", pink: "#ffa3cb", sky: "#8fcbff", blue: "#0567cc", white: "#ffffff" };
const BALL = { lime: ["#fbffd2", "#d6ff3f", "#86b800"], orange: ["#ffd9bd", "#ff6a2b", "#b93200"], pink: ["#fff0f7", "#ffa3cb", "#d9558f"], sky: ["#eef8ff", "#8fcbff", "#3a86d6"], cream: ["#ffffff", "#fff1c4", "#e3b04a"], green: ["#b9ffe0", "#00b87a", "#00603f"] };
const TAU = Math.PI * 2;
const spring = (k, z = 5.5, f = 9.5) => (k <= 0 ? 0 : k > 3 ? 1 : 1 - Math.exp(-z * k) * Math.cos(f * k));
const expo = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 - 2 ** (-10 * k));
const box = (x, y, w, h, r, c) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = c; g.fill(); };
const disc = (x, y, r, c) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fillStyle = c; g.fill(); };
const soft = (b, y, a, fn) => { g.save(); g.shadowColor = `rgba(3,20,14,${a})`; g.shadowBlur = b; g.shadowOffsetY = y; fn(); g.restore(); };
const blob = (x, y, r, rgb, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(0.5, `rgba(${rgb},${a * 0.42})`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
const fit = (s, max, w) => Math.min(max, (max * w) / width(s, max));
const say = (s, x, y, size, col, align = "left") => { g.font = `700 ${size}px Hind, InterV`; g.textAlign = align; g.textBaseline = "alphabetic"; g.fillStyle = col; g.fillText(s, x, y); };
/** Words rise out of an invisible slot, one whole word at a time. */
const type = (s, x, y, size, col, t, t0, { align = "center", step = 0.09 } = {}) => {
  const ws = s.split(" "), sp = width(" ", size), wd = ws.map((q) => width(q, size)), tot = wd.reduce((a, b) => a + b, 0) + sp * (ws.length - 1); let c = align === "center" ? x - tot / 2 : x;
  ws.forEach((q, i) => { const k = expo((t - t0 - i * step) / 0.6); if (k > 0) { g.save(); g.beginPath(); g.rect(c - size * 0.2, y - size * 1.05, wd[i] + size * 0.4, size * 1.8); g.clip(); g.translate(c, y + (1 - k) * size * 1.8); g.rotate((1 - k) * 0.12); say(q, 0, 0, size, col); g.restore(); } c += wd[i] + sp; });
};
const ball = (x, y, r, c = BALL.lime, { face = 0, t = 0, look = 0, sq = 0, rot = 0, shade = 1 } = {}) => {
  if (r <= 0.5) return; if (shade) { g.save(); g.translate(x, y + r * 1.02); g.scale(1, 0.16); blob(0, 0, r * 1.15, "0,20,12", 0.42); g.restore(); }
  at(x, y + r * sq, () => {
    const q = g.createRadialGradient(-r * 0.36, -r * 0.42, r * 0.04, 0, 0, r * 1.04); q.addColorStop(0, c[0]); q.addColorStop(0.42, c[1]); q.addColorStop(1, c[2]); disc(0, 0, r, q);
    g.save(); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.clip(); blob(r * 0.35, r * 0.95, r * 0.8, "255,255,255", 0.3); g.restore(); g.save(); g.translate(-r * 0.4, -r * 0.55); g.rotate(-0.6); g.scale(1, 0.5); blob(0, 0, r * 0.32, "255,255,255", 0.95); g.restore();
    if (face) at(look * r * 0.16, 0, () => { g.strokeStyle = K.ink; g.lineCap = "round"; g.lineWidth = r * 0.085; const b = (t + face * 1.3) % 2.6 < 0.12; for (const d of [-1, 1]) { g.beginPath(); if (b) { g.moveTo(d * r * 0.3 - r * 0.1, -r * 0.05); g.lineTo(d * r * 0.3 + r * 0.1, -r * 0.05); } else g.arc(d * r * 0.3, r * 0.0, r * 0.13, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); } g.beginPath(); g.arc(0, r * 0.14, r * 0.3, 0.12, Math.PI - 0.12); g.closePath(); g.fillStyle = K.ink; g.fill(); g.save(); g.clip(); disc(0, r * 0.46, r * 0.17, K.orange); g.restore(); }, { r: rot });
  }, { sx: 1 + sq, sy: 1 - sq });
};
/** One bouncing ball: height above the floor, with a squash as it lands. */
const hop = (t, i = 0, h = 120) => { const u = (((t / BEAT / 2 + i * 0.5) % 1) + 1) % 1, y = 4 * u * (1 - u); return { y: y * h, sq: 0.13 * Math.exp(-y * 14) }; };
const jumper = (x, floor, r, c, t, i, h = 120) => { const b = hop(t, i, h); ball(x, floor - r - b.y, r, c, { face: i + 1, t, sq: b.sq, rot: Math.sin(t * 4 + i) * 0.1, shade: 0 }); };
const crescent = (x, y, r, k, rot = -0.55, c = BALL.cream) => at(x, y, () => { g.rotate(rot); g.save(); g.beginPath(); g.rect(-r * 3, -r * 3, r * 6, r * 6); g.arc(lerp(r * 2.1, r * 0.46, k), 0, r * 0.82, 0, TAU); g.clip("evenodd"); g.rotate(-rot); ball(0, 0, r, c, { shade: 0 }); g.restore(); });
const house = (x, y, s, c, door) => at(x, y, () => { g.beginPath(); g.moveTo(0, -100); g.lineTo(108, -8); g.lineTo(84, -8); g.lineTo(84, 92); g.lineTo(-84, 92); g.lineTo(-84, -8); g.lineTo(-108, -8); g.closePath(); g.fillStyle = g.strokeStyle = c; g.lineWidth = 22; g.lineJoin = "round"; g.fill(); g.stroke(); box(-27, 18, 54, 85, [27, 27, 0, 0], door); }, { s });
const logo = (x, y, s) => at(x, y, () => { box(-50, -50, 100, 100, 28, K.blue); house(0, 4, 0.27, K.white, K.blue); }, { s });
const party = (t, n = 46) => { if (t < 0) return; for (let i = 0; i < n; i++) { const v = 200 + rnd(i) * 230, y = -60 - rnd(i + 50) * H * 0.9 + t * v * 1.5, c = [K.lime, K.orange, K.pink, K.sky, K.white][i % 5]; if (y > H + 60) continue; at(rnd(i + 9) * W + Math.sin(t * 1.7 + i) * 50, y, () => { if (i % 3 === 0) disc(0, 0, 14, c); else if (i % 3 === 1) box(-24, -9, 48, 18, 9, c); else { g.beginPath(); g.moveTo(-14, -14); g.arc(-14, -14, 34, 0, Math.PI / 2); g.closePath(); g.fillStyle = c; g.fill(); } }, { r: t * 2.4 + i }); } };
const night = (t) => { rect(0, 0, W, H, K.ink); blob(W * (0.2 + 0.08 * Math.sin(t * 0.7)), H * 0.85, H * 0.6, "0,168,112", 0.62); blob(W * (0.9 + 0.06 * Math.cos(t * 0.6)), H * 0.2, H * 0.48, "5,103,204", 0.5); blob(W * 0.75, H * 1.02, H * 0.34, "255,106,43", 0.34); };
const phone = (x, y, w, h, fn, { r = 0, skew = 0, s = 1 } = {}) => at(x, y, () => { g.transform(1, skew, 0, 1, 0, 0); soft(110, 60, 0.42, () => box(-w / 2, 0, w, h, 104, "#0b0f0d")); g.strokeStyle = "rgba(255,255,255,.28)"; g.lineWidth = 3; g.beginPath(); g.roundRect(-w / 2 + 2, 2, w - 4, h - 4, 102); g.stroke(); g.save(); g.beginPath(); g.roundRect(-w / 2 + 20, 20, w - 40, h - 40, 86); g.clip(); fn(-w / 2 + 20, 20, w - 40, h - 40); g.restore(); box(-85, 42, 170, 44, 22, "#0b0f0d"); }, { r, s });

// 1. the moon is a ball, then a crescent
const sMoon = (t) => {
  night(t); for (let i = 0; i < 60; i++) if (Math.hypot(rnd(i) * W - (P ? 540 : 520), rnd(i + 70) * H * 0.75 - (P ? 690 : 540)) > 335) disc(rnd(i) * W, rnd(i + 70) * H * 0.75, 2 + rnd(i + 5) * 3, `rgba(255,255,255,${0.25 + 0.6 * Math.abs(Math.sin(t * 1.7 + i))})`);
  const x = P ? 540 : 520, y = P ? 690 : 540, r = (P ? 310 : 300) * spring(t / 0.9 - 0.05), k = inOut(seg(t, 1.05, 0.8)); blob(x, y, r * 2.3, "255,241,196", 0.32); for (let i = 0; i < 3; i++) { const u = (t * 0.4 + i / 3) % 1; g.beginPath(); g.arc(x, y, r * (1.05 + u * 0.95), 0, TAU); g.strokeStyle = `rgba(255,241,196,${0.3 * (1 - u)})`; g.lineWidth = 3; g.stroke(); } crescent(x, y - Math.sin(t * 2) * 10, r, k, lerp(-1.4, -0.55, k));
  if (P) { type("চাঁদ", 540, 1330, 300, K.lime, t, 1.85); type("দেখা গেছে!", 540, 1600, fit("দেখা গেছে!", 220, 900), K.white, t, 2.25); } else { type("চাঁদ", 960, 520, 300, K.lime, t, 1.85, { align: "left" }); type("দেখা গেছে!", 960, 760, 190, K.white, t, 2.25, { align: "left" }); }
};

// 2. the group chat
const MSG = [[0.5, "রাফি", "কাল ঈদ! কোথায় জমব?", "orange"], [1.5, "শুভ", "মেসে তো জায়গা নেই!", "sky"], [2.5, "নাবিল", "তাহলে কার বাসায়?", "pink"], [4, "", "আমার বাসায়!", "lime"]];
const sChat = (t) => {
  rect(0, 0, W, H, K.off); blob(W * 0.1, H * 0.2, H * 0.5, "255,163,203", 0.6); blob(W * 0.95, H * 0.75, H * 0.55, "143,203,255", 0.7); blob(W * 0.3, H * 1.02, H * 0.4, "214,255,63", 0.6);
  const px = P ? 540 : 1330, pw = P ? 900 : 720, py = P ? 190 : 60, s = P ? 1 : 0.74, k = spring(t / 0.9); if (!P) { type("কাল ঈদ!", 130, 480, 190, K.ink, t, 0.4, { align: "left" }); type("সবাই কোথায়?", 130, 690, 138, K.orange, t, 0.8, { align: "left" }); }
  phone(px, py + (1 - k) * 900, pw, P ? 1640 : 1200, (x, y, w, h) => { rect(x, y, w, h, "#ffffff"); rect(x, y, w, 270 * s + 30, "#f3f6f1"); ["orange", "sky", "pink"].forEach((c, i) => ball(x + 90 * s + i * 62 * s, y + 185 * s + 20, 46 * s, BALL[c], { face: i + 1, t, shade: 0 })); say("বন্ধুরা", x + 300 * s, y + 178 * s + 20, 68 * s, K.ink); say("চাঁদরাত", x + 300 * s, y + 236 * s + 20, 42 * s, "#5d6e66"); }, { r: P ? 0 : -0.025 });
  const L = px - pw / 2 + 50, R = px + pw / 2 - 50; MSG.forEach(([t0, who, m, c], i) => { const q = spring((t - t0) / 0.75), me = !who; if (q <= 0) return; const z = (me ? 104 : 66) * s, w = width(m, z) + z * 1.1, h = z * 1.85, y = py + (P ? 370 + i * 262 : 312 + i * 164) + (me ? (P ? 30 : 8) : 0); at(me ? R + 20 : L + (P ? 110 : 86), y + h, () => { soft(me ? 50 : 26, me ? 22 : 10, me ? 0.32 : 0.14, () => box(me ? -w : 0, -h, w, h, me ? [z * 0.8, z * 0.8, 16, z * 0.8] : [z * 0.8, z * 0.8, z * 0.8, 16], me ? K.lime : "#eef2ec")); say(m, (me ? -w : 0) + z * 0.55, -h * 0.35, z, K.ink); if (who) say(who, 10, -h - 16 * s, 42 * s, "#5d6e66"); }, { s: q }); if (who) at(L + (P ? 48 : 36), y + h - 44 * s, () => ball(0, 0, 46 * s, BALL[c], { face: i + 1, t, look: 0.4, shade: 0 }), { s: q }); });
  if (t > 3.05 && t < 4) { const y = py + (P ? 1210 : 850); box(R - 210 * s, y - 60 * s, 200 * s, 100 * s, 50 * s, K.lime); for (let i = 0; i < 3; i++) disc(R - 160 * s + i * 50 * s, y - 10 * s - Math.max(0, Math.sin(t * 11 - i)) * 16 * s, 13 * s, K.ink); }
  if (t > 4.5) for (let i = 0; i < 12; i++) { const u = (t - 4.5 - i * 0.09) / 1.3; if (u > 0 && u < 1) at(px - pw * 0.2 + rnd(i) * pw * 0.6, py + (P ? 1330 : 900) - u * (P ? 900 : 620), () => { g.beginPath(); g.moveTo(0, 34); g.bezierCurveTo(-68, -14, -40, -66, 0, -32); g.bezierCurveTo(40, -66, 68, -14, 0, 34); g.fillStyle = [K.orange, K.pink, K.green][i % 3]; g.fill(); }, { s: 0.7 + rnd(i + 3) * 0.7, a: Math.sin(u * Math.PI), r: Math.sin(t * 5 + i) * 0.3 }); }
};

// 3. "this Eid, at my place"
const sMine = (t) => {
  rect(0, 0, W, H, K.lime); const cx = P ? 540 : 960; for (let i = 7; i > 0; i--) { const r = i * (P ? 190 : 200) + ((t * 90) % (P ? 190 : 200)); g.beginPath(); g.roundRect(cx - r, H - r * 1.35, r * 2, r * 1.35 + 60, [r, r, 0, 0]); g.fillStyle = i % 2 ? "rgba(0,168,112,.13)" : "rgba(214,255,63,.55)"; g.fill(); }
  party(t - 1.9, 34);
  const L = P ? [["এবার ঈদ", 420, 250], ["আমার", 760, 360], ["বাসায়!", 1120, 360]] : [["এবার ঈদ", 330, 230], ["আমার বাসায়!", 660, 330]]; L.forEach(([s, y, z], i) => { const T = [0.15, 0.75, 1.25][i], b = 1 + 0.035 * Math.exp(-(((t - 2) % 1 + 1) % 1) * 6) * (t > 2); at(cx, y, () => type(s, 0, 0, fit(s, z, W * 0.9), i ? K.ink : "#00704b", t, T), { s: b }); });
  ["orange", "pink", "sky", "cream", "green"].forEach((c, i) => { const n = P ? 5 : 5, x = (W * (i + 0.5)) / n, r = P ? 98 : 104, T = 1.55 + i * 0.12, fall = (1 - out(seg(t, T, 0.4))) * -1300; if (t > T) at(0, fall, () => jumper(x, H - (P ? 130 : 30), r, BALL[c], t, i, P ? 210 : 110)); });
};

// 4. bento grid: the flat gets ready
const bowl = (x, y, s, t) => at(x, y, () => { for (let i = 0; i < 3; i++) { const u = (t * 0.7 + i / 3) % 1; g.beginPath(); for (let q = 0; q < 12; q++) g.lineTo((i - 1) * 56 + Math.sin(q * 0.6 + t * 4 + i) * 12, -70 - q * 9 - u * 30); g.strokeStyle = `rgba(255,255,255,${0.75 * Math.sin(u * Math.PI)})`; g.lineWidth = 13; g.lineCap = "round"; g.stroke(); } g.beginPath(); g.ellipse(0, -30, 150, 34, 0, 0, TAU); g.fillStyle = "#fff6d8"; g.fill(); for (let i = 0; i < 15; i++) { g.beginPath(); g.arc(-105 + i * 15, -30 + (i % 3) * 8 - 8, 16, 0.3, 2.5); g.strokeStyle = "#f0b53f"; g.lineWidth = 6; g.stroke(); } [[-60, -38], [8, -26], [66, -38]].forEach(([a, b], i) => disc(a, b, 10, i % 2 ? K.orange : K.green)); g.beginPath(); g.moveTo(-150, -30); g.bezierCurveTo(-140, 130, 140, 130, 150, -30); g.quadraticCurveTo(0, 20, -150, -30); const q = g.createLinearGradient(-150, 0, 150, 60); q.addColorStop(0, "#ffffff"); q.addColorStop(1, "#ffc9a9"); g.fillStyle = q; g.fill(); }, { s });
const sBento = (t) => {
  rect(0, 0, W, H, K.ink); blob(W * 0.5, H * 0.5, H * 0.7, "0,168,112", 0.35);
  const G = P ? [[60, 170, 960, 500], [60, 700, 465, 520], [555, 700, 465, 520], [60, 1250, 465, 500], [555, 1250, 465, 500]] : [[70, 70, 860, 455], [960, 70, 430, 455], [1420, 70, 430, 455], [70, 555, 860, 455], [960, 555, 890, 455]];
  const on = t > 2.05, S = ["বন্ধুরা আসছে", "সেমাই রেডি", on ? "আলো জ্বলছে" : "আলো…", "গান চলছে", "চাবি আমার!"], C = [K.pink, K.orange, on ? "#ffe066" : "#1b332a", K.green, K.sky];
  G.forEach(([x, y, w, h], i) => { const q = spring((t - 0.1 - i * 0.16) / 0.8), lift = Math.exp(-Math.max(0, t - [0.9, 1.5, 2.05, 2.7, 3.4][i]) * 5) * (t > [0.9, 1.5, 2.05, 2.7, 3.4][i]) * 0.045; if (q <= 0) return; at(x + w / 2, y + h / 2, () => { box(-w / 2, -h / 2, w, h, 64, C[i]); g.save(); g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 64); g.clip(); const f = h / 2 - 130;
    if (i === 0) ["lime", "orange", "sky", "cream"].forEach((c, j) => { const k = out(seg(t, 0.8 + j * 0.3, 0.8)); at(lerp(w, 0, k), 0, () => jumper(-w * 0.36 + j * w * 0.24, f + 6, 84, BALL[c], t, j, 100)); });
    if (i === 1) { blob(0, -40, 240, "255,225,140", 0.6); bowl(0, -10 + Math.sin(t * 4) * 6, P ? 1.05 : 0.98, t); }
    if (i === 2) { const k = spring((t - 2.05) / 0.6, 7, 9); if (on) blob(0, -50, 330, "255,255,255", 0.8); box(-130, -125, 260, 136, 68, on ? K.ink : "#35564a"); ball(lerp(-62, 62, k), -57, 56, on ? BALL.lime : ["#ffffff", "#cfdad4", "#8ba197"], { shade: 0, face: on ? 2 : 0, t }); }
    if (i === 3) { const n = P ? 9 : 17, bw = (w - 110) / n; for (let j = 0; j < n; j++) { const e = 0.25 + 0.75 * Math.abs(Math.sin(t * (4 + rnd(j) * 5) + j * 1.7)) * (0.65 + 0.35 * Math.exp(-((t / BEAT) % 1) * 3)), bh = (h - 210) * e; box(-w / 2 + 55 + j * bw + bw * 0.14, f - 14 - bh, bw * 0.72, bh, bw * 0.36, j % 3 === 1 ? K.white : K.lime); } }
    if (i === 4) at(-10, -60, () => { g.strokeStyle = K.ink; g.lineWidth = 34; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(-20, 0); g.lineTo(150, 0); g.moveTo(100, 0); g.lineTo(100, 48); g.moveTo(148, 0); g.lineTo(148, 60); g.stroke(); ball(-80, 0, 78, BALL.orange, { shade: 0, face: 3, t }); }, { r: Math.sin(t * 5) * 0.13 });
    g.restore(); say(S[i], -w / 2 + 44, h / 2 - 48, fit(S[i], 74, w - 88), i === 1 || i === 3 || (i === 2 && !on) ? K.white : K.ink); }, { s: q * (1 + lift) }); });
};

// 5. where the flat came from
const sApp = (t, A = "বাসাটা পেয়েছি", B = "BachelorNest-এ!") => {
  const q = g.createLinearGradient(0, 0, W, H); q.addColorStop(0, "#0a7cf0"); q.addColorStop(1, "#033c86"); rect(0, 0, W, H, q); blob(W * 0.9, H * 0.1, H * 0.45, "143,203,255", 0.55); blob(W * 0.05, H * 0.9, H * 0.45, "0,184,122", 0.55);
  party(t - 4.1, 34);
  const px = P ? 540 : 1410, pw = P ? 780 : 590, z = pw / 780, k = spring(t / 0.9), py = P ? 560 : 50;
  if (P) { type(A, 540, 250, 138, K.white, t, 0.2); type(B, 540, 430, 124, K.lime, t, 0.6); } else { at(180, 270, () => { box(-68, -68, 136, 136, 38, K.white); logo(0, 0, 1.05); }, { s: spring((t - 0.1) / 0.7) }); type(A, 110, 540, 146, K.white, t, 0.2, { align: "left" }); type(B, 110, 730, 118, K.lime, t, 0.6, { align: "left" }); }
  const press = Math.exp(-(((t - 3.7) / 0.13) ** 2)), done = spring((t - 4.1) / 0.7), i = t < 1.5 ? 0 : lerp(0, 1, inOut(seg(t, 1.5, 0.35)));
  phone(px, py + (1 - k) * 1300, pw, 1560 * z, (x, y, w) => { g.translate(x, y); g.scale(z, z); w /= z; rect(0, 0, w, 1600, "#f4f7fb"); logo(82, 160, 0.72); g.font = "800 50px InterV"; g.textAlign = "left"; g.fillStyle = "#0a4485"; g.fillText("BachelorNest", 134, 178);
    soft(20, 8, 0.1, () => box(40, 226, w - 80, 104, 52, K.white)); g.strokeStyle = K.blue; g.lineWidth = 8; g.beginPath(); g.arc(98, 274, 18, 0, TAU); g.moveTo(112, 288); g.lineTo(126, 302); g.stroke(); say("ঢাকা", 156, 296, 54, K.ink);
    box(40, 360, w - 80, 104, 52, "#dfe8f3"); const sw = (w - 100) / 3; box(50 + i * sw, 370, sw, 84, 42, K.blue); ["সিট", "রুম", "ফ্ল্যাট"].forEach((s, j) => say(s, 50 + (j + 0.5) * sw, 430, 50, Math.abs(i - j) < 0.5 ? K.white : "#3a5472", "center"));
    const c = spring((t - 1.9) / 0.8); at(w / 2, 1000, () => { soft(40, 18, 0.16, () => box(-w / 2 + 40, -500, w - 80, 850, 56, K.white)); g.save(); g.beginPath(); g.roundRect(-w / 2 + 64, -476, w - 128, 400, 40); g.clip(); rect(-w / 2, -476, w, 400, "#ffd9a8"); rect(-w / 2, -156, w, 90, "#e39a62"); box(-250, -430, 180, 210, [90, 90, 8, 8], K.sky); ball(-160, -330, 40, BALL.cream, { shade: 0 }); box(-20, -210, 300, 90, 22, K.green); box(-20, -262, 90, 70, 20, K.white); box(-30, -130, 26, 50, 6, "#7d4a2d"); box(262, -130, 26, 50, 6, "#7d4a2d"); g.beginPath(); g.moveTo(150, -476); g.lineTo(150, -420); g.strokeStyle = K.ink; g.lineWidth = 5; g.stroke(); blob(150, -400, 120, "255,255,220", 0.9); disc(150, -400, 28, K.lime); g.restore();
      say("ব্যাচেলর রুম", -w / 2 + 72, 10, 70, K.ink); let cx = -w / 2 + 70; ["খাবার আছে", "WiFi আছে"].forEach((s) => { const cw = width(s, 44) + 56; box(cx, 48, cw, 78, 39, "#e1f7ec"); say(s, cx + 28, 102, 44, "#00704b"); cx += cw + 18; }); at(0, 232, () => { box(-w / 2 + 64, -62, w - 128, 124, 62, K.green); say("মালিককে কল করুন", 0, 20, 58, K.white, "center"); }, { s: 1 - press * 0.07 }); }, { s: c });
  }, { r: P ? 0 : 0.03 });
  if (t > 3.7) { const u = seg(t, 3.7, 0.6); g.beginPath(); g.arc(px, py + 1250 * z, 40 + u * 330, 0, TAU); g.strokeStyle = `rgba(214,255,63,${1 - u})`; g.lineWidth = 16 * (1 - u) + 1; g.stroke(); }
  if (done > 0) at(px, P ? 1130 : 520, () => { const s = "বাসা কনফার্ম!", f = 100, w = width(s, f) + 270; soft(80, 34, 0.45, () => box(-w / 2, -110, w, 220, 110, K.lime)); ball(-w / 2 + 116, 0, 76, BALL.orange, { face: 1, t, shade: 0 }); say(s, -w / 2 + 218, 34, f, K.ink); }, { s: done * (P ? 1 : 0.86), r: -0.04 });
};

// 6. mine, mine, mine
const TR = [["বাসা", "#ff6a2b", K.white], ["মানুষ", "#ffa3cb", K.ink], ["ঈদ!", "#00a870", K.lime]];
const trio = (i, t) => { rect(0, 0, W, H, TR[i][1]); const cx = P ? 540 : 480, cy = P ? 640 : 540, R = P ? 330 : 310; blob(cx, cy, R * 2, "255,255,255", 0.4); const k = spring((t - 0.1) / 0.8);
  at(cx, cy, () => { if (i === 0) { soft(70, 40, 0.3, () => at(0, 0, () => { g.beginPath(); g.moveTo(0, -100); g.lineTo(108, -8); g.lineTo(84, -8); g.lineTo(84, 92); g.lineTo(-84, 92); g.lineTo(-84, -8); g.lineTo(-108, -8); g.closePath(); g.fillStyle = K.off; g.fill(); }, { s: R / 125 })); house(0, 0, R / 125, K.off, K.ink); ball(-R * 0.36, R * 0.13, R * 0.18, BALL.lime, { face: 1, t, shade: 0 }); ball(R * 0.4, R * 0.13, R * 0.18, BALL.sky, { face: 2, t, shade: 0 }); } if (i === 1) { const a = Math.sin(t * Math.PI * 2) * 16; [["orange", -1.02, -0.3, 0.5], ["sky", 1.0, -0.34, 0.48], ["lime", -0.5, 0.42, 0.6], ["cream", 0.56, 0.42, 0.58]].forEach(([c, x, y, r], j) => ball(x * R * 0.92 - Math.sign(x) * a, y * R + Math.sin(t * 6 + j * 1.5) * 16, r * R, BALL[c], { face: j + 1, t, look: -Math.sign(x), rot: -Math.sign(x) * 0.14, shade: 0 })); } if (i === 2) { crescent(0, 0, R, 1); ball(R * 0.5, 0, R * 0.36 + Math.sin(t * 6) * 8, BALL.pink, { face: 2, t, look: -0.5, shade: 0 }); } }, { s: k, r: Math.sin(t * 3) * 0.04 });
  if (P) { type("নিজের", 540, 1290, 210, TR[i][2], t, 0.1); type(TR[i][0], 540, 1620, 350, TR[i][2], t, 0.35); } else { type("নিজের", 960, 440, 190, TR[i][2], t, 0.1, { align: "left" }); type(TR[i][0], 960, 790, 350, TR[i][2], t, 0.35, { align: "left" }); } };
const sTrio = (t) => { const i = clamp(Math.floor(t / 2), 0, 2), u = t - i * 2; if (i && u < 0.55) { trio(i - 1, u + 2); iris(u, P ? 540 : 480, P ? 640 : 540, () => trio(i, u), K.off); } else trio(i, u); };

// 7. Eid Mubarak
const sEnd = (t) => {
  night(t); g.save(); g.globalAlpha = 1 - 0.75 * seg(t, 2, 1); party(t - 0.5, 60); g.restore(); const cx = W / 2; if (P) {
    crescent(cx, 315 + Math.sin(t * 2) * 10, 172 * spring((t - 0.1) / 0.8), 1); ball(cx + 80, 320 + Math.sin(t * 2) * 10, 66 * spring((t - 0.4) / 0.7), BALL.lime, { face: 1, t, shade: 0, look: -0.4 }); type("ঈদ", cx, 860, 330, K.lime, t, 0.45); type("মোবারক", cx, 1170, fit("মোবারক", 330, 930), K.white, t, 0.75);
  } else { crescent(330, 400 + Math.sin(t * 2) * 8, 200 * spring((t - 0.1) / 0.8), 1); ball(422, 405 + Math.sin(t * 2) * 8, 70 * spring((t - 0.4) / 0.7), BALL.lime, { face: 1, t, shade: 0, look: -0.4 }); type("ঈদ মোবারক", 1190, 480, fit("ঈদ মোবারক", 290, 1190), K.lime, t, 0.45, { step: 0.3 }); }
  const k = spring((t - 2) / 0.8), ly = P ? 1345 : 690, lx = P ? cx : 1190; at(lx, ly, () => { const s = P ? 104 : 96; g.font = `800 ${s}px InterV`; const w = g.measureText("BachelorNest").width; logo(-w / 2 - 14, -4, 1.02); g.textAlign = "left"; g.fillStyle = K.white; g.fillText("BachelorNest", -w / 2 + 58, s * 0.33); }, { s: k });
  type("ঢাকায় ব্যাচেলরদের সিট, রুম ও ফ্ল্যাট", lx, P ? 1485 : 810, P ? 58 : 60, "#cfe9dd", t, 2.5, { step: 0.05 });
  const b = spring((t - 3.2) / 0.8), pulse = 1 + 0.03 * Math.exp(-((t / BEAT / 2) % 1) * 5); at(lx, P ? 1640 : 940, () => { const s = "আজই বাসা খুঁজুন", f = P ? 78 : 70, w = width(s, f) + 150; soft(60, 20, 0.4, () => box(-w / 2, -80, w, 160, 80, K.lime)); say(s, 0, f * 0.33, f, K.ink, "center"); }, { s: b * pulse });
  if (!P) ["orange", "pink", "sky"].forEach((c, i) => t > 1 + i * 0.15 && jumper(170 + i * 165, lerp(1500, 1010, out(seg(t, 1 + i * 0.15, 0.5))), 74, BALL[c], t, i, 90));
};

// ---------- running order ----------
function iris(u, x, y, fn, lead) { const R = Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) + 40, e = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k)); disc(x, y, R * e((u + 0.12) / 0.5), lead); g.save(); g.beginPath(); g.arc(x, y, R * e(u / 0.5), 0, TAU); g.clip(); fn(); g.restore(); }
const ORDER = [["moon", sMoon], ["chat", sChat], ["mine", sMine], ["bento", sBento], ["app", sApp], ["trio", sTrio], ["end", sEnd]];
const FROM = () => P ? [0, [540, 690, K.lime], [760, 1290, K.off], [540, 1500, K.orange], [790, 1450, K.sky], [540, 1130, K.off], [540, 640, K.lime]] : [0, [520, 540, K.lime], [1500, 880, K.off], [960, 900, K.orange], [1400, 740, K.sky], [1370, 520, K.off], [480, 540, K.lime]];
export function draw(ctx, w, h, t) {
  bind(ctx, w, h); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; let i = 0; while (i < ORDER.length - 1 && t >= AT[ORDER[i + 1][0]] - 0.12) i++;
  const run = (j) => { ctx.save(); ORDER[j][1](t - AT[ORDER[j][0]]); ctx.restore(); }, u = t - AT[ORDER[i][0]];
  if (i && u < 0.5) { run(i - 1); const [x, y, c] = FROM()[i]; iris(u, x, y, () => run(i), c); } else run(i);
}

export { K, BALL, spring, box, disc, soft, blob, fit, say, type, ball, jumper, house, logo, party, iris, bowl, sApp };
