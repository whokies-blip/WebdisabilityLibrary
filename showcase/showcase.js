/* Shared bootstrap of the showcase pages: language, top bar, camera / mouse simulation,
 * and the GazeAccess instance (window.ga) with the page's own options (window.SHOWCASE). */
(function () {
  const KEY = 'htd-showcase';
  const store = JSON.parse(localStorage.getItem(KEY) || '{}');
  const save = () => localStorage.setItem(KEY, JSON.stringify(store));
  const params = new URLSearchParams(location.search);
  if (params.has('mouse')) { store.mouse = params.get('mouse') !== '0'; save(); }
  if (params.has('lang')) { store.lang = params.get('lang'); save(); }
  const lang = (store.lang || navigator.language || 'en').slice(0, 2) === 'fr' ? 'fr' : 'en';
  document.documentElement.dataset.lang = lang;
  document.documentElement.lang = lang;
  const t = (fr, en) => (lang === 'fr' ? fr : en);
  const page = window.SHOWCASE || {};
  window.SC = { lang, t };

  // Top bar
  const bar = document.createElement('header');
  bar.className = 'topbar';
  const home = location.pathname.endsWith('/showcase/') || location.pathname.endsWith('/showcase/index.html');
  bar.innerHTML = `
    <a class="brand" href="index.html"><img src="logo.svg" alt=""><span>HeadTrack<b>.js</b></span></a>
    ${page.options === false ? `<nav class="nav"><a href="#demos">${t('Démos', 'Demos')}</a><a href="#how">${t('Fonctionnement', 'How it works')}</a><a href="#dev">${t('Documentation', 'Docs')}</a></nav>` : ''}
    ${page.title ? `<span class="title">/ ${t(page.title.fr, page.title.en)}</span>` : ''}
    <span class="sp"></span>
    ${page.options === false ? '' : '<span class="pill" id="sc-state">…</span>'}
    ${page.options === false ? '' : `<button class="tbtn" id="sc-mouse" data-gaze-ignore title="${t('Simuler la tête avec la souris', 'Simulate the head with the mouse')}">🖱 ${t('Sans caméra', 'No camera')}</button>`}
    ${page.options === false ? '' : `<button class="tbtn" id="sc-run" data-gaze-ignore></button>`}
    <button class="tbtn" id="sc-lang">${lang === 'fr' ? 'EN' : 'FR'}</button>
    ${home ? `<a class="tbtn gh" href="https://github.com/whokies-blip/WebdisabilityLibrary" target="_blank" rel="noopener">GitHub</a><a class="tbtn tbtn-cta" href="#start">${t('Commencer', 'Get started')}</a>` : `<a class="tbtn" href="index.html">← ${t('Toutes les démos', 'All demos')}</a>`}`;
  document.body.prepend(bar);
  bar.querySelector('#sc-lang').onclick = () => { store.lang = lang === 'fr' ? 'en' : 'fr'; save(); location.reload(); };

  // Code panel: <script type="text/plain" id="snippet"> → collapsible block.
  const snippet = document.getElementById('snippet');
  const slot = document.getElementById('code-slot');
  if (snippet && slot) {
    const d = document.createElement('details');
    d.className = 'code';
    d.innerHTML = `<summary>👩‍💻 ${t('Le code de cette démo', 'The code of this demo')}</summary><pre></pre>`;
    d.querySelector('pre').textContent = snippet.textContent.replace(/^\n/, '').replace(/\s+$/, '');
    slot.append(d);
  }

  if (page.options === false || !window.GazeAccess) return;

  const ga = GazeAccess.init({
    tracker: store.mouse ? 'mouse' : 'webcam',
    lang,
    launcher: false,
    persist: false,
    resumeAcrossPages: false,
    hotkeys: false,
    mouseJitter: 2,
    cameraPreview: 'bottom-left', // so people see their head (webcam only)
    ...page.options,
  });
  window.ga = ga;

  const pill = bar.querySelector('#sc-state');
  const run = bar.querySelector('#sc-run');
  const mouseBtn = bar.querySelector('#sc-mouse');
  mouseBtn.classList.toggle('active', !!store.mouse);
  let error = '';
  const refresh = () => {
    const s = ga.state;
    const on = s === 'running' || s === 'paused';
    pill.className = 'pill' + (on ? ' on' : error ? ' err' : '');
    pill.textContent = on
      ? (store.mouse ? t('● Simulation souris', '● Mouse simulation') : t('● Caméra active', '● Camera on'))
      : s === 'starting' ? t('Démarrage…', 'Starting…')
      : error ? t('Caméra indisponible', 'Camera unavailable') : t('Arrêté', 'Stopped');
    pill.title = error;
    run.textContent = s === 'idle' ? t('▶ Démarrer', '▶ Start') : t('■ Arrêter', '■ Stop');
  };
  ga.on('state', refresh);
  ga.on('error', (e) => { error = e?.message || String(e); refresh(); });
  run.onclick = () => {
    error = '';
    if (ga.state === 'idle') { sessionStorage.removeItem(KEY + '-off'); ga.start().catch(() => {}); }
    else { sessionStorage.setItem(KEY + '-off', '1'); ga.stop(); }
  };
  mouseBtn.onclick = () => {
    store.mouse = !store.mouse;
    save();
    location.reload();
  };
  refresh();
  // Starts by itself, unless stopped in this tab.
  if (sessionStorage.getItem(KEY + '-off') !== '1') ga.start().catch(() => {});

  // In mouse simulation, show the keys once.
  if (store.mouse && page.mouseHint !== false && !matchMedia('(pointer: coarse)').matches) {
    const tip = document.createElement('div');
    tip.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:30;background:#111115;border:1px solid #26262d;border-radius:12px;padding:10px 14px;font-size:14px;max-width:340px;color:#eef1fa';
    tip.innerHTML = page.mouseKeysOnly ? '🖱 ' + t(page.mouseKeys.fr, page.mouseKeys.en) + '.' : t(
      '🖱 La souris simule la tête. Maintenez <kbd>W</kbd> = œil gauche fermé, <kbd>R</kbd> = œil droit, <kbd>B</kbd> = clignement' + (page.mouseKeys ? ', ' + page.mouseKeys.fr : '') + '.',
      '🖱 The mouse simulates the head. Hold <kbd>W</kbd> = left eye closed, <kbd>R</kbd> = right eye, <kbd>B</kbd> = blink' + (page.mouseKeys ? ', ' + page.mouseKeys.en : '') + '.',
    );
    tip.innerHTML += ' <button class="tbtn" style="margin-left:6px;padding:2px 8px" aria-label="OK">✕</button>';
    tip.querySelector('button').onclick = () => tip.remove();
    setTimeout(() => tip.remove(), 20000);
    document.body.append(tip);
  }
})();
