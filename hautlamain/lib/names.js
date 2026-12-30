// Which nicknames are allowed on a public list. Two names that read the same count as the same name.
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', 9: 'g', '@': 'a', $: 's', '!': 'i' };
const flat = (s) => String(s).normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
export const nameKey = (s) => flat(s).replace(/[^\p{L}\p{N}]/gu, '');
const bare = (s) => flat(s).replace(/[0134578 9@$!]/g, (c) => LEET[c] || '').replace(/[^a-z]/g, '').replace(/(.)\1+/g, '$1');
// Refused anywhere in the name (written without double letters), then refused only as the whole name.
const ANYWHERE = ['encule', 'conard', 'conase', 'salope', 'salaud', 'putain', 'fdp', 'ntm', 'nique', 'niker', 'batard', 'pedofil', 'pedophil', 'tapete', 'bougnoul', 'youpin', 'negro', 'niger', 'niga', 'hitler', 'nazi', 'siegheil', 'heilh', 'daesh', 'violeur', 'fuck', 'shit', 'bitch', 'cunt', 'faggot', 'fagot', 'retard', 'rapist', 'whore', 'porn', 'pusy', 'dickhead', 'ashole', 'couile', 'merde', 'branleur', 'trouduc', 'suceuse', 'kys'];
const WHOLE = ['con', 'cone', 'pute', 'pd', 'bite', 'chate', 'cul', 'sexe', 'sex', 'viol', 'tg', 'ss', 's', 'dick', 'cock', 'ass', 'as', 'rape', 'fag', 'negre', 'admin', 'administrateur', 'moderateur', 'moderator', 'headtrack', 'record', 'vous', 'you', 'hautlamain', 'handsup', 'latour', 'thetower', 'comete', 'comet', 'lefil', 'thewire', 'leserpent', 'thesnake', 'robot', 'invite', 'guest'];
export function checkName(raw) {
  const name = String(raw ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
  if ([...name].length < 2 || [...name].length > 16) return { error: 'name_length' };
  if (!/^[\p{Script=Latin}\d][\p{Script=Latin}\d '._-]*$/u.test(name) || !/\p{L}/u.test(name)) return { error: 'name_letters' };
  if ((name.match(/\d/g) || []).length > 5 || /\.(com|fr|net|org|io|gg|tv)$/i.test(name)) return { error: 'name_private' }; // phone numbers, addresses
  const b = bare(name); if (WHOLE.includes(b) || ANYWHERE.some((w) => b.includes(w))) return { error: 'name_refused' };
  return { name };
}
