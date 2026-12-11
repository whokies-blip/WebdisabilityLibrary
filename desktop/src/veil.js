const FR = (navigator.language || '').toLowerCase().startsWith('fr');
const T = FR
  ? { nobody: ['🔒', 'Personne devant l\'écran', 'L\'écran se floute dès que vous partez. Revenez devant la caméra.'], two: ['👀', 'Quelqu\'un regarde votre écran', 'Un deuxième visage est visible derrière vous.'], stranger: ['🚫', 'Visage non reconnu', 'Cette personne n\'est pas le propriétaire de l\'ordinateur.'], verify: ['🪪', 'Vérification du visage…', 'Regardez l\'écran une seconde, visage détendu.'] }
  : { nobody: ['🔒', 'Nobody in front of the screen', 'The screen blurs as soon as you leave. Come back in front of the camera.'], two: ['👀', 'Someone is looking at your screen', 'A second face is visible behind you.'], stranger: ['🚫', 'Face not recognised', 'This person is not the owner of this computer.'], verify: ['🪪', 'Checking your face…', 'Look at the screen for a second, relaxed face.'] };
if (new URLSearchParams(location.search).get('opaque') === '1') document.body.classList.add('opaque');
window.veil.onState((s) => {
  const r = s?.blur && T[s.reason] ? T[s.reason] : null;
  if (!r) return;
  document.getElementById('em').textContent = r[0]; document.getElementById('t').textContent = r[1]; document.getElementById('s').textContent = r[2];
  document.body.dataset.reason = s.reason;
});
