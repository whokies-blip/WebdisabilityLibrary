// Public demonstration accounts: they only open made-up data. Real customer accounts need a database and are not handled here.
export const ACCOUNTS = [
  { email: 'boutique@demo.example', password: 'boutique', role: 'store', name: 'Lyon Bellecour', key: 'demo_store_lyon', stores: ['st_lyon'] },
  { email: 'enseigne@demo.example', password: 'enseigne', role: 'chain', name: 'Maison Lumen', key: 'demo_chain_lumen', stores: null },
];
export const WEBHOOK_SECRET = 'whsec_demo_headtrack_retail'; // public on purpose: lets developers test their signature check
