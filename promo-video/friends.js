// "দুই বন্ধু" — a subtitled short film: Rafi can't find a place, Nabil shows him BachelorNest.
// Every frame is a pure function of time, like scenes.js, and works in 9:16 and 16:9.
import {
  bind, g, W, H, P, C, clamp, lerp, seg, out, inOut, back, rnd, at, rr, rect, circ, line, poly, shadow, txt, width, rise,
  house, building, skyline, DAY, DUSK, FAR_DAY, FAR_DUSK, wires, cloud, room, brand,
} from "./scenes.js";

const WHO = {
  R: { name: "রাফি", col: "#ffb938" }, N: { name: "নাবিল", col: "#7cc4ff" }, M: { name: "মা", col: "#ff9dbb" }, L: { name: "বাড়িওয়ালা", col: "#d5dde8" }, A: { name: "বাড়িওয়ালি", col: "#d5dde8" },
};

// ---------- the script: [shot, seconds, [who, start, end, line]...] ----------
const SCRIPT = [
  ["wide", 5.4, ["N", 1.9, 5.2, "কিরে রাফি, মুখটা এমন শুকনা কেন?"]],
  ["leave", 4.6, ["R", 0.4, 4.4, "কালকে মেস ছাড়তে হবে দোস্ত… এখনো বাসা পাইনি।"]],
  ["ask", 3.0, ["N", 0.2, 2.9, "এত জায়গায় গেলি, কেউ দিল না?"]],
  ["doors", 8.8, ["L", 0.9, 2.5, "ব্যাচেলর? না ভাই।"], ["A", 3.5, 5.1, "ফ্যামিলি ছাড়া দিই না।"], ["R", 5.7, 8.6, "সাতটা বাসায় গেলাম। সবার একই উত্তর।"]],
  ["crime", 5.2, ["R", 0.5, 4.9, "ব্যাচেলর হওয়াটা কি অপরাধ, দোস্ত?"]],
  ["ring", 2.4],
  ["lie", 7.4, ["M", 0.3, 2.7, "বাবা, বাসা পেয়েছিস?"], ["R", 3.7, 7.1, "হ্যাঁ মা… পেয়েছি। তুমি চিন্তা কোরো না।"]],
  ["shoulder", 5.6, ["N", 1.3, 5.4, "একা ভাবিস না রে। আমিও এই কষ্ট পার করেছি।"]],
  ["show", 3.2, ["N", 0.3, 3.0, "দাঁড়া, তোকে একটা জিনিস দেখাই।"]],
  ["site", 11.4, ["N", 0.5, 4.2, "এই দেখ, BachelorNest। এখানে সব বাসাই ব্যাচেলরদের জন্য।"], ["N", 4.6, 7.2, "এলাকা আর বাজেট দে, ব্যস।"], ["R", 8.0, 11.2, "সত্যি? ব্যাচেলর জেনেও দেবে?"]],
  ["hope", 3.6, ["N", 0.3, 3.3, "নিজেই জিজ্ঞেস করে দেখ।"]],
  ["chat", 7.6],
  ["joy", 4.0, ["R", 1.2, 3.8, "দোস্ত…! হয়ে গেছে!"]],
  ["tea", 5.0, ["N", 0.7, 4.6, "এবার চা-টা খা, ঠান্ডা হয়ে যাচ্ছে।"]],
  ["morning", 9.0, ["R", 1.4, 5.2, "মা… এবার সত্যি সত্যি বাসা পেয়েছি।"], ["M", 5.8, 8.6, "আলহামদুলিল্লাহ, বাবা।"]],
  ["end", 8.6],
];
let acc = 0;
export const SHOTS = SCRIPT.map(([id, d, ...ls]) => { const s = { id, d, at: acc, lines: ls.map(([who, a, b, text]) => ({ who, a, b, text })) }; acc += d; return s; });
export const AT = Object.fromEntries(SHOTS.map((s) => [s.id, s.at]));
export const DURATION = acc;

// ---------- recorded voices (only with --voice): voices/friends.wav holds the lines one after another, friends.json says where
export let voices = null;
let variant = "";
export const setVariant = (v) => { variant = v; };
export const load = async () => {
  if (variant !== "voice") return;
  const [idx, wav] = await Promise.all([fetch("voices/friends.json").then((r) => r.json()), fetch("voices/friends.wav").then((r) => r.arrayBuffer())]);
  const pcm = new Int16Array(wav, 44);
  voices = idx.map((v) => {
    const s = SHOTS.find((q) => q.id === v.shot), l = s.lines.find((q) => q.who === v.who && q.a === v.a);
    l.voice = { dur: v.n / 48000, mouth: v.mouth };
    return { who: v.who, at: s.at + v.a, pcm: pcm.subarray(v.from_, v.from_ + v.n) };
  });
};

let shot; // the one being drawn
const lineOf = (who, t) => shot.lines.find((l) => l.who === who && t >= l.a && t <= l.b);
/** Mouth opening 0..1 while a character's line is being spoken. */
const talk = (who, t) => {
  const l = lineOf(who, t); if (!l) return 0;
  if (l.voice) { const p = (t - l.a) * 30, m = l.voice.mouth, i = Math.floor(p); return i < 0 || i >= m.length ? 0 : lerp(m[i], m[i + 1] ?? 0, p - i); }
  const k = (t - l.a) / ((l.b - l.a) * 0.74); if (k > 1) return 0;
  return clamp(0.12 + 0.9 * Math.abs(Math.sin(t * 9.5) * Math.sin(t * 5.3 + 1))) * clamp((1 - k) * 8);
};

// ---------- subtitles ----------
/** Wraps, then narrows the column while the line count holds, so no word is left alone on the last line. */
const wrap = (s, size, max) => { let rows = fill(s, size, max); const n = rows.length; if (n > 1) for (let m = max - 30; m > max * 0.45; m -= 30) { const q = fill(s, size, m); if (q.length > n) break; rows = q; } return rows; };
const fill = (s, size, max) => {
  const rows = [[]]; let w = 0; const sp = width(" ", size);
  s.split(" ").forEach((q) => { const n = width(q, size); if (w && w + sp + n > max) { rows.push([]); w = 0; } rows[rows.length - 1].push(q); w += (w ? sp : 0) + n; });
  return rows;
};
const subtitle = (t, side) => {
  const l = shot.lines.find((q) => t >= q.a && t <= q.b); if (!l) return;
  const size = P ? 80 : 68, lh = size * 1.32, max = P ? 940 : side ? 860 : 1500, who = WHO[l.who];
  const rows = wrap(l.text, size, max), n = l.text.split(" ").length, sp = width(" ", size);
  const cx = side && !P ? 560 : W / 2, y0 = P ? 1500 - (rows.length - 1) * lh * 0.25 : side ? 540 - (rows.length - 1) * lh * 0.5 : 985 - (rows.length - 1) * lh;
  g.save(); g.globalAlpha *= Math.min(seg(t, l.a, 0.2), 1 - seg(t, l.b - 0.18, 0.18));
  const nw = width(who.name, 42) + 52, ny = y0 - size * 1.16 - 32;
  rr(cx - nw / 2, ny - 34, nw, 62, 31, who.col); txt(who.name, cx, ny + 12, 42, "#0a1a30", { al: "center" });
  let i = 0;
  rows.forEach((r, j) => {
    let x = cx - (r.reduce((a, q) => a + width(q, size), 0) + sp * (r.length - 1)) / 2;
    r.forEach((q) => {
      const k = seg(t, l.a + 0.05 + (i++ / n) * (l.voice ? l.voice.dur * 0.92 : (l.b - l.a) * 0.6), 0.22);
      g.save(); g.globalAlpha *= k; g.shadowColor = "rgba(0,8,24,.85)"; g.shadowBlur = 18; g.shadowOffsetY = 3; txt(q, x, y0 + j * lh + (1 - out(k)) * 14, size, "#fff"); g.restore();
      x += width(q, size) + sp;
    });
  });
  g.restore();
};
const shade = () => { const y = H * (P ? 0.62 : 0.66), s = g.createLinearGradient(0, y, 0, H); s.addColorStop(0, "rgba(4,12,28,0)"); s.addColorStop(0.45, "rgba(4,12,28,.78)"); s.addColorStop(1, "rgba(4,12,28,.95)"); rect(0, y, W, H - y, s); };
const cam = (t, d, z0, z1, fn, fy = 0.45) => { const z = lerp(z0, z1, inOut(clamp(t / d)) * 0.4 + 0.6 * clamp(t / d)); g.save(); g.translate(W / 2, H * fy); g.scale(z, z); g.translate(-W / 2, -H * fy); fn(); g.restore(); };

// ---------- weather and light ----------
const rain = (t, amt, near = 1) => {
  if (amt <= 0) return;
  g.save(); g.lineCap = "round";
  const n = Math.round((P ? 130 : 170) * amt);
  for (let i = 0; i < n; i++) {
    const z = 0.4 + rnd(i) * 0.6 * near, len = 46 * z + 18, v = 1500 * z + 500, y = ((rnd(i + 7) * H * 1.3 + t * v) % (H * 1.3)) - H * 0.15, x = ((rnd(i + 3) * (W + 300) - y * 0.12 + W + 300) % (W + 300)) - 100;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x - len * 0.12, y + len); g.strokeStyle = `rgba(190,220,255,${0.1 + z * 0.22})`; g.lineWidth = 1 + z * 2; g.stroke();
  }
  g.restore();
};
const nightBokeh = (t, warm = 1) => {
  const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, "#071a36"); s.addColorStop(0.7, "#0e2f5a"); s.addColorStop(1, "#0a2140"); rect(0, 0, W, H, s);
  const cols = ["255,190,84", "255,112,80", "120,190,255", "255,224,150", "90,210,170"];
  for (let i = 0; i < 26; i++) {
    const x = rnd(i + 2) * W * 1.1 - 40 + Math.sin(t * 0.25 + i) * 14, y = H * (0.08 + rnd(i + 20) * 0.62), r = 22 + rnd(i + 40) * 62, c = cols[i % 5], a = (0.1 + 0.16 * rnd(i + 60)) * (0.8 + 0.2 * Math.sin(t * 1.4 + i * 2));
    circ(x, y, r, `rgba(${c},${a})`); g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = `rgba(${c},${a * 0.8})`; g.lineWidth = 2; g.stroke();
  }
  if (warm) { const q = g.createRadialGradient(W / 2, -60, 20, W / 2, -60, H * 0.75); q.addColorStop(0, "rgba(255,186,90,.5)"); q.addColorStop(1, "rgba(255,170,70,0)"); rect(0, 0, W, H, q); }
};
const glow = (x, y, r, c, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); rect(x - r, y - r, r * 2, r * 2, q); };
/** Light falling on a face: overlay keeps the dark hair dark instead of fogging it. */
const lightOn = (...a) => { g.save(); g.globalCompositeOperation = "overlay"; glow(...a); g.restore(); };
const bulb = (x, y, len, t) => { const sw = Math.sin(t * 1.1) * 0.05; at(x, y, () => { line([[0, 0], [0, len]], "#0b1626", 4); rr(-9, len, 18, 20, 4, "#2b3544"); glow(0, len + 40, 230, "255,196,96", 0.55); circ(0, len + 38, 21, "#ffe6a8"); }, { r: sw }); };
const steam = (x, y, s, t, a = 0.5) => { for (let i = 0; i < 3; i++) { const k = (t * 0.45 + i / 3) % 1; g.beginPath(); g.moveTo(x + (i - 1) * 10 * s, y - k * 70 * s); g.quadraticCurveTo(x + (i - 1) * 10 * s + Math.sin(t * 2 + i) * 18 * s, y - 24 * s - k * 70 * s, x + (i - 1) * 12 * s, y - 50 * s - k * 70 * s); g.strokeStyle = `rgba(255,255,255,${a * Math.sin(k * Math.PI)})`; g.lineWidth = 6 * s; g.lineCap = "round"; g.stroke(); } };

// ---------- people ----------
const LOOK = {
  R: { skin: "#b97a4e", dark: "#9d6540", shirt: "#f0a01a", shirt2: "#d1840c", hair: "#1a1310" },
  N: { skin: "#9c6239", dark: "#814d2a", shirt: "#2f7fd6", shirt2: "#2366b3", hair: "#15110f" },
  uncle: { skin: "#a86d44", dark: "#8d5834", shirt: "#e8ebef", shirt2: "#c9d0d9", hair: "#8b9097" },
  aunty: { skin: "#b87c52", dark: "#9a6540", shirt: "#8c3b67", shirt2: "#70294f", hair: "#1c1513" },
  ma: { skin: "#b87c52", dark: "#9a6540", shirt: "#1f8a68", shirt2: "#176c51", hair: "#3a3330" },
};
/**
 * Head and shoulders; origin is the base of the neck.
 * look -1..1, sad 0..1, smile -1..1, lid 0..1 (1 = wide open), open 0..1 (mouth), tear 0..1, tilt radians
 */
const bust = (x, y, s, who, o = {}, t = 0) => {
  const L = LOOK[who], { look = 0, down = 0, sad = 0, smile = 0, lid = 0.9, open = 0, tear = 0, tilt = 0, wet = 0, body = 620, straps = who === "R", cheek = 0 } = o;
  const breath = Math.sin(t * 1.7 + (who === "N" ? 1 : 0)) * 3, blink = (t * 0.31 + (who === "N" ? 0.5 : 0)) % 1 < 0.035 ? 0.06 : 1;
  at(x, y + breath, () => {
    // body
    g.beginPath(); g.moveTo(-54, -34); g.bezierCurveTo(-70, 22, -190, 26, -232, 84); g.quadraticCurveTo(-262, 150, -266, body); g.lineTo(266, body); g.quadraticCurveTo(262, 150, 232, 84); g.bezierCurveTo(190, 26, 70, 22, 54, -34); g.closePath(); g.fillStyle = L.shirt; g.fill();
    line([[-178, 210], [-186, body]], L.shirt2, 9); line([[178, 210], [186, body]], L.shirt2, 9);
    if (who === "uncle") { line([[0, 40], [0, 260]], L.shirt2, 7); for (let i = 0; i < 3; i++) circ(0, 90 + i * 60, 6, "#8f99a6"); }
    if (who === "N") { poly([[-62, -10], [0, 96], [-84, 60]], "#f3f7fb"); poly([[62, -10], [0, 96], [84, 60]], "#f3f7fb"); line([[0, 96], [0, body]], L.shirt2, 6); }
    if (straps) { g.beginPath(); g.moveTo(-168, 44); g.quadraticCurveTo(-132, 210, -150, body); g.moveTo(168, 44); g.quadraticCurveTo(132, 210, 150, body); g.strokeStyle = "#1c7a45"; g.lineWidth = 42; g.lineCap = "butt"; g.stroke(); }
    if (who === "aunty" || who === "ma") { g.beginPath(); g.moveTo(-190, 40); g.bezierCurveTo(-80, 190, 120, 170, 214, 60); g.lineTo(250, 260); g.bezierCurveTo(60, 330, -120, 300, -244, 180); g.closePath(); g.fillStyle = who === "ma" ? "#f3d9a8" : "#e9b44c"; g.fill(); }
    // neck
    g.beginPath(); g.moveTo(-54, -90); g.lineTo(-56, -20); g.quadraticCurveTo(0, 56, 56, -20); g.lineTo(54, -90); g.closePath(); g.fillStyle = L.dark; g.fill();
    if (who === "R") { g.beginPath(); g.moveTo(-62, -14); g.quadraticCurveTo(0, 66, 62, -14); g.strokeStyle = L.shirt2; g.lineWidth = 15; g.stroke(); }
    at(0, -60, () => {
      const dx = look * 20, dy = down * 14;
      const orna = who === "aunty" || who === "ma";
      if (orna) { g.beginPath(); g.ellipse(0, -120, 148, 186, 0, 0, 7); g.fillStyle = who === "ma" ? "#f3d9a8" : "#e9b44c"; g.fill(); }
      // ears
      if (!orna) [-1, 1].forEach((q) => { g.beginPath(); g.ellipse(q * 108 - dx * 0.5, -112 + dy, 20, 30, 0, 0, 7); g.fillStyle = L.dark; g.fill(); });
      // head
      g.beginPath(); g.moveTo(-106, -140); g.bezierCurveTo(-106, -300, 106, -300, 106, -140); g.bezierCurveTo(106, -60, 74, 18, 0, 22); g.bezierCurveTo(-74, 18, -106, -60, -106, -140); g.fillStyle = L.skin; g.fill();
      if (who === "N") { g.save(); g.clip(); g.beginPath(); g.moveTo(-120, -112); g.quadraticCurveTo(-88, -30, -52 + dx, -58); g.quadraticCurveTo(dx, -76, 52 + dx, -58); g.quadraticCurveTo(88, -30, 120, -112); g.lineTo(120, 40); g.lineTo(-120, 40); g.closePath(); g.fillStyle = "rgba(28,18,12,.5)"; g.fill(); g.restore(); }
      // hair
      g.fillStyle = L.hair; g.beginPath();
      if (who === "R") { g.moveTo(-116, -128); g.bezierCurveTo(-140, -300, -40, -330, 10, -312); g.bezierCurveTo(90, -326, 142, -250, 116, -128); g.quadraticCurveTo(108, -176, 84 + dx * 0.4, -196); g.lineTo(60 + dx, -168); g.lineTo(34 + dx, -204); g.lineTo(2 + dx, -164); g.lineTo(-30 + dx, -204); g.lineTo(-62 + dx, -172); g.quadraticCurveTo(-104, -180, -116, -128); }
      else if (who === "N") { g.moveTo(-114, -136); g.bezierCurveTo(-134, -270, -70, -336, 30, -330); g.bezierCurveTo(124, -322, 134, -230, 114, -136); g.quadraticCurveTo(108, -196, 74 + dx, -218); g.quadraticCurveTo(-10 + dx, -206, -66 + dx, -238); g.quadraticCurveTo(-104, -204, -114, -136); }
      else if (orna) { g.moveTo(-104, -150); g.bezierCurveTo(-100, -290, 100, -290, 104, -150); g.quadraticCurveTo(80, -226, 0, -238); g.quadraticCurveTo(-80, -226, -104, -150); }
      else { g.moveTo(-114, -120); g.bezierCurveTo(-132, -250, -96, -276, -78, -262); g.quadraticCurveTo(-96, -210, -100, -150); g.closePath(); g.moveTo(114, -120); g.bezierCurveTo(132, -250, 96, -276, 78, -262); g.quadraticCurveTo(96, -210, 100, -150); }
      g.closePath(); g.fill();
      if (orna) { g.beginPath(); g.ellipse(0, -128, 128, 164, 0, Math.PI * 0.8, Math.PI * 2.2); g.strokeStyle = who === "ma" ? "#f3d9a8" : "#e9b44c"; g.lineWidth = 40; g.lineCap = "butt"; g.stroke(); }
      if (cheek) [-1, 1].forEach((q) => { g.beginPath(); g.ellipse(q * 62 + dx, -70 + dy, 24, 14, 0, 0, 7); g.fillStyle = `rgba(226,84,60,${0.26 * cheek})`; g.fill(); });
      // eyes
      [-1, 1].forEach((q) => {
        const ex = q * 45 + dx, ey = -112 + dy, happy = smile > 0.75;
        if (happy && lid < 0.7) { g.beginPath(); g.arc(ex, ey + 8, 18, Math.PI * 1.12, Math.PI * 1.88); g.strokeStyle = "#1c120d"; g.lineWidth = 7; g.lineCap = "round"; g.stroke(); }
        else {
          const h = Math.max(1.5, 18 * lid * blink);
          g.save(); g.beginPath(); g.ellipse(ex, ey, 22, h, 0, 0, 7); g.fillStyle = "#fffaf3"; g.fill(); g.clip();
          const ix = ex + look * 8, iy = ey + down * 8; circ(ix, iy, 13, "#2b1a10"); circ(ix + 4, iy - 5, 4.5, "#fff"); if (wet) { g.beginPath(); g.ellipse(ex, ey + h - 2, 20, 6 * wet, 0, 0, 7); g.fillStyle = "rgba(190,226,255,.9)"; g.fill(); circ(ix - 5, iy + 5, 3 * wet, "#fff"); }
          g.restore();
          g.beginPath(); g.ellipse(ex, ey, 23, h + 1, 0, Math.PI * 1.02, Math.PI * 1.98); g.strokeStyle = "#1c120d"; g.lineWidth = 6; g.lineCap = "round"; g.stroke();
        }
        // brows: inner ends lift when sad
        const by = -152 + dy - (lid > 1 ? (lid - 1) * 26 : 0);
        g.beginPath(); g.moveTo(ex + q * 28, by + 4 + sad * 11); g.quadraticCurveTo(ex, by - 9 + sad * 2, ex - q * 25, by + 2 - sad * 15); g.strokeStyle = who === "uncle" ? "#7a7f86" : L.hair; g.lineWidth = orna ? 7 : 11; g.lineCap = "round"; g.stroke();
      });
      if (who === "N") { [-1, 1].forEach((q) => rr(q * 45 + dx - 33, -140 + dy, 66, 54, 20, "rgba(200,228,255,.13)", "#10141b", 6)); line([[-12 + dx, -118 + dy], [12 + dx, -118 + dy]], "#10141b", 6); }
      // nose
      g.beginPath(); g.moveTo(dx * 1.5 + look * 4, -98 + dy); g.quadraticCurveTo(dx * 1.6 + 13 * (look < 0 ? -1 : 1), -66 + dy, dx * 1.4 - 4 * (look < 0 ? -1 : 1), -62 + dy); g.strokeStyle = L.dark; g.lineWidth = 6; g.lineCap = "round"; g.stroke();
      // mouth
      const mx = dx * 1.25, my = -28 + dy, mw = 27 + Math.max(0, smile) * 13, tremble = wet && !open ? Math.sin(t * 22) * 1.3 * sad : 0;
      if (who === "uncle") { g.beginPath(); g.moveTo(mx - 42, my - 6); g.quadraticCurveTo(mx, my - 34, mx + 42, my - 6); g.quadraticCurveTo(mx, my - 14, mx - 42, my - 6); g.fillStyle = "#8b9097"; g.fill(); }
      if (open > 0.08 || smile > 0.8) {
        const oh = Math.max(open * 26, smile > 0.8 ? 20 : 0);
        g.save(); g.beginPath(); g.moveTo(mx - mw, my - smile * 7); g.quadraticCurveTo(mx, my + (smile > 0 ? smile * 7 : -7), mx + mw, my - smile * 7); g.quadraticCurveTo(mx, my + oh * 2 + smile * 7, mx - mw, my - smile * 7); g.closePath(); g.fillStyle = "#4b1712"; g.fill(); g.clip(); rect(mx - 40, my - 14, 80, 15 + smile * 6, "#fff"); g.beginPath(); g.ellipse(mx, my + oh + 6, 20, 9, 0, 0, 7); g.fillStyle = "#d4615a"; g.fill(); g.restore();
      } else { g.beginPath(); g.moveTo(mx - mw, my - smile * 9 + tremble); g.quadraticCurveTo(mx, my + smile * 19, mx + mw, my - smile * 9 - tremble); g.strokeStyle = "#5a241a"; g.lineWidth = 7; g.lineCap = "round"; g.stroke(); }
      // tears
      if (tear > 0) [[1, tear], [-1, clamp(tear * 1.5 - 0.6)]].forEach(([q, k]) => {
        if (k <= 0) return; const ex = q * 50 + dx, ty = -96 + dy + k * 86; line([[ex, -96 + dy], [ex + q * 4, ty]], "rgba(196,228,255,.55)", 6);
        g.beginPath(); g.moveTo(ex + q * 4, ty - 18); g.quadraticCurveTo(ex + q * 4 + 13, ty + 4, ex + q * 4, ty + 11); g.quadraticCurveTo(ex + q * 4 - 13, ty + 4, ex + q * 4, ty - 18); g.fillStyle = "rgba(214,238,255,.95)"; g.fill();
      });
    }, { r: tilt });
  }, { s });
};
const glass = (x, y, s, t, full = 1) => at(x, y, () => {
  poly([[-25, -44], [25, -44], [19, 40], [-19, 40]], "rgba(255,255,255,.28)"); poly([[-22, -44 + 60 * (1 - full) + 14], [22, -44 + 60 * (1 - full) + 14], [18, 36], [-18, 36]], "#b8682c"); line([[-25, -44], [-19, 40], [19, 40], [25, -44]], "rgba(255,255,255,.65)", 3); if (t !== null) steam(0, -50, 0.8, t, 0.55);
}, { s });
/** A forearm that ends in a hand; optionally holding tea. */
const arm = (pts, who, w = 74) => { line(pts.slice(0, 2), LOOK[who].shirt2, w); line(pts.slice(1), LOOK[who].skin, w * 0.62); const e = pts[pts.length - 1]; circ(e[0], e[1], w * 0.44, LOOK[who].skin); };

// ---------- shots at the tea stall ----------
const stall = (t, cx, base, s) => at(cx, base, () => {
  // back wall with shelves of jars and hanging snacks
  rect(-430, -640, 860, 640, "#5a3a22"); for (let i = 0; i < 11; i++) rect(-430 + i * 80, -640, 5, 640, "#4a2e1a");
  [-470, -330].forEach((y, r) => { rect(-400, y, 800, 14, "#8a5c34"); for (let i = 0; i < 9; i++) { const c = ["#e7b04b", "#d5573b", "#f0e2c0", "#7dbb6c"][(i + r) % 4]; rr(-380 + i * 86, y - 76, 58, 76, 12, "rgba(255,255,255,.22)"); rr(-376 + i * 86, y - 50, 50, 48, 8, c); rr(-380 + i * 86, y - 86, 58, 14, 5, "#c8202a"); } });
  for (let i = 0; i < 12; i++) { const x = -390 + i * 71, sw = Math.sin(t * 1.3 + i) * 0.05; at(x, -640, () => { line([[0, 0], [0, 40]], "#ddd", 2); rr(-24, 40, 48, 62, 6, ["#e0218a", "#ffd23f", "#12a150", "#1e8af2"][i % 4]); rect(-24, 62, 48, 14, "rgba(255,255,255,.6)"); }, { r: sw }); }
  // counter, stove, kettle
  rect(-430, -190, 860, 190, "#7b4d2a"); rect(-446, -206, 892, 26, "#a26a3b"); for (let i = 0; i < 6; i++) rect(-430 + i * 146, -178, 6, 178, "#643c1f");
  rr(196, -246, 130, 42, 8, "#2b2f36"); glow(260, -230, 120, "255,120,40", 0.5);
  g.beginPath(); g.ellipse(260, -290, 62, 48, 0, 0, 7); g.fillStyle = "#c9d1da"; g.fill(); line([[316, -296], [352, -330]], "#c9d1da", 16); g.beginPath(); g.arc(260, -326, 42, Math.PI, 0); g.strokeStyle = "#7f8994"; g.lineWidth = 9; g.stroke(); steam(356, -338, 1.3, t, 0.6);
  // roof: polythene over bamboo
  line([[-470, 0], [-470, -690]], "#a9834a", 20); line([[470, 0], [470, -690]], "#a9834a", 20);
  poly([[-560, -650], [-500, -770], [500, -770], [560, -650]], "#1c5fae"); for (let i = 0; i < 9; i++) poly([[-560 + i * 124, -650], [-500 + i * 111, -770], [-460 + i * 111, -770], [-516 + i * 124, -650]], "#2a78cf");
  g.beginPath(); for (let i = 0; i < 14; i++) { g.moveTo(-560 + i * 80, -652); g.arc(-520 + i * 80, -652, 40, Math.PI, 0, true); } g.fillStyle = "#174f92"; g.fill();
}, { s });
const seated = (x, y, s, who, o, t) => at(x, y, () => {
  // legs first, then the torso over the lap
  const pants = who === "R" ? "#2d3a52" : "#3a3f4a";
  [-1, 1].forEach((q) => { line([[q * 90, 330], [q * 104, 660]], pants, 104); rr(q * 104 - 62, 662, 124, 50, 22, who === "R" ? "#e8e8ea" : "#6b4a2f"); });
  bust(0, 0, 1, who, { ...o, body: 330 }, t); line([[-112, 336], [112, 336]], pants, 116);
  arm([[-214, 130], [-226, 300], [-36, 318]], who); arm([[214, 130], [226, 300], [36, 318]], who); glass(0, 276, 1.15, t);
}, { s });

const SHOT = {
  wide(t, d) {
    cam(t, d, 1, 1.14, () => {
      const base = P ? 1340 : 860, s = P ? 0.98 : 0.86;
      const k = g.createLinearGradient(0, 0, 0, base); k.addColorStop(0, "#050f22"); k.addColorStop(1, "#123a6c"); rect(0, 0, W, H, k);
      skyline(base, 40, 31, FAR_DUSK, 0.8, P ? 420 : 300, P ? 840 : 520, 0.2); skyline(base, 150, 12, DUSK, 1, P ? 260 : 190, P ? 600 : 380, 0.24);
      wires(P ? 330 : 60, "rgba(3,10,22,.8)", 4);
      rect(0, base, W, H - base, "#0c1d33");
      // light on the wet road
      const w = g.createLinearGradient(0, base, 0, H); w.addColorStop(0, "rgba(255,186,90,.42)"); w.addColorStop(1, "rgba(255,186,90,0)"); poly([[W / 2 - 430 * s, base], [W / 2 + 430 * s, base], [W / 2 + 640 * s, H], [W / 2 - 640 * s, H]], w);
      stall(t, W / 2, base, s); bulb(W / 2, base - 690 * s, 90, t); glow(W / 2, base - 400 * s, 620, "255,190,90", 0.32);
      const by = base + (P ? 90 : 44), q = P ? 0.62 : 0.5;
      rect(W / 2 - 400 * q * 1.35, by - 40, 800 * q * 1.35, 30, "#8a5c34"); [-1, 1].forEach((z) => rect(W / 2 + z * 480 * q - 10, by - 14, 20, 210 * q, "#6b4526"));
      seated(W / 2 - 260 * q, by - 366 * q, q, "R", { look: 0.1, down: 1, sad: 1, smile: -0.7, lid: 0.45, tilt: -0.1 }, t);
      seated(W / 2 + 260 * q, by - 366 * q, q, "N", { look: -1, sad: 0.4, open: talk("N", t), tilt: -0.05 }, t);
      for (let i = 0; i < 22; i++) { const z = (t * 1.6 + rnd(i)) % 1, x = rnd(i + 8) * W, y = base + 40 + rnd(i + 5) * (H - base - 60); g.beginPath(); g.ellipse(x, y, 34 * z, 9 * z, 0, 0, 7); g.strokeStyle = `rgba(200,226,255,${0.45 * (1 - z)})`; g.lineWidth = 2.5; g.stroke(); }
      rain(t, 1);
    }, 0.6);
    const a = Math.min(seg(t, 0.3, 0.5), 1 - seg(t, 1.6, 0.35)) ;
    if (a > 0) { g.save(); g.globalAlpha = a; txt("রাত ১০টা, বসুন্ধরা", W / 2, P ? 300 : 150, P ? 84 : 72, "#fff", { al: "center" }); g.restore(); }
  },
  close(t, d, who, o, extra, wet = 1) {
    const left = who === "R";
    cam(t, d, 1, 1.07, () => {
      nightBokeh(t); rain(t, 0.45 * wet, 0.5);
      const x = P ? W / 2 + (left ? -30 : 30) : left ? 800 : 1120, y = P ? 1130 : 760, s = P ? 1.72 : 1.5;
      bust(x, y, s, who, o, t); extra?.(x, y, s);
      // warm rim from the bulb
      lightOn(x + (left ? 260 : -260), y - 520, 700, "255,186,96", 0.26);
    }, 0.42);
  },
  leave(t, d) { SHOT.close(t, d, "R", { look: 0.35, down: 0.9 - 0.7 * seg(t, 1.8, 0.8), sad: 0.9, smile: -0.7, lid: 0.62, open: talk("R", t), tilt: 0.05 }); },
  ask(t, d) { SHOT.close(t, d, "N", { look: -0.8, sad: 0.75, smile: -0.25, lid: 0.95, open: talk("N", t), tilt: -0.06 }); },
  doors(t) {
    const i = t < 2.75 ? 0 : t < 5.35 ? 1 : 2, l = t - [0, 2.75, 5.35][i];
    const openK = i < 2 ? out(seg(l, 0.45, 0.3)) * (1 - inOut(seg(l, 2.25, 0.16))) : 0, slam = i < 2 && l > 2.4 ? Math.exp(-(l - 2.4) * 9) : 0;
    g.save(); g.translate(Math.sin(t * 80) * 14 * slam, Math.cos(t * 70) * 10 * slam);
    rect(-30, -30, W + 60, H + 60, ["#7f94aa", "#8d8fa6", "#66788e"][i]); const fy = P ? 1420 : 960; rect(-30, fy, W + 60, H, "#4a5a6e"); rect(-30, fy - 26, W + 60, 26, "#5f7086");
    const dw = P ? 560 : 440, dh = P ? 1080 : 800, dx = P ? W / 2 : 1080, top = fy - dh;
    rect(dx - dw / 2 - 32, top - 32, dw + 64, dh + 32, "#54422f");
    rect(dx - dw / 2, top, dw, dh, "#ffd58c"); // lit room behind
    if (openK > 0.02) {
      g.save(); g.beginPath(); g.rect(dx - dw / 2, top, dw, dh); g.clip(); glow(dx, top + 200, 600, "255,255,235", 0.7);
      const no = Math.sin(clamp((l - 0.9) / 1.2) * Math.PI * 5) * 0.9;
      bust(dx + 10, top + dh * (P ? 0.6 : 0.62), P ? 1.05 : 0.9, i ? "aunty" : "uncle", { look: no * 0.7 - 0.2, sad: 0.05, smile: -0.6, lid: 0.75, open: Math.max(talk("L", t), talk("A", t)), body: 700 }, t); g.restore();
    }
    const lw = dw * (1 - openK * 0.86); // the door leaf swings on its left hinge
    g.beginPath(); g.moveTo(dx - dw / 2, top); g.lineTo(dx - dw / 2 + lw, top + openK * 46); g.lineTo(dx - dw / 2 + lw, fy - openK * 46); g.lineTo(dx - dw / 2, fy); g.closePath(); g.fillStyle = ["#6e4526", "#3f5a4b", "#4c3a4f"][i]; g.fill();
    if (openK < 0.4) { [0.07, 0.53].forEach((q) => rr(dx - dw / 2 + lw * 0.14, top + dh * q, lw * 0.72, dh * 0.38, 10, "rgba(0,0,0,.14)")); circ(dx - dw / 2 + lw * 0.9, top + dh * 0.53, 17, "#d9b45a"); rr(dx - 62, top + 34, 124, 60, 8, "#f3ead2"); txt(["২এ", "৪বি", "৫সি"][i], dx, top + 79, 46, "#33291c", { al: "center" }); }
    // Rafi from behind, waiting outside
    const drop = i === 2 ? inOut(seg(l, 0.3, 1)) : 0.15 + (l > 2.35 ? 0.5 : 0), rx = P ? 270 : 640, ry = P ? 1290 : 860;
    at(rx, ry + drop * 34, () => {
      g.beginPath(); g.moveTo(-54, -40); g.bezierCurveTo(-70, 22, -200, 26, -240, 94); g.lineTo(-280, 900); g.lineTo(280, 900); g.lineTo(240, 94); g.bezierCurveTo(200, 26, 70, 22, 54, -40); g.closePath(); g.fillStyle = "#c98514"; g.fill();
      rr(-168, 40, 336, 560, 70, "#1c7a45"); rr(-118, 260, 236, 200, 34, "#166238"); rect(-54, -120, 108, 110, "#9d6540");
      at(0, -60, () => { [-1, 1].forEach((q) => { g.beginPath(); g.ellipse(q * 112, -110, 18, 30, 0, 0, 7); g.fillStyle = "#9d6540"; g.fill(); }); g.beginPath(); g.moveTo(-112, -90); g.bezierCurveTo(-140, -310, 140, -310, 112, -90); g.quadraticCurveTo(70, -10, 0, -14); g.quadraticCurveTo(-70, -10, -112, -90); g.fillStyle = "#1a1310"; g.fill(); }, { r: drop * 0.16 });
    }, { s: P ? 1.15 : 1 });
    if (i < 2 && l < 0.5) { const n = Math.floor(l / 0.14); for (let q = 0; q < 3; q++) if (n >= q) line([[dx + 130 + q * 26, top + dh * 0.36 - q * 20], [dx + 158 + q * 32, top + dh * 0.36 - 34 - q * 22]], "rgba(255,255,255,.8)", 7); }
    g.restore();
    rect(0, 0, W, H, "rgba(14,34,66,.34)"); // memory tint
    const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.max(W, H) * 0.65); v.addColorStop(0, "rgba(4,12,28,0)"); v.addColorStop(1, "rgba(4,12,28,.72)"); rect(0, 0, W, H, v);
  },
  crime(t, d) { SHOT.close(t, d, "R", { look: 0.7 - 0.5 * seg(t, 3.6, 0.8), down: 0.8 * seg(t, 3.6, 0.8), sad: 1, smile: -0.9, lid: 0.8 - 0.25 * seg(t, 3.2, 0.8), open: talk("R", t) * 0.8, tilt: 0.04, wet: seg(t, 0.2, 1.5), tear: inOut(seg(t, 2.7, 1.8)) }); },
  ring(t) {
    nightBokeh(t); rain(t, 0.4, 0.5);
    const buzz = Math.sin(t * 95) * 5 * (t % 1.2 < 0.75 ? 1 : 0);
    phone(buzz, () => {
      const s = g.createLinearGradient(0, 0, 0, 1240); s.addColorStop(0, "#17345c"); s.addColorStop(1, "#0a1a30"); rect(0, 0, 620, 1240, s);
      const z = (t * 0.9) % 1; g.beginPath(); g.arc(310, 420, 165 + z * 90, 0, 7); g.strokeStyle = `rgba(255,157,187,${0.6 * (1 - z)})`; g.lineWidth = 8; g.stroke();
      g.save(); g.beginPath(); g.arc(310, 420, 165, 0, 7); g.clip(); rect(140, 250, 340, 340, "#cfe6d8"); bust(310, 545, 0.72, "ma", { smile: 0.6, lid: 0.85, body: 300 }, t); g.restore();
      txt("মা", 310, 730, 120, "#fff", { al: "center" }); txt("কল আসছে…", 310, 810, 48, "#a9c3e2", { al: "center", w: 500 });
      [[160, "#d93636", 2.36], [460, "#1fae5b", 0]].forEach(([x, c, r]) => { circ(x, 1030, 72, c); at(x, 1030, () => { g.beginPath(); g.arc(0, 26, 42, Math.PI * 1.17, Math.PI * 1.83); g.strokeStyle = "#fff"; g.lineWidth = 15; g.lineCap = "round"; g.stroke(); line([[-38, 4], [-38, 14]], "#fff", 22); line([[38, 4], [38, 14]], "#fff", 22); }, { r: r - 0.6 }); });
    });
  },
  lie(t, d) {
    const fake = seg(t, 3.4, 0.5) * (1 - seg(t, 6.2, 0.6));
    SHOT.close(t, d, "R", { look: -0.35, down: 0.55 * (1 - fake) , sad: 1 - 0.25 * fake, smile: lerp(-0.6, 0.5, fake), lid: 0.72 - 0.22 * seg(t, 6.2, 0.6), open: talk("R", t) * 0.8, tilt: 0.1, wet: 1, tear: inOut(seg(t, 5, 1.9)) }, (x, y, s) => ear(x, y, s, "R"));
  },
  shoulder(t, d) { two(t, d, { sad: 0.95, smile: -0.55, lid: 0.6, look: 0.2 + 0.5 * seg(t, 2, 0.6), down: 1 - 0.8 * seg(t, 2, 0.7), wet: 0.8 }, { sad: 0.6, smile: 0.12, look: -0.9, lid: 0.85, open: talk("N", t) }, inOut(seg(t, 0.4, 0.8)), 1); },
  show(t, d) {
    SHOT.close(t, d, "N", { look: -0.7 * (1 - seg(t, 1.3, 0.4)), down: seg(t, 1.3, 0.4), sad: 0.1, smile: 0.55, lid: 0.9, open: talk("N", t), tilt: -0.03 }, (x, y, s) => {
      const k = out(seg(t, 1, 0.5)); at(x + 40 * s, y + (330 - 130 * k) * s, () => { arm([[190, 230], [150, 120], [70, 60]], "N", 84); rr(-62, -96, 128, 220, 20, "#0a1322"); rr(-54, -88, 112, 204, 14, "#cfe6ff"); line([[62, 40], [62, 76]], LOOK.N.skin, 30); }, { s, r: -0.12 }); lightOn(x, y - 40 * s, 460 * s, "130,200,255", 0.42 * k);
    }, 0.7);
  },
  site(t) { nightBokeh(t, 1); rain(t, 0.3, 0.5); phone(0, () => siteScreen(t)); },
  hope(t, d) { SHOT.close(t, d, "R", { look: 0.75 * (1 - seg(t, 2, 0.4)), down: 0.8 * seg(t, 2, 0.4), sad: 0.45, smile: 0.15 + 0.2 * seg(t, 1.8, 0.6), lid: 1.12, wet: 0.7 }, (x, y, s) => lightOn(x, y + 20 * s, 500 * s, "130,200,255", 0.42), 0.6); },
  chat(t) { nightBokeh(t, 1); rain(t, 0.25, 0.5); phone(t > 5.05 ? Math.sin(t * 60) * 8 * Math.exp(-(t - 5.05) * 5) : 0, () => chatScreen(t)); },
  joy(t, d) {
    const k = seg(t, 0.7, 0.5);
    SHOT.close(t, d, "R", { look: 0.8 * k, down: 0.8 * (1 - k), sad: 0.5 * (1 - 0.6 * k), smile: lerp(0.1, 1, out(k)), lid: lerp(1.2, 0.95, k), open: Math.max(talk("R", t), 0.45 * k), wet: 1, tear: inOut(seg(t, 1.6, 1.8)), cheek: k, tilt: 0.05 * k }, (x, y, s) => { lightOn(x, y + 20 * s, 500 * s, "130,200,255", 0.42 * (1 - k)); lightOn(x, y - 160 * s, 600 * s, "255,205,120", 0.26 * k); }, 0.4 * (1 - seg(t, 1, 2.4)));
  },
  tea(t, d) { const laugh = Math.max(0, Math.sin(t * 11)) * seg(t, 3, 0.6); two(t, d, { sad: 0, smile: 1, lid: 0.5, look: 0.7, cheek: 1, open: 0.25 + laugh * 0.4 }, { sad: 0, smile: 0.95, lid: t > 3 ? 0.5 : 0.9, look: -0.8, cheek: 0.7, open: Math.max(talk("N", t), laugh * 0.5) }, 1, 0); },
  morning(t, d) {
    cam(t, d, 1.08, 1, () => {
      rect(0, 0, W, H, "#fbe7c6"); const fl = P ? 1330 : 850; rect(0, fl, W, H - fl, "#b98353"); for (let i = 0; i < 9; i++) rect(0, fl + 20 + i * i * 9, W, 3, "#a57146");
      // window with the neighbourhood waking up
      const wx = P ? 330 : 720, wy = P ? 240 : 80, ww = P ? 640 : 760, wh = P ? 640 : 520;
      rect(wx - 22, wy - 22, ww + 44, wh + 44, "#fff"); g.save(); g.beginPath(); g.rect(wx, wy, ww, wh); g.clip(); const k = g.createLinearGradient(0, wy, 0, wy + wh); k.addColorStop(0, C.b400); k.addColorStop(1, "#ffe2ae"); rect(wx, wy, ww, wh, k); circ(wx + ww * 0.72, wy + wh * (0.46 - 0.05 * (t / d)), 66, "#fff3c9"); glow(wx + ww * 0.72, wy + wh * 0.42, 420, "255,238,180", 0.8);
      for (let i = 0; i < 5; i++) building(wx - 20 + i * 172, wy + wh + 20, 150, 150 + rnd(i + 3) * 170, i + 3, DAY, 0);
      for (let i = 0; i < 4; i++) { const bx = wx + ((t * 60 + i * 60) % (ww + 100)) - 40, by = wy + 120 + i * 26 + Math.sin(t * 3 + i) * 10, f = Math.sin(t * 12 + i) * 9; line([[bx - 15, by - f], [bx, by], [bx + 15, by - f]], "#2c5d92", 4); } g.restore();
      rect(wx + ww / 2 - 7, wy, 14, wh, "#fff"); rect(wx, wy + wh * 0.5 - 6, ww, 12, "#fff");
      [0, 1].forEach((q) => { const sw = Math.sin(t * 1.4 + q) * 16, a = q ? wx + ww + 26 : wx - 26, dir = q ? -1 : 1; g.beginPath(); g.moveTo(a, wy - 40); g.lineTo(a + dir * 130, wy - 40); g.quadraticCurveTo(a + dir * 80 + sw, wy + wh * 0.5, a + dir * 120 + sw * 1.6, wy + wh + 60); g.lineTo(a - dir * 14, wy + wh + 60); g.closePath(); g.fillStyle = q ? "#e2674f" : "#ea765d"; g.fill(); });
      // bed, desk, the things he carried
      const by = fl - 60; rect(P ? -40 : 60, by - 150, 26, 260, "#7a4f31"); rr(P ? -40 : 60, by, P ? 520 : 600, 90, 14, "#fff"); rr(P ? 130 : 250, by - 12, P ? 350 : 410, 104, 16, C.b600); rr(P ? 0 : 96, by - 40, 130, 56, 22, "#fff");
      const kx = P ? 800 : 1500; rect(kx, by - 90, 340, 18, "#7a4f31"); rect(kx + 14, by - 74, 16, 200, "#7a4f31"); rect(kx + 300, by - 74, 16, 200, "#7a4f31"); [C.red, "#12a150", C.b700, C.amber].forEach((c, i) => rect(kx + 40 + i * 26, by - 178 + i * 8, 22, 88 - i * 8, c)); glass(kx + 210, by - 134, 1, t);
      // sunbeam
      g.save(); g.globalAlpha *= 0.32; poly([[wx + 40, wy + wh], [wx + ww - 40, wy + wh], [wx + ww - 160, H], [wx - 420, H]], "#fff1c4"); g.restore();
      for (let i = 0; i < 20; i++) circ((rnd(i) * W + Math.sin(t * 0.6 + i) * 30), (rnd(i + 9) * H * 0.7 + t * 14 * (i % 3)) % (H * 0.75), 2 + rnd(i + 4) * 3, "rgba(255,255,255,.7)");
      const x = P ? 520 : 960, y = P ? 1180 : 740, s = P ? 1.42 : 1.2, k2 = seg(t, 5.6, 0.7);
      bust(x, y, s, "R", { look: -0.3, sad: 0.35 * (1 - k2), smile: lerp(0.7, 1, k2), lid: lerp(0.85, 0.5, k2), open: talk("R", t), wet: 0.8 * (1 - k2), tear: inOut(seg(t, 4.2, 2)), cheek: 1, tilt: 0.08, straps: false }, t); ear(x, y, s, "R");
    });
    const a = Math.min(seg(t, 0.25, 0.4), 1 - seg(t, 1.25, 0.3)); if (a > 0) { g.save(); g.globalAlpha *= a; const y = P ? 150 : 990; if (!P) shade(); txt("এক সপ্তাহ পর", W / 2, y, P ? 84 : 72, P ? "#7a3d12" : "#fff", { al: "center" }); g.restore(); }
  },
  end(t) {
    const base = P ? 1560 : 880, s = g.createLinearGradient(0, 0, 0, base); s.addColorStop(0, C.b800); s.addColorStop(0.5, C.b500); s.addColorStop(0.85, "#ffc98a"); s.addColorStop(1, "#ffe0ae"); rect(0, 0, W, H, s);
    circ(P ? 800 : 1500, base - (P ? 330 : 220) - t * 7, 105, "#fff0c2"); glow(P ? 800 : 1500, base - 300 - t * 7, 560, "255,232,170", 0.6);
    cloud(200 + t * 9, P ? 1010 : 560, 1, 0.45); cloud(W - 220 + t * 6, P ? 880 : 420, 0.7, 0.35);
    skyline(base, 60 + t * 5, 31, FAR_DAY, 0.8, P ? 260 : 170, P ? 500 : 330, 0); skyline(base, 120 + t * 9, 12, DAY, 1, P ? 120 : 70, P ? 330 : 200, 0); rect(0, base, W, H - base, "#33506f"); rect(0, base, W, 14, "#d7dee7");
    // the two friends, walking off together
    const fx = lerp(P ? 330 : 760, P ? 560 : 980, t / 8.6), fs = P ? 0.5 : 0.38, fy = base + (P ? 190 : 120);
    ["R", "N"].forEach((q, i) => at(fx + i * 560 * fs, fy, () => { const w = Math.sin(t * 6 + i * 0.4), pants = q === "R" ? "#2d3a52" : "#3a3f4a"; [-1, 1].forEach((z) => line([[z * 60, -330], [z * 64 + w * z * 54, -30 - Math.max(0, w * z) * 26]], pants, 96)); at(0, -Math.abs(w) * 10, () => bust(0, -720, 1, q, { look: i ? -0.8 : 0.8, smile: 1, lid: 0.5, cheek: 1, body: 400, open: 0.2 }, t)); arm(i ? [[210, -590], [250, -440], [220 + w * 40, -310]] : [[-210, -590], [-250, -440], [-220 - w * 40, -310]], q); }, { s: fs }));
    arm([[fx + 560 * fs - 200 * fs, fy - 630 * fs], [fx + 300 * fs, fy - 650 * fs], [fx + 190 * fs, fy - 640 * fs]], "N", 70 * fs);
    const a = 1 - seg(t, 3, 0.35), b = seg(t, 3.2, 0.5);
    if (a > 0) { g.save(); g.globalAlpha *= a; if (P) { rise("সবারই একটা ঘর লাগে।", W / 2, 470, 100, "#fff", t, 0.4, { al: "center" }); rise("ব্যাচেলরেরও।", W / 2, 640, 134, "#ffe3a6", t, 1.5, { al: "center" }); } else { rise("সবারই একটা ঘর লাগে।", W / 2, 250, 100, "#fff", t, 0.4, { al: "center" }); rise("ব্যাচেলরেরও।", W / 2, 410, 128, "#ffe3a6", t, 1.5, { al: "center" }); } g.restore(); }
    if (b > 0) {
      house(W / 2, P ? 330 : 125, (P ? 2.8 : 1.9) * Math.max(0.01, back(b)), "#fff", C.b600); at(W / 2, P ? 555 : 295, () => brand(0, 0, P ? 132 : 112, "#fff"), { a: seg(t, 3.4, 0.35) });
      rise("ব্যাচেলরদের সিট, রুম ও ফ্ল্যাট", W / 2, P ? 670 : 385, P ? 70 : 60, "#fff", t, 3.7, { al: "center" });
      const c = seg(t, 4.6, 0.5); if (c > 0) at(W / 2, P ? 815 : 487, () => { shadow("rgba(8,36,71,.4)", 36, 14, () => rr(-350, -70, 700, 140, 70, C.amber)); txt("আজই বাসা খুঁজুন", 0, 22, 70, C.b950, { al: "center" }); }, { s: Math.max(0.01, back(c)) * (P ? 1 : 0.84), a: clamp(c * 4) });
    }
  },
};
/** Phone held to the ear on the right side of the head. */
const ear = (x, y, s, who) => at(x, y, () => { arm([[250, 420], [262, 130], [146, -128]], who, 92); rr(94, -262, 50, 176, 16, "#0a1322"); for (let i = 0; i < 4; i++) line([[152, -178 + i * 27], [112, -184 + i * 27]], LOOK[who].skin, 25); }, { s });
const two = (t, d, r, n, hug, wet) => cam(t, d, 1, 1.06, () => {
  nightBokeh(t); rain(t, 0.45 * wet, 0.5); if (!wet) { circ(P ? 860 : 1650, P ? 330 : 170, 62, "#fff4cf"); glow(P ? 860 : 1650, P ? 330 : 170, 260, "255,244,207", 0.4); }
  bulb(W / 2, -20, P ? 300 : 120, t);
  const s = P ? 1.02 : 1.05, y = P ? 1090 : 690, xr = P ? 285 : 690, xn = P ? 800 : 1230, lean = hug * (P ? 14 : 40);
  bust(xr + lean, y, s, "R", { ...r, body: 1000, tilt: 0.05 + 0.05 * hug }, t);
  bust(xn - lean, y - 8, s, "N", { ...n, body: 1000, tilt: -0.05 - 0.03 * hug }, t);
  if (hug > 0) { const ax = xn - lean - 205 * s, ay = y + 120 * s, hx = lerp(ax + 40, xr + lean + 150 * s, hug), hy = lerp(ay + 260, y + 62 * s, hug); line([[ax, ay], [(ax + hx) / 2, hy + 16]], LOOK.N.shirt2, 96 * s); line([[(ax + hx) / 2, hy + 16], [hx, hy]], LOOK.N.skin, 62 * s); for (let i = 0; i < 4; i++) line([[hx, hy - 18 + i * 15], [hx - 42 * s, hy - 10 + i * 19]], LOOK.N.skin, 20 * s); }
  if (!wet) { [[xr + lean - 40, "R"], [xn - lean + 60, "N"]].forEach(([x, q]) => { const yy = y + (P ? 190 : 150); arm([[x + (q === "R" ? -190 : 190), yy + 160], [x + (q === "R" ? -120 : 120), yy + 90], [x, yy + 24]], q, 76); glass(x, yy, 1.25, t); }); }
}, 0.45);

// ---------- phone screens (620 x 1240 logical) ----------
const phone = (shake, fn) => {
  const s = P ? 0.93 : 0.8, x = P ? 540 : 1380, y = P ? 90 : 44;
  at(x + shake, y, () => {
    line([[330, 1330], [348, 900]], LOOK.R.dark, 150); // palm behind the phone
    shadow("rgba(0,0,0,.5)", 60, 26, () => rr(-332, -22, 664, 1284, 74, "#070d18"));
    g.save(); g.beginPath(); g.roundRect(-310, 0, 620, 1240, 54); g.clip(); g.translate(-310, 0); fn(); g.restore(); rr(-62, 16, 124, 30, 15, "#070d18");
    for (let i = 0; i < 4; i++) line([[-352, 640 + i * 96], [-318, 648 + i * 96]], LOOK.R.skin, 62);
    line([[392, 1040], [338, 760]], LOOK.R.skin, 82);
  }, { s, r: 0.012 * Math.sin(shake) });
};
const nav = () => { rect(0, 0, 620, 150, "#fff"); rect(0, 148, 620, 2, C.border); house(66, 100, 0.82, C.b600, "#fff"); txt("BachelorNest", 106, 114, 42, C.b800, { w: 800, fam: "InterV" }); };
const tap = (x, y, t, t0) => { const k = (t - t0) / 0.5; if (k < 0 || k > 1) return; circ(x, y, 24 + k * 60, `rgba(5,103,204,${0.35 * (1 - k)})`); circ(x, y, 24, `rgba(8,36,71,${0.35 * (1 - k)})`); };
const siteScreen = (t) => {
  const k = inOut(seg(t, 6.9, 0.55)); // results slide over the search form
  rect(0, 0, 620, 1240, "#f4f8fd");
  if (k < 1) {
    const s = g.createLinearGradient(0, 150, 0, 800); s.addColorStop(0, C.b700); s.addColorStop(1, C.b400); rect(0, 150, 620, 640, s); g.save(); g.beginPath(); g.rect(0, 150, 620, 640); g.clip(); for (let i = 0; i < 5; i++) building(-20 + i * 138, 800, 120, 90 + rnd(i + 2) * 120, i + 2, FAR_DAY, 0); g.restore();
    txt("বসুন্ধরায় সিট, রুম", 38, 262, 62, "#fff"); txt("বা ফ্ল্যাট খুঁজুন", 38, 340, 62, "#fff");
    const q = seg(t, 1.9, 0.5), gl = 1 + 0.05 * Math.sin(clamp((t - 1.9) / 0.8) * Math.PI); at(38, 432, () => { rr(-8, -56, width("ব্যাচেলর ফ্রেন্ডলি", 64) + 16, 82, 14, `rgba(245,158,11,${q})`); txt("ব্যাচেলর ফ্রেন্ডলি", 0, 4, 64, q > 0.5 ? C.b950 : C.b200); }, { s: gl });
    shadow("rgba(10,68,133,.3)", 40, 18, () => rr(26, 520, 568, 610, 42, "#fff"));
    [["সব এলাকা", "বসুন্ধরা ব্লক সি", 4.7], ["সিট / রুম / ফ্ল্যাট", "সিট", 5.3], ["যেকোনো বাজেট", "৳৫,০০০ পর্যন্ত", 5.9]].forEach(([l, v, a], i) => { const y = 556 + i * 134, f = seg(t, a, 0.3); rr(56, y, 508, 108, 24, "#fff", f ? C.b600 : C.border, f ? 5 : 3); txt(f > 0.3 ? v : l, 86, y + 69, 42, f > 0.3 ? C.ink : C.muted, { w: f > 0.3 ? 700 : 500 }); tap(440, y + 54, t, a - 0.1); });
    rr(56, 970, 508, 122, 28, t > 6.6 ? C.b700 : C.b600); txt("খুঁজুন", 310, 1050, 54, "#fff", { al: "center" }); tap(310, 1030, t, 6.55); nav();
  }
  if (k > 0) at(620 * (1 - k), 0, () => {
    rect(0, 0, 620, 1240, "#f4f8fd"); txt("বসুন্ধরা ব্লক সি", 34, 226, 48, C.ink); txt("সিট, ৳৫,০০০ পর্যন্ত", 34, 284, 38, C.muted, { w: 500 });
    [["৳৪,৫০০", "শান্ত পরিবেশে সিট"], ["৳৫,০০০", "মিলসহ মেস সিট"]].forEach(([p, n], i) => {
      const y = 320 + i * 480 + (1 - out(seg(t, 7.1 + i * 0.2, 0.6))) * 300, hot = i === 0 && t > 9.4; shadow("rgba(10,68,133,.18)", 26, 10, () => rr(28, y, 564, 452, 34, "#fff", hot ? C.b600 : undefined, 6));
      g.save(); g.beginPath(); g.roundRect(28, y, 564, 230, [34, 34, 0, 0]); g.clip(); g.translate(28, y); room(564, 230, i, t); g.restore();
      txt(p, 54, y + 298, 58, C.b700); txt("/মাস", 54 + width(p, 58) + 10, y + 296, 34, C.muted, { w: 500 }); txt(n, 54, y + 352, 40, C.ink);
      rr(54, y + 374, 268, 56, 28, "#e6f6ec", "#a9dcbc"); txt("ব্যাচেলর ফ্রেন্ডলি", 188, y + 412, 33, "#0b6b3b", { al: "center" }); rr(334, y + 374, 172, 56, 28, C.b50, C.b200); txt("এখনই খালি", 420, y + 412, 33, C.b800, { al: "center" });
    }); tap(360, 520, t, 10.4); nav();
  });
};
const chatScreen = (t) => {
  rect(0, 0, 620, 1240, "#eef3f9"); rect(0, 0, 620, 160, "#fff"); rect(0, 158, 620, 2, C.border); circ(70, 108, 34, "#8a9bb1"); circ(70, 99, 12, "#fff"); g.beginPath(); g.arc(70, 132, 21, Math.PI, 0); g.fillStyle = "#fff"; g.fill(); txt("বাড়িওয়ালা", 122, 122, 44, C.ink);
  rr(26, 186, 568, 130, 26, "#fff", C.border); g.save(); g.beginPath(); g.roundRect(38, 198, 140, 106, 16); g.clip(); g.translate(38, 198); room(140, 106, 0, t); g.restore(); txt("শান্ত পরিবেশে সিট", 198, 246, 38, C.ink); txt("৳৪,৫০০/মাস", 198, 294, 36, C.b700);
  const msg = (rows, y, me, a, col, tc, sz = 44) => { const k = seg(t, a, 0.35); if (k <= 0) return; const w = Math.max(...rows.map((r) => width(r, sz, 700))) + 60, h = rows.length * 62 + 36, x = me ? 594 : 26; at(x, y + h, () => { rr(me ? -w : 0, -h, w, h, [32, 32, me ? 8 : 32, me ? 32 : 8], col); rows.forEach((r, i) => txt(r, (me ? -w : 0) + 30, -h + 66 + i * 62, sz, tc)); }, { s: Math.max(0.01, back(k)), a: clamp(k * 4) }); };
  msg(["আসসালামু আলাইকুম।", "আমি ব্যাচেলর,", "সমস্যা হবে?"], 356, 1, 0.5, C.b600, "#fff");
  if (t > 2 && t < 5) { rr(26, 620, 150, 88, 32, "#fff"); for (let i = 0; i < 3; i++) circ(66 + i * 34, 665 - Math.max(0, Math.sin(t * 9 - i * 0.9)) * 13, 10, "#8a9bb1"); }
  msg(["ওয়ালাইকুম আসসালাম।", "কোনো সমস্যা নেই, বাবা।", "কাল এসে দেখে যান।"], 620, 0, 5, "#0f8a4c", "#fff");
};

// ---------- cut list ----------
const DIP = new Set(["wide", "doors", "crime", "morning", "end"]); // these fade up from black
const SIDE = new Set(["site"]);
export function draw(ctx, w, h, t) {
  bind(ctx, w, h); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W, H);
  const i = Math.max(0, SHOTS.findLastIndex((s) => t >= s.at)); shot = SHOTS[i]; const l = t - shot.at, next = SHOTS[i + 1];
  g.save(); SHOT[shot.id](l, shot.d);
  if (shot.lines.length && !(SIDE.has(shot.id) && !P)) { const a = Math.max(...shot.lines.map((q) => Math.min(seg(l, q.a - 0.1, 0.3), 1 - seg(l, q.b - 0.1, 0.3)))); g.save(); g.globalAlpha = shot.id === "doors" || shot.id === "morning" ? a : 1; shade(); g.restore(); }
  subtitle(l, SIDE.has(shot.id)); g.restore();
  let k = DIP.has(shot.id) ? 1 - seg(l, 0, 0.4) : 0; if (next && DIP.has(next.id)) k = Math.max(k, seg(l, shot.d - 0.35, 0.35));
  if (k > 0) rect(0, 0, W, H, `rgba(3,9,20,${k})`);
}
