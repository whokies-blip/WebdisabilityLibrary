// The brands that present a game, and when. Written by tools/partner.mjs; empty: nothing is shown anywhere.
// { id, name, link, from, to (days in Paris, 20270201), games: ['panier', …] or '*', color, logo: '/partners/x.svg' or '', line: [French, English], key: fingerprint of the key of their report }
export const CAMPAIGNS = [
];
/** The campaign of a game on a day, or null. The first one in the list wins. */
export const active = (list, game, day) => list.find((c) => c.from <= day && day <= c.to && (c.games === '*' || c.games.includes(game))) || null;
