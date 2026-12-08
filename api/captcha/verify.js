// POST /api/captcha/verify  body: { "response": "<value of headtrack-captcha-response>" }
// Demo endpoint. On your own site, call verifyResponse() in the route that receives the form.
import { verifyResponse } from '../../server/headtrack-captcha.js';
import { nonces, readJson, secret, send } from './_shared.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
  try {
    const body = await readJson(req);
    const result = await verifyResponse(body.response, { secret: secret(), nonces });
    send(res, result.success ? 200 : 400, result);
  } catch (err) {
    send(res, 400, { success: false, reason: 'malformed', error: err.message });
  }
}
