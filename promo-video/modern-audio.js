// Modern Eid music: 120 bpm house with a hand-drum swing and an original eastern-sounding hook.
// All synthesised here, nothing to license.
import { AT, DURATION, BEAT } from "./modern.js";

export const RATE = 48000;

export const makeAudio = () => compose(false);

/** `city` swaps in the chords and hook of the everyday promo (city.js), which shares this film's timing. */
export function compose(city) {
  const N = Math.ceil(DURATION * RATE), L = new Float32Array(N), R = new Float32Array(N), ML = new Float32Array(N), MR = new Float32Array(N), TAU = Math.PI * 2, S = BEAT / 4, hz = (m) => 440 * 2 ** ((m - 69) / 12);
  let seed = 77; const noise = () => ((seed = (seed * 16807) % 2147483647) / 1073741823.5) - 1;
  const put = (A, B) => (t, dur, vol, pan, fn) => { const s = Math.round(t * RATE), n = Math.round(dur * RATE), a = vol * Math.cos(((pan + 1) * Math.PI) / 4), b = vol * Math.sin(((pan + 1) * Math.PI) / 4); for (let i = 0; i < n; i++) { const k = s + i, v = fn(i / RATE); if (k >= 0 && k < N) { A[k] += v * a; B[k] += v * b; } } };
  const dry = put(L, R), mus = put(ML, MR), env = (s, d, a, r) => Math.min(1, s / a) * Math.min(1, Math.max(0, d - s) / r);
  const duck = new Float32Array(N).fill(1);
  const kick = (t, v = 0.8) => { let ph = 0; dry(t, 0.34, v, 0, (s) => { ph += (TAU * (47 + 130 * Math.exp(-s * 38))) / RATE; return Math.sin(ph) * Math.exp(-s * 8.5) * Math.min(1, (0.34 - s) * 30) + noise() * 0.12 * Math.exp(-s * 400); }); const a = Math.round(t * RATE); for (let i = 0; i < RATE * 0.3; i++) if (a + i < N && a + i >= 0) duck[a + i] = Math.min(duck[a + i], 0.32 + 0.68 * Math.min(1, i / (RATE * 0.24)) ** 1.5); };
  const clap = (t, v = 0.3) => { for (const [d, p] of [[0, -0.5], [0.01, 0.5], [0.021, 0]]) { let lp = 0, hp = 0; dry(t + d, 0.22, v * 0.6, p, (s) => { lp += 0.4 * (noise() - lp); hp += 0.08 * (lp - hp); return (lp - hp) * 1.9 * Math.exp(-s * 21); }); } };
  const hat = (t, v = 0.05, d = 60, p = 0.25) => { let lp = 0; dry(t, 0.2, v, p, (s) => { const n = noise(); lp += 0.45 * (n - lp); return (n - lp) * 1.5 * Math.exp(-s * d); }); };
  const conga = (t, f = 260, v = 0.16, p = -0.35) => { let ph = 0; dry(t, 0.2, v, p, (s) => { ph += (TAU * f * (1 + 0.35 * Math.exp(-s * 60))) / RATE; return Math.sin(ph) * Math.exp(-s * 21) + noise() * 0.12 * Math.exp(-s * 160); }); };
  const chord = (t, ms, dur, v = 0.05, cut = 0.16) => ms.forEach((m, i) => { const f = hz(m); let a = 0, b = 0, p1 = 0.2 * i, p2 = 0.5; mus(t, dur, v, (i - 1.5) * 0.4, (s) => { p1 = (p1 + f / RATE) % 1; p2 = (p2 + (f * 1.006) / RATE) % 1; const x = p1 + p2 - 1, c = cut * (0.35 + 0.65 * Math.exp(-s * 5)); a += c * (x - a); b += c * (a - b); return b * 2.6 * env(s, dur, 0.008, 0.08); }); });
  const bass = (t, m, dur, v = 0.42) => { const f = hz(m); let lp = 0, p = 0; mus(t, dur, v, 0, (s) => { p = (p + f / RATE) % 1; lp += 0.05 * (2 * p - 1 - lp); return (Math.sin(TAU * f * s) * 0.8 + lp * 0.8) * env(s, dur, 0.006, 0.03); }); };
  const lead = (t, m, dur, v = 0.12, p = 0.1) => { const f = hz(m); for (const [d, g, q] of [[0, 1, p], [BEAT * 0.75, 0.32, -0.6], [BEAT * 1.5, 0.14, 0.6]]) mus(t + d, 0.9, v * g, q, (s) => (Math.sin(TAU * f * s + 2.2 * Math.exp(-s * 9) * Math.sin(TAU * f * 2 * s)) + 0.35 * Math.sin(TAU * f * 2 * s) * Math.exp(-s * 6)) * Math.exp(-s * (dur > 0.4 ? 3.2 : 5.5)) * Math.min(1, s * 400) * Math.min(1, (0.9 - s) * 20)); };
  const riser = (t, dur, v = 0.13) => { let a = 0, b = 0; dry(t, dur, v, 0, (s) => { const c = 0.03 + 0.5 * (s / dur) ** 2; a += c * (noise() - a); b += 0.02 * (a - b); return (a - b) * 1.8 * (s / dur) ** 2 * Math.min(1, (dur - s) * 40); }); };
  const swish = (t) => { let a = 0; dry(t, 0.5, 0.13, 0, (s) => { const e = Math.sin((Math.PI * s) / 0.5); a += (0.05 + 0.3 * e) * (noise() - a); return a * e * e * 1.7; }); };
  const boom = (t, v = 0.5) => { let ph = 0; dry(t, 1.1, v, 0, (s) => { ph += (TAU * (38 + 70 * Math.exp(-s * 12))) / RATE; return Math.sin(ph) * Math.exp(-s * 4); }); let lp = 0; dry(t, 1.4, v * 0.3, 0, (s) => { lp += 0.35 * (noise() - lp); return lp * Math.exp(-s * 3.4); }); };
  const blip = (t, f = 620, v = 0.15) => { let ph = 0; dry(t, 0.14, v, 0.2, (s) => { ph += (TAU * (f + f * 5 * s)) / RATE; return Math.sin(ph) * Math.exp(-s * 24); }); };
  const ding = (t, m, v = 0.09) => { const f = hz(m); dry(t, 1.1, v, 0.3, (s) => (Math.sin(TAU * f * s) + 0.4 * Math.sin(TAU * f * 2.76 * s) * Math.exp(-s * 8)) * Math.exp(-s * 5) * Math.min(1, s * 500) * Math.min(1, (1.1 - s) * 9)); };

  // F major feel, lifted: four chords of one bar each
  const CH = city ? [[38, [57, 60, 65, 69]], [34, [58, 62, 65, 69]], [41, [57, 60, 65, 72]], [36, [55, 60, 64, 67]]] : [[41, [57, 60, 64, 69]], [36, [55, 60, 64, 67]], [38, [57, 60, 65, 69]], [34, [58, 62, 65, 69]]];
  const HOOK = city ? [[[0, 81], [2, 81], [5, 77], [7, 79], [10, 81, 1], [14, 84]], [[0, 82], [2, 81], [5, 77], [7, 74], [10, 77, 1], [14, 79]], [[0, 81], [2, 84], [5, 81], [7, 79], [10, 77, 1], [14, 72]], [[0, 76], [2, 79], [5, 84], [7, 83], [10, 79, 1], [14, 76]]] : [[[0, 72], [3, 77], [6, 76], [8, 77], [10, 79], [12, 81, 1]], [[0, 79], [3, 76], [6, 72], [8, 74], [10, 76], [12, 79, 1]], [[0, 77], [3, 81], [6, 79], [8, 77], [10, 76], [12, 77, 1]], [[0, 74], [2, 77], [4, 81], [6, 79], [8, 77], [10, 76], [12, 72, 1]]];
  const drums = (t, full = 1) => { for (let i = 0; i < 4; i++) { kick(t + i * BEAT); hat(t + (i + 0.5) * BEAT, 0.13, 26); if (i % 2 && full) clap(t + i * BEAT); } if (full) { for (let i = 0; i < 16; i++) hat(t + i * S + (i % 2) * 0.012, i % 4 ? 0.035 : 0.05, 90, -0.3); [[3, 330], [6, 260], [7, 330], [11, 330], [13, 260], [14, 210], [15, 330]].forEach(([p, f]) => conga(t + p * S, f)); } };
  const bar = (t, i, { hook = 1, full = 1, bs = 1 } = {}) => { const [r, c] = CH[i % 4]; [0, 3, 6, 10, 13].forEach((p) => chord(t + p * S, c, S * 1.8, 0.075)); if (bs) [[2, 0], [3, 0], [6, 12], [8, 0], [10, 0], [11, 12], [14, 7]].forEach(([p, d]) => bass(t + p * S, r + d, S * 1.5, d ? 0.25 : 0.4)); if (hook) HOOK[i % 4].forEach(([p, m, l]) => { lead(t + p * S, m, l ? 0.6 : 0.2); lead(t + p * S, m + 12, 0.2, 0.035, -0.3); }); drums(t, full); };

  // 1. moon: held chord, soft pulse, lift
  chord(0, [53, 57, 60, 64], 2.1, 0.09, 0.05); chord(2, [55, 60, 64, 67], 2, 0.09, 0.09); boom(0.05, 0.42); (city ? [[0.25, 77], [0.75, 77], [1.25, 81], [1.75, 84], [2.25, 79], [2.75, 79], [3.25, 76], [3.5, 79], [3.75, 84]] : [[0.5, 72], [1, 77], [1.5, 79], [2.0, 81], [2.5, 84], [3, 81], [3.25, 79], [3.5, 77], [3.75, 79]]).forEach(([t, m]) => lead(t, m, 0.6, 0.13)); boom(1.9, 0.35); [2, 2.5, 3, 3.5].forEach((t) => kick(t, 0.5)); riser(2.4, 1.5);
  // 2. chat: groove without the hook, message sounds, a hush before the answer
  bar(4, 0, { hook: 0, full: 0 }); bar(6, 1, { hook: 0 }); [4.5, 5.5, 6.5].forEach((t, i) => { blip(t, 560 + i * 60); ding(t + 0.03, 84 + i * 2, 0.06); }); chord(8, [58, 62, 65, 69], 1.0, 0.07, 0.08); [7.1, 7.3, 7.5, 7.7].forEach((t) => blip(t, 900, 0.045)); boom(8, 0.45); [84, 88, 91].forEach((m, i) => ding(8 + i * 0.07, m, 0.09)); for (let i = 0; i < 12; i++) { const t = 8.5 + (i * 1.5) / 12; clap(t, 0.06 + i * 0.017); kick(t, 0.2 + i * 0.025); } riser(8.2, 1.75, 0.18);
  // 3–5. drop, grid, app
  boom(10, 0.5); for (let t = 10, i = 0; t < 20; t += 2, i++) bar(t, i); [0.9, 1.5, 2.05, 2.7, 3.4].forEach((d, i) => ding(AT.bento + d, [77, 81, 84, 86, 89][i], 0.07));
  bar(20, 1, { hook: 0 }); bar(22, 2, { hook: 0 }); [20.4, 21.5, 21.9].forEach((t) => blip(t, 700, 0.1)); lead(22, 77, 0.6); lead(22.75, 81, 0.6); lead(23.25, 84, 0.6); blip(23.7, 480, 0.2); [77, 81, 84, 89, 93].forEach((m, i) => ding(24.1 + i * 0.06, m, 0.09)); boom(24.05, 0.3); bar(24, 3); 
  // 6. three hits, then the finale
  for (let i = 0; i < 3; i++) { boom(26 + i * 2, 0.4); bar(26 + i * 2, [0, 2, 3][i], { full: i > 0 }); ding(26.35 + i * 2, [84, 86, 89][i], 0.09); } riser(30.6, 1.35, 0.2); for (let i = 0; i < 8; i++) clap(31 + i * 0.125, 0.06 + i * 0.025);
  boom(32, 0.55); for (let i = 0; i < 3; i++) bar(32 + i * 2, [0, 2, 3][i]); [81, 84, 88, 93].forEach((m, i) => ding(34 + i * 0.07, m, 0.08)); blip(35.2, 620, 0.14);
  kick(38, 0.8); clap(38, 0.35); chord(38, [53, 57, 60, 64, 69], 1, 0.11, 0.12); bass(38, 41, 0.8, 0.4); [77, 81, 84, 89].forEach((m, i) => lead(38 + i * 0.05, m, 0.6, 0.09));
  for (const k of ["chat", "mine", "bento", "app", "trio", "end"]) swish(AT[k] - 0.2); swish(27.85); swish(29.85);

  // duck the music under the kick, add a short room, limit, fade
  const d1 = Math.round(0.031 * RATE), d2 = Math.round(0.043 * RATE), a = new Float32Array(N), b = new Float32Array(N); let peak = 0;
  for (let i = 0; i < N; i++) { ML[i] *= duck[i]; MR[i] *= duck[i]; a[i] = ML[i] * 0.5 + (i >= d2 ? b[i - d2] * 0.6 : 0); b[i] = MR[i] * 0.5 + (i >= d1 ? a[i - d1] * 0.6 : 0); const t = i / RATE, f = Math.min(1, t * 100) * Math.min(1, (DURATION - t) / 0.35); L[i] = Math.tanh(L[i] + ML[i] + 0.25 * a[i]) * 0.86 * f; R[i] = Math.tanh(R[i] + MR[i] + 0.25 * b[i]) * 0.86 * f; peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); }
  return { L, R, N, peak };
}
