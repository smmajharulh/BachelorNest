// Original soundtrack, synthesised from scratch (no samples, nothing to license):
// plucked dotara-like strings, dhol-like drums, bass, plus sound effects synced to the picture.
import { BEAT, BAR, BARS, DURATION, WIPE } from "./scenes.js";

export const RATE = 48000;

export function makeAudio(variant = "") {
  const extra = variant === "nofee" ? 1 : 0; // that version has one more promise card, so one more bar
  const N = Math.ceil(DURATION * RATE), L = new Float32Array(N), R = new Float32Array(N);
  let seed = 7;
  const noise = () => ((seed = (seed * 16807) % 2147483647) / 1073741823.5) - 1;
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);
  const add = (t, dur, vol, pan, fn) => {
    const s = Math.round(t * RATE), n = Math.round(dur * RATE), gl = vol * Math.cos(((pan + 1) * Math.PI) / 4), gr = vol * Math.sin(((pan + 1) * Math.PI) / 4);
    for (let i = 0; i < n; i++) { const v = fn(i / RATE, i), k = s + i; if (k >= 0 && k < N) { L[k] += v * gl; R[k] += v * gr; } }
  };
  // Karplus–Strong string
  const pluck = (t, m, vol = 0.3, pan = 0, dur = 1.1, bright = 0.55) => {
    const p = Math.round(RATE / hz(m)), buf = new Float32Array(p); let prev = 0;
    for (let i = 0; i < p; i++) { prev = prev + bright * (noise() - prev); buf[i] = prev; }
    add(t, dur, vol, pan, (s, i) => { const a = i % p, b = (a + 1) % p, v = buf[a]; buf[a] = (buf[a] * 0.52 + buf[b] * 0.476); return v * Math.min(1, (dur - s) * 12); });
  };
  const bass = (t, m, dur, vol = 0.3) => { const f = hz(m); add(t, dur, vol, 0, (s) => (Math.sin(6.2832 * f * s) + 0.3 * Math.sin(12.566 * f * s)) * Math.min(1, s * 120) * Math.exp(-s * 2.4) * Math.min(1, (dur - s) * 40)); };
  const dha = (t, vol = 0.6) => { let ph = 0; add(t, 0.4, vol, -0.12, (s) => { ph += (6.2832 * (62 + 95 * Math.exp(-s * 34))) / RATE; return Math.sin(ph) * Math.exp(-s * 9) + noise() * 0.3 * Math.exp(-s * 170); }); };
  const na = (t, vol = 0.3, f = 410) => add(t, 0.16, vol, 0.22, (s) => (Math.sin(6.2832 * f * s) * 0.6 + Math.sin(6.2832 * f * 1.51 * s) * 0.4) * Math.exp(-s * 38) + noise() * 0.45 * Math.exp(-s * 110));
  const shaker = (t, vol) => { let lp = 0; add(t, 0.07, vol, 0.35, (s) => { const n = noise(); lp += 0.4 * (n - lp); return (n - lp) * Math.exp(-s * 65); }); };
  const clap = (t, vol = 0.3) => { let lp = 0, hp = 0; add(t, 0.2, vol, 0, (s) => { const n = noise(); lp += 0.3 * (n - lp); hp += 0.05 * (lp - hp); return (lp - hp) * 1.8 * (Math.exp(-s * 24) + (s < 0.024 ? Math.abs(Math.sin(s * 400)) : 0)); }); };
  // effects
  const thud = (t, vol = 0.8) => { let ph = 0, lp = 0; add(t, 0.5, vol, 0, (s) => { ph += (6.2832 * (48 + 130 * Math.exp(-s * 40))) / RATE; lp += 0.12 * (noise() - lp); return Math.sin(ph) * Math.exp(-s * 8) + lp * 1.6 * Math.exp(-s * 26); }); };
  const slap = (t, vol = 0.4, pan = 0) => { let lp = 0; add(t, 0.14, vol, pan, (s) => { lp += 0.25 * (noise() - lp); return lp * 2 * Math.exp(-s * 42); }); };
  const pop = (t, up = 1, vol = 0.22) => { let ph = 0; add(t, 0.11, vol, 0.1, (s) => { ph += (6.2832 * (up ? 480 + 4200 * s : 620 - 1800 * s)) / RATE; return Math.sin(ph) * Math.exp(-s * 30); }); };
  const click = (t) => { add(t, 0.04, 0.3, 0.1, (s) => noise() * Math.exp(-s * 300) + Math.sin(6.2832 * 1700 * s) * 0.4 * Math.exp(-s * 160)); };
  const whoosh = (t, dur = 0.5, vol = 0.24) => { let a = 0, b = 0; add(t, dur, vol, 0, (s) => { const e = Math.sin((Math.PI * s) / dur), c = 0.03 + 0.24 * e; a += c * (noise() - a); b += c * (a - b); return b * 3 * e * e; }); };
  const bell = (t, vol = 0.2, pan = 0) => { // rickshaw "kring kring"
    for (const o of [0, 0.3]) for (let i = 0; i < 5; i++) add(t + o + i * 0.042, 0.32, vol * (1 - i * 0.07), pan, (s) => (Math.sin(6.2832 * 2350 * s) + 0.6 * Math.sin(6.2832 * 3730 * s) + 0.35 * Math.sin(6.2832 * 5480 * s)) * 0.5 * Math.exp(-s * 15));
  };

  // --- the problem: sparse, minor, slightly comic (bars 0–4)
  const sad = [[62, 0], [65, 1], [69, 2], [67, 3], [65, 4], [64, 5], [60, 6], [62, 7]];
  for (let b = 0; b < 4; b++) sad.forEach(([m, i]) => { if (b < 3 || i < 5) pluck(b * BAR + (i * BEAT) / 2, m - (b % 2 ? 0 : 0), 0.34, i % 2 ? 0.25 : -0.25, 0.8, 0.4); });
  [38, 34, 36, 38].forEach((m, b) => { bass(b * BAR, m, BEAT * 1.8, 0.34); bass(b * BAR + BEAT * 2, m, BEAT * 1.4, 0.24); });
  for (let q = 0; q < 14; q++) shaker(q * BEAT + BEAT / 2, 0.16);
  for (let i = 1; i < 4; i++) slap(BEAT * i + 0.05, 0.6, i % 2 ? 0.35 : -0.35);
  thud(BEAT * 5.05, 0.95);
  whoosh(BARS.chat * BAR - 0.25);
  const c0 = BARS.chat * BAR; pop(c0 + BEAT * 0.5, 1); pop(c0 + BEAT * 1.5, 0); pop(c0 + BEAT * 2.75, 1); thud(c0 + BEAT * 5, 0.6);

  // --- the turn: rickshaw bell, then the band comes in
  bell(WIPE[0] + 0.05, 0.24, -0.5); whoosh(WIPE[0] + 0.1, 1.2, 0.3);
  // eight-bar tune in D major pentatonic; [eighth, midi, length]
  const tune = [
    [[0, 74], [1, 76], [2, 78], [4, 81], [6, 78], [7, 76]], [[0, 74], [2, 71], [3, 74], [4, 76], [6, 74]],
    [[0, 71], [1, 74], [2, 76], [4, 78], [5, 76], [6, 74], [7, 71]], [[0, 69], [2, 71], [3, 74], [4, 74]],
    [[0, 78], [1, 81], [2, 83], [4, 81], [6, 78], [7, 81]], [[0, 83], [2, 81], [3, 78], [4, 76], [6, 78]],
    [[0, 74], [1, 76], [2, 78], [3, 76], [4, 74], [6, 71], [7, 69]], [[0, 71], [2, 76], [3, 78], [4, 74]],
  ];
  const root = [38, 43, 35, 45], chord = [[62, 66, 69], [62, 67, 71], [62, 66, 71], [61, 64, 69]];
  for (let bar = BARS.logo; bar < BARS.end; bar++) {
    const t0 = bar * BAR, i = bar - BARS.logo + (bar >= BARS.benefits ? 1 - extra : 0), c = i % 4, last = bar === BARS.end - 1, e = BEAT / 2;
    if (last) break;
    tune[i % 8].forEach(([p, m]) => { pluck(t0 + p * e, m, 0.4, 0.14, 1.0, 0.7); pluck(t0 + p * e + 0.012, m - 12, 0.2, -0.2, 0.9, 0.5); });
    [1, 3, 5, 7].forEach((p) => chord[c].forEach((m, n) => pluck(t0 + p * e + n * 0.008, m, 0.12, -0.45, 0.35, 0.5)));
    bass(t0, root[c], BEAT * 1.4, 0.42); bass(t0 + BEAT * 1.5, root[c], BEAT * 0.5, 0.3); bass(t0 + BEAT * 2, root[c] + 7 > 48 ? root[c] - 5 : root[c] + 7, BEAT * 1.6, 0.36);
    // kaharba-style groove: dha ge na ti na ka dhi na
    [0, 3, 4, 6].forEach((p) => dha(t0 + p * e, p ? 0.4 : 0.62)); [2, 5, 7].forEach((p) => na(t0 + p * e, 0.26)); [2.5, 7.5].forEach((p) => na(t0 + p * e, 0.13, 520));
    [2, 6].forEach((p) => clap(t0 + p * e, 0.26)); for (let p = 0; p < 16; p++) shaker(t0 + (p * e) / 2, p % 2 ? 0.07 : 0.13);
  }
  // closing hit
  const z = (BARS.end - 1) * BAR; [50, 57, 62, 66, 69, 74, 78].forEach((m, i) => pluck(z + i * 0.03, m, 0.32, (i - 3) * 0.14, 2.6, 0.7)); bass(z, 38, 2.4, 0.5); dha(z, 0.7); clap(z, 0.3); bell(z + BEAT, 0.13, 0.4);

  // effects on the picture
  for (const n of ["search", "map", "benefits", "home"]) whoosh(BARS[n] * BAR - 0.22, 0.45, 0.22);
  for (let n = 1; n < 2 + extra; n++) whoosh((BARS.benefits + n) * BAR - 0.05, 0.4, 0.22);
  const s0 = BARS.search * BAR; [1.4, 2.2, 3, 4].forEach((b) => click(s0 + b * BEAT)); [5.1, 5.6, 6.1].forEach((b) => pop(s0 + b * BEAT, 1, 0.16));
  const m0 = BARS.map * BAR; [1.9, 2.7, 3.5].forEach((b) => pop(m0 + b * BEAT, 1, 0.24));
  if (extra) { pop(BARS.benefits * BAR + 0.25, 1); pop(BARS.benefits * BAR + 0.67, 1); }
  pop((BARS.benefits + extra) * BAR + 0.75, 1); pop((BARS.benefits + extra + 1) * BAR + 0.5, 1);
  bell(BARS.home * BAR + 0.5, 0.15, -0.4); pop((BARS.home + 1) * BAR, 1, 0.24);

  // small room echo, soft limiter, fades
  const d1 = Math.round(0.031 * RATE), d2 = Math.round(0.043 * RATE), wl = new Float32Array(N), wr = new Float32Array(N);
  for (let i = 0; i < N; i++) { wl[i] = L[i] * 0.5 + (i >= d2 ? wr[i - d2] * 0.5 : 0); wr[i] = R[i] * 0.5 + (i >= d1 ? wl[i - d1] * 0.5 : 0); }
  let peak = 0;
  for (let i = 0; i < N; i++) {
    const t = i / RATE, f = Math.min(1, t * 200) * Math.min(1, (DURATION - t) / 0.5);
    L[i] = Math.tanh((L[i] + 0.16 * wl[i]) * 1.15) * 0.86 * f; R[i] = Math.tanh((R[i] + 0.16 * wr[i]) * 1.15) * 0.86 * f;
    peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  }
  return { L, R, N, peak };
}
