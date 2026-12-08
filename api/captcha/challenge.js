// GET /api/captcha/challenge?gestures=head,face,hands&steps=3
//   → { token, steps, expiresAt } for the movement captcha.
// GET /api/captcha/challenge?mode=product[&campaign=nomade][&lang=fr]
//   → { token, kind: 'product', layout, holdMs, product, visitUrl, expiresAt } for the product captcha.
import { createChallenge, createProductChallenge } from '../../server/headtrack-captcha.js';
import { secret, send } from './_shared.js';
import { CAMPAIGNS, localized } from './_campaigns.js';

export default function handler(req, res) {
  if (req.method !== 'GET') return send(res, 405, { error: 'GET only' });
  try {
    const q = new URL(req.url, 'http://x').searchParams;
    if (q.get('mode') === 'product') {
      const ids = Object.keys(CAMPAIGNS);
      const c = CAMPAIGNS[q.get('campaign')] || CAMPAIGNS[ids[Math.floor(Math.random() * ids.length)]];
      const lang = q.get('lang') === 'fr' ? 'fr' : 'en';
      const ch = createProductChallenge({ secret: secret(), campaign: localized(c, lang) });
      return send(res, 200, { ...ch, visitUrl: `/api/captcha/visit?token=${encodeURIComponent(ch.token)}` });
    }
    const steps = Math.min(4, Math.max(2, Number(q.get('steps')) || 3));
    send(res, 200, createChallenge({ secret: secret(), steps, gestures: q.get('gestures') || undefined }));
  } catch (err) {
    send(res, 500, { error: err.message });
  }
}
