/* Shared by the hand demos: a mirrored camera view with the hands drawn over it.
 *   const stage = HandStage(element, { draw(ctx, hands, box) {…}, video: 0.6 });
 * box maps hand coordinates (0..1, mirrored) to canvas pixels: box.px(p) → [x, y]. */
window.HandStage = function (el, o = {}) {
  const { t } = window.SC;
  el.classList.add('hstage');
  el.innerHTML = `<video muted playsinline autoplay></video><canvas></canvas><div class="hs-msg"></div>`;
  if (o.video !== undefined) el.style.setProperty('--video-opacity', o.video);
  const video = el.querySelector('video');
  const canvas = el.querySelector('canvas');
  const msg = el.querySelector('.hs-msg');
  const ctx = canvas.getContext('2d');
  const ga = window.ga;
  let hands = [];
  let lastSeen = 0;
  const box = { W: 0, H: 0, ox: 0, oy: 0, w: 0, h: 0, px: (p) => [box.ox + p.x * box.w, box.oy + p.y * box.h] };

  function layout() {
    const r = el.getBoundingClientRect();
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    box.W = canvas.width; box.H = canvas.height;
    // The video covers the box: map the camera image the same way.
    const vw = video.videoWidth || box.W, vh = video.videoHeight || box.H;
    const s = Math.max(box.W / vw, box.H / vh);
    box.w = vw * s; box.h = vh * s;
    box.ox = (box.W - box.w) / 2; box.oy = (box.H - box.h) / 2;
  }
  new ResizeObserver(layout).observe(el);
  video.addEventListener('loadedmetadata', layout);

  ga?.on('state', ({ state }) => {
    const stream = ga.tracker?.stream;
    if (state === 'running' && stream) { video.srcObject = stream; video.hidden = false; }
    if (state === 'idle') { video.srcObject = null; video.hidden = true; }
    render();
  });

  function render() {
    ctx.clearRect(0, 0, box.W, box.H);
    if (o.under) o.under(ctx, hands, box);
    if (o.skeleton !== false) {
      for (const h of hands) {
        ctx.save();
        ctx.translate(box.ox, box.oy);
        GazeAccess.drawHand(ctx, h, { width: box.w, height: box.h, lineWidth: Math.max(3, box.W / 180), color: o.color });
        ctx.restore();
      }
    }
    if (o.draw) o.draw(ctx, hands, box);
    const running = ga && ga.state !== 'idle';
    msg.hidden = running && (hands.length || performance.now() - lastSeen < 800);
    msg.textContent = running ? t('✋ Montrez votre main à la caméra', '✋ Show your hand to the camera') : t('Cliquez sur ▶ Démarrer en haut', 'Click ▶ Start at the top');
  }
  ga?.on('hand', (e) => {
    hands = o.transform ? o.transform(e.hands) : e.hands;
    if (hands.length) lastSeen = performance.now();
    if (o.onHands) o.onHands(hands, e.t);
    render();
  });
  layout();
  render();
  return { el, canvas, ctx, box, render, get hands() { return hands; } };
};
