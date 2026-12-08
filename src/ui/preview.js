/**
 * Small mirrored webcam preview, so people can see their head while they use eye or head
 * control (option `cameraPreview`). It shows the same camera stream (nothing new is captured),
 * a few face landmarks, and a green / red frame for "face found" / "no face".
 * The helper can drag it with a mouse and fold it into a small button.
 */
import { HAND_CONNECTIONS } from '../core/hands.js';

const SPOTS = ['bottom-left', 'bottom-right', 'top-left', 'top-right'];
// A light outline of the face: jaw, eyes, eyebrows, nose bridge, lips.
const OUTLINE = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150,
  136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109, 33, 160, 158, 133, 153, 144, 362, 385, 387, 263, 373,
  380, 70, 63, 105, 66, 107, 336, 296, 334, 293, 300, 168, 6, 197, 195, 5, 61, 40, 37, 0, 267, 270, 291, 321, 314,
  17, 84, 91, 468, 473,
];

export class CameraPreview {
  /**
   * @param {object} o
   * @param {HTMLElement} o.container element of the library's shadow root
   * @param {MediaStream} o.stream camera stream
   * @param {string|boolean} [o.position] one of SPOTS (true = bottom-left)
   * @param {number} [o.bottomOffset] extra space at the bottom (e.g. above the launcher button)
   * @param {object} o.strings { previewNoFace, previewHide, previewShow }
   */
  constructor({ container, stream, position = true, bottomOffset = 0, strings, handsOnly = false }) {
    this.strings = strings;
    this.handsOnly = handsOnly;
    const spot = SPOTS.includes(position) ? position : 'bottom-left';
    const box = document.createElement('div');
    box.className = `cam ${spot}`;
    if (spot.startsWith('bottom')) box.style.bottom = `${16 + bottomOffset}px`;
    box.innerHTML = `<video muted playsinline autoplay></video><canvas></canvas>
      <span class="cam-tag"></span>
      <button class="cam-fold" type="button" aria-label="${strings.previewHide}" title="${strings.previewHide}">–</button>`;
    container.append(box);
    this.box = box;
    this.video = box.querySelector('video');
    this.canvas = box.querySelector('canvas');
    this.tag = box.querySelector('.cam-tag');
    this.video.srcObject = stream;
    this.video.play?.().catch(() => {});

    const fold = box.querySelector('.cam-fold');
    fold.onclick = (e) => {
      e.stopPropagation();
      const folded = box.classList.toggle('folded');
      fold.textContent = folded ? '📷' : '–';
      fold.title = fold.ariaLabel = folded ? strings.previewShow : strings.previewHide;
    };
    this._drag(box);
  }

  /** Drag with a mouse or a finger (the helper can move it out of the way). */
  _drag(box) {
    let start = null;
    box.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.cam-fold')) return;
      const r = box.getBoundingClientRect();
      start = { x: e.clientX - r.left, y: e.clientY - r.top, id: e.pointerId };
      box.setPointerCapture(e.pointerId);
    });
    box.addEventListener('pointermove', (e) => {
      if (!start || e.pointerId !== start.id) return;
      const x = Math.min(innerWidth - box.offsetWidth, Math.max(0, e.clientX - start.x));
      const y = Math.min(innerHeight - box.offsetHeight, Math.max(0, e.clientY - start.y));
      Object.assign(box.style, { left: `${x}px`, top: `${y}px`, right: 'auto', bottom: 'auto' });
    });
    const end = () => (start = null);
    box.addEventListener('pointerup', end);
    box.addEventListener('pointercancel', end);
  }

  /** Called with every tracker frame. */
  update(frame, hidden = false) {
    this.box.classList.toggle('hidden', hidden);
    if (hidden || this.box.classList.contains('folded')) return;
    const hands = frame.hands || [];
    const found = this.handsOnly ? hands.length > 0 : !!frame.face;
    this.box.classList.toggle('found', found);
    this.box.classList.toggle('lost', !found);
    const n = frame.faceCount || 0;
    this.tag.textContent = !found
      ? (this.handsOnly ? this.strings.previewNoHand : this.strings.previewNoFace)
      : !this.handsOnly && n > 1 ? `👥 ${n}` : '';
    const c = this.canvas;
    const w = this.box.clientWidth;
    const h = this.box.clientHeight;
    if (c.width !== w * 2) {
      c.width = w * 2;
      c.height = h * 2;
    }
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    // The video fills the box (object-fit: cover): map landmark coordinates the same way.
    const vw = this.video.videoWidth || 640;
    const vh = this.video.videoHeight || 480;
    const s = Math.max(c.width / vw, c.height / vh);
    const ox = (c.width - vw * s) / 2;
    const oy = (c.height - vh * s) / 2;
    const px = (p) => [c.width - (ox + p.x * vw * s), oy + p.y * vh * s]; // mirrored
    // Hands (their landmarks are already mirrored).
    if (hands.length) {
      ctx.strokeStyle = 'rgba(120, 255, 170, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (const h of hands) {
        for (const [a, b] of HAND_CONNECTIONS) {
          const [x1, y1] = px({ x: 1 - h.landmarks[a].x, y: h.landmarks[a].y });
          const [x2, y2] = px({ x: 1 - h.landmarks[b].x, y: h.landmarks[b].y });
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
        }
      }
      ctx.stroke();
    }
    const lm = frame.landmarks;
    if (!lm) return;
    ctx.fillStyle = 'rgba(120, 220, 255, 0.85)';
    for (const i of OUTLINE) {
      const p = lm[i];
      if (!p) continue;
      const [x, y] = px(p);
      ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
    }
    const nose = lm[1];
    if (nose) {
      const [x, y] = px(nose);
      ctx.fillStyle = '#ffd400';
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  destroy() {
    this.video.srcObject = null;
    this.box.remove();
  }
}
