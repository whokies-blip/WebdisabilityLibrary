const $ = (id) => document.getElementById(id);
if (new URLSearchParams(location.search).has('needed')) $('needed').hidden = false;

async function check() {
  try {
    const p = await navigator.permissions.query({ name: 'camera' });
    if (p.state === 'granted') $('status').textContent = '✅ The camera is allowed. You can start head control from the extension icon.';
  } catch {
    /* not supported */
  }
}

$('allow').addEventListener('click', async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    const v = $('v');
    v.srcObject = stream;
    v.hidden = false;
    $('status').textContent = '✅ Camera allowed. You can close this tab and start head control from the extension icon.';
    setTimeout(() => {
      stream.getTracks().forEach((t) => t.stop());
      v.hidden = true;
    }, 4000);
  } catch (e) {
    $('status').textContent = '❌ ' + (e.name === 'NotAllowedError'
      ? 'Permission refused. Click the camera icon in the address bar to allow it, then try again.'
      : e.name === 'NotFoundError' ? 'No camera found.' : e.message);
  }
});
check();
