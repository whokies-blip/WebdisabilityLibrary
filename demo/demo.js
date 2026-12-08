/* Shared demo bootstrap: creates the GazeAccess instance with the demo's preferences. */
(function () {
  const prefs = JSON.parse(localStorage.getItem('gazeaccess-demo') || '{}');
  // Bilingual pages (<span lang="fr"> / <span lang="en">): show the saved or browser language.
  const lang = (prefs.lang || navigator.language || 'en').slice(0, 2) === 'fr' ? 'fr' : 'en';
  document.documentElement.dataset.lang = lang;
  window.demoPrefs = prefs;
  window.saveDemoPrefs = (patch) => {
    Object.assign(prefs, patch);
    localStorage.setItem('gazeaccess-demo', JSON.stringify(prefs));
  };
  const ga = GazeAccess.init({
    tracker: prefs.tracker || 'webcam',
    lang: prefs.lang || navigator.language,
    mouseJitter: prefs.mouseJitter ?? 18,
    cameraPreview: true,
  });
  window.ga = ga;
  // The demo always starts with head movement (no calibration) unless eye tracking was chosen
  // in the advanced settings.
  if (!prefs.eyeMode) ga.options.inputMode = 'head';
  // Head control turns on by itself on every page of the test site, unless the person
  // stopped it in this tab (then it stays off until they turn it on again).
  const OFF = 'headtrack-demo-off';
  const stop = ga.stop.bind(ga);
  ga.stop = (...args) => {
    sessionStorage.setItem(OFF, '1');
    return stop(...args);
  };
  ga.on('state', ({ state }) => {
    if (state === 'running') sessionStorage.removeItem(OFF);
  });
  const autostart = prefs.autostart !== false && sessionStorage.getItem(OFF) !== '1';
  if (autostart || (ga.options.resumeAcrossPages && ga.wasActive())) ga.start().catch((e) => console.warn(e));

  // Highlight current page in the nav.
  const here = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('header.site nav a').forEach((a) => {
    if (a.getAttribute('href') === here) a.setAttribute('aria-current', 'page');
  });
})();
