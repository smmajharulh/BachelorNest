// Chiptune score for the pixel game: two pulse voices, triangle bass and noise drums, all original
// and synthesised here. Sound effects are timed from the picture.
import { AT, HITS, GET, DURATION, BEAT, BAR } from "./game.js";

export const RATE = 48000;

export function makeAudio() {
  const N = Math.ceil(DURATION * RATE), L = new Float32Array(N), R = new Float32Array(N), hz = (m) => 440 * 2 ** ((m - 69) / 12);
  let seed = 5; const noise = () => ((seed = (seed * 16807) % 2147483647) / 1073741823.5) - 1;
  const add = (t, dur, vol, pan, fn) => { const s = Math.round(t * RATE), n = Math.round(dur * RATE), a = vol * Math.cos(((pan + 1) * Math.PI) / 4), b = vol * Math.sin(((pan + 1) * Math.PI) / 4); for (let i = 0; i < n; i++) { const k = s + i, v = fn(i / RATE); if (k >= 0 && k < N) { L[k] += v * a; R[k] += v * b; } } };
  /** Pulse wave built from harmonics, so high notes stay clean. f may be a function of time. */
  const pulse = (t, f, dur, vol = 0.1, { duty = 0.25, pan = 0, dec = 3, vib = 0 } = {}) => {
    const fn = typeof f === "function" ? f : () => f, top = Math.max(fn(0), fn(dur * 0.5), fn(dur)), n = Math.min(18, Math.floor(11000 / top)), am = Array.from({ length: n }, (_, i) => Math.sin(Math.PI * (i + 1) * duty) / (i + 1)); let ph = 0;
    add(t, dur, vol, pan, (s) => { ph += (6.28318 * fn(s) * (1 + vib * Math.sin(s * 36) * Math.min(1, s * 5))) / RATE; let v = 0; for (let i = 0; i < n; i++) v += am[i] * Math.cos((i + 1) * ph); return v * Math.exp(-s * dec) * Math.min(1, s * 400) * Math.min(1, (dur - s) * 150); });
  };
  const note = (t, m, dur, vol, op) => pulse(t, hz(m), dur, vol, op);
  const tri = (t, m, dur, vol = 0.3) => { const f = hz(m); add(t, dur, vol, 0, (s) => { const p = (f * s) % 1; return (Math.abs(p * 4 - 2) - 1) * Math.min(1, s * 300) * Math.min(1, (dur - s) * 90); }); };
  const kick = (t, v = 0.5) => { let ph = 0; add(t, 0.16, v, 0, (s) => { ph += (6.28318 * (48 + 170 * Math.exp(-s * 45))) / RATE; return Math.sin(ph) * Math.exp(-s * 17); }); };
  const nz = (t, dur, v, dec, hold = 1, pan = 0) => { let c = 0, x = 0; add(t, dur, v, pan, (s) => { if (c++ % hold === 0) x = noise(); return x * Math.exp(-s * dec); }); };
  const snare = (t, v = 0.2) => nz(t, 0.16, v, 24, 4), hat = (t, v = 0.05) => nz(t, 0.05, v, 90, 1, 0.3);
  const arp = (t, ms, n, d, v, op) => { for (let i = 0; i < n; i++) note(t + i * d, ms[i % ms.length], d * 1.1, v, { dec: 6, duty: 0.125, ...op }); };
  const E = BEAT / 2, drums = (t0, bars, v = 1) => { for (let q = 0; q < bars * 8; q++) { const t = t0 + q * E, p = q % 8; if (p === 0 || p === 3 || p === 4) kick(t, 0.45 * v); if (p === 2 || p === 6) snare(t, 0.19 * v); hat(t, (p % 2 ? 0.05 : 0.03) * v); hat(t + E / 2, 0.02 * v); } };
  const walk = (t0, root) => [0, 0, 12, 0, 7, 0, 12, 7].forEach((o, i) => tri(t0 + i * E, root + o, E * 0.85, 0.3));
  const tune = (t0, list, v = 0.13, op) => list.forEach(([p, m, n]) => { note(t0 + p * E, m, n * E * 0.95, v, { duty: 0.25, dec: 1.6, vib: 0.004, pan: -0.12, ...op }); note(t0 + p * E + 0.17, m, n * E * 0.8, v * 0.22, { duty: 0.5, dec: 3, pan: 0.5 }); });

  // 1. title: a bright hook in C
  const c0 = AT.title; tune(c0, [[0, 76, 1], [1, 79, 1], [2, 84, 2], [4, 83, 1], [5, 79, 1], [6, 81, 2], [8, 77, 1], [9, 81, 1], [10, 79, 2], [12, 76, 1], [13, 74, 1], [14, 72, 1]]); [[48, [60, 64, 67, 72]], [41, [57, 60, 65, 69]]].forEach(([b, ch], i) => { walk(c0 + i * BAR, b); arp(c0 + i * BAR, ch, 16, BEAT / 4, 0.05, { pan: 0.35 }); }); drums(c0, 2, 0.8);
  const sel = AT.level - 0.75; [0, 0.07, 0.14].forEach((d, i) => note(sel + d, 84 + i * 5, 0.12, 0.1, { dec: 10 }));

  // 2. level one: A minor, on the run
  const A = AT.level, prog = [[45, [57, 60, 64, 69]], [41, [57, 60, 65, 69]], [43, [55, 59, 62, 67]], [40, [56, 59, 64, 68]]];
  prog.forEach(([b, ch], i) => { walk(A + i * BAR, b); arp(A + i * BAR, ch, 16, BEAT / 4, 0.045, { pan: 0.35 }); }); drums(A, 4);
  tune(A, [[0, 69, 1], [1, 72, 1], [2, 76, 1], [3, 74, 1], [4, 72, 2], [6, 71, 1], [7, 72, 1], [8, 69, 2], [10, 65, 1], [11, 69, 1], [12, 72, 2], [14, 74, 1], [15, 72, 1], [16, 71, 1], [17, 74, 1], [18, 79, 2], [20, 77, 1], [21, 76, 1], [22, 74, 2], [24, 76, 2], [26, 74, 1], [27, 72, 1], [28, 71, 2], [30, 68, 2]], 0.12);
  HITS.forEach((T, i) => { [0, 0.09].forEach((d) => note(A + T - 1.0 + d, 52 - i * 2, 0.08, 0.13, { duty: 0.5, dec: 5 })); pulse(A + T - 0.5, (s) => 900 - s * 900, 0.4, 0.05, { dec: 2 }); nz(A + T, 0.3, 0.32, 13, 9); pulse(A + T, (s) => 520 * Math.exp(-s * 7), 0.4, 0.17, { duty: 0.5, dec: 5 }); });

  // 3. game over: a slow fall, a lonely loop, then "yes"
  const G = AT.over; [[0, 72], [1.5, 67], [3, 64]].forEach(([p, m]) => note(G + 0.1 + p * E, m, 0.42, 0.14, { duty: 0.5, dec: 2 })); [69, 71, 69, 68, 70, 68].forEach((m, i) => note(G + 0.1 + (4.5 + i * 0.66) * E, m - 12, 0.2, 0.11, { duty: 0.5, dec: 2 })); note(G + 2.12, 55, 0.9, 0.12, { duty: 0.5, dec: 1.5, vib: 0.01 }); tri(G + 0.1, 36, 0.9, 0.24); tri(G + 1.2, 32, 0.8, 0.24); tri(G + 2.12, 31, 0.9, 0.24);
  note(G + 2.6, 79, 0.09, 0.12, { dec: 8 }); [0, 0.08, 0.16, 0.24].forEach((d, i) => note(G + 3.1 + d, [72, 76, 79, 84][i], 0.14, 0.12, { dec: 7 }));

  // 4. power-up
  const Q = AT.power, hit = Q + 0.85; tri(Q, 41, 0.8, 0.16); pulse(Q + 0.45, (s) => 330 + s * 900, 0.25, 0.1, { dec: 5 }); nz(hit, 0.1, 0.25, 30, 5);
  [60, 64, 67, 72, 62, 66, 69, 74, 64, 68, 71, 76, 67, 71, 74, 79].forEach((m, i) => note(hit + 0.04 + i * 0.05, m + 12, 0.09, 0.11, { dec: 6 })); [48, 55, 60, 64, 67, 72, 76].forEach((m) => note(Q + 1.75, m, 0.55, 0.06, { duty: 0.5, dec: 2.5 })); kick(Q + 1.75, 0.5); snare(Q + 1.75, 0.18);
  [[2.25, 43], [2.5, 47], [2.75, 50], [3, 43], [3.25, 47], [3.5, 50], [3.75, 55]].forEach(([d, b]) => { tri(Q + d, b, 0.2, 0.28); note(Q + d, b + 28, 0.2, 0.09, { dec: 4 }); hat(Q + d, 0.06); }); for (let i = 0; i < 8; i++) snare(Q + 3 + i * 0.125, 0.06 + i * 0.016);

  // 5. level two: the title tune comes back, faster and fuller
  const B = AT.collect; [[48, [60, 64, 67, 72]], [43, [59, 62, 67, 71]], [45, [60, 64, 69, 72]], [41, [57, 60, 65, 69]]].forEach(([b, ch], i) => { walk(B + i * BAR, b); arp(B + i * BAR, ch, 16, BEAT / 4, 0.055, { pan: 0.35 }); }); drums(B, 4, 1.05);
  tune(B, [[0, 76, 1], [1, 79, 1], [2, 84, 2], [4, 83, 1], [5, 84, 1], [6, 79, 2], [8, 74, 1], [9, 79, 1], [10, 83, 2], [12, 81, 1], [13, 83, 1], [14, 79, 2], [16, 76, 1], [17, 81, 1], [18, 84, 2], [20, 88, 1], [21, 86, 1], [22, 84, 2], [24, 81, 1], [25, 84, 1], [26, 86, 2], [28, 84, 1], [29, 81, 1], [30, 83, 2]], 0.13);
  for (let i = 0; i < 4; i++) { const t = B + i * 2 + GET; note(t, 83 + i, 0.08, 0.14, { duty: 0.5, dec: 4 }); note(t + 0.08, 88 + i, 0.4, 0.14, { duty: 0.5, dec: 6 }); }

  // 6. the door opens: a small held breath, then the fanfare
  const V = AT.win; [48, 52, 55, 60].forEach((m, i) => { tri(V + i * 0.5, m - 5, 0.45, 0.26); note(V + i * 0.5, m + 19, 0.4, 0.09, { dec: 3 }); hat(V + i * 0.5 + 0.25, 0.05); }); [0, 0.1, 0.2].forEach((d) => note(V + 0.65 + d, 64 + d * 40, 0.08, 0.1, { duty: 0.5, dec: 5 }));
  [[2, 79, 0.16], [2.17, 79, 0.16], [2.34, 79, 0.16], [2.5, 84, 0.45], [2.97, 81, 0.24], [3.22, 83, 0.24], [3.47, 84, 0.5]].forEach(([d, m, n]) => { note(V + d, m, n, 0.14, { dec: 1.5 }); note(V + d, m - 5, n, 0.08, { duty: 0.5, dec: 1.5, pan: 0.3 }); tri(V + d, m - 36, n, 0.28); }); [2, 2.5, 3.22, 3.47].forEach((d) => { kick(V + d, 0.5); snare(V + d, 0.16); }); [2.1, 2.55, 3].forEach((d) => nz(V + d, 0.4, 0.09, 9, 3, d - 2.5));

  // 7. end card: the hook once more, landing home
  const Z = AT.end; [[48, [60, 64, 67, 72]], [41, [57, 60, 65, 69]]].forEach(([b, ch], i) => { walk(Z + i * BAR, b); arp(Z + i * BAR, ch, 16, BEAT / 4, 0.05, { pan: 0.35 }); }); drums(Z, 2, 0.8);
  tune(Z, [[0, 76, 1], [1, 79, 1], [2, 84, 2], [4, 83, 1], [5, 79, 1], [6, 81, 2], [8, 77, 1], [9, 81, 1], [10, 84, 2], [12, 83, 1], [13, 79, 1], [14, 83, 2]]); note(Z + 2, 91, 0.12, 0.08, { dec: 8 });
  const f = Z + 4; [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => note(f + i * 0.045, m, 1.9, 0.075, { dec: 1.7, pan: (i - 3) * 0.15 })); tri(f, 36, 1.4, 0.32); kick(f, 0.55); snare(f, 0.18); [84, 88, 91, 96].forEach((m, i) => note(f + 1 + i * 0.09, m, 0.3, 0.05, { dec: 6 }));

  // a touch of echo, soft limiter, fades
  const d = Math.round(0.19 * RATE), x = Float32Array.from(L), y = Float32Array.from(R); let peak = 0;
  for (let i = 0; i < N; i++) { const t = i / RATE, fd = Math.min(1, t * 300) * Math.min(1, (DURATION - t) / 0.5); L[i] = Math.tanh((L[i] + (i >= d ? 0.1 * y[i - d] : 0)) * 1.3) * 0.84 * fd; R[i] = Math.tanh((R[i] + (i >= d ? 0.1 * x[i - d] : 0)) * 1.3) * 0.84 * fd; peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); }
  return { L, R, N, peak };
}
