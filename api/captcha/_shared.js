// Shared by the two demo endpoints. Works on Vercel (Node functions) and with scripts/serve.js.
import { createMemoryNonceStore } from '../../server/headtrack-captcha.js';

export const nonces = createMemoryNonceStore();

export function secret() {
  const s = process.env.HEADTRACK_CAPTCHA_SECRET;
  if (s) return s;
  if (process.env.VERCEL) throw new Error('HEADTRACK_CAPTCHA_SECRET is not set');
  return 'local-development-secret-not-for-production';
}

export function send(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}

export async function readJson(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 64 * 1024) throw new Error('body too large');
  }
  return JSON.parse(raw || '{}');
}
