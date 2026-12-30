// The Facebook ad: 18 seconds, calm and businesslike, built from real BachelorNest screens.
// The listings and rooms on screen are made-up samples (rooms are 3D renders). Reads with the sound off.
// Sizes: "vertical" 1080x1920 (Reels, Stories) and "feed" 1080x1350 (feed posts). On vertical, the words stay
// clear of the top 14% and bottom 35%, where Facebook puts its own buttons.
import { bind, g, W, H, clamp, lerp, seg, rnd, at, rect, width } from "./scenes.js";

export const AT = { hook: 0, search: 3.6, list: 7.2, detail: 10.8, end: 14.4 };
export const DURATION = 18;

const C = { brand: "#0567cc", b700: "#0552a6", b800: "#0a4485", b950: "#082447", ink: "#0f172a", muted: "#5b6b80", line: "#dfe7f1", surf: "#f4f8fd", white: "#ffffff" };
const IMG = {};
export const load = () => Promise.all([["sky", "skyline.jpg"], ["r0", "room0.jpg"], ["r1", "room1.jpg"], ["r2", "room2.jpg"], ["search", "search.png"], ["list", "list.jpg"], ["detail", "detail.jpg"], ["icon", "icon.svg"]].map(async ([k, f]) => { const i = new Image(); i.src = `./ad-assets/${f}`; await i.decode(); IMG[k] = i; }));

const V = () => H > 1500;
const ease = (k) => { k = clamp(k); return 1 - (1 - k) ** 4; };
const io = (k) => { k = clamp(k); return k < 0.5 ? 8 * k ** 4 : 1 - 8 * (1 - k) ** 4; };
const box = (x, y, w, h, r, c) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = c; g.fill(); };
const lift = (b, y, a, fn) => { g.save(); g.shadowColor = `rgba(8,36,71,${a})`; g.shadowBlur = b; g.shadowOffsetY = y; fn(); g.restore(); };
const say = (s, x, y, size, col, align = "center", w = 700) => { g.font = `${w} ${size}px Hind, InterV`; g.textAlign = align; g.textBaseline = "alphabetic"; g.fillStyle = col; g.fillText(s, x, y); };
/** A line that settles in with a short rise, and leaves the same way. */
const line = (s, y, size, col, t, t0, t1 = 99, w = 700) => { const a = ease((t - t0) / 0.6), b = io((t - t1) / 0.35); if (a <= 0 || b >= 1) return; g.save(); g.globalAlpha *= clamp((t - t0) / 0.3) * (1 - b); say(s, W / 2, y + (1 - a) * 44 - b * 30, size, col, "center", w); g.restore(); };
const shotAt = (img, x, y, w, sx, sy, sw, sh) => g.drawImage(img, sx, sy, sw, sh, x, y, w, (w * sh) / sw);

const backdrop = (t) => { // the site's own hero photo, under the site's own blue wash
  const s = (V() ? 1.52 : 1.3) * (1 + t * 0.006), w = IMG.sky.width * s, h = IMG.sky.height * s; rect(0, 0, W, H, "#1a78d6"); g.drawImage(IMG.sky, W - w * 0.985 - t * 5, H - h, w, h);
  const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, "rgba(10,68,133,1)"); q.addColorStop(V() ? 0.37 : 0.2, "rgba(5,82,166,.98)"); q.addColorStop(0.66, "rgba(5,82,166,.62)"); q.addColorStop(1, "rgba(5,82,166,.12)"); rect(0, 0, W, H, q);
};
const ring = (x, y, w, h, r, k) => { if (k <= 0) return; g.save(); g.globalAlpha *= k; g.strokeStyle = "rgba(5,103,204,.2)"; g.lineWidth = 16; g.beginPath(); g.roundRect(x, y, w, h, r); g.stroke(); g.strokeStyle = C.brand; g.lineWidth = 5; g.stroke(); g.restore(); };
const tap = (x, y, k) => { if (k <= 0 || k >= 1) return; g.beginPath(); g.arc(x, y, 26 + ease(k) * 90, 0, Math.PI * 2); g.fillStyle = `rgba(255,255,255,${0.45 * (1 - k)})`; g.fill(); };

// 1. hook + 2. search share the photo behind them
const ROOMS = [["r0", "রুম", "নিজের মতো থাকুন"], ["r1", "সিট", "খরচ ভাগ করে নিন"], ["r2", "ফ্ল্যাট", "বন্ধুরা মিলে উঠুন"]];
const open = (t) => {
  backdrop(t); const y = V() ? 0 : -215, T = AT.search;
  line("ঢাকায় ব্যাচেলর বাসা", 385 + y, 112, C.white, t, -1, T - 0.3); line("খুঁজছেন?", 520 + y, 112, C.white, t, -1, T - 0.3);
  line("বাজেট মিলিয়ে", 385 + y, 112, C.white, t, T); line("সহজে খুঁজুন", 520 + y, 112, C.white, t, T + 0.1);
  // a photo card that moves through room, seat and flat
  const out = io((t - T + 0.35) / 0.55), cw = V() ? 880 : 860, ch = cw * 0.72, cx = (W - cw) / 2, cy = V() ? 610 : 395; if (out < 1) { g.save(); g.globalAlpha = 1 - out; g.translate(0, -out * 70 + (1 - ease((t + 0.35) / 0.9)) * 70);
    lift(80, 34, 0.42, () => box(cx, cy, cw, ch + 150, 44, C.white)); g.save(); g.beginPath(); g.roundRect(cx, cy, cw, ch, [44, 44, 0, 0]); g.clip(); const i = Math.min(2, Math.floor(t / 1.15)), u = i ? io((t - i * 1.15) / 0.5) : 1; if (i) g.drawImage(IMG[ROOMS[i - 1][0]], cx - u * cw * 0.25, cy, cw, cw * 0.75); g.drawImage(IMG[ROOMS[i][0]], cx + (1 - u) * cw, cy - 8, cw, cw * 0.75); g.restore();
    const [, name, note] = ROOMS[i]; g.save(); g.globalAlpha *= clamp((t - i * 1.15) / 0.25 + (i ? 0 : 1)); say(name, cx + 44, cy + ch + 98, 70, C.ink, "left"); say(note, cx + cw - 44, cy + ch + 94, 50, C.brand, "right", 500); g.restore(); g.restore(); }
  // the real search card from the site
  const k = ease((t - T - 0.05) / 0.8); if (k > 0) { const sw = V() ? 850 : 900, z = sw / 1072, x = (W - sw) / 2, y0 = (V() ? 610 : 400) + (1 - k) * 260, u = t - T; g.save(); g.globalAlpha = clamp(k * 1.6); lift(90, 40, 0.45, () => box(x, y0, sw, 918 * z, 72 * z, C.white)); g.save(); g.beginPath(); g.roundRect(x, y0, sw, 918 * z, 72 * z); g.clip(); g.drawImage(IMG.search, 9, 17, 1072, 918, x, y0, sw, 918 * z); g.restore();
    const f = (yy, s, t0) => { const a = clamp((u - t0) / 0.18), hold = a * (1 - clamp((u - t0 - 0.75) / 0.25)); if (a > 0) { g.save(); g.globalAlpha *= a; box(x + 80 * z, y0 + (yy + 24) * z, 780 * z, 94 * z, 10, "#f7fbff"); say(s, x + 95 * z, y0 + (yy + 88) * z, 50 * z, C.ink, "left"); g.restore(); } ring(x + 39 * z, y0 + yy * z, 995 * z, 142 * z, 36 * z, hold); };
    f(214, "রুম", 0.95); f(562, "৳১২,০০০ পর্যন্ত", 1.7); const b = (u - 2.6) / 0.5; if (b > 0 && b < 0.6) { g.save(); g.globalAlpha *= Math.sin((b / 0.6) * Math.PI) * 0.22; box(x + 39 * z, y0 + 736 * z, 995 * z, 142 * z, 36 * z, C.b950); g.restore(); } g.save(); g.beginPath(); g.roundRect(x + 39 * z, y0 + 736 * z, 995 * z, 142 * z, 36 * z); g.clip(); tap(W / 2, y0 + 806 * z, b); g.restore(); g.restore(); }
};

// 3. results + 4. details, on one phone
const device = (t) => {
  const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, C.white); q.addColorStop(1, "#dcebfb"); rect(0, 0, W, H, q); const y = V() ? 0 : -215, T = AT.list, D = AT.detail;
  line("ছবি আর ভাড়া দেখে", 385 + y, 104, C.ink, t, T + 0.05, D - 0.3); line("পছন্দ করুন", 515 + y, 104, C.brand, t, T + 0.15, D - 0.3); line("মালিকের সাথে", 385 + y, 104, C.ink, t, D); line("সরাসরি কথা বলুন", 515 + y, 104, C.brand, t, D + 0.1);
  line("স্ক্রিনের বিজ্ঞাপন ও ছবি নমুনা", 580 + y, 34, C.muted, t, T + 0.3, 99, 500);
  const pw = V() ? 800 : 740, b = 20, top = (V() ? 640 : 415) + (1 - ease((t - T) / 0.9)) * 420, x = (W - pw) / 2, sw = pw - b * 2, z = sw / 1170, vh = H - top + 60; lift(110, 40, 0.3, () => box(x, top, pw, vh + 200, 92, "#0c1420")); g.strokeStyle = "rgba(255,255,255,.22)"; g.lineWidth = 2; g.beginPath(); g.roundRect(x + 3, top + 3, pw - 6, vh + 190, 89); g.stroke();
  g.save(); g.beginPath(); g.roundRect(x + b, top + b, sw, vh + 200, 72); g.clip(); rect(x, top, pw, vh + 200, C.white); const bar = 46, y0 = top + b + bar, nav = 194, sl = io((t - D + 0.1) / 0.6);
  const page = (img, dx, sc) => { const sh = Math.min(img.height - sc - nav, (H - y0) / z); shotAt(img, x + b + dx, y0 + nav * z, sw, 0, sc + nav, 1170, sh); shotAt(img, x + b + dx, y0, sw, 0, 0, 1170, nav); };
  const s1 = lerp(600, 2700, io((t - T - 0.9) / 1.0) * 0.655 + io((t - T - 2.2) / 0.9) * 0.345); if (sl < 1) page(IMG.list, -sl * sw * 0.3, s1); if (sl > 0) { lift(60, 0, 0.3, () => rect(x + b + (1 - sl) * sw, top, sw, vh + 200, C.white)); const s2 = lerp(190, V() ? 3780 : 3830, io((t - D - 0.75) / 1.25)); page(IMG.detail, (1 - sl) * sw, s2);
    const by = y0 + (4766 - s2) * z, u = t - D - 2.15; if (u > 0) { ring(x + b + 119 * z, by, 929 * z, 134 * z, 34 * z, clamp(u / 0.25)); g.save(); g.beginPath(); g.roundRect(x + b + 119 * z, by, 929 * z, 134 * z, 34 * z); g.clip(); tap(W / 2, by + 66 * z, (u - 0.35) / 0.6); g.restore(); } }
  box(W / 2 - 74, top + 32, 148, 34, 17, "#0c1420"); g.restore();
};

// 5. brand
const close = (t) => {
  backdrop(t + 6); rect(0, 0, W, H, "rgba(8,60,125,.42)"); const cy = V() ? 0 : -235, u = t, k = ease(u / 0.8); at(W / 2, 480 + cy + (1 - k) * 50, () => { lift(60, 24, 0.4, () => box(-104, -104, 208, 208, 50, C.white)); g.drawImage(IMG.icon, -84, -84, 168, 168); }, { a: clamp(u / 0.4) });
  g.save(); g.globalAlpha = clamp((u - 0.2) / 0.4); g.font = "800 122px InterV"; g.textAlign = "center"; g.fillStyle = C.white; g.fillText("BachelorNest", W / 2, 735 + cy + (1 - ease((u - 0.2) / 0.7)) * 44); g.restore();
  line("ঢাকায় ব্যাচেলরদের জন্য", 850 + cy, 68, "#daecff", u, 0.5); line("সিট, রুম ও ফ্ল্যাট", 950 + cy, 80, C.white, u, 0.65);
  const c = ease((u - 1.1) / 0.7); if (c > 0) at(W / 2, 1115 + cy + (1 - c) * 44, () => { const s = "আজই বাসা খুঁজুন", w = width(s, 72) + 150; lift(50, 20, 0.35, () => box(-w / 2, -76, w, 152, 40, C.white)); say(s, 0, 25, 72, C.brand); }, { a: clamp((u - 1.1) / 0.35) });
};

export function draw(ctx, w, h, t) {
  bind(ctx, w, h); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.imageSmoothingQuality = "high";
  const wipe = (fn, u) => { const k = io(u / 0.6), y = (1 - k) * H; ctx.save(); ctx.shadowColor = "rgba(8,36,71,.35)"; ctx.shadowBlur = 60; ctx.fillStyle = "#fff"; ctx.fillRect(0, y, w, h); ctx.restore(); ctx.save(); ctx.beginPath(); ctx.rect(0, y, w, h); ctx.clip(); ctx.translate(0, y * 0.35); fn(); ctx.restore(); };
  const L = AT.list - 0.25, E = AT.end - 0.25;
  if (t < L + 0.6) open(t); if (t >= L && t < E + 0.6) (t < L + 0.6 ? wipe(() => device(t), t - L) : device(t)); if (t >= E) (t < E + 0.6 ? wipe(() => close(t - AT.end), t - E) : close(t - AT.end));
}
