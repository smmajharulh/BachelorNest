// Minimal MP4 writer: one H.264 track + one AAC track, moov first so it starts playing while downloading.
const enc = new TextEncoder();
const u8 = (...a) => Uint8Array.from(a);
const u16 = (v) => u8((v >> 8) & 255, v & 255);
const u32 = (v) => u8((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255);
const cat = (parts) => { const n = parts.reduce((a, p) => a + p.length, 0), o = new Uint8Array(n); let i = 0; for (const p of parts) { o.set(p, i); i += p.length; } return o; };
const box = (type, ...parts) => { const b = cat(parts); return cat([u32(b.length + 8), enc.encode(type), b]); };
const full = (type, v, flags, ...parts) => box(type, u32(((v << 24) | flags) >>> 0), ...parts);
const table = (nums) => { const o = new Uint8Array(nums.length * 4), d = new DataView(o.buffer); nums.forEach((n, i) => d.setUint32(i * 4, n)); return o; };
const matrix = table([0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000]);
const zeros = (n) => new Uint8Array(n);

/** tracks: { kind, timescale, chunks:[{data,key}], frameDur, desc, width, height, rate, skip } */
export function muxMp4(video, audio) {
  const tracks = [video, audio];
  const MOVIE = 1000;
  // interleave roughly half a second at a time
  const order = [];
  tracks.forEach((t) => {
    t.runs = []; const per = Math.max(1, Math.round((0.5 * t.timescale) / t.frameDur));
    for (let i = 0; i < t.chunks.length; i += per) { const r = { t, from: i, to: Math.min(i + per, t.chunks.length), at: (i * t.frameDur) / t.timescale }; t.runs.push(r); order.push(r); }
  });
  order.sort((a, b) => a.at - b.at || (a.t === video ? -1 : 1));
  const build = (start) => {
    let off = start;
    for (const r of order) { r.offset = off; for (let i = r.from; i < r.to; i++) off += r.t.chunks[i].data.length; }
    const trak = (t, id) => {
      const media = t.chunks.length * t.frameDur, skip = t.skip ?? 0, dur = Math.round(((media - skip) / t.timescale) * MOVIE), v = t.kind === "video";
      const entry = v
        ? box("avc1", zeros(6), u16(1), zeros(16), u16(t.width), u16(t.height), u32(0x480000), u32(0x480000), u32(0), u16(1), zeros(32), u16(24), u16(0xffff), box("avcC", t.desc), box("colr", enc.encode("nclx"), u16(1), u16(1), u16(1), u8(0)))
        : (() => {
            const dsi = cat([u8(5, t.desc.length), t.desc]), dcd = cat([u8(4, 13 + dsi.length, 0x40, 0x15, 0, 0, 0), u32(192000), u32(192000), dsi]), es = cat([u8(3, 3 + dcd.length + 3), u16(id), u8(0), dcd, u8(6, 1, 2)]);
            return box("mp4a", zeros(6), u16(1), zeros(8), u16(2), u16(16), zeros(4), u32(t.rate * 65536), full("esds", 0, 0, es));
          })();
      const stsc = []; t.runs.forEach((r, i) => { const n = r.to - r.from; if (!stsc.length || stsc[stsc.length - 2] !== n) stsc.push(i + 1, n, 1); });
      const keys = t.chunks.flatMap((c, i) => (c.key ? [i + 1] : []));
      const stbl = box("stbl", full("stsd", 0, 0, u32(1), entry), full("stts", 0, 0, table([1, t.chunks.length, t.frameDur])),
        ...(v ? [full("stss", 0, 0, table([keys.length, ...keys]))] : []),
        full("stsc", 0, 0, table([stsc.length / 3, ...stsc])), full("stsz", 0, 0, table([0, t.chunks.length, ...t.chunks.map((c) => c.data.length)])), full("stco", 0, 0, table([t.runs.length, ...t.runs.map((r) => r.offset)])));
      return box("trak",
        full("tkhd", 0, 3, table([0, 0, id, 0, dur, 0, 0]), u16(0), u16(0), u16(v ? 0 : 0x100), u16(0), matrix, u32(v ? t.width * 65536 : 0), u32(v ? t.height * 65536 : 0)),
        box("edts", full("elst", 0, 0, table([1, dur, skip, 0x10000]))),
        box("mdia", full("mdhd", 0, 0, table([0, 0, t.timescale, media]), u16(0x55c4), u16(0)),
          full("hdlr", 0, 0, u32(0), enc.encode(v ? "vide" : "soun"), zeros(12), enc.encode("BachelorNest\0")),
          box("minf", v ? full("vmhd", 0, 1, zeros(8)) : full("smhd", 0, 0, zeros(4)), box("dinf", full("dref", 0, 0, u32(1), full("url ", 0, 1))), stbl)));
    };
    const total = Math.round((video.chunks.length * video.frameDur * MOVIE) / video.timescale);
    return box("moov", full("mvhd", 0, 0, table([0, 0, MOVIE, total, 0x10000]), u16(0x100), zeros(10), matrix, zeros(24), u32(3)), trak(video, 1), trak(audio, 2));
  };
  const ftyp = box("ftyp", enc.encode("isom"), u32(512), enc.encode("isomiso2avc1mp41"));
  const head = ftyp.length + build(0).length + 8; // size does not depend on the offsets
  const moov = build(head);
  const data = order.flatMap((r) => r.t.chunks.slice(r.from, r.to).map((c) => c.data));
  return cat([ftyp, moov, u32(8 + data.reduce((a, d) => a + d.length, 0)), enc.encode("mdat"), ...data]);
}
