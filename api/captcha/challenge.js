// GET /api/captcha/challenge?gestures=head,face,hands&steps=3
// Returns { token, steps, expiresAt } for the HeadTrack.js captcha widget (data-challenge-url).
import { createChallenge } from '../../server/headtrack-captcha.js';
import { secret, send } from './_shared.js';

export default function handler(req, res) {
  if (req.method !== 'GET') return send(res, 405, { error: 'GET only' });
  try {
    const q = new URL(req.url, 'http://x').searchParams;
    const steps = Math.min(4, Math.max(2, Number(q.get('steps')) || 3));
    send(res, 200, createChallenge({ secret: secret(), steps, gestures: q.get('gestures') || undefined }));
  } catch (err) {
    send(res, 500, { error: err.message });
  }
}
