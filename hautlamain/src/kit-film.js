// A short film of the game, made on this device: only the drawn picture and the sounds, never the camera. The best one stays in memory until the person shares it.
const KINDS = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'];
export function createFilm({ sound = null, mark = '', wide = 960 } = {}) {
  const kind = typeof MediaRecorder === 'function' && HTMLCanvasElement.prototype.captureStream ? KINDS.find((k) => MediaRecorder.isTypeSupported(k)) : null, small = document.createElement('canvas'), c = small.getContext('2d'); let rec = null, on = false, best = null, turn = 0;
  const F = {
    can: !!kind, get best() { return best; }, clear() { turn++; best = null; F.stop(null); },
    start(source) { if (!kind || on) return; const k = Math.min(1, wide / Math.max(source.width, source.height)); small.width = Math.round((source.width * k) / 2) * 2; small.height = Math.round((source.height * k) / 2) * 2; F.frame(source, true); try { const s = small.captureStream(30), a = sound?.tap?.()?.getAudioTracks()[0]; if (a) s.addTrack(a.clone()); const parts = [], r = new MediaRecorder(s, { mimeType: kind, videoBitsPerSecond: 4e6 }), mine = turn; r.note = null; r.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); }; r.onstop = () => { s.getTracks().forEach((t) => t.stop()); if (r.note && mine === turn && parts.length && (!best || r.note.rank >= best.rank)) best = { ...r.note, blob: new Blob(parts, { type: kind.split(';')[0] }) }; }; r.start(); rec = r; on = true; } catch { rec = null; } },
    /** Right after the game has drawn: the film takes the same picture. */
    frame(source, first = false) { if (!on && !first) return; const w = small.width, h = small.height; c.drawImage(source, 0, 0, w, h); if (mark) { c.font = `700 ${Math.round(w / 44)}px Figtree, system-ui`; c.textAlign = 'right'; c.fillStyle = 'rgba(20,10,40,.55)'; c.fillText(mark, w - 15, h - 13); c.fillStyle = '#fff'; c.fillText(mark, w - 16, h - 14); } },
    /** note: { rank, … } keeps the film if none was better; null throws it away. */
    stop(note) { if (!on) return; on = false; rec.note = note; try { rec.stop(); } catch { /* already stopped */ } rec = null; },
    /** Hands the film to the phone's share sheet, or saves it. */
    async share(name, text) { if (!best) return ''; const file = new File([best.blob], `${name}.${best.blob.type.includes('mp4') ? 'mp4' : 'webm'}`, { type: best.blob.type }); if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], text }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return ''; } } const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return 'saved'; },
  };
  return F;
}
