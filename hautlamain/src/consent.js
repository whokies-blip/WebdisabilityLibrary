// The cookie banner, and the visits. Nothing is counted before "Accept"; refusing is as easy as accepting, and the choice can be changed at the bottom of every page.
// The address is sent without what follows the "?" (challenge and invitation links can hold a nickname), except campaign tags (utm_).
(() => {
  const KEY = 'haut-la-main-choix', MONTHS = 183 * 864e5, fr = document.documentElement.lang === 'fr', t = (a, b) => (fr ? a : b);
  const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && Date.now() - v.at < MONTHS ? v.stats === true : null; } catch { return null; } };
  let choice = read(), loaded = false, box = null, from = null;
  window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
  window.va('beforeSend', (e) => { if (choice !== true) return null; const u = new URL(e.url); for (const k of [...u.searchParams.keys()]) if (!k.startsWith('utm_')) u.searchParams.delete(k); u.hash = ''; return { ...e, url: u.toString() }; });
  function count() { if (loaded || choice !== true) return; loaded = true; const s = document.createElement('script'); s.defer = true; s.src = '/_vercel/insights/script.js'; document.head.append(s); }
  function close() { box?.remove(); box = null; document.documentElement.classList.remove('asking'); from?.focus?.(); from = null; }
  function decide(stats) { choice = stats; try { localStorage.setItem(KEY, JSON.stringify({ stats, at: Date.now() })); } catch { /* private window: asked again next time */ } close(); count(); }
  function ask() {
    if (box) return; box = document.createElement('section'); box.className = 'ask'; box.setAttribute('role', 'region'); box.setAttribute('aria-label', t('Cookies et webcam', 'Cookies and webcam'));
    box.innerHTML = `<div><p class="ask-t">${t('Vos images ne partent jamais', 'Your pictures never leave')}</p><p>${t('Les images de votre webcam ne sont <b>jamais envoyées sur un serveur</b>. Pas de cookie publicitaire non plus. Nous aimerions seulement compter les visites : d\'accord ?', 'The pictures from your webcam are <b>never sent to a server</b>. No advertising cookies either. We would only like to count visits: is that all right?')} <a href="${t('/vie-privee#cookies', '/en/privacy#cookies')}">${t('En savoir plus', 'Learn more')}</a></p></div><div class="ask-do"><button type="button" data-v="0">${t('Refuser', 'Refuse')}</button><button type="button" data-v="1">${t('Accepter', 'Accept')}</button></div>`;
    const mine = offer(); if (mine) box.querySelector('.ask-t').before(mine); for (const b of box.querySelectorAll('button')) b.onclick = () => decide(b.dataset.v === '1'); document.body.prepend(box); document.documentElement.classList.add('asking');
  }
  /** A visitor whose browser speaks another language of the site: the same page in it, offered once, in the banner. */
  const HERE = 'fr:Kamcade en français|en:Kamcade in English|es:Kamcade en español|de:Kamcade auf Deutsch|it:Kamcade in italiano|pt:Kamcade em português|nl:Kamcade in het Nederlands'.split('|').map((x) => x.split(':'));
  function offer() { const own = document.documentElement.lang.slice(0, 2), want = (navigator.languages || [navigator.language || '']).map((l) => l.slice(0, 2).toLowerCase()).find((l) => HERE.some(([k]) => k === l)), to = want && want !== own && choice === null && document.querySelector(`.tongues a[hreflang="${want}"]`); if (!to) return null; const a = document.createElement('a'); a.className = 'mine'; a.href = to.href + location.search; a.lang = want; a.textContent = `${HERE.find(([k]) => k === want)[1]} →`; return a; }
  /** The menu of the languages closes like any menu. A challenge or an invitation is kept when the language changes. */
  function menus() { const l = [...document.querySelectorAll('details.tongues')]; addEventListener('pointerdown', (e) => { for (const m of l) if (m.open && !m.contains(e.target)) m.open = false; }); addEventListener('keydown', (e) => { if (e.key === 'Escape') for (const m of l) if (m.open) { m.open = false; m.querySelector('summary').focus(); } }); for (const a of document.querySelectorAll('.tongues a')) a.addEventListener('click', () => { a.search = location.search; }); }
  count(); const ready = () => { menus(); if (choice === null) ask(); for (const b of document.querySelectorAll('[data-cookies]')) b.onclick = () => { from = b; ask(); box.querySelector('button').focus(); }; };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
})();
