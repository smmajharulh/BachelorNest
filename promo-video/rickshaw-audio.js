// Soundtrack for the rickshaw-art film: an original folk tune in swinging dadra time,
// harmonium, ektara, flute, dholak and manjira. All synthesised, nothing to license.
import { BEAT, BAR } from "./scenes.js";
import { BARS, DURATION } from "./rickshaw.js";

export const RATE = 48000;

export function makeAudio() {
  const N = Math.ceil(DURATION * RATE), L = new Float32Array(N), R = new Float32Array(N), TAU = Math.PI * 2;
  let seed = 11;
  const noise = () => ((seed = (seed * 16807) % 2147483647) / 1073741823.5) - 1, hz = (m) => 440 * 2 ** ((m - 69) / 12);
  const add = (t, dur, vol, pan, fn) => { const s = Math.round(t * RATE), n = Math.round(dur * RATE), gl = vol * Math.cos(((pan + 1) * Math.PI) / 4), gr = vol * Math.sin(((pan + 1) * Math.PI) / 4); for (let i = 0; i < n; i++) { const v = fn(i / RATE, i), k = s + i; if (k >= 0 && k < N) { L[k] += v * gl; R[k] += v * gr; } } };
  const env = (s, dur, a, r) => Math.min(1, s / a) * Math.min(1, Math.max(0, dur - s) / r);

  // --- instruments
  const reed = (t, m, dur, vol = 0.1, pan = 0) => { // harmonium: two slightly detuned reeds
    const f = hz(m), H = Array.from({ length: 9 }, (_, i) => i + 1).filter((h) => f * h < 9000);
    add(t, dur, vol, pan, (s) => { let v = 0; for (const h of H) v += ((h % 2 ? 1 : 0.6) / h ** 1.15) * (Math.sin(TAU * f * h * s) + 0.7 * Math.sin(TAU * f * 1.004 * h * s + h)); return v * 0.55 * env(s, dur, 0.035, 0.07) * (0.92 + 0.08 * Math.sin(TAU * 5.2 * s)); });
  };
  const flute = (t, m, dur, vol = 0.2, pan = 0.2, from = m) => { // bamboo flute with a slide into the note
    let ph = 0, lp = 0; const f0 = hz(from), f1 = hz(m);
    add(t, dur, vol, pan, (s) => { const sl = Math.min(1, s / 0.06), f = (f0 + (f1 - f0) * sl) * (1 + 0.006 * Math.sin(TAU * 5.4 * s) * Math.min(1, s * 3)); ph += (TAU * f) / RATE; lp += 0.25 * (noise() - lp); return (Math.sin(ph) + 0.28 * Math.sin(2 * ph) + 0.1 * Math.sin(3 * ph) + lp * 0.1) * env(s, dur, 0.04, 0.08); });
  };
  const string = (t, m, vol = 0.3, pan = 0, dur = 0.9, bend = 0) => { // ektara: plucked, with its little upward twang
    const p = Math.round(RATE / hz(m)), b = new Float32Array(p + 1); let q = 0, pos = 0; for (let i = 0; i <= p; i++) b[i] = q = q + 0.7 * (noise() - q); let last = -1;
    add(t, dur, vol, pan, (s) => { const i = Math.floor(pos) % p, j = (i + 1) % p, v = b[i] + (b[j] - b[i]) * (pos % 1); if (i !== last) { b[i] = b[i] * 0.52 + b[j] * 0.475; last = i; } pos += 1 + bend * Math.exp(-s * 7) * 0.03; return v * Math.min(1, (dur - s) * 14); });
  };
  const bass = (t, m, dur, vol = 0.34) => { const f = hz(m); add(t, dur, vol, 0, (s) => (Math.sin(TAU * f * s) + 0.35 * Math.sin(TAU * 2 * f * s)) * Math.exp(-s * 2.6) * env(s, dur, 0.008, 0.04)); };
  const dhin = (t, vol = 0.5) => { let ph = 0; add(t, 0.42, vol, -0.15, (s) => { ph += (TAU * (78 + 40 * Math.exp(-s * 18) + 26 * Math.min(1, s * 6))) / RATE; return (Math.sin(ph) + 0.2 * Math.sin(2.1 * ph)) * Math.exp(-s * 8.5) + noise() * 0.2 * Math.exp(-s * 190); }); };
  const na = (t, vol = 0.24, f = 370) => add(t, 0.15, vol, 0.25, (s) => (Math.sin(TAU * f * s) * 0.6 + Math.sin(TAU * f * 1.58 * s) * 0.45 + Math.sin(TAU * f * 2.2 * s) * 0.2) * Math.exp(-s * 34) + noise() * 0.35 * Math.exp(-s * 140));
  const manjira = (t, vol = 0.07, ring = 9) => add(t, 0.6, vol, 0.4, (s) => (Math.sin(TAU * 3120 * s) + 0.8 * Math.sin(TAU * 4470 * s + 1) + 0.5 * Math.sin(TAU * 6890 * s)) * Math.exp(-s * ring));
  const clap = (t, vol = 0.22) => { let lp = 0, hp = 0; add(t, 0.18, vol, 0, (s) => { lp += 0.32 * (noise() - lp); hp += 0.05 * (lp - hp); return (lp - hp) * 1.8 * Math.exp(-s * 26); }); };
  // --- effects
  const whoosh = (t, dur = 0.55, vol = 0.2) => { let a = 0, b = 0; add(t, dur, vol, 0, (s) => { const e = Math.sin((Math.PI * s) / dur), c = 0.03 + 0.22 * e; a += c * (noise() - a); b += c * (a - b); return b * 3 * e * e; }); };
  const pop = (t, up = 1, vol = 0.2) => { let ph = 0; add(t, 0.12, vol, 0.1, (s) => { ph += (TAU * (up ? 430 + 3800 * s : 600 - 1700 * s)) / RATE; return Math.sin(ph) * Math.exp(-s * 28); }); };
  const thud = (t, vol = 0.8) => { let ph = 0, lp = 0; add(t, 0.55, vol, 0, (s) => { ph += (TAU * (50 + 120 * Math.exp(-s * 38))) / RATE; lp += 0.12 * (noise() - lp); return Math.sin(ph) * Math.exp(-s * 7.5) + lp * 1.5 * Math.exp(-s * 24); }); };
  const clank = (t, vol = 0.12, pan = 0) => add(t, 0.35, vol, pan, (s) => (Math.sin(TAU * 640 * s) + 0.7 * Math.sin(TAU * 1013 * s) + 0.5 * Math.sin(TAU * 1687 * s)) * Math.exp(-s * 15) + noise() * 0.4 * Math.exp(-s * 90));
  const bell = (t, vol = 0.16, pan = 0) => { for (const o of [0, 0.3]) for (let i = 0; i < 5; i++) add(t + o + i * 0.042, 0.32, vol * (1 - i * 0.07), pan, (s) => (Math.sin(TAU * 2350 * s) + 0.6 * Math.sin(TAU * 3730 * s) + 0.35 * Math.sin(TAU * 5480 * s)) * 0.5 * Math.exp(-s * 15)); };

  const T = BAR / 12; // twelve small steps to a bar: swinging threes

  // --- the problem: slow harmonium and a lonely ektara in E minor (bars 0–3)
  [[52, 59, 64], [48, 55, 64], [45, 57, 60], [47, 54, 63]].forEach((c, b) => { c.forEach((m, i) => reed(b * BAR, m, BAR * (b === 3 ? 0.78 : 0.97), 0.075, (i - 1) * 0.3)); bass(b * BAR, c[0] - 12, BEAT * 2.2, 0.34); });
  [[0, 71], [3, 67], [5, 69], [6, 71], [9, 64], [12, 72], [15, 71], [17, 67], [18, 64], [24, 69], [27, 72], [29, 71], [30, 69], [33, 64], [36, 66], [39, 71], [41, 69]].forEach(([p, m], i) => string(p * T, m, 0.36, i % 2 ? 0.2 : -0.2, 1.0, 1));
  for (let b = 0; b < 3; b++) for (const p of [0, 6]) { dhin(b * BAR + p * T, 0.3); na(b * BAR + (p + 3) * T, 0.12); }
  for (let i = 1; i < 4; i++) clank(BEAT * i + 0.12, 0.13, i % 2 ? 0.4 : -0.3); clank(0.05, 0.1);
  thud(BEAT * 5.05, 0.9); clank(BEAT * 5.08, 0.16);
  const c0 = BARS.chat * BAR; pop(c0 + BEAT * 0.5); pop(c0 + BEAT * 1.5, 0); pop(c0 + BEAT * 2.75); thud(c0 + BEAT * 5, 0.6); pop(c0 + BEAT * 6.3, 0, 0.12);

  // --- the turn: an eight-bar tune in G major; [step, midi, length]
  const tune = [
    [[0, 67, 2], [2, 69, 1], [3, 71, 2], [5, 69, 1], [6, 74, 3], [9, 71, 2], [11, 69, 1]], [[0, 67, 2], [2, 64, 1], [3, 67, 3], [6, 69, 3], [9, 71, 3]],
    [[0, 74, 2], [2, 76, 1], [3, 74, 2], [5, 71, 1], [6, 69, 3], [9, 67, 3]], [[0, 64, 2], [2, 67, 1], [3, 69, 3], [6, 67, 6]],
    [[0, 79, 3], [3, 76, 2], [5, 74, 1], [6, 76, 3], [9, 74, 3]], [[0, 71, 2], [2, 74, 1], [3, 76, 3], [6, 74, 6]],
    [[0, 71, 2], [2, 69, 1], [3, 67, 2], [5, 64, 1], [6, 62, 3], [9, 66, 3]], [[0, 67, 2], [2, 69, 1], [3, 71, 3], [6, 67, 6]],
  ];
  const G = [43, [55, 59, 62]], Cm = [36, [55, 60, 64]], E = [40, [55, 59, 64]], D = [38, [54, 57, 62]], prog = [G, Cm, G, E, Cm, G, D, G];
  bell((BARS.logo * BAR) - 0.5, 0.18, -0.5);
  for (let bar = BARS.logo; bar < BARS.end - 1; bar++) {
    const t0 = bar * BAR, i = bar === BARS.end - 2 ? 6 : (bar - BARS.logo) % 8, [r, ch] = prog[i], full = bar >= BARS.search;
    let prev; for (const [p, m, n] of tune[i]) { flute(t0 + p * T, m + 12, n * T * 0.96, 0.15, 0.25, prev ?? m + 12); string(t0 + p * T, m, 0.34, -0.15, 0.8, 0.6); reed(t0 + p * T, m, n * T * 0.94, 0.06, -0.3); prev = m + 12; }
    for (const p of [0, 3, 6, 9]) for (const [n, m] of ch.entries()) { reed(t0 + (p + 1) * T, m, T * 0.7, 0.032, (n - 1) * 0.4); reed(t0 + (p + 2) * T, m, T * 0.7, 0.04, (n - 1) * 0.4); }
    bass(t0, r, BEAT * 1.5, 0.42); bass(t0 + 6 * T, r + (r > 40 ? -5 : 7), BEAT * 1.3, 0.34);
    // dadra: dha dhin na, na tin na
    dhin(t0, 0.6); dhin(t0 + 2 * T, 0.32); na(t0 + 3 * T, 0.26); na(t0 + 5 * T, 0.13, 460); dhin(t0 + 6 * T, 0.48); na(t0 + 8 * T, 0.15, 460); na(t0 + 9 * T, 0.28); dhin(t0 + 11 * T, 0.26);
    for (const p of [0, 3, 6, 9]) manjira(t0 + p * T, p % 6 ? 0.05 : 0.03, p % 6 ? 6 : 26); if (full) for (const p of [3, 9]) clap(t0 + p * T, 0.2);
    if (i % 4 === 3) for (let q = 0; q < 6; q++) na(t0 + (9 + q / 2) * T, 0.12 + q * 0.025, 330 + q * 26);
  }
  // closing chord
  const z = (BARS.end - 1) * BAR; [43, 55, 59, 62, 67, 71].forEach((m, i) => { reed(z, m, 2.3, 0.06, (i - 2.5) * 0.2); string(z + i * 0.035, m + 12, 0.3, (i - 2.5) * 0.2, 2.2, 0.4); }); flute(z, 79, 1.9, 0.14, 0.2, 78); bass(z, 31, 2.2, 0.5); dhin(z, 0.7); clap(z, 0.26); manjira(z, 0.1, 2.5); bell(z + BEAT, 0.09, 0.4);

  // --- effects on the picture
  for (const b of [BARS.chat, BARS.logo, BARS.search, BARS.map, BARS.benefits, BARS.benefits + 1, BARS.home]) whoosh(b * BAR - 0.25);
  const s0 = BARS.search * BAR, m0 = BARS.map * BAR, b0 = BARS.benefits * BAR; [1.4, 2.2, 3].forEach((b) => clank(s0 + b * BEAT + 0.1, 0.07)); thud(s0 + BEAT * 4.1, 0.35); [5.1, 5.6, 6.1].forEach((b) => pop(s0 + b * BEAT, 1, 0.15));
  [1.9, 2.7, 3.5].forEach((b) => pop(m0 + b * BEAT)); pop(b0 + 0.45); pop(b0 + BAR + 0.5); bell(BARS.home * BAR + 0.5, 0.11, -0.4); pop((BARS.home + 1) * BAR, 1, 0.2);

  // courtyard echo, soft limiter, fades
  const d1 = Math.round(0.037 * RATE), d2 = Math.round(0.051 * RATE), wl = new Float32Array(N), wr = new Float32Array(N); let peak = 0;
  for (let i = 0; i < N; i++) { wl[i] = L[i] * 0.5 + (i >= d2 ? wr[i - d2] * 0.55 : 0); wr[i] = R[i] * 0.5 + (i >= d1 ? wl[i - d1] * 0.55 : 0); }
  for (let i = 0; i < N; i++) { const t = i / RATE, f = Math.min(1, t * 200) * Math.min(1, (DURATION - t) / 0.5); L[i] = Math.tanh((L[i] + 0.2 * wl[i]) * 1.15) * 0.86 * f; R[i] = Math.tanh((R[i] + 0.2 * wr[i]) * 1.15) * 0.86 * f; peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); }
  return { L, R, N, peak };
}
