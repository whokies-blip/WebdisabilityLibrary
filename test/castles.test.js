import test from 'node:test';
import assert from 'node:assert/strict';
import { createService } from '../hautlamain/lib/service.js';
import { memoryStore } from '../hautlamain/lib/store.js';
import * as C from '../hautlamain/src/chateau-run.js';
import { numbers } from '../hautlamain/src/phys.js';
const EASY = 'cw70cwc0aw74oo90', HARD = 'gs40gs44gsa0gsa4fs60fs62fs64oo80'.replace('oo80', 'oo66'), b64 = (u8) => Buffer.from(u8).toString('base64');
const world = () => { let at = Date.UTC(2026, 11, 30, 10); const store = memoryStore(), s = createService({ store, now: () => at }); return { store, s, wait: (sec) => { at += sec * 1000; } }; };
/** Plays a castle until it falls (or until it holds) and gives the moves. */
const play = (code, win) => { for (let k = 1; k < 90; k++) { const r = numbers(k), S = C.recordedWith(() => C.siegeOf(code))({ seed: 1 }); S.castles[0].sol = [0, 1, 2].map(() => (win ? [r.in(-3, -2), r.in(-1.6, -0.2), r.in(0.6, 1.1)] : [1.5, -0.3, 0])); const P = C.createPilot({ skill: 1 }); while (!S.over && S.t < 60) S.advance(1 / 60, P(S, 1 / 60)); if (S.won === win) return { moves: b64(S.moves()), S }; } throw new Error('no run'); };
const join = async (w, name) => (await w.s.signup({ name, consent: true })).code;

test('a castle goes online with the proof of its author, others attack it, the author sees who', async () => {
  const w = world(), lea = await join(w, 'Léa'), tom = await join(w, 'Tom'), t0 = await w.s.ticket(), win = play(EASY, true), lose = play(EASY, false); w.wait(120);
  const { id } = await w.s.build({ code: lea, ticket: t0.ticket, moves: win.moves, castle: EASY }); w.wait(11); let l = await w.s.castles(); assert.equal(l.total, 1); assert.deepEqual([l.castles[0].id, l.castles[0].n, l.castles[0].code, l.castles[0].tries, l.castles[0].falls], [id, 'Léa', EASY, 0, 0]); assert.ok(!JSON.stringify(l).includes(tom.slice(0, 6)));
  const t1 = await w.s.ticket(); w.wait(120); let r = await w.s.siege({ code: tom, ticket: t1.ticket, moves: lose.moves, id }); assert.deepEqual([r.won, r.tries, r.falls], [false, 1, 0]); r = await w.s.siege({ code: tom, ticket: t1.ticket, moves: win.moves, id }); assert.deepEqual([r.won, r.tries, r.falls], [true, 1, 1]); r = await w.s.siege({ code: tom, ticket: t1.ticket, moves: lose.moves, id }); assert.equal(r.falls, 1, 'the first win stays');
  const m = await w.s.mycastle({ code: lea }); assert.equal(m.castle.visits.length, 1); assert.deepEqual([m.castle.visits[0].n, m.castle.visits[0].won, m.castle.visits[0].castle], ['Tom', true, null]); assert.deepEqual((await w.s.mycastle({ code: tom })).done, [id]);
  await w.s.build({ code: tom, ticket: t1.ticket, moves: win.moves, castle: EASY }); assert.ok((await w.s.mycastle({ code: lea })).castle.visits[0].castle, 'revenge is possible');
  await assert.rejects(w.s.siege({ code: lea, ticket: t1.ticket, moves: win.moves, id }), { code: 'castle_mine' }); await assert.rejects(w.s.siege({ code: tom, ticket: t1.ticket, moves: win.moves, id: 'nothere' }), { code: 'castle_gone' });
});
test('the link of a castle works at once, even where the list was read a moment before', async () => {
  const w = world(); let at = Date.UTC(2026, 11, 30, 10, 2) + 0; const other = createService({ store: w.store, now: () => at }), lea = await join(w, 'Léa'), { ticket } = await w.s.ticket(), win = play(EASY, true); w.wait(120);
  assert.equal((await other.castles()).total, 0); const { id } = await w.s.build({ code: lea, ticket, moves: win.moves, castle: EASY }); at += 2000; assert.equal((await other.castles()).total, 0, 'the list is kept for ten seconds'); const l = await other.castles({ id }); assert.equal(l.castles[0].id, id);
  at += 2000; assert.equal((await other.castles({ id: 'nothere' })).total, 1); assert.equal((await other.castles({ id: { x: 1 } })).total, 1);
});
test('no castle without its proof, or that nobody could build', async () => {
  const w = world(), code = await join(w, 'Zoé'), { ticket } = await w.s.ticket(), win = play(EASY, true), lose = play(EASY, false); w.wait(200); const go = (o) => w.s.build({ code, ticket, moves: win.moves, castle: EASY, ...o });
  await assert.rejects(go({ moves: lose.moves }), { code: 'castle_holds' }); await assert.rejects(go({ castle: HARD }), (e) => ['castle_holds', 'castle_wrong', 'run_refused'].includes(e.code)); await assert.rejects(go({ castle: 'cw70' }), { code: 'castle_wrong' }); await assert.rejects(go({ castle: `${EASY}ew70` }), { code: 'castle_wrong' }); await assert.rejects(go({ castle: 'cw70cwc0aw7aoo90' }), (e) => ['castle_wrong', 'run_refused', 'castle_holds'].includes(e.code)); await assert.rejects(go({ castle: { x: 1 } }), { code: 'castle_wrong' }); await assert.rejects(go({ ticket: 'x.y.z.w' }), { code: 'run_refused' }); await assert.rejects(go({ code: 'AAAA' }), { code: 'code_wrong' });
  assert.equal((await w.s.castles()).total, 0);
});
test('a new castle replaces the old one with its visits; deleting an account erases everything', async () => {
  const w = world(), lea = await join(w, 'Léa'), tom = await join(w, 'Tom'), { ticket } = await w.s.ticket(), win = play(EASY, true); w.wait(200); const { id } = await w.s.build({ code: lea, ticket, moves: win.moves, castle: EASY }); await w.s.siege({ code: tom, ticket, moves: win.moves, id }); w.wait(30); const { id: id2 } = await w.s.build({ code: lea, ticket, moves: win.moves, castle: EASY }); assert.notEqual(id, id2); assert.equal((await w.store.list('castles/')).length, 1); assert.equal((await w.store.list('sieges/')).length, 0);
  await w.s.siege({ code: tom, ticket, moves: win.moves, id: id2 }); await w.s.remove({ code: tom }); assert.equal((await w.store.list('sieges/')).length, 0); await w.s.siege({ code: await join(w, 'Ana'), ticket, moves: win.moves, id: id2 }); await w.s.remove({ code: lea }); assert.deepEqual([...await w.store.list('sieges/'), ...await w.store.list('castles/')], []);
});
