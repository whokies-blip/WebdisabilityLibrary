// A text of "The Road" in the language of the page. Questions are made and replayed in French and English on both sides; the other languages are only put on here, when it is shown,
// so that the same run has the same questions, the same time and the same score everywhere.
import { QUIZ } from './quiz-words.js';
/** Questions made on the spot: [what they look like in English, their key in the dictionary, with "of" before a country]. */
const MADE = [[/^Half of (\d+)\?$/, 'Half of {0}?'], [/^Twice (\d+)\?$/, 'Twice {0}?'], [/^(\d+)% of (\d+)\?$/, '{0}% of {1}?'], [/^What is the capital of (.+)\?$/, 'What is the capital of {0}?', true], [/^Which is the flag of (.+)\?$/, 'Which is the flag of {0}?', true], [/^(.+) is the capital of…$/, '{0} is the capital of…']];
export function translate([fr, en], Q) {
  const own = Q.t[`@${fr}`] ?? Q.t[en]; if (own !== undefined) return own; if (!/\p{L}/u.test(en)) return en.replace(/(\d)\.(\d)/g, '$1,$2');
  for (const [look, key, of] of MADE) { const m = look.exec(en); if (m) return Q.t[key].replace(/\{(\d)\}/g, (_, i) => (of ? Q.of[m[+i + 1]] : Q.t[m[+i + 1]] ?? m[+i + 1])); } return en;
}
export const say = (p, lang) => (lang === 'en' ? p[1] : lang !== 'fr' && QUIZ ? translate(p, QUIZ) : p[0].replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\d) %/g, '$1\u00a0%'));
