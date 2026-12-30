// Vercel Web Analytics: counts page views, without cookies. The address is sent without what follows the "?" (challenge and invitation links can hold a nickname), except campaign tags (utm_).
window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
window.va('beforeSend', (e) => { const u = new URL(e.url); for (const k of [...u.searchParams.keys()]) if (!k.startsWith('utm_')) u.searchParams.delete(k); u.hash = ''; return { ...e, url: u.toString() }; });
