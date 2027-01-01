import test from 'node:test';
import assert from 'node:assert/strict';
import { createService, parisDay, weekOf, nextDay } from '../hautlamain/lib/service.js';
import { checkName, nameKey } from '../hautlamain/lib/names.js';
import { memoryStore } from '../hautlamain/lib/store.js';
import { createHandler } from '../hautlamain/lib/http.js';
import { createRecordedRun, pilot } from '../showcase/haut-la-main-run.js';

const T0 = Date.UTC(2026, 11, 30, 9), HOUR = 36e5, DAY = 24 * HOUR;
/** A late player, stopped by the tunnel after `stop` seconds. */
function play(seed, stop, late = 34) {
  const S = createRecordedRun({ seed }), q = [];
  for (let i = 0; i < 60 * 300 && !S.over; i++) { if (S.t < stop) q.push(structuredClone(pilot(S))); S.advance(1 / 60, S.t < stop && q.length > late ? q.shift() : { steer: 0, duck: 0, fingers: null, hand: null }); }
  assert.ok(S.over); return S;
}
const b64 = (S) => Buffer.from(S.moves()).toString('base64');
function world() { const c = { t: T0 }, store = memoryStore(), s = createService({ store, now: () => c.t }); return { c, store, s, join: (name) => s.signup({ name, consent: true }) }; }
async function run(w, p, stop, late) { const k = await w.s.ticket(), S = play(+k.day, stop, late); w.c.t += S.t * 1000 + 2000; return { S, r: await w.s.score({ code: p.code, ticket: k.ticket, moves: b64(S) }) }; }
const refuses = (p, code) => assert.rejects(p, (e) => e.code === code);

test('days and weeks follow Paris, also when the clocks change', () => {
  assert.equal(parisDay(Date.UTC(2026, 11, 30, 23, 30)), '20261231'); assert.deepEqual(weekOf('20270101'), ['20261228', '20261229', '20261230', '20261231', '20270101']); assert.equal(weekOf('20261228').length, 1); assert.equal(weekOf('20270103').length, 7);
  for (const t of [T0, Date.UTC(2027, 2, 27, 23, 30), Date.UTC(2027, 9, 30, 22, 30)]) { const n = nextDay(t); assert.notEqual(parisDay(n), parisDay(t)); assert.equal(parisDay(n - 1500), parisDay(t)); }
});
test('the server counts the points itself and ranks the players', async () => {
  const w = world(), zoe = await w.join('Zoé'), max = await w.join('Max'); assert.match(zoe.code, /^([A-Z2-9]{4}-){3}[A-Z2-9]{4}$/);
  const a = await run(w, zoe, 25), b = await run(w, max, 45); assert.equal(a.r.score, a.S.score); assert.equal(a.r.rank, 1); assert.equal(b.r.rank, 1); assert.ok(b.S.score > a.S.score);
  w.c.t += 6000; let d = await w.s.board(); assert.deepEqual(d.today.rows.map((x) => x.n), ['Max', 'Zoé']); assert.equal(d.today.total, 2); assert.ok(!JSON.stringify(d).includes(zoe.code.slice(0, 4)), 'no part of a code is public');
  const low = await run(w, max, 12); assert.equal(low.r.best, b.S.score); assert.equal(low.r.rank, 1); // a worse run changes nothing
  const up = await run(w, zoe, 60); assert.equal(up.r.rank, 1); assert.equal(up.r.before, a.S.score); assert.equal((await w.store.list('board/')).length, 2);
  w.c.t += DAY; const next = await run(w, max, 20); w.c.t += 6000; d = await w.s.board(); assert.equal(d.champion.n, 'Zoé'); assert.deepEqual(d.today.rows.map((x) => x.n), ['Max']);
  const total = Object.fromEntries(d.week.rows.map((x) => [x.n, [x.s, x.k]])); assert.deepEqual(total, { Max: [b.S.score + next.S.score, 2], Zoé: [up.S.score, 1] });
});
test('made-up scores are refused', async () => {
  const w = world(), p = await w.join('Zoé'), k = await w.s.ticket(), S = play(+k.day, 25), moves = b64(S), send = (o) => w.s.score({ code: p.code, ticket: k.ticket, moves, ...o });
  await refuses(send({}), 'run_refused'); // sent before the time such a run takes
  w.c.t += 5 * 6e4; await refuses(send({ ticket: k.ticket.replace(/.$/, (c) => (c === '0' ? '1' : '0')) }), 'run_refused'); await refuses(send({ ticket: '' }), 'run_refused'); await refuses(send({ moves: '' }), 'run_refused'); await refuses(send({ moves: 12 }), 'run_refused');
  await refuses(send({ moves: Buffer.from(S.moves().slice(0, 500)).toString('base64') }), 'run_refused'); // the run is not over
  await refuses(send({ code: 'AAAA-AAAA-AAAA-AAAA' }), 'code_wrong');
  const bot = createRecordedRun({ seed: +k.day }); for (let i = 0; i < 60 * 60; i++) bot.advance(1 / 60, pilot(bot)); while (!bot.over) bot.advance(1 / 60, { steer: 0, duck: 0, fingers: null, hand: null });
  await refuses(send({ moves: b64(bot) }), 'run_refused'); assert.equal((await send({})).score, S.score);
  w.c.t += 7 * HOUR; await refuses(send({}), 'run_old');
});
test('one name, one player; the code opens the account; leaving erases everything', async () => {
  const w = world(), p = await w.join(' Léo  B '); assert.equal(p.name, 'Léo B'); await refuses(w.join('leo-b'), 'name_taken'); await refuses(w.s.signup({ name: 'Ana' }), 'consent');
  assert.equal((await w.s.login({ code: p.code.toLowerCase().replace(/-/g, ' ') })).name, 'Léo B'); await refuses(w.s.login({ code: p.code.slice(0, -1) + (p.code.endsWith('A') ? 'B' : 'A') }), 'code_wrong');
  const saved = JSON.stringify([...w.store.m]); assert.ok(!saved.includes(p.code) && !saved.includes(p.code.replace(/-/g, '')), 'the code itself is not kept');
  await run(w, p, 20); await w.s.remove({ code: p.code }); assert.deepEqual([...w.store.m.keys()], ['config/key.json']); await refuses(w.s.login({ code: p.code }), 'code_wrong'); await w.join('Leo B');
});
test('nicknames: accents welcome, insults, contact details and look-alikes refused', () => {
  for (const n of ['Zoé', 'Jean-Luc', "O'Neil", 'Max 77', 'Constance', 'Hercule', 'Nicolas', 'Cassandre', 'Sexton', 'Violette', 'Niko']) assert.equal(checkName(n).name, n, n);
  for (const n of ['a', 'x'.repeat(17), '', null]) assert.equal(checkName(n).error, 'name_length'); for (const n of ['<b>hi</b>', '🔥🔥🔥', '12345', 'a@b.fr', 'Иван']) assert.equal(checkName(n).error, 'name_letters', n);
  for (const n of ['Zoe 0612345678', 'monsite.com']) assert.equal(checkName(n).error, 'name_private', n); for (const n of ['C0nnard', 'fuuuck', 'P.u.t.e', 'Admin', 'H1tler', 'vous']) assert.equal(checkName(n).error, 'name_refused', n);
  assert.equal(nameKey('Zoé_B'), nameKey('zoe b'));
});
test('over HTTP: public board, short errors, a limit on tries', async () => {
  const w = world(), h = createHandler(() => w.store), call = (m, p, b) => h(new Request('http://x/api?path=' + p, { method: m, body: b && JSON.stringify(b) }));
  const r = await call('GET', 'board'); assert.equal(r.status, 200); assert.match(r.headers.get('cache-control'), /s-maxage/); assert.equal((await r.json()).today.total, 0);
  assert.equal((await call('GET', 'player')).status, 404); assert.deepEqual(await (await call('POST', 'player', { name: 'Zoé', consent: false })).json(), { error: 'consent' });
  let last; for (let i = 0; i < 14; i++) last = await call('POST', 'login', { code: 'x' }); assert.equal(last.status, 429);
  const down = createHandler(() => { throw new Error('no store'); }); const o = console.error; console.error = () => {}; assert.equal((await down(new Request('http://x/api/board'))).status, 503); console.error = o;
});
test('the console is called Kamcade everywhere, and the keys kept by the players do not change', async () => { const { readFileSync, readdirSync } = await import('node:fs'), dir = new URL('../hautlamain/src/', import.meta.url), read = (f) => readFileSync(new URL(f, dir), 'utf8'); for (const f of readdirSync(dir).filter((f) => f.endsWith('.html') || f === 'partner.js')) assert.ok(!/haut la main|hands up/i.test(read(f)), f); for (const f of ['home.html', 'bar.html', 'foot.html', 'head.html', '404.html', 'partenaires.html', 'bilan.html', 'vie-privee.html']) assert.match(read(f), /Kamcade/, f); assert.match(read('app.js'), /KEY = 'haut-la-main'/); assert.match(read('consent.js'), /KEY = 'haut-la-main-choix'/); assert.match(read('deco-game.js'), /KEEP = 'haut-la-main-maison'/); });
