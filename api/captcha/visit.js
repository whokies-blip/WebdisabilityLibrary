// GET /api/captcha/visit?token=<product challenge token>
// "Path B" of the product captcha: sends the person to the advertiser's page. The destination
// comes from the campaign stored on the server, never from the browser (no open redirect).
// This is where an ad server would count the click.
import { readChallenge } from '../../server/headtrack-captcha.js';
import { secret, send } from './_shared.js';
import { CAMPAIGNS } from './_campaigns.js';

export default function handler(req, res) {
  if (req.method !== 'GET') return send(res, 405, { error: 'GET only' });
  try {
    const token = new URL(req.url, 'http://x').searchParams.get('token');
    const ch = token && readChallenge(token, secret());
    const c = ch && ch.kind === 'product' && CAMPAIGNS[ch.campaign];
    // A link stays valid one day after the challenge, so a tab opened later still works.
    if (!c || Date.now() > ch.iat + 24 * 3600 * 1000) return send(res, 404, { error: 'unknown or expired link' });
    res.statusCode = 302;
    res.setHeader('Location', c.url + (c.url.includes('?') ? '&' : '?') + 'from=captcha');
    res.setHeader('Cache-Control', 'no-store');
    res.end();
  } catch (err) {
    send(res, 400, { error: err.message });
  }
}
