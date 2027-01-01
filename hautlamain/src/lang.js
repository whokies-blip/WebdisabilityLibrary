// Which copy of the code this is. Here it is empty: the page says French or English. build.mjs writes 'es', 'de', 'it', 'pt' or 'nl' in the copies it makes for those languages.
export const LANG = '';
/** What follows a number that says a place: 1st, 2nd, 3.º, 4e… `masc`: just before a masculine noun ("le 1er fil", "el 1.er cable"). */
export function ordinal(n, lang = LANG, masc = false) {
  if (lang === 'fr') return n === 1 ? (masc ? 'er' : 're') : 'e'; if (lang === 'nl') return 'e'; if (lang === 'de') return '.'; if (lang === 'it' || lang === 'pt') return 'º';
  const teen = n % 100 > 10 && n % 100 < 14; if (lang === 'es') return masc && !teen && (n % 10 === 1 || n % 10 === 3) ? '.er' : '.º'; return teen ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th';
}
