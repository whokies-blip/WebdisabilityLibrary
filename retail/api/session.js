import { ACCOUNTS } from '../lib/accounts.js';
/** Opens the client space with a demonstration account. */
export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: { code: 'method_not_allowed', message: 'Utilisez POST.' } }); }
  let b = req.body; try { if (typeof b === 'string') b = JSON.parse(b); } catch { b = null; }
  const a = ACCOUNTS.find((x) => x.email === String(b?.email ?? '').trim().toLowerCase() && x.password === String(b?.password ?? ''));
  if (!a) return res.status(401).json({ error: { code: 'wrong_credentials', message: 'E-mail ou mot de passe incorrect.' } });
  res.status(200).json({ key: a.key, role: a.role, name: a.name, demo: true });
}
