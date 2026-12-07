/* Shared demo bootstrap: creates the GazeAccess instance with the demo's preferences. */
(function () {
  const prefs = JSON.parse(localStorage.getItem('gazeaccess-demo') || '{}');
  window.demoPrefs = prefs;
  window.saveDemoPrefs = (patch) => {
    Object.assign(prefs, patch);
    localStorage.setItem('gazeaccess-demo', JSON.stringify(prefs));
  };
  const ga = GazeAccess.init({
    tracker: prefs.tracker || 'webcam',
    lang: prefs.lang || navigator.language,
    mouseJitter: prefs.mouseJitter ?? 18,
  });
  window.ga = ga;
  // The demo always starts with head movement (no calibration) unless eye tracking was chosen
  // in the advanced settings.
  if (!prefs.eyeMode) ga.options.inputMode = 'head';
  // Continue eye control when moving from one page of the site to another.
  if (ga.options.resumeAcrossPages && ga.wasActive()) ga.start().catch((e) => console.warn(e));

  // Highlight current page in the nav.
  const here = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('header.site nav a').forEach((a) => {
    if (a.getAttribute('href') === here) a.setAttribute('aria-current', 'page');
  });
})();
