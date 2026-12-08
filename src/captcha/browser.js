/**
 * <script> build of the HeadTrack.js movement CAPTCHA (dist/headtrack-captcha.js),
 * exposed as window.HeadTrackCaptcha. Every <div class="headtrack-captcha"> in the page
 * becomes a captcha when the page has loaded. See docs/captcha.md.
 */
import { HeadTrackCaptcha, render, autoRender } from './widget.js';
import { GESTURES, CATEGORIES, pickGestures, expandGestures } from './gestures.js';

const api = { render, autoRender, HeadTrackCaptcha, GESTURES, CATEGORIES, pickGestures, expandGestures, version: '1.0.0' };

if (typeof document !== 'undefined') {
  const go = () => autoRender();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go);
  else go();
}

export default api;
