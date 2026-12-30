// Building one's castle: blocks taken from a tray and dropped on the grass, with the hand (pinch to hold), the mouse or a finger. What you see is what the others will attack.
import { RULES, SHAPES, readCastle, writeCastle, checkCastle, createSiege } from './chateau-run.js';
import { createPointer } from './kit-hand.js';
const C = RULES.cell, X0 = -(RULES.cols * C) / 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), GHOSTS = 5;
export const START = 'cw70cwc0aw74oo90';

export function createBuilder({ t, root, game, onTry, onClose }) {
  const NAMES = { g: t('Verre', 'Glass'), w: t('Bois', 'Wood'), s: t('Pierre', 'Stone') }, SAY = { a: t('grande poutre', 'long beam'), b: t('poutre', 'beam'), h: t('petite poutre', 'short beam'), c: t('colonne', 'column'), d: t('poteau', 'post'), e: t('cube', 'cube'), f: t('gros bloc', 'big block'), g: t('tour', 'tower'), o: t('fantôme', 'ghost') };
  root.insertAdjacentHTML('beforeend', `<div class="b-ui" hidden><div class="b-top"><b>${t('Construisez votre château', 'Build your castle')}</b><span class="b-count"></span><div class="b-do"><button type="button" class="b-undo">${t('Annuler', 'Undo')}</button><button type="button" class="b-clear">${t('Vider', 'Clear')}</button><button type="button" class="b-shut">${t('Fermer', 'Close')}</button><button type="button" class="b-try">${t('Essayer', 'Try it')}</button></div></div><p class="b-msg" role="status"></p>
    <div class="b-tray"><div class="b-mat" role="radiogroup" aria-label="${t('Matière', 'Material')}">${Object.entries(NAMES).map(([m, n]) => `<button type="button" role="radio" data-m="${m}">${n}</button>`).join('')}</div>
    <div class="b-shapes">${['o', 'e', 'd', 'c', 'h', 'b', 'a', 'f', 'g'].map((k) => `<button type="button" data-k="${k}" title="${SAY[k]}" aria-label="${SAY[k]}"><i style="--w:${SHAPES[k][0]};--h:${SHAPES[k][1]}"></i></button>`).join('')}</div></div><div class="b-cur" hidden></div></div>`);
  const $ = (c) => root.querySelector('.' + c), ui = $('b-ui'), cur = $('b-cur'), { scene, K } = game, pointer = createPointer({ gain: 1.55, low: 0.55 }); let on = false, pieces = [], past = [], mat = 'w', held = null, bad = '', P = { x: 0, y: 0, down: false }, by = 'mouse', byT = 0, sx = 0, sy = 0; const trail = []; // closing or opening the fingers moves the hand: what counts is where it was just before
  const place = (x, y) => { const r = root.getBoundingClientRect(); return scene.point(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2); };
  const cells = (p) => { const [w, h] = SHAPES[p.k], out = []; for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) out.push((p.y + j) * 64 + p.x + i); return out; };
  /** Where a block held at this place would come to rest. */
  function rest(k, wx, wy) {
    const [w, h] = SHAPES[k], full = new Set(pieces.flatMap(cells)), free = (x, y) => y >= 0 && y + h <= RULES.rows && cells({ k, x, y }).every((c) => !full.has(c)), x = clamp(Math.round((wx - X0) / C - w / 2), 0, RULES.cols - w); let y = clamp(Math.round(wy / C - h / 2), 0, RULES.rows - h), up = 0;
    while (up < 5 && !free(x, y + up)) up++; if (!free(x, y + up)) return { x, y, ok: false }; y += up; while (y > 0 && free(x, y - 1)) y--; return { x, y, ok: true };
  }
  const out = (x, y) => { const p = place(x, y), e = document.elementFromPoint(x, y); return !!e?.closest?.('.b-tray, .b-top') || p.x < X0 - 1.2 || p.x > -X0 + 1.2 || p.y < -1.2; };
  function look() {
    const n = pieces.length, ghosts = pieces.filter((p) => p.k === 'o').length; $('b-count').textContent = t(`${n} blocs sur ${RULES.most}, ${ghosts} fantôme${ghosts > 1 ? 's' : ''}`, `${n} of ${RULES.most} blocks, ${ghosts} ghost${ghosts === 1 ? '' : 's'}`);
    const wrong = checkCastle(pieces); bad = !ghosts ? t('Ajoutez au moins un fantôme.', 'Add at least one ghost.') : wrong === 'size' ? t('Il faut au moins quatre blocs.', 'You need at least four blocks.') : wrong ? t('Quelque chose ne va pas.', 'Something is wrong.') : createSiege(pieces).moved > 0.25 ? t('Il s\'écroule tout seul. Ajoutez un appui.', 'It falls down by itself. Add some support.') : '';
    $('b-try').classList.toggle('off', !!bad); $('b-undo').disabled = !past.length; for (const b of $('b-mat').children) b.setAttribute('aria-checked', String(b.dataset.m === mat)); $('b-shapes').className = `b-shapes m-${mat}`; say(); try { localStorage.setItem('haut-la-main-castle', writeCastle(pieces)); } catch { /* private window */ } scene.plan(pieces);
  }
  function say(text) { $('b-msg').textContent = text || (held ? (held.sticky ? t('Appuyez là où vous voulez le poser.', 'Press where you want to put it.') : t('Lâchez pour poser. Hors du château, il disparaît.', 'Let go to drop it. Away from the castle, it goes away.')) : bad || t('Il tient debout. Essayez de le faire tomber, puis publiez-le.', 'It stands. Try to bring it down, then publish it.')); $('b-msg').classList.toggle('warn', !text && !held && !!bad); }
  const keep = () => { past.push(writeCastle(pieces)); if (past.length > 60) past.shift(); };
  function take(k) { const ghosts = pieces.filter((p) => p.k === 'o').length; if (pieces.length >= RULES.most) return say(t(`${RULES.most} blocs au maximum.`, `${RULES.most} blocks at most.`)); if (k === 'o' && ghosts >= GHOSTS) return say(t(`${GHOSTS} fantômes au maximum.`, `${GHOSTS} ghosts at most.`)); held = { k, m: k === 'o' ? 'o' : mat }; say(); }
  function press(x, y) {
    P = { x, y, down: true }; sx = x; sy = y; if (held?.sticky) { held.sticky = false; return true; } const b = document.elementFromPoint(x, y)?.closest?.('button'); if (b && ui.contains(b)) { if (b.dataset.k) take(b.dataset.k); else if (by === 'hand') b.click(); return !!b.dataset.k; } if (out(x, y)) return false;
    const p = place(x, y), cx = Math.floor((p.x - X0) / C), cy = Math.floor(p.y / C), i = pieces.findIndex((q) => cells(q).includes(cy * 64 + cx)); if (i < 0) return false; keep(); const [q] = pieces.splice(i, 1); held = { k: q.k, m: q.m, old: true, dx: X0 + (q.x + SHAPES[q.k][0] / 2) * C - p.x, dy: (q.y + SHAPES[q.k][1] / 2) * C - p.y }; look(); return true;
  }
  function release() {
    P.down = false; if (!held) return; if (!held.old && Math.hypot(P.x - sx, P.y - sy) < 14 && out(P.x, P.y)) { held.sticky = true; return say(); }
    const h = held, p = place(P.x, P.y), r = rest(h.k, p.x + (h.dx || 0), p.y + (h.dy || 0)); held = null; if (!out(P.x, P.y) && r.ok) { if (!h.old) keep(); pieces.push({ k: h.k, m: h.m, x: r.x, y: r.y }); game.sound.knock({ g: 'glass', w: 'wood', s: 'stone', o: 'soft' }[h.m], 0.45); } look();
  }
  root.addEventListener('pointerdown', (e) => { if (!on) return; by = 'mouse'; byT = performance.now(); if (press(e.clientX, e.clientY)) { e.preventDefault(); try { root.setPointerCapture(e.pointerId); } catch { /* gone */ } } }, true);
  addEventListener('pointermove', (e) => { if (on && (P.down || by === 'mouse' || Math.hypot(e.movementX, e.movementY) > 2)) { by = 'mouse'; byT = performance.now(); P.x = e.clientX; P.y = e.clientY; } }); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { if (on && by === 'mouse') release(); });
  $('b-mat').onclick = (e) => { const m = e.target.dataset.m; if (m) { mat = m; look(); } }; $('b-undo').onclick = () => { if (past.length) { pieces = readCastle(past.pop()); look(); } }; $('b-clear').onclick = () => { if (pieces.length) { keep(); pieces = []; look(); } }; $('b-shut').onclick = () => { close(); onClose(); };
  $('b-try').onclick = () => { if (bad) { const m = $('b-msg'); m.classList.remove('shake'); void m.offsetWidth; m.classList.add('shake'); return; } const code = writeCastle(pieces); close(); onTry(code); };
  let last = 0, was = false;
  function loop(now) {
    if (!on) return; requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000); last = now; const h = now - K.hand.seen < 260 ? K.hand.h : null; if (dt <= 0) return;
    if (h && (by === 'hand' || now - byT > 2500)) { by = 'hand'; pointer.step(h, dt, scene.aspect); const r = root.getBoundingClientRect(); P.x = r.left + ((clamp(pointer.x, -1, 1) + 1) / 2) * r.width; P.y = r.top + ((1 - clamp(pointer.y, -1, 1)) / 2) * r.height; trail.push([now, P.x, P.y, h.pinch]); if (trail.length > 30) trail.shift(); let i = Math.max(0, trail.length - 2); const s = pointer.on ? 1 : -1; while (i > 0 && now - trail[i][0] < 350 && (trail[i - 1][3] - trail[i][3]) * s > 0.015) i--; const [, ox, oy] = trail[i], { x, y } = P; if (pointer.on && !was) { press(ox, oy); P.x = x; P.y = y; } else if (!pointer.on && was) { P.x = ox; P.y = oy; release(); P.x = x; P.y = y; } was = pointer.on; } else if (by === 'hand' && !h && now - K.hand.seen > 700 && P.down) { release(); was = false; }
    cur.hidden = by !== 'hand' || !h; if (!cur.hidden) { const r = root.getBoundingClientRect(); cur.style.transform = `translate(${P.x - r.left}px, ${P.y - r.top}px)`; cur.classList.toggle('on', P.down); const b = document.elementFromPoint(P.x, P.y)?.closest?.('.b-ui button'); if (loop.b !== b) { loop.b?.classList.remove('b-over'); b?.classList.add('b-over'); loop.b = b; } }
    if (held && !(held.sticky && by === 'mouse' && out(P.x, P.y))) { const p = place(P.x, P.y), wx = p.x + (held.dx || 0), wy = p.y + (held.dy || 0), r = rest(held.k, wx, wy); scene.planHeld({ ...held, wx, wy, ...r, away: out(P.x, P.y) }); } else scene.planHeld(null);
  }
  function open(code) { on = true; past = []; held = null; pieces = readCastle(code || ((() => { try { return localStorage.getItem('haut-la-main-castle'); } catch { return null; } })()) || START); if (checkCastle(pieces) && checkCastle(pieces) !== 'size' && checkCastle(pieces) !== 'ghosts') pieces = readCastle(START); game.hold(true); ui.hidden = false; root.classList.add('building'); look(); last = performance.now(); requestAnimationFrame(loop); }
  function close() { on = false; held = null; ui.hidden = true; root.classList.remove('building'); scene.planHeld(null); scene.plan(null); game.hold(false); }
  return { open, close, get on() { return on; }, get code() { return writeCastle(pieces); } };
}
