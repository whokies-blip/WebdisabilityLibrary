/**
 * Entry point of the <script> build (dist/gazeaccess.js), exposed as window.GazeAccess.
 *
 *   <script src="gazeaccess.js" data-autoinit></script>
 *
 * Optional attributes on the script tag:
 *   data-autoinit          create the instance and show the "Eye control" launcher button
 *   data-autostart         also start eye tracking immediately
 *   data-lang="fr"         interface language
 *   data-tracker="mouse"   simulate gaze with the mouse (testing)
 *   data-options='{"dwellTime":1200}'  any option as JSON
 */
import * as GA from './index.js';

const script = typeof document !== 'undefined' ? document.currentScript : null;
if (script && (script.hasAttribute('data-autoinit') || script.hasAttribute('data-autostart'))) {
  let extra = {};
  try {
    extra = JSON.parse(script.dataset.options || '{}');
  } catch (err) {
    console.error('[GazeAccess] invalid data-options JSON', err);
  }
  const opts = { ...extra };
  if (script.dataset.lang) opts.lang = script.dataset.lang;
  if (script.dataset.tracker) opts.tracker = script.dataset.tracker;
  const ga = GA.init(opts);
  const go = () => {
    if (script.hasAttribute('data-autostart') || (ga.options.resumeAcrossPages && ga.wasActive())) {
      ga.start().catch((err) => console.warn('[GazeAccess]', err));
    }
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', go, { once: true });
  else go();
}

export default GA;
