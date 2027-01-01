// How many runs are played: counted after five seconds of real play, once per run. Only the game, the language of the page, and hand or mouse are sent;
// the server adds the country. No cookie, no name, no number for the visitor, and the count does not know who played.
export function watchRuns(game, id, lang, mode, send = (b) => navigator.sendBeacon('/api/run', new Blob([JSON.stringify(b)], { type: 'application/json' }))) {
  if (navigator.webdriver) return null; let run = null, t = 0, sent = false; // test robots are not players
  return setInterval(() => { if (game.state !== 'play' || document.hidden) return; if (game.S !== run) { run = game.S; t = 0; sent = false; } if (sent || game.waiting || ++t < 5) return; sent = true; try { send({ game: id, lang, mode }); } catch { /* not counted */ } }, 1000);
}
