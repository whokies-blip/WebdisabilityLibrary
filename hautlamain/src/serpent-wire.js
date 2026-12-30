// "The Snake", over the network: how the arena and the browsers talk, in as few bytes as possible. Shared by both sides.
// Positions are whole numbers of 1/50 of a unit, two bytes each.
export const FINE = 50, CHUNK = 8, NEW = 1, GONE = 2, FAST = 4, ROBOT = 8;
const text = new TextEncoder(), read = new TextDecoder();
export function writer(size = 2048) {
  let b = new Uint8Array(size), v = new DataView(b.buffer), n = 0; const room = (k) => { if (n + k <= b.length) return; const o = b; b = new Uint8Array(Math.max(b.length * 2, n + k)); b.set(o.subarray(0, n)); v = new DataView(b.buffer); };
  const w = { u8(x) { room(1); v.setUint8(n, x); n += 1; return w; }, i8(x) { room(1); v.setInt8(n, x); n += 1; return w; }, u16(x) { room(2); v.setUint16(n, Math.max(0, Math.min(65535, Math.round(x)))); n += 2; return w; }, u32(x) { room(4); v.setUint32(n, x >>> 0); n += 4; return w; },
    at(x) { room(2); v.setInt16(n, Math.max(-32767, Math.min(32767, Math.round(x * FINE)))); n += 2; return w; }, word(s) { const t = text.encode(s).subarray(0, 60); w.u8(t.length); room(t.length); b.set(t, n); n += t.length; return w; },
    mark() { room(2); const at = n; n += 2; return (x) => v.setUint16(at, x); }, done() { return b.slice(0, n); }, get size() { return n; } };
  return w;
}
export function reader(data) {
  const b = data instanceof Uint8Array ? data : new Uint8Array(data), v = new DataView(b.buffer, b.byteOffset, b.byteLength); let n = 0;
  return { u8: () => v.getUint8(n++), i8: () => v.getInt8(n++), u16: () => { n += 2; return v.getUint16(n - 2); }, u32: () => { n += 4; return v.getUint32(n - 4); }, at: () => { n += 2; return v.getInt16(n - 2) / FINE; }, word: () => { const l = v.getUint8(n++); n += l; return read.decode(b.subarray(n - l, n)); }, get left() { return b.length - n; } };
}
/** What a player sends, twenty times a second: the points laid since the last message, then the head. */
export function packPath(points) { const w = writer(8 + points.length * 4).u8(2); for (const [x, y] of points) w.at(x).at(y); return w.done(); }
export function unpackPath(data) { const r = reader(data); if (r.left < 5 || (r.left - 1) % 4 || r.u8() !== 2) return null; const out = []; while (r.left) out.push([r.at(), r.at()]); return out; }

/** One picture of the arena, for one player. snakes: [{ id, flags, name, skin, len, points }], fruits: [{ id, x, y, v }], gone: [[id, by]] */
export function packTick(o) {
  const w = writer().u8(1).u16(o.R * 50).u16(o.len * 10).u16(o.rank).u16(o.total); for (const k of o.view) w.i8(k); const ns = w.mark(); let n = 0;
  for (const s of o.snakes) { n++; w.u16(s.id).u8(s.flags); if (s.flags & GONE) continue; if (s.flags & NEW) w.word(s.name).u8(s.skin); w.u16(s.len * 10).u16(s.points.length); for (const [x, y] of s.points) w.at(x).at(y); } ns(n);
  w.u16(o.fruits.length); for (const f of o.fruits) w.u32(f.id).at(f.x).at(f.y).u8(f.v); w.u16(o.gone.length); for (const [id, by] of o.gone) w.u32(id).u16(by); return w.done();
}
export function unpackTick(data) {
  const r = reader(data); if (r.u8() !== 1) return null; const o = { R: r.u16() / 50, len: r.u16() / 10, rank: r.u16(), total: r.u16(), view: [r.i8(), r.i8(), r.i8(), r.i8()], snakes: [], fruits: [], gone: [] };
  for (let n = r.u16(); n > 0; n--) { const s = { id: r.u16(), flags: r.u8(), points: [] }; o.snakes.push(s); if (s.flags & GONE) continue; if (s.flags & NEW) { s.name = r.word(); s.skin = r.u8(); } s.len = r.u16() / 10; for (let k = r.u16(); k > 0; k--) s.points.push([r.at(), r.at()]); }
  for (let n = r.u16(); n > 0; n--) o.fruits.push({ id: r.u32(), x: r.at(), y: r.at(), v: r.u8() }); for (let n = r.u16(); n > 0; n--) o.gone.push([r.u32(), r.u16()]); return o;
}
