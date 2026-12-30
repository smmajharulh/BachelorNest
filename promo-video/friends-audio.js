// Original score and sound for the two-friends film, synthesised in code (no samples).
// Rain and minor-key piano while things look hopeless; the flute answers Ma's call; D major once BachelorNest appears.
import { AT, DURATION, voices } from "./friends.js";
export const RATE = 48000;

export function makeAudio() {
  const N = Math.ceil(DURATION * RATE), L = new Float32Array(N), R = new Float32Array(N), S = new Float32Array(N); // S feeds the reverb
  let seed = 11; const noise = () => ((seed = (seed * 16807) % 2147483647) / 1073741823.5) - 1;
  const hz = (m) => 440 * 2 ** ((m - 69) / 12), TAU = Math.PI * 2;
  const add = (t, dur, vol, pan, wet, fn) => {
    const s = Math.round(t * RATE), n = Math.round(dur * RATE), l = vol * Math.cos(((pan + 1) * Math.PI) / 4), r = vol * Math.sin(((pan + 1) * Math.PI) / 4);
    for (let i = 0; i < n; i++) { const k = s + i, v = fn(i / RATE, i); if (k >= 0 && k < N) { L[k] += v * l; R[k] += v * r; S[k] += v * vol * wet; } }
  };
  // soft felt piano
  const piano = (t, m, vol = 0.2, dur = 3, pan = (m - 64) / 40) => { const f = hz(m); add(t, dur, vol, Math.max(-0.6, Math.min(0.6, pan)), 0.35, (s) => { const a = Math.min(1, s * 160) * Math.min(1, (dur - s) * 8); return a * (Math.sin(TAU * f * s) * Math.exp(-s * 1.3) + 0.42 * Math.sin(TAU * f * 2.001 * s) * Math.exp(-s * 2.2) + 0.16 * Math.sin(TAU * f * 3.004 * s) * Math.exp(-s * 3.6) + 0.06 * Math.sin(TAU * f * 4.01 * s) * Math.exp(-s * 5)); }); };
  // slow string ensemble
  const strings = (t, dur, notes, vol = 0.05) => notes.forEach((m, i) => [-0.06, 0.07].forEach((det, j) => { const f = hz(m + det); add(t - 0.3, dur + 0.9, vol, (j ? 0.5 : -0.5) * (1 - i * 0.2), 0.5, (s) => { const e = Math.min(1, s / 0.9) * Math.min(1, (dur + 0.9 - s) / 0.9), p = TAU * f * s + 0.12 * Math.sin(TAU * 4.8 * s + i); return e * e * (Math.sin(p) + 0.45 * Math.sin(2 * p) + 0.24 * Math.sin(3 * p) + 0.1 * Math.sin(4 * p)); }); }));
  // bansuri-like flute: one breath per phrase, sliding between notes. notes = [[start, midi]...]
  const flute = (t, dur, notes, vol = 0.16) => {
    let ph = 0, m = notes[0][1], bp = 0, lp = 0;
    add(t, dur, vol, 0.12, 0.6, (s) => {
      let target = notes[0][1], from = 0; for (const [a, n] of notes) if (s >= a) { target = n; from = a; }
      m += (target - m) * 0.00045; const age = s - from, vib = 0.22 * Math.min(1, Math.max(0, age - 0.25) / 0.5) * Math.sin(TAU * 5.1 * s);
      ph += (TAU * hz(m + vib)) / RATE; const e = Math.min(1, s / 0.12) * Math.min(1, (dur - s) / 0.35) * (0.82 + 0.18 * Math.min(1, age / 0.3)), n = noise(); lp += 0.18 * (n - lp); bp += 0.02 * (lp - bp);
      return e * (Math.sin(ph) + 0.3 * Math.sin(2 * ph) + 0.09 * Math.sin(3 * ph) + (lp - bp) * 0.16);
    });
  };
  const bass = (t, m, dur, vol = 0.2) => { const f = hz(m); add(t, dur, vol, 0, 0.1, (s) => (Math.sin(TAU * f * s) + 0.25 * Math.sin(TAU * 2 * f * s)) * Math.min(1, s * 30) * Math.exp(-s * 0.9) * Math.min(1, (dur - s) * 8)); };
  const drum = (t, vol = 0.3) => { let p = 0; add(t, 0.5, vol, 0, 0.2, (s) => { p += (TAU * (55 + 60 * Math.exp(-s * 30))) / RATE; return Math.sin(p) * Math.exp(-s * 8); }); };
  const tik = (t, vol = 0.08, f = 460) => add(t, 0.13, vol, 0.25, 0.3, (s) => (Math.sin(TAU * f * s) * 0.6 + noise() * 0.3) * Math.exp(-s * 45));
  const pluck = (t, m, vol = 0.16, pan = -0.2) => { const p = Math.round(RATE / hz(m)), b = new Float32Array(p); let v0 = 0; for (let i = 0; i < p; i++) b[i] = v0 += 0.5 * (noise() - v0); add(t, 1, vol, pan, 0.3, (s, i) => { const a = i % p, v = b[a]; b[a] = v * 0.52 + b[(a + 1) % p] * 0.476; return v * Math.min(1, (1 - s) * 10); }); };

  // ---------- rain: starts with the film, muffled indoors-in-memory, gone after the good news
  const rainAt = (t) => { const k = (a, b) => Math.min(1, Math.max(0, (t - a) / (b - a))); let v = 1; if (t > AT.doors) v = 1 - 0.75 * k(AT.doors, AT.doors + 0.3) + 0.75 * k(AT.crime, AT.crime + 0.5); v *= 1 - 0.45 * k(AT.site, AT.site + 1); return v * (1 - k(AT.joy + 0.8, AT.joy + 3.6)); };
  let a = 0, b = 0, c = 0, d = 0;
  for (let i = 0; i < Math.min(N, (AT.joy + 4) * RATE); i++) { const v = 0.105 * rainAt(i / RATE) * Math.min(1, i / RATE), n1 = noise(), n2 = noise(); a += 0.25 * (n1 - a); b += 0.02 * (a - b); c += 0.25 * (n2 - c); d += 0.02 * (c - d); L[i] += (a - b) * v; R[i] += (c - d) * v; }
  for (let i = 0; i < 330; i++) { const t = (i / 330) * (AT.joy + 2.5) + Math.abs(noise()) * 0.2, f = 1400 + Math.abs(noise()) * 2200; add(t, 0.05, 0.02 * rainAt(t), noise(), 0.3, (s) => Math.sin(TAU * f * (1 + s * 3) * s) * Math.exp(-s * 110)); }

  // ---------- music helper: broken chords across a span, one chord per slot
  const CH = { Dm: [50, 57, 62, 65, 69], Bb: [46, 53, 58, 62, 65], F: [41, 53, 57, 60, 65], C: [48, 55, 60, 64, 67], Gm: [43, 55, 58, 62, 67], A: [45, 52, 57, 61, 64], D: [50, 57, 62, 66, 69], G: [43, 55, 59, 62, 67], Bm: [47, 54, 59, 62, 66], Aj: [45, 52, 57, 61, 64], Em: [52, 55, 59, 64, 67] };
  const span = (from, to, chords, { pv = 0.15, sv = 0.028, steps = 6, order = [0, 1, 2, 3, 4, 2, 3, 1] } = {}) => { const w = (to - from) / chords.length; chords.forEach((n, i) => { const t = from + i * w, q = CH[n]; if (sv) strings(t, w, [q[1], q[2], q[3]], sv); for (let k = 0; k < steps; k++) piano(t + (k * w) / steps, q[order[k % order.length]], pv * (k ? 0.7 : 1), Math.min(3.2, w + 1)); }); };

  // rainy stall
  span(0.3, AT.ask, ["Dm", "Bb", "F", "C"], { sv: 0.02 }); span(AT.ask, AT.doors, ["Gm"], { sv: 0.03 });
  flute(2.6, 2.8, [[0, 69], [0.7, 72], [1.3, 70], [1.9, 69]], 0.07); flute(6.4, 3, [[0, 74], [0.6, 72], [1.2, 69], [1.9, 65]], 0.07);
  // doors: low tension, knocks, slams
  strings(AT.doors, 2.6, [38, 50, 53], 0.05); strings(AT.doors + 2.75, 2.5, [38, 50, 56], 0.05); strings(AT.doors + 5.35, 3.3, [38, 50, 53, 57], 0.045);
  for (const q of [0, 2.75]) {
    for (let i = 0; i < 3; i++) add(AT.doors + q + i * 0.14, 0.12, 0.5, 0.2, 0.4, (s) => (Math.sin(TAU * 190 * s) + noise() * 0.4) * Math.exp(-s * 60));
    let p = 0, f = 0; add(AT.doors + q + 2.4, 0.8, 0.8, 0.1, 0.5, (s) => { p += (TAU * (52 + 110 * Math.exp(-s * 38))) / RATE; f += 0.14 * (noise() - f); return Math.sin(p) * Math.exp(-s * 7) + f * 1.8 * Math.exp(-s * 24); });
    let z = 0; add(AT.doors + q + 0.45, 0.35, 0.05, 0.2, 0.3, (s) => { z += (TAU * (330 + 160 * Math.sin(s * 22))) / RATE; return Math.sign(Math.sin(z)) * 0.3 * Math.sin((Math.PI * s) / 0.35); });
  }
  [74, 72, 69, 65].forEach((m, i) => piano(AT.doors + 5.8 + i * 0.7, m, 0.13));
  // "is it a crime?" — nearly silent, then the strings swell
  piano(AT.crime + 0.3, 62, 0.16, 4); piano(AT.crime + 1.7, 65, 0.13, 4); piano(AT.crime + 2.7, 69, 0.13, 4); strings(AT.crime + 2.4, 2.8, [50, 57, 62, 65], 0.05); flute(AT.crime + 2.9, 2.2, [[0, 77], [0.6, 76], [1.1, 74]], 0.1);
  // phone rings
  for (let i = 0; i < 2; i++) { let z = 0; add(AT.ring + i * 1.2, 0.75, 0.13, 0, 0.1, (s) => { z += (TAU * 128) / RATE; return (Math.sin(z) + 0.5 * Math.sin(3 * z)) * (0.6 + 0.4 * Math.sin(TAU * 24 * s)); }); [81, 78, 81, 85].forEach((m, k) => piano(AT.ring + i * 1.2 + k * 0.15, m, 0.07, 0.8)); }
  // Ma's theme: a lullaby he has to lie over; it returns, whole, in the morning
  const lullaby = (t, u, vol, sh = 0) => [[0, 69], [1, 74], [2, 76], [3, 78], [5, 76], [6, 74], [8, 71], [9, 74], [10, 76], [11, 74]].forEach(([k, m]) => piano(t + k * u, m + sh, vol, 2.4, 0.1));
  [[0, 69], [1, 74], [2, 76], [3, 77], [5, 76], [6, 74], [8, 70], [10, 69]].forEach(([k, m]) => piano(AT.lie + 0.2 + k * 0.6, m, 0.15, 2.6, 0.1));
  strings(AT.lie + 0.2, 3.4, [50, 57, 65], 0.022); strings(AT.lie + 3.7, 3.3, [46, 58, 62, 65], 0.045);
  // a hand on the shoulder: warmth, still unresolved
  span(AT.shoulder, AT.site, ["Bb", "F", "C", "Aj"], { sv: 0.034 }); flute(AT.shoulder + 0.9, 4.4, [[0, 65], [0.8, 67], [1.5, 69], [2.6, 72], [3.4, 69]], 0.1);
  // BachelorNest: D major, a pulse appears
  const sB = AT.site, slot = (AT.hope - sB) / 4; span(sB, AT.hope, ["D", "G", "Bm", "Aj"], { sv: 0.032, steps: 8, pv: 0.13 });
  [38, 43, 35, 45].forEach((m, i) => { bass(sB + i * slot, m, slot, 0.24); for (let k = 0; k < 4; k++) { const u = sB + (i + k / 4) * slot; tik(u + slot / 8, 0.05); if (i > 1) drum(u, k % 2 ? 0.1 : 0.2); } });
  flute(sB + 0.4, 4.6, [[0, 74], [0.7, 76], [1.4, 78], [2.8, 81], [3.6, 78]], 0.1); flute(sB + 6, 4.6, [[0, 78], [0.7, 76], [1.4, 74], [2.6, 76]], 0.09);
  for (const q of [1.95, 4.65, 5.25, 5.85, 6.6, 10.4]) add(sB + q, 0.05, 0.16, 0.3, 0.2, (s) => Math.sin(TAU * 1500 * s) * Math.exp(-s * 130));
  // will he say yes? heartbeat under held strings
  strings(AT.hope, 3.4, [47, 54, 59, 62], 0.034); piano(AT.hope + 0.2, 66, 0.12); piano(AT.hope + 1.2, 71, 0.12); piano(AT.hope + 2.2, 74, 0.12);
  strings(AT.chat, 4.9, [45, 52, 57, 62], 0.034); for (let t = AT.chat + 0.4; t < AT.chat + 4.7; t += 0.95) { drum(t, 0.34); drum(t + 0.2, 0.22); }
  add(AT.chat + 0.5, 0.12, 0.14, 0.2, 0.3, (s) => Math.sin(TAU * (500 + 3600 * s) * s) * Math.exp(-s * 26));
  // yes.
  const yes = AT.chat + 5; [74, 78, 81, 86].forEach((m, i) => piano(yes + i * 0.07, m, 0.17, 3)); strings(yes, AT.joy + 2 - yes, [50, 57, 62, 66, 69], 0.05); bass(yes, 38, 3, 0.3);
  strings(AT.joy + 2, 2, [43, 55, 59, 62, 67], 0.05); bass(AT.joy + 2, 43, 2, 0.26); flute(AT.joy + 0.4, 3.6, [[0, 78], [0.6, 81], [1.3, 83], [2.2, 86], [3, 83]], 0.14);
  // tea and laughter
  span(AT.tea, AT.morning - 0.3, ["D", "G"], { sv: 0.03, steps: 8 }); for (let k = 0; k < 8; k++) { const u = AT.tea + k * 0.59; [62, 66, 69].forEach((m) => pluck(u + 0.29, m, 0.07)); drum(u, k % 2 ? 0.12 : 0.24); tik(u + 0.29, 0.07); } bass(AT.tea, 38, 2.3, 0.24); bass(AT.tea + 2.35, 43, 2.3, 0.24);
  add(AT.tea + 3.1, 0.4, 0.05, 0, 0.6, (s) => (Math.sin(TAU * 2800 * s) + 0.5 * Math.sin(TAU * 4570 * s)) * Math.exp(-s * 12)); // glasses clink
  // morning: Ma's theme in full, birds outside
  const mo = AT.morning; for (let i = 0; i < 9; i++) { const f = 2600 + Math.abs(noise()) * 1500; for (let k = 0; k < 3; k++) add(mo + 0.2 + i * 0.95 + k * 0.11 + Math.abs(noise()) * 0.15, 0.09, 0.028, 0.5, 0.5, (s) => Math.sin(TAU * (f + 900 * Math.sin(s * 60)) * s) * Math.sin((Math.PI * s) / 0.09)); }
  lullaby(mo + 0.3, 0.72, 0.17); [["D", 0], ["G", 2.16], ["Bm", 4.32], ["Aj", 6.48]].forEach(([n, q]) => { const c2 = CH[n]; strings(mo + 0.3 + q, 2.16, c2.slice(1), 0.036); bass(mo + 0.3 + q, c2[0] - 12, 2.1, 0.24); [1, 2, 3].forEach((k) => piano(mo + 0.3 + q + k * 0.54, c2[k], 0.09, 2)); });
  // end: everyone together
  const e = AT.end, bar = 2.1; ["D", "G", "Aj"].forEach((n, i) => { const c2 = CH[n], u = e + i * bar; strings(u, bar, c2.slice(1), 0.042); bass(u, c2[0] - 12, bar, 0.3); for (let k = 0; k < 8; k++) { pluck(u + (k * bar) / 8, c2[1 + (k % 4)] + 12, 0.13, k % 2 ? 0.3 : -0.3); if (k % 2 === 0) drum(u + (k * bar) / 8, k % 4 ? 0.16 : 0.32); else tik(u + (k * bar) / 8, 0.09); } });
  flute(e + 0.2, 6.2, [[0, 78], [1, 81], [2, 83], [3, 81], [4, 78], [4.8, 76]], 0.14); const z = e + 3 * bar; [38, 50, 57, 62, 66, 69, 74].forEach((m, i) => piano(z + i * 0.05, m, 0.17, 2.3)); strings(z, 1.8, [50, 57, 62, 66], 0.045);

  // reverb: four combs into two all-passes per side
  for (const [out, off] of [[L, 0], [R, 23]]) {
    const w = new Float32Array(N); for (const q of [1687, 1601, 2053, 2251]) { const n = q + off, h = new Float32Array(n); let lp = 0; for (let i = 0, k = 0; i < N; i++) { const v = h[k]; lp += 0.6 * (v - lp); h[k] = S[i] + lp * 0.84; w[i] += v * 0.25; if (++k === n) k = 0; } }
    for (const q of [347, 113]) { const n = q + off, h = new Float32Array(n); for (let i = 0, k = 0; i < N; i++) { const v = h[k], x = w[i]; h[k] = x + v * 0.5; w[i] = v - x * 0.5; if (++k === n) k = 0; } }
    for (let i = 0; i < N; i++) out[i] += w[i] * 0.55;
  }
  if (voices) { // the music steps back while someone speaks; a little of the room goes on the voice
    const duck = new Float32Array(N).fill(1), V = new Float32Array(N);
    for (const v of voices) {
      const s = Math.round(v.at * RATE), n = v.pcm.length, up = 0.5 * RATE, dn = 0.18 * RATE;
      for (let i = -dn; i < n + up; i++) { const k = Math.round(s + i); if (k < 0 || k >= N) continue; const e = i < 0 ? 1 + i / dn : i > n ? 1 - (i - n) / up : 1; duck[k] = Math.min(duck[k], 1 - 0.68 * e); if (i >= 0 && i < n) V[k] += (v.pcm[Math.floor(i)] / 32768) * 1.5; }
    }
    const e1 = Math.round(0.031 * RATE), e2 = Math.round(0.047 * RATE);
    for (let i = 0; i < N; i++) { const p = Math.tanh(V[i]) * 0.86, q = 0.07; L[i] = Math.tanh(L[i] * 1.7) * duck[i] / 1.7 * 0.9 + (p + q * (V[i - e1] ?? 0)) * 0.62; R[i] = Math.tanh(R[i] * 1.7) * duck[i] / 1.7 * 0.9 + (p + q * (V[i - e2] ?? 0)) * 0.62; }
  }
  let peak = 0; for (let i = 0; i < N; i++) { const t = i / RATE, f = Math.min(1, t * 20) * Math.min(1, (DURATION - t) / 0.9); L[i] = Math.tanh(L[i] * 1.7) * 0.86 * f; R[i] = Math.tanh(R[i] * 1.7) * 0.86 * f; peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); }
  return { L, R, N, peak };
}
