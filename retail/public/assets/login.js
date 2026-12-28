const $ = (i) => document.getElementById(i);
$('f').onsubmit = async (e) => {
  e.preventDefault(); $('err').textContent = ''; $('go').disabled = true;
  try { const r = await fetch('/api/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: $('e').value, password: $('p').value }) }), d = await r.json(); if (r.ok) { sessionStorage.setItem('htr', JSON.stringify(d)); location.href = '/espace'; return; } $('err').textContent = d.error.message; $('p').focus(); $('p').select(); } catch { $('err').textContent = 'Connexion impossible. Vérifiez votre réseau, puis réessayez.'; }
  $('go').disabled = false;
};
document.querySelectorAll('[data-e]').forEach((b) => { b.onclick = () => { $('e').value = b.dataset.e; $('p').value = b.dataset.p; $('f').requestSubmit(); }; });
