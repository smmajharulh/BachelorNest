// Quiet, confident bed for the ad: felt piano, soft pulse, light percussion. Synthesised here, nothing to license.
import { AT, DURATION } from "./ad.js";
export const RATE = 48000;

export function makeAudio() {
  const N = Math.ceil(DURATION * RATE), L = new Float32Array(N), R = new Float32Array(N), TAU = Math.PI * 2, B = 0.6, hz = (m) => 440 * 2 ** ((m - 69) / 12);
  let seed = 91; const noise = () => ((seed = (seed * 16807) % 2147483647) / 1073741823.5) - 1;
  const add = (t, dur, vol, pan, fn) => { const s = Math.round(t * RATE), n = Math.round(dur * RATE), a = vol * Math.cos(((pan + 1) * Math.PI) / 4), b = vol * Math.sin(((pan + 1) * Math.PI) / 4); for (let i = 0; i < n; i++) { const k = s + i, v = fn(i / RATE); if (k >= 0 && k < N) { L[k] += v * a; R[k] += v * b; } } };
  const piano = (t, m, v = 0.16, p = 0, d = 2.4) => { const f = hz(m); add(t, d, v, p, (s) => { let x = 0; for (let h = 1; h < 6; h++) x += Math.sin(TAU * f * h * Math.sqrt(1 + 0.0004 * h * h) * s) * Math.exp(-s * (1.5 + h * 1.3)) / h ** 1.7; return x * Math.min(1, s * 220) * Math.min(1, (d - s) * 6); }); };
  const pad = (t, ms, d, v = 0.03) => ms.forEach((m, i) => { const f = hz(m); add(t, d, v, (i - 1) * 0.5, (s) => (Math.sin(TAU * f * s) + 0.5 * Math.sin(TAU * f * 1.004 * s + 1) + 0.25 * Math.sin(TAU * 2 * f * s)) * Math.min(1, s / 0.5) * Math.min(1, (d - s) / 0.6)); });
  const bass = (t, m, d = 1, v = 0.26) => { const f = hz(m); add(t, d, v, 0, (s) => (Math.sin(TAU * f * s) + 0.25 * Math.sin(TAU * 2 * f * s)) * Math.exp(-s * 1.8) * Math.min(1, s * 120) * Math.min(1, (d - s) * 14)); };
  const kick = (t, v = 0.4) => { let ph = 0; add(t, 0.26, v, 0, (s) => { ph += (TAU * (48 + 70 * Math.exp(-s * 40))) / RATE; return Math.sin(ph) * Math.exp(-s * 13); }); };
  const shaker = (t, v = 0.022) => { let lp = 0; add(t, 0.09, v, 0.3, (s) => { const n = noise(); lp += 0.4 * (n - lp); return (n - lp) * 1.6 * Math.exp(-s * 45) * Math.min(1, s * 300); }); };
  const snap = (t, v = 0.13) => { let lp = 0, hp = 0; add(t, 0.14, v, -0.15, (s) => { lp += 0.4 * (noise() - lp); hp += 0.1 * (lp - hp); return (lp - hp) * 1.9 * Math.exp(-s * 34); }); };
  const click = (t, v = 0.12) => add(t, 0.06, v, 0, (s) => Math.sin(TAU * 1700 * s) * Math.exp(-s * 110) + noise() * 0.25 * Math.exp(-s * 300));
  const air = (t) => { let a = 0; add(t, 0.7, 0.07, 0, (s) => { const e = Math.sin((Math.PI * s) / 0.7); a += (0.04 + 0.16 * e) * (noise() - a); return a * e * e * 2; }); };
  // D major, 100 bpm, one chord every four beats
  const CH = [[38, [57, 62, 66]], [35, [59, 62, 66]], [43, [59, 62, 67]], [45, [57, 61, 64]], [38, [57, 62, 66]], [43, [59, 62, 67]], [45, [57, 61, 64]]], TOP = [[74, 78, 81, 78], [74, 78, 83, 78], [74, 79, 83, 81], [73, 76, 81, 76], [74, 78, 81, 86], [83, 81, 79, 78], [76, 78, 81, 81]];
  CH.forEach(([r, c], i) => { const t = i * 4 * B; pad(t, c, 4 * B + 0.4); bass(t, r, 1.3); bass(t + 2.5 * B, r, 0.8, 0.17); c.forEach((m, k) => piano(t + k * 0.012, m, 0.12, (k - 1) * 0.3)); [1, 2, 3].forEach((q) => c.slice(1).forEach((m) => piano(t + q * B, m, 0.05, 0.2, 1.2))); TOP[i].forEach((m, k) => piano(t + k * B + (k % 2 ? B / 2 : 0), m, 0.13, 0.15, 2)); if (i) { [0, 2].forEach((q) => kick(t + q * B)); [1, 3].forEach((q) => snap(t + q * B)); for (let q = 0; q < 8; q++) shaker(t + (q * B) / 2, q % 2 ? 0.026 : 0.014); } });
  const Z = 7 * 4 * B; [38, 50, 57, 62, 66, 74].forEach((m, i) => piano(Z + i * 0.02, m, 0.16, (i - 2.5) * 0.15, 1.2)); pad(Z, [57, 62, 66], 1.2); 
  [AT.search, AT.list, AT.detail, AT.end].forEach((t) => air(t - 0.4)); click(AT.search + 0.95); click(AT.search + 1.7); click(AT.search + 2.62, 0.16); click(AT.detail + 2.5, 0.16);
  const d = Math.round(0.047 * RATE), a = new Float32Array(N); let peak = 0; for (let i = 0; i < N; i++) { a[i] = (L[i] + R[i]) * 0.25 + (i >= d ? a[i - d] * 0.55 : 0); const t = i / RATE, f = Math.min(1, t * 60) * Math.min(1, (DURATION - t) / 0.8); L[i] = Math.tanh((L[i] + 0.2 * a[i]) * 1.5) * 0.86 * f; R[i] = Math.tanh((R[i] + 0.2 * (i >= 700 ? a[i - 700] : 0)) * 1.5) * 0.86 * f; peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); }
  return { L, R, N, peak };
}
