// "নিজের বাসা, নিজের মতো": the modern everyday BachelorNest promo. Same visual language as modern.js, no Eid.
import { bind, g, W, H, P, clamp, lerp, seg, out, inOut, rnd, at, rect, width } from "./scenes.js";
import { AT as T0, DURATION as D0, BEAT, K, BALL, spring, box, disc, soft, blob, fit, say, type, ball, jumper, house, logo, party, iris, bowl, sApp } from "./modern.js";

export const AT = { ask: T0.moon, no: T0.chat, logo: T0.mine, tiles: T0.bento, app: T0.app, steps: T0.trio, end: T0.end };
export const DURATION = D0;

const COL = ["orange", "pink", "sky", "cream", "green"];
const lens = (x, y, r, c, r0 = -0.7) => at(x, y, () => { g.strokeStyle = c; g.lineCap = "round"; g.lineWidth = r * 0.42; g.beginPath(); g.moveTo(0, r * 1.3); g.lineTo(0, r * 2.2); g.stroke(); disc(0, 0, r, "rgba(255,255,255,.28)"); g.lineWidth = r * 0.24; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke(); g.lineWidth = r * 0.09; g.strokeStyle = "rgba(255,255,255,.9)"; g.beginPath(); g.arc(0, 0, r * 0.7, 3.5, 4.5); g.stroke(); }, { r: r0 });
const sadBall = (x, y, r, c, sq) => { ball(x, y, r, c, { sq, shade: 0 }); at(x, y + r * sq, () => { g.strokeStyle = K.ink; g.lineCap = "round"; g.lineWidth = r * 0.085; for (const d of [-1, 1]) { disc(d * r * 0.3, -r * 0.02, r * 0.075, K.ink); g.beginPath(); g.moveTo(d * r * 0.18, -r * 0.26); g.lineTo(d * r * 0.42, -r * 0.17); g.stroke(); } g.beginPath(); g.arc(0, r * 0.52, r * 0.23, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }, { sx: 1 + sq, sy: 1 - sq }); };
const deep = (t) => { const q = g.createLinearGradient(0, 0, W, H); q.addColorStop(0, "#0a7cf0"); q.addColorStop(1, "#02306e"); rect(0, 0, W, H, q); blob(W * (0.85 + 0.06 * Math.sin(t * 0.7)), H * 0.08, H * 0.5, "143,203,255", 0.6); blob(W * 0.08, H * 0.95, H * 0.5, "0,184,122", 0.6); };

// 1. looking for a place in Dhaka?
const sAsk = (t) => {
  rect(0, 0, W, H, K.off); blob(W * 0.05, H * 0.1, H * 0.5, "143,203,255", 0.75); blob(W * 0.98, H * 0.4, H * 0.5, "255,163,203", 0.6); blob(W * 0.4, H, H * 0.45, "214,255,63", 0.7);
  if (P) { type("ঢাকায়", 540, 430, 290, K.blue, t, 0.2); type("বাসা", 540, 750, 310, K.ink, t, 0.6); type("খুঁজছেন?", 540, 1120, fit("খুঁজছেন?", 280, 940), K.ink, t, 0.85); } else { type("ঢাকায়", 960, 290, 220, K.blue, t, 0.2); type("বাসা খুঁজছেন?", 960, 650, 240, K.ink, t, 0.6); }
  const base = P ? 1790 : 1040, n = P ? 4 : 7, C = [K.orange, K.sky, K.lime, K.pink, K.green, K.orange, K.sky], w = W / n, s = P ? 1.02 : 0.98; for (let i = 0; i < n; i++) { const k = spring((t - 0.25 - i * 0.09) / 0.8), hi = Math.exp(-(((lensX(t) - (i + 0.5) * w) / (w * 0.5)) ** 2)); at((i + 0.5) * w, base, () => house(0, -95, s, C[i], K.ink), { s: k * (1 + hi * 0.13) }); } if (t > 0.9) lens(lensX(t), base - 150 - Math.sin(t * 4) * 14, P ? 92 : 88, K.ink, -0.5);
};
const lensX = (t) => lerp(-W * 0.15, W * 0.86, inOut(seg(t, 0.9, 2.6)));

// 2. the answers every bachelor has heard, then "no more"
const NO = [["ব্যাচেলর? ভাড়া হবে না।", K.white, K.ink, -0.05], ["ফ্যামিলি ছাড়া দিই না।", K.ink, K.white, 0.045], ["পরে জানাব…", K.pink, K.ink, -0.035]];
const sNo = (t) => {
  rect(0, 0, W, H, K.orange); blob(W * 0.5, H * 0.35, H * 0.6, "255,190,120", 0.65); const hit = [0.5, 1.5, 2.5], last = hit.filter((h) => t > h).pop(), e = last ? Math.exp(-(t - last) * 7) : 0, sq = last ? e * 0.24 + hit.filter((h) => t > h).length * 0.035 : 0, bx = P ? 540 : 330, br = P ? 190 : 185, floor = P ? 1760 : 960;
  g.save(); g.translate(Math.sin(t * 70) * e * 9, 0); NO.forEach(([s, bg, fg, r], i) => { const k = (t - hit[i]) / 0.22; if (k <= 0) return; const z = lerp(2.4, 1, out(clamp(k))), f = Math.min(P ? 96 : 100, fit(s, 200, P ? 800 : 960)), w = width(s, f) + 130, x = P ? 540 : 1210, y = P ? 380 + i * 300 : 240 + i * 270; at(x, y, () => { soft(50, 24, 0.3, () => box(-w / 2, -108, w, 216, 70, bg)); say(s, 0, f * 0.34, f, fg, "center"); }, { s: z, r, a: clamp(k * 3) }); }); g.restore();
  g.save(); g.translate(bx, floor + 8); g.scale(1, 0.14); blob(0, 0, br * 1.3, "90,20,0", 0.5); g.restore(); sadBall(bx, floor - br, br, BALL.sky, sq);
  if (t > 3.95) iris(t - 4.05, bx, floor - br, () => { rect(0, 0, W, H, K.ink); blob(W * 0.5, H * 0.5, H * 0.6, "0,168,112", 0.5); const b = 1 + 0.05 * Math.exp(-(((t - 4) / BEAT) % 1) * 5); at(W / 2, P ? 940 : 520, () => type("আর না!", 0, 0, P ? 290 : 360, K.lime, t, 4.3), { s: b }); jumper(W / 2, P ? 1560 : 990, P ? 150 : 115, BALL.sky, t, 0, P ? 200 : 60); }, K.lime);
};

// 3. the answer
const sLogo = (t) => {
  deep(t); const cx = W / 2; for (let i = 0; i < 4; i++) { const u = (t * 0.45 + i / 4) % 1; g.beginPath(); g.arc(cx, P ? 610 : 330, 130 + u * H * 0.5, 0, Math.PI * 2); g.strokeStyle = `rgba(255,255,255,${0.32 * (1 - u)})`; g.lineWidth = 4; g.stroke(); } g.save(); g.globalAlpha = 1 - 0.8 * seg(t, 1, 0.8); party(t - 0.3, 40); g.restore();
  const k = spring((t - 0.1) / 0.8), z = P ? 3.3 : 2.2; at(cx, P ? 610 : 300, () => { soft(80, 40, 0.4, () => box(-62 * z, -62 * z, 124 * z, 124 * z, 36 * z, K.white)); house(0, 6, 0.4 * z, K.blue, K.white); }, { s: k, r: (1 - k) * 0.6 });
  const f = P ? 126 : 160, q = spring((t - 0.55) / 0.8); at(cx, P ? 1030 : 670, () => { g.font = `800 ${f}px InterV`; g.textAlign = "center"; g.fillStyle = K.white; g.fillText("BachelorNest", 0, 0); }, { s: q }); if (P) { type("ব্যাচেলরদের জন্য", cx, 1200, 112, K.lime, t, 1.1); type("ঢাকার বাসা", cx, 1350, 112, K.lime, t, 1.35); } else type("ব্যাচেলরদের জন্য ঢাকার বাসা", cx, 820, 104, K.lime, t, 1.1);
  COL.forEach((c, i) => { if (t > 1.6 + i * 0.1) at(0, (1 - out(seg(t, 1.6 + i * 0.1, 0.4))) * 500, () => jumper((W * (i + 0.5)) / 5, H - (P ? 130 : 18), P ? 96 : 78, BALL[c], t, i, P ? 190 : 60)); });
};

// 4. what you can choose
const sTiles = (t) => {
  rect(0, 0, W, H, K.ink); blob(W * 0.5, H * 0.5, H * 0.7, "5,103,204", 0.5);
  const G = P ? [[60, 170, 960, 500], [60, 700, 465, 520], [555, 700, 465, 520], [60, 1250, 465, 500], [555, 1250, 465, 500]] : [[70, 70, 860, 455], [960, 70, 430, 455], [1420, 70, 430, 455], [70, 555, 860, 455], [960, 555, 890, 455]], S = ["সিট, রুম বা ফ্ল্যাট", "খাবারসহ", "WiFi আছে", "বাজেট মতো", "দেখে উঠুন"], C = [K.lime, K.orange, K.sky, K.pink, K.green], HIT = [0.9, 1.5, 2.05, 2.7, 3.4];
  G.forEach(([x, y, w, h], i) => { const q = spring((t - 0.1 - i * 0.16) / 0.8), lift = t > HIT[i] ? Math.exp(-(t - HIT[i]) * 5) * 0.045 : 0; if (q <= 0) return; at(x + w / 2, y + h / 2, () => { box(-w / 2, -h / 2, w, h, 64, C[i]); g.save(); g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 64); g.clip(); const f = h / 2 - 130;
    if (i === 0) [[-0.33, 0.62, 1], [-0.03, 0.95, 2], [0.31, 1.3, 3]].forEach(([u, z, n], j) => { const k = spring((t - 0.8 - j * 0.35) / 0.7); at(u * w, f - 26, () => { house(0, -98, 1, K.ink, K.lime); for (let m = 0; m < n; m++) ball((m - (n - 1) / 2) * 60, -112, 25, BALL[COL[(m + j) % 5]], { face: m + 1, t, shade: 0 }); }, { s: z * k }); });
    if (i === 1) { blob(0, -40, 240, "255,225,140", 0.6); bowl(0, -10 + Math.sin(t * 4) * 6, P ? 1.05 : 0.98, t); }
    if (i === 2) { g.lineCap = "round"; g.lineWidth = 30; for (let j = 0; j < 3; j++) { const on = (t / BEAT) % 4 > j + 0.4 || t > 5; g.strokeStyle = on ? K.ink : "rgba(7,19,15,.18)"; g.beginPath(); g.arc(0, 30, 58 + j * 56, -Math.PI * 0.75, -Math.PI * 0.25); g.stroke(); } ball(0, 22, 30, BALL.orange, { shade: 0 }); }
    if (i === 3) { const L = w - 130, k = lerp(0.12, 0.68, inOut(seg(t, 1.6, 1.1))) + Math.sin(t * 2) * 0.03; box(-L / 2, -62, L, 36, 18, "rgba(7,19,15,.16)"); box(-L / 2, -62, L * k, 36, 18, K.ink); ball(-L / 2 + L * k, -44, P ? 62 : 72, BALL.lime, { face: 1, t, shade: 0, rot: k * 2 - 1 }); }
    if (i === 4) at(-10, -60, () => { g.strokeStyle = K.white; g.lineWidth = 34; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(-20, 0); g.lineTo(150, 0); g.moveTo(100, 0); g.lineTo(100, 48); g.moveTo(148, 0); g.lineTo(148, 60); g.stroke(); ball(-80, 0, 78, BALL.cream, { shade: 0, face: 3, t }); }, { r: Math.sin(t * 5) * 0.13 });
    g.restore(); say(S[i], -w / 2 + 44, h / 2 - 48, fit(S[i], 74, w - 88), i === 1 || i === 4 ? K.white : K.ink); }, { s: q * (1 + lift) }); });
};

// 6. three steps
const ST = [["বাসা", "খুঁজুন", K.lime, K.ink], ["মালিকের সাথে", "কথা বলুন", K.pink, K.ink], ["নতুন বাসায়", "উঠে পড়ুন!", K.green, K.white]];
const step = (i, t) => {
  const [a, b, bg, fg] = ST[i], cx = P ? 540 : 470, cy = P ? 640 : 540, R = P ? 320 : 290; rect(0, 0, W, H, bg); blob(cx, cy, R * 2.1, "255,255,255", 0.45); at(cx, cy, () => {
    if (i === 0) { house(-10, 30, R / 135, K.blue, K.white); const x = Math.sin(t * 2.6) * R * 0.45; lens(x + 30, Math.cos(t * 2.6) * R * 0.16 - 10, R * 0.4, K.ink, -0.6); }
    if (i === 1) { [[-1, -0.62, K.white, "sky", 0.25], [1, 0.32, K.ink, "orange", 0.8]].forEach(([d, y, c, bl, T]) => { const k = spring((t - T) / 0.6), w = R * 1.35, h = R * 0.72; at(d * R * 0.95, y * R + h, () => { soft(40, 18, 0.22, () => box(d < 0 ? 0 : -w, -h, w, h, d < 0 ? [70, 70, 70, 14] : [70, 70, 14, 70], c)); for (let j = 0; j < 3; j++) disc((d < 0 ? w / 2 : -w / 2) + (j - 1) * R * 0.28, -h / 2 - Math.max(0, Math.sin(t * 9 - j)) * 20, R * 0.075, d < 0 ? K.ink : K.lime); ball(d < 0 ? 10 : -10, 10, R * 0.27, BALL[bl], { face: 1, t, shade: 0, look: -d * 0.6 }); }, { s: k }); }); }
    if (i === 2) { house(0, 0, R / 125, K.off, K.ink); COL.slice(0, 3).forEach((c, j) => { const u = out(seg(t, 0.25 + j * 0.15, 0.5)); jumper(lerp(-R * 2.4, (j - 1) * R * 0.62, u), R * 1.02, R * 0.23, BALL[c], t, j, 120); }); }
  }, { s: spring((t - 0.1) / 0.8) }); if (i === 2) party(t - 0.5, 34);
  if (P) { type(a, 540, 1215, fit(a, 150, 900), fg, t, 0.1); type(b, 540, 1555, fit(b, 280, 940), fg, t, 0.35); } else { type(a, 890, 400, fit(a, 150, 940), fg, t, 0.1, { align: "left" }); type(b, 890, 745, fit(b, 260, 940), fg, t, 0.35, { align: "left" }); }
};
const sSteps = (t) => { const i = clamp(Math.floor(t / 2), 0, 2), u = t - i * 2; if (i && u < 0.55) { step(i - 1, u + 2); iris(u, P ? 540 : 470, P ? 640 : 540, () => step(i, u), K.off); } else step(i, u); };

// 7. your own place, your own way
const sEnd = (t) => {
  deep(t); g.save(); g.globalAlpha = 1 - 0.8 * seg(t, 1.8, 1); party(t - 0.4, 54); g.restore(); const cx = W / 2;
  if (P) { type("নিজের বাসা,", cx, 520, fit("নিজের বাসা,", 230, 940), K.white, t, 0.3); type("নিজের মতো!", cx, 800, fit("নিজের মতো!", 230, 940), K.lime, t, 0.8); } else { type("নিজের বাসা, নিজের মতো!", cx, 370, fit("নিজের বাসা, নিজের মতো!", 230, 1700), K.lime, t, 0.3, { step: 0.18 }); }
  at(cx, P ? 1030 : 560, () => { const s = P ? 108 : 104; g.font = `800 ${s}px InterV`; const w = g.measureText("BachelorNest").width; box(-w / 2 - 74, -64, 120, 120, 34, K.white); logo(-w / 2 - 14, -4, 1); g.textAlign = "left"; g.fillStyle = K.white; g.fillText("BachelorNest", -w / 2 + 68, s * 0.33); }, { s: spring((t - 1.9) / 0.8) });
  type("ঢাকায় ব্যাচেলরদের সিট, রুম ও ফ্ল্যাট", cx, P ? 1180 : 690, P ? 60 : 66, "#d9ecff", t, 2.4, { step: 0.05 }); const pulse = 1 + 0.03 * Math.exp(-((t / BEAT / 2) % 1) * 5);
  at(cx, P ? 1350 : 815, () => { const s = "আজই বাসা খুঁজুন", f = P ? 82 : 72, w = width(s, f) + 160; soft(60, 20, 0.4, () => box(-w / 2, -84, w, 168, 84, K.lime)); say(s, 0, f * 0.33, f, K.ink, "center"); }, { s: spring((t - 3.2) / 0.8) * pulse });
  COL.slice(0, P ? 5 : 4).forEach((c, i) => { const T = 1 + i * 0.12; if (t > T) at(0, (1 - out(seg(t, T, 0.4))) * 500, () => jumper(P ? 108 + i * 216 : [130, 330, 1590, 1790][i], H - (P ? 90 : 24), P ? 94 : 82, BALL[c], t, i, P ? 90 : 60)); });
};

const ORDER = [["ask", sAsk], ["no", sNo], ["logo", sLogo], ["tiles", sTiles], ["app", (t) => sApp(t, "পছন্দের বাসা", "এক সার্চেই!")], ["steps", sSteps], ["end", sEnd]];
const FROM = () => P ? [0, [800, 1600, K.ink], [540, 1400, K.white], [540, 610, K.orange], [540, 960, K.sky], [540, 1130, K.off], [540, 640, K.lime]] : [0, [1560, 880, K.ink], [960, 820, K.white], [960, 330, K.orange], [960, 540, K.sky], [1410, 520, K.off], [470, 540, K.lime]];
export function draw(ctx, w, h, t) {
  bind(ctx, w, h); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; let i = 0; while (i < ORDER.length - 1 && t >= AT[ORDER[i + 1][0]] - 0.12) i++;
  const run = (j) => { ctx.save(); ORDER[j][1](t - AT[ORDER[j][0]]); ctx.restore(); }, u = t - AT[ORDER[i][0]];
  if (i && u < 0.5) { run(i - 1); const [x, y, c] = FROM()[i]; iris(u, x, y, () => run(i), c); } else run(i);
}
