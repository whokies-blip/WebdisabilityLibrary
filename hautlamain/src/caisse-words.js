// How the customers of "Order up!" speak, in French and in English: hello, thank you, too late. And how an order is said.
import { DISHES, PLACES } from './caisse-menu.js'; import { LANG } from './lang.js';
const V = (h, h2, t, t2, a, a2) => ({ hello: [h, h2], thanks: [t, t2], angry: [a, a2] });
export const VOICES = {
  odette: V('Bonjour, mon petit.', 'Hello, dear.', 'Vous êtes un amour.', 'You are a sweetheart.', 'À mon âge, on n\'attend plus.', 'At my age, one does not wait.'),
  leo: V('J\'ai trop faim !', 'I am starving!', 'Trop bon !', 'So good!', 'C\'est trop long, je m\'envole.', 'Too slow, I am flying off.'),
  ines: V('En rythme, s\'il vous plaît.', 'On the beat, please.', 'Quel tempo !', 'What a tempo!', 'J\'ai écouté tout l\'album.', 'I heard the whole album.'),
  blanc: V('Restons simples.', 'Let us keep it simple.', 'Net. Sans bavure.', 'Clean. Flawless.', 'Trop lent. Au revoir.', 'Too slow. Goodbye.'),
  rosa: V('Bien le bonjour !', 'Good day to you!', 'Frais comme au jardin !', 'Fresh as my garden!', 'Mes tomates poussent plus vite.', 'My tomatoes grow faster.'),
  basile: V('Voyons cette carte…', 'Let me see the menu…', 'Digne d\'un roman.', 'Worthy of a novel.', 'J\'ai fini mon livre en attendant.', 'I finished my book waiting.'),
  noor: V('J\'ai de la peinture partout.', 'I am covered in paint.', 'Beau comme un tableau !', 'Pretty as a picture!', 'La peinture sèche plus vite.', 'Paint dries faster.'),
  gus: V('Vite, j\'ai une partie en cours.', 'Quick, I am mid-game.', 'Zéro latence !', 'Zero lag!', 'Déconnecté.', 'Disconnected.'),
  paolo: V('Entre collègues, hein !', 'One chef to another!', 'Servi à point, bravo !', 'Cooked to perfection!', 'Dans ma cuisine, on court.', 'In my kitchen, we run.'),
  suzanne: V('Le chien ne mange rien, lui.', 'Nothing for the dog.', 'Il remue la queue !', 'His tail is wagging!', 'Il a mangé ma serviette.', 'He ate my napkin.'),
  yvon: V('Ohé, matelot !', 'Ahoy, sailor!', 'Bon vent !', 'Fair winds!', 'Je lève l\'ancre.', 'I am weighing anchor.'),
  zoe: V('Respirez. Je commande.', 'Breathe. I am ordering.', 'Quelle sérénité.', 'Such serenity.', 'J\'ai perdu mon calme.', 'I have lost my calm.'),
  quartz: V('Selon mes calculs :', 'By my calculations:', 'Résultat exact.', 'Exact result.', 'L\'attente tend vers l\'infini.', 'The wait tends to infinity.'),
  vlad: V('Rien à l\'ail, surtout.', 'No garlic, above all.', 'Mortellement bon.', 'Deadly good.', 'J\'ai attendu trois siècles.', 'I waited three centuries.'),
  bip: V('COMMANDE ENTRANTE.', 'INCOMING ORDER.', 'SATISFACTION : 100 %.', 'SATISFACTION: 100%.', 'DÉLAI DÉPASSÉ.', 'TIMEOUT.'),
  norbert: V('Il fait chaud, chez vous.', 'It is warm in here.', 'Câlin ?', 'Hug?', 'J\'ai fondu en attendant.', 'I melted while waiting.'),
  perle: V('J\'arrive de la mer.', 'I have come from the sea.', 'Ça baigne !', 'Just swimmingly!', 'La marée est redescendue.', 'The tide has gone out.'),
  rita: V('Mon chou, je meurs de faim !', 'Sweetie, I am famished!', 'Vous dansez, vous servez, tout !', 'You dance, you serve, all of it!', 'Je vais danser ailleurs.', 'I will dance elsewhere.'),
};
const NUM = [['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'], ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']], cap = (s) => s[0].toUpperCase() + s.slice(1);
/** The grammar of the other languages: numbers, "no …", and the word for "with", said once. An option is written once, or singular/plural, and then follows a feminine dish too. */
const GRAMMAR = {
  es: { num: 'uno dos tres cuatro cinco seis siete ocho nueve', one: [/^una/, 'una'], no: (d, s) => `nada de ${s}`, and: ' y ', with: 'con' }, it: { num: 'uno due tre quattro cinque sei sette otto nove', one: [/^un[a']/, 'una'], no: (d, s) => `niente ${s}`, and: ' e ', with: 'con' },
  pt: { num: 'um dois três quatro cinco seis sete oito nove', one: [/^uma/, 'uma'], two: 'duas', no: (d, s) => `nada de ${s}`, and: ' e ', with: 'com' }, nl: { num: 'één twee drie vier vijf zes zeven acht negen', no: (d, s) => `geen ${s}`, and: ' en ', with: 'met' },
  de: { num: 'eins zwei drei vier fünf sechs sieben acht neun', no: (d) => (/^ein/.test(d.one[1]) ? `k${d.one[1]}` : `keine ${d.many[1]}`), and: ' und ', with: 'mit' },
};
export function grammar(lang) {
  const g = GRAMMAR[lang], words = g.num.split(' '), number = (q, d) => { const f = g.one?.[0].test(d.one[1]); return f && q === 1 ? g.one[1] : f && q === 2 && g.two ? g.two : words[q - 1]; };
  return { number, no: (d) => g.no(d, /^\d/.test(d.key[1]) ? d.key[1] : d.key[1][0].toLowerCase() + d.key[1].slice(1)),
    say(d, q, opts) { const l = opts.map((o) => { const [a, b] = o.split('/'), t = b && q > 1 ? b : a; return b && g.one?.[0].test(d.one[1]) ? t.replace(/(o|os|i|u|us)$/, (x) => ({ o: 'a', os: 'as', i: 'e', u: 'ua', us: 'uas' })[x]) : t; }); return [q === 1 ? d.one[1] : `${number(q, d)} ${d.many[1]}`, l.map((o, i) => (i ? g.and + (l[0].startsWith(`${g.with} `) && o.startsWith(`${g.with} `) ? o.slice(g.with.length + 1) : o) : o)).join('')].filter(Boolean).join(' '); } };
}
const MORE = LANG ? grammar(LANG) : null;
/** "deux steaks saignants", "a cappuccino with oat milk" */
export function say(place, { id, q = 1, opts = [] }, L) {
  const D = DISHES[id], O = PLACES[place].options; if (MORE) return MORE.say(D, q, opts.map((i) => O.list[i].say[1])); const base = q === 1 ? D.one[L] : `${NUM[L][q]} ${D.many[L]}`; if (!opts.length) return base; const l = opts.map((i) => O.list[i].say[L]);
  if (O.one) return L ? (q === 1 ? `${/^[aeiou]/.test(l[0]) ? 'an' : 'a'} ${l[0]} ${D.one[1].replace(/^an? /, '')}` : `${NUM[1][q]} ${l[0]} ${D.many[1]}`) : `${base} ${l[0]}${q > 1 && !l[0].startsWith('à') ? 's' : ''}`; return `${base} ${l.join(L ? ' and ' : ' et ').replace(/^(avec .*) et avec /, '$1 et ').replace(/^(with (?!no ).*) and with (?!no )/, '$1 and ')}`;
}
const no = (id, L) => { if (MORE) return MORE.no(DISHES[id]); const w = DISHES[id].key[L], s = /^\d/.test(w) ? w : w[0].toLowerCase() + w.slice(1); return L ? `no ${s}` : /^[aeiouyéèêœ]|^hawa/i.test(s) ? `pas d'${s}` : `pas de ${s}`; };
/** What each person at the table says: [{ who, hello, parts: [text or [text in bold]] }]. */
export function speech(o, L, { changed = false } = {}) {
  const line = (l) => { if (o.fix && o.fix.id === l.id) return [say(o.place, { ...l, q: o.fix.from }, L) + (L ? '… no wait, ' : '… non, ') + (MORE ? MORE.number(l.q, DISHES[l.id]) : NUM[L][l.q]) + (L ? '!' : ' !')]; return [say(o.place, l, L)]; };
  const list = (a, l = o.fix ? [...a.filter((x) => x.id !== o.fix.id), ...a.filter((x) => x.id === o.fix.id)] : a) => l.flatMap((x, i) => (i ? [i === l.length - 1 ? (L ? ' and ' : ' et ') : ', ', line(x)] : [line(x)]));
  return o.guests.map((g, i) => { const parts = g.same ? [[L ? 'The same for me' : 'La même chose pour moi'], ...(g.lines.length ? [L ? ', plus ' : ', et en plus ', ...list(g.lines)] : [])] : list(g.lines); parts[0] = [cap(parts[0][0])]; if (!/!$/.test(parts.at(-1)[0])) parts.push('.');
    if (i === o.guests.length - 1 && o.no) parts.push(' ', [L ? `But ${no(o.no, L)}!` : `Mais ${no(o.no, L)} !`]);
    return { who: g.who, hello: VOICES[g.who].hello[L], parts, last: i === o.guests.length - 1 && changed && o.change ? [L ? 'Oh, wait! ' : 'Ah, finalement ! ', [L ? `${cap(no(o.change.out, L))}, ${DISHES[o.change.into].one[L]} instead.` : `${cap(no(o.change.out, L))}, plutôt ${DISHES[o.change.into].one[L]}.`]] : null }; });
}
/** The new thing of a customer, said once: which trick, and since which one. */
export const TIPS = { 0: ['Pointez la touche, pincez pour appuyer', 'Point at the key, pinch to press'], 2: ['Deux fois le même plat : appuyez deux fois', 'Two of the same: press twice'], 4: ['Attention : écoutez ce qu\'il ne veut pas', 'Careful: hear what they do not want'], 5: ['Dernier client : servez-le, il vous rend un cœur', 'Last customer: serve them and win a heart back'], 6: ['Les plats sont rangés dans des onglets', 'Dishes are sorted into tabs'], 7: ['Le plat d\'abord, l\'option ensuite', 'The dish first, then the extra'], 9: ['Il se reprend : c\'est le dernier nombre qui compte', 'They correct themselves: the last number counts'], 12: ['Envoyez, puis rendez la monnaie', 'Send, then give the change'], 13: ['Il va changer d\'avis : gardez l\'œil sur la bulle', 'They will change their mind: watch the bubble'], 18: ['Il ne le dira qu\'une fois : retenez !', 'They say it only once: remember!'], 20: ['Les touches ont changé de place !', 'The keys have moved!'], 24: ['Toute la table commande : additionnez', 'The whole table orders: add it up'], 30: ['Heures sup : tout peut arriver', 'Overtime: anything can happen'] };
