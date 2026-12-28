const $ = (i) => document.getElementById(i), PATHS = ['/summary?days=7', '/products?days=7', '/visits?limit=1&bought=true', '/visits?limit=2&order=desc', '/members?limit=3', '/members?limit=3&format=hubspot', '/products?format=csv', '/stores', '/cameras', '/visits?store=st_paris&limit=1', '/visits?date=hier'];
$('t-path').innerHTML = PATHS.map((p) => `<option>${p.replaceAll('&', '&amp;')}</option>`).join('');
$('try').onsubmit = async (e) => {
  e.preventDefault(); $('t-st').textContent = 'Envoi…'; const t = performance.now();
  try { const r = await fetch('/api/v1' + $('t-path').value, { headers: { Authorization: 'Bearer ' + $('t-key').value } }), csv = r.headers.get('content-type').includes('csv'), x = await r.text(); $('t-st').textContent = `Réponse ${r.status} en ${Math.round(performance.now() - t)} ms${r.ok ? '' : ' : cette erreur est normale, elle montre le format des erreurs'}`; $('t-out').textContent = csv ? x : JSON.stringify(JSON.parse(x), null, 2); $('t-out').scrollTop = 0; } catch { $('t-st').textContent = 'Pas de réponse. Vérifiez votre connexion, puis réessayez.'; }
};
$('hook').onsubmit = async (e) => {
  e.preventDefault(); $('h-st').textContent = 'Envoi…';
  try { const r = await fetch('/api/v1/webhooks/test', { method: 'POST', headers: { Authorization: 'Bearer demo_store_lyon', 'Content-Type': 'application/json' }, body: JSON.stringify({ type: $('h-type').value }) }), d = await r.json(); $('h-st').textContent = 'Le texte à vérifier est « body », tel quel, sans le reformater.'; $('h-out').textContent = `HeadTrack-Signature: ${d.headers['HeadTrack-Signature']}\n\n${d.body}`; } catch { $('h-st').textContent = 'Pas de réponse. Vérifiez votre connexion, puis réessayez.'; }
};
