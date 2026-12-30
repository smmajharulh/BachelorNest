// Eid music: an original, dancing tune on plucked rabab, santoor, flute and strings, with dhol, claps
// and bells. All synthesised here, nothing to license. Changes of mood follow the picture.
import { AT, DURATION, BEAT } from "./eid.js";

export const RATE = 48000;

export function makeAudio() {
  const N = Math.ceil(DURATION * RATE), L = new Float32Array(N), R = new Float32Array(N), TAU = Math.PI * 2, BAR = BEAT * 4, E = BEAT / 2, hz = (m) => 440 * 2 ** ((m - 69) / 12);
  let seed = 23; const noise = () => ((seed = (seed * 16807) % 2147483647) / 1073741823.5) - 1;
  const add = (t, dur, vol, pan, fn) => { const s = Math.round(t * RATE), n = Math.round(dur * RATE), a = vol * Math.cos(((pan + 1) * Math.PI) / 4), b = vol * Math.sin(((pan + 1) * Math.PI) / 4); for (let i = 0; i < n; i++) { const k = s + i, v = fn(i / RATE, i); if (k >= 0 && k < N) { L[k] += v * a; R[k] += v * b; } } };
  const env = (s, d, a, r) => Math.min(1, s / a) * Math.min(1, Math.max(0, d - s) / r);
  const pluck = (t, m, vol = 0.3, pan = 0, dur = 1, bright = 0.7) => { const p = Math.round(RATE / hz(m)), b = new Float32Array(p); let q = 0; for (let i = 0; i < p; i++) b[i] = q = q + bright * (noise() - q); add(t, dur, vol, pan, (s, i) => { const a = i % p, c = (a + 1) % p, v = b[a]; b[a] = b[a] * 0.515 + b[c] * 0.48; return v * Math.min(1, (dur - s) * 14); }); };
  const santoor = (t, m, vol = 0.1, pan = 0.3) => { const f = hz(m); add(t, 1.3, vol, pan, (s) => (Math.sin(TAU * f * s) + 0.55 * Math.sin(TAU * f * 2.003 * s) * Math.exp(-s * 3) + 0.4 * Math.sin(TAU * f * 3.01 * s) * Math.exp(-s * 6) + 0.2 * Math.sin(TAU * f * 5.03 * s) * Math.exp(-s * 12)) * Math.exp(-s * 4.2) * Math.min(1, s * 900)); };
  const flute = (t, m, dur, vol = 0.14, from = m, pan = -0.2) => { let ph = 0, lp = 0; const a = hz(from), b = hz(m); add(t, dur, vol, pan, (s) => { const f = (a + (b - a) * Math.min(1, s / 0.05)) * (1 + 0.006 * Math.sin(TAU * 5.6 * s) * Math.min(1, s * 3)); ph += (TAU * f) / RATE; lp += 0.25 * (noise() - lp); return (Math.sin(ph) + 0.25 * Math.sin(2 * ph) + 0.09 * Math.sin(3 * ph) + lp * 0.09) * env(s, dur, 0.035, 0.07); }); };
  const pad = (t, ms, dur, vol = 0.035, at = 0.25) => ms.forEach((m, i) => { const f = hz(m); add(t, dur, vol, (i - 1) * 0.45, (s) => { let v = 0; for (let h = 1; h < 7; h++) v += (Math.sin(TAU * f * h * s + h) + Math.sin(TAU * f * 1.005 * h * s)) / h ** 1.4; return v * env(s, dur, at, 0.35); }); });
  const bass = (t, m, dur, vol = 0.4) => { const f = hz(m); add(t, dur, vol, 0, (s) => (Math.sin(TAU * f * s) + 0.3 * Math.sin(TAU * 2 * f * s)) * Math.exp(-s * 2.4) * env(s, dur, 0.006, 0.04)); };
  const dhol = (t, v = 0.55) => { let ph = 0; add(t, 0.36, v, -0.1, (s) => { ph += (TAU * (66 + 90 * Math.exp(-s * 30))) / RATE; return Math.sin(ph) * Math.exp(-s * 10) + noise() * 0.22 * Math.exp(-s * 170); }); };
  const tak = (t, v = 0.22, f = 480) => add(t, 0.13, v, 0.25, (s) => (Math.sin(TAU * f * s) * 0.55 + Math.sin(TAU * f * 1.6 * s) * 0.45) * Math.exp(-s * 42) + noise() * 0.5 * Math.exp(-s * 105));
  const clap = (t, v = 0.24) => { for (const [d, p] of [[0, -0.4], [0.011, 0.4], [0.019, 0]]) { let lp = 0, hp = 0; add(t + d, 0.17, v * 0.6, p, (s) => { lp += 0.33 * (noise() - lp); hp += 0.05 * (lp - hp); return (lp - hp) * 1.9 * Math.exp(-s * 28); }); } };
  const jingle = (t, v = 0.05) => { let lp = 0; add(t, 0.12, v, 0.4, (s) => { const n = noise(); lp += 0.35 * (n - lp); return ((n - lp) * 0.8 + Math.sin(TAU * 6100 * s) * 0.4 + Math.sin(TAU * 7900 * s) * 0.3) * Math.exp(-s * 34); }); };
  const whoosh = (t, dur = 0.7, vol = 0.2) => { let a = 0, b = 0; add(t, dur, vol, 0, (s) => { const e = Math.sin((Math.PI * s) / dur), c = 0.03 + 0.2 * e; a += c * (noise() - a); b += c * (a - b); return b * 3 * e * e; }); };
  const pop = (t, v = 0.17) => { let ph = 0; add(t, 0.12, v, 0.1, (s) => { ph += (TAU * (430 + 3600 * s)) / RATE; return Math.sin(ph) * Math.exp(-s * 28); }); };
  const cracker = (t, pan, v = 0.13) => { let ph = 0; add(t - 0.35, 0.35, v * 0.35, pan, (s) => { ph += (TAU * (700 + 2600 * s)) / RATE; return Math.sin(ph) * Math.sin((s / 0.35) * Math.PI); }); let lp = 0; add(t, 0.9, v, pan, (s) => { lp += 0.2 * (noise() - lp); return lp * 2.4 * Math.exp(-s * 7) + (noise() > 0.93 ? noise() * 0.6 : 0) * Math.exp(-s * 4); }); };
  const sparkle = (t, up = 1, v = 0.07) => [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24].forEach((d, i) => santoor(t + i * 0.045, 74 + (up ? d : 24 - d), v, -0.5 + i * 0.1));

  // D major with a bright raised step now and then. Chords: root, notes.
  const D = [38, [54, 57, 62]], G = [43, [55, 59, 62]], A = [45, [57, 61, 64]], Bm = [35, [54, 59, 62]], Em = [40, [55, 59, 64]];
  const beat = (t0, v = 1, full = 1) => { [0, 3, 4, 6].forEach((p) => dhol(t0 + p * E, (p ? 0.4 : 0.6) * v)); [2, 5, 7].forEach((p) => tak(t0 + p * E, 0.22 * v)); [1.5, 3.5, 5.5, 6.5].forEach((p) => tak(t0 + p * E, 0.1 * v, 640)); if (full) [2, 6].forEach((p) => clap(t0 + p * E, 0.24 * v)); for (let p = 0; p < 8; p++) jingle(t0 + p * E, (p % 2 ? 0.06 : 0.035) * v); };
  const comp = (t0, [r, ch], v = 1) => { bass(t0, r, BEAT * 1.4, 0.44 * v); bass(t0 + 3 * E, r, E, 0.3 * v); bass(t0 + 4 * E, r + (r > 40 ? -5 : 7), BEAT * 1.6, 0.38 * v); [1, 3, 5, 7].forEach((p) => ch.forEach((m, n) => pluck(t0 + p * E + n * 0.009, m, 0.11 * v, 0.45, 0.4, 0.5))); };
  const sing = (t0, list, v = 1) => { let prev; list.forEach(([p, m, n]) => { pluck(t0 + p * E, m, 0.36 * v, -0.18, 1, 0.75); pluck(t0 + p * E + 0.01, m - 12, 0.18 * v, -0.3, 0.9, 0.5); flute(t0 + p * E, m + 12, n * E * 0.95, 0.11 * v, prev ?? m + 12); santoor(t0 + p * E, m + 12, 0.05 * v); prev = m + 12; }); };
  const T = [
    [[0, 69, 1], [1, 74, 1], [2, 78, 2], [4, 76, 1], [5, 74, 1], [6, 76, 2]], [[0, 78, 1], [1, 79, 1], [2, 81, 2], [4, 79, 1], [5, 78, 1], [6, 76, 2]], [[0, 74, 1], [1, 76, 1], [2, 78, 1], [3, 76, 1], [4, 74, 1], [5, 71, 1], [6, 69, 2]], [[0, 71, 1], [1, 73, 1], [2, 74, 2], [4, 76, 1], [5, 73, 1], [6, 74, 2]],
    [[0, 81, 2], [2, 83, 1], [3, 81, 1], [4, 79, 1], [5, 78, 1], [6, 79, 2]], [[0, 78, 2], [2, 79, 1], [3, 78, 1], [4, 76, 1], [5, 74, 1], [6, 76, 2]], [[0, 74, 1], [1, 78, 1], [2, 81, 2], [4, 79, 1], [5, 76, 1], [6, 73, 2]], [[0, 74, 1], [1, 76, 1], [2, 78, 1], [3, 76, 1], [4, 74, 4]],
  ], CH = [D, A, G, A, G, D, A, D];

  // 1. moonrise: shimmer and one flute, then the shout and the drums wake up
  pad(0, [50, 57, 62], 2.2, 0.05, 0.8); [62, 66, 69, 74, 69, 66, 69, 74, 78, 74].forEach((m, i) => santoor(0.15 + i * 0.16, m + 12, 0.07, i % 2 ? 0.5 : -0.5)); flute(0.3, 81, 0.55, 0.13); flute(0.9, 86, 0.75, 0.15, 81); sparkle(1.5);
  [2, 2.25, 2.5, 2.75].forEach((t, i) => { dhol(t, 0.35 + i * 0.07); clap(t, 0.1 + i * 0.04); }); sing(2, [[0, 74, 1], [1, 76, 1], [2, 78, 1], [3, 79, 1]], 0.9); bass(2, 38, 0.9);
  comp(3, D); beat(3); sing(3, [[0, 81, 2], [2, 78, 1], [3, 79, 1], [4, 81, 1], [5, 83, 1], [6, 81, 2]]); cracker(2.25, -0.5); cracker(2.85, 0.5); cracker(3.65, 0);

  // 2–5. the tune goes round; the knock at the door gets its own pause
  const bars = []; for (let t = AT.night; t < AT.door - 0.01; t += BAR) bars.push(t); bars.forEach((t, i) => { comp(t, CH[i]); beat(t, 1, i > 1); sing(t, T[i]); if (i % 4 === 3) for (let q = 0; q < 6; q++) tak(t + (6 + q / 3) * E, 0.1 + q * 0.025, 430 + q * 40); });
  [0.8, 2.1, 3.4].forEach((d) => pop(AT.night + d)); [1.6, 2.2].forEach((d) => sparkle(AT.room + d, 1, 0.035)); pop(AT.room + 2.7);
  const K = AT.door, knock = (t, v) => { let ph = 0; add(t, 0.16, v, -0.1, (s) => { ph += (TAU * (170 + 120 * Math.exp(-s * 60))) / RATE; return Math.sin(ph) * Math.exp(-s * 32) + noise() * 0.3 * Math.exp(-s * 150); }); }; [0.12, 0.3, 0.6, 0.78].forEach((d) => knock(K + d, 0.75)); let cr = 0; add(K + 1.02, 0.5, 0.05, 0.1, (s) => { cr += (TAU * (310 + 190 * s + 30 * Math.sin(s * 60))) / RATE; return (Math.sin(cr) + 0.5 * Math.sin(2 * cr)) * Math.sin((s / 0.5) * Math.PI); });
  pad(K + 1.4, [55, 59, 62, 66], 2.7, 0.045); flute(K + 1.6, 83, 0.45, 0.13); flute(K + 2.05, 81, 0.45, 0.13, 83); flute(K + 2.5, 78, 0.9, 0.14, 81); [55, 62, 66, 71, 74, 71, 66, 62, 57, 61, 64, 69].forEach((m, i) => pluck(K + 1.5 + i * E, m, 0.24, i % 2 ? 0.3 : -0.3, 1.2, 0.5)); sparkle(K + 1.35, 1, 0.05); pop(K + 1.6); pop(K + 3.4);
  bass(K + 1.5, 43, 1.4, 0.32); bass(K + 3, 45, 0.9, 0.32); for (let i = 0; i < 8; i++) { dhol(K + 3 + i * 0.125, 0.16 + i * 0.03); clap(K + 3 + i * 0.125, 0.05 + i * 0.015); } comp(K + 4, G); beat(K + 4); sing(K + 4, T[4]);
  for (let i = 0; i < 3; i++) { const t = AT.party + i * BAR; comp(t, CH[5 + i] ?? D, 1.05); beat(t, 1.12); sing(t, T[5 + i], 1.05); pad(t, (CH[5 + i] ?? D)[1], BAR, 0.026, 0.1); [1, 5].forEach((p) => clap(t + p * E, 0.1)); } sparkle(AT.party + 0.05, 1, 0.05);

  // 6. a softer verse as the windows light up
  const H = AT.house; [[0, G, [[0, 79, 2], [2, 78, 2], [4, 74, 4]]], [2, Em, [[0, 76, 2], [2, 79, 2], [4, 78, 4]]]].forEach(([d, c, m]) => { pad(H + d, c[1], BAR + 0.2, 0.05, 0.2); bass(H + d, c[0], 1.6, 0.36); m.forEach(([p, n, l]) => flute(H + d + p * E, n, l * E * 0.96, 0.14)); for (let i = 0; i < 8; i++) { pluck(H + d + i * E, c[1][i % 3] + 12, 0.2, i % 2 ? 0.35 : -0.35, 0.9, 0.5); jingle(H + d + i * E, 0.03); } dhol(H + d, 0.4); tak(H + d + 4 * E, 0.13); });
  for (let i = 0; i < 9; i++) santoor(H + 0.5 + i * 0.16, [74, 78, 81, 86, 83, 86, 90, 93, 98][i], 0.075, -0.6 + i * 0.15); bass(H + 4, 45, 0.9, 0.4); pad(H + 4, [57, 61, 64], 1, 0.045, 0.1); for (let i = 0; i < 8; i++) { dhol(H + 4 + i * 0.125, 0.18 + i * 0.045); clap(H + 4 + i * 0.125, 0.06 + i * 0.02); }

  // 7. Eid Mubarak: everyone together, then one long shining chord
  const Z = AT.end; for (let i = 0; i < 3; i++) { const j = [0, 1, 7][i], t = Z + i * BAR; comp(t, CH[j], 1.05); beat(t, 1.1); sing(t, T[j], 1.05); pad(t, CH[j][1], BAR, 0.03, 0.08); } sparkle(Z + 0.55, 1, 0.08); pop(Z + 2.2);
  for (let i = 0; i < 7; i++) cracker(Z + 0.85 + i * 0.75, i % 2 ? 0.5 : -0.5, 0.1); const f = Z + 6; [50, 57, 62, 66, 69, 74, 78, 81].forEach((m, i) => { pluck(f + i * 0.03, m, 0.3, (i - 3.5) * 0.14, 1.9, 0.7); santoor(f + i * 0.05, m + 12, 0.06, (i - 3.5) * 0.15); }); pad(f, [50, 57, 62, 66], 1.95, 0.06, 0.05); bass(f, 38, 1.8, 0.5); dhol(f, 0.7); clap(f, 0.3); flute(f, 86, 1.6, 0.13, 85); sparkle(f + 0.5, 1, 0.05);
  for (const k of ["night", "room", "door", "party", "house", "end"]) whoosh(AT[k] - 0.36);

  // courtyard echo, soft limiter, fades
  const d1 = Math.round(0.041 * RATE), d2 = Math.round(0.057 * RATE), a = new Float32Array(N), b = new Float32Array(N); let peak = 0; for (let i = 0; i < N; i++) { a[i] = L[i] * 0.5 + (i >= d2 ? b[i - d2] * 0.58 : 0); b[i] = R[i] * 0.5 + (i >= d1 ? a[i - d1] * 0.58 : 0); }
  for (let i = 0; i < N; i++) { const t = i / RATE, fd = Math.min(1, t * 100) * Math.min(1, (DURATION - t) / 0.6); L[i] = Math.tanh((L[i] + 0.22 * a[i]) * 1.1) * 0.86 * fd; R[i] = Math.tanh((R[i] + 0.22 * b[i]) * 1.1) * 0.86 * fd; peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); }
  return { L, R, N, peak };
}
