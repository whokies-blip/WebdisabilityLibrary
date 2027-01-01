// A new key for the admin page (/admin): node tools/admin.mjs, then build, commit and deploy. The former link stops working.
// The private link is printed once; only the fingerprint of the key is kept in the code.
import fs from 'node:fs'; import crypto from 'node:crypto'; const key = crypto.randomBytes(18).toString('base64url');
fs.writeFileSync(new URL('../lib/admin-key.js', import.meta.url), `// Written by tools/admin.mjs: the fingerprint of the key that opens /admin.\nexport const ADMIN = '${crypto.createHash('sha256').update(key).digest('hex')}';\n`); console.log(`${process.env.SITE || 'https://haut-la-main.vercel.app'}/admin#${key}`);
