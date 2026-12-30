// The stage of the newer games: light, camera, rounded blocks, sparks, the drawn hand. Each game paints its own world on it.
import * as THREE from 'three';
export { THREE };
export const GREEN = '#4ade80', GOLD = '#ffd24a', RED = '#ff5c7a', clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [0, 17], [17, 18], [18, 19], [19, 20]];
export const pic = (w, h, draw) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
export const dotPic = () => pic(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(0.35, 'rgba(255,255,255,.65)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });

/** fov: how flat the picture is; tilt: how far above the middle the camera sits; shadows: the sun draws them. */
export function createStage(canvas, { fov = 26, tilt = 0.06, shadows = false, grav = 9, sparks = 900 } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(1.5, devicePixelRatio || 1)); if (shadows) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; }
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(fov, 16 / 9, 0.5, 900), hemi = new THREE.HemisphereLight('#dfe4ff', '#51406e', 1.6), sun = new THREE.DirectionalLight('#fff0d8', 2.3), rim = new THREE.DirectionalLight('#7aa7ff', 0.8); sun.position.set(-7, 12, 12); rim.position.set(8, 3, -5); scene.add(hemi, sun, sun.target, rim);
  if (shadows) { sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; }
  const uSky = { uTop: { value: new THREE.Color('#0b0b2e') }, uMid: { value: new THREE.Color('#2a2458') }, uLow: { value: new THREE.Color('#5a3a78') }, uHor: { value: 0.35 } }, sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: uSky, depthTest: false, depthWrite: false, fog: false, vertexShader: 'varying float h; void main(){ h=uv.y; gl_Position=vec4(position.xy,1.,1.); }', fragmentShader: 'uniform vec3 uTop,uMid,uLow; uniform float uHor; varying float h; void main(){ vec3 c=h<uHor?mix(uLow,uMid,h/uHor):mix(uMid,uTop,(h-uHor)/(1.-uHor)); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' })); sky.frustumCulled = false; sky.renderOrder = -100; scene.add(sky);
  const dot = dotPic(), plane = new THREE.PlaneGeometry(1, 1);

  // ---- Rounded blocks and balls
  const shapes = new Map();
  function block(w, h, depth = 1.6, r = 0.07) { const k = `${w.toFixed(2)} ${h.toFixed(2)} ${depth} ${r}`; if (!shapes.has(k)) { const q = Math.min(r, w / 3, h / 3), b = Math.min(0.04, q / 2), a = w / 2 - b, c = h / 2 - b, s = new THREE.Shape(); s.moveTo(-a + q, -c); s.lineTo(a - q, -c); s.quadraticCurveTo(a, -c, a, -c + q); s.lineTo(a, c - q); s.quadraticCurveTo(a, c, a - q, c); s.lineTo(-a + q, c); s.quadraticCurveTo(-a, c, -a, c - q); s.lineTo(-a, -c + q); s.quadraticCurveTo(-a, -c, -a + q, -c); const g = new THREE.ExtrudeGeometry(s, { depth: depth - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 4 }); g.translate(0, 0, -depth / 2 + b); shapes.set(k, g); } return shapes.get(k); }
  const mesh = (geo, mat, cast = shadows) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = shadows; return m; };

  // ---- Sparks
  const pos = new Float32Array(sparks * 3).fill(1e5), col = new Float32Array(sparks * 3), vel = new Float32Array(sparks * 3), life = new Float32Array(sparks), C = new THREE.Color(), pg = new THREE.BufferGeometry(); let next = 0; pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3)); const dustM = new THREE.PointsMaterial({ size: 0.34, map: dot, vertexColors: true, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }), dust = new THREE.Points(pg, dustM); dust.frustumCulled = false; dust.renderOrder = 40; scene.add(dust);
  function burst(x, y, color, n = 20, speed = 4, { up = 0, z = 1, wide = 0 } = {}) { C.set(color); for (let i = 0; i < n; i++) { const k = next = (next + 1) % sparks, a = Math.random() * 6.283, s = speed * (0.25 + Math.random()); pos.set([x + (Math.random() - 0.5) * wide, y + (Math.random() - 0.5) * wide, z], k * 3); vel.set([Math.cos(a) * s, Math.sin(a) * s + up, Math.random() * speed * 0.5], k * 3); col.set([C.r, C.g, C.b], k * 3); life[k] = 0.35 + Math.random() * 0.6; } }

  // ---- The drawn hand
  const gloveM = new THREE.MeshBasicMaterial({ color: '#dff7ff', transparent: true, opacity: 0.85, depthTest: false, fog: false }), joints = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), gloveM, 21), bones = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8), gloveM, BONES.length), palm = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#dff7ff', transparent: true, opacity: 0.85, depthTest: false, side: THREE.DoubleSide, fog: false })), glove = new THREE.Group(); palm.geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(15), 3)); palm.geometry.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4]); glove.add(palm, bones, joints); scene.add(glove); for (const m of [joints, bones, palm]) { m.frustumCulled = false; m.renderOrder = 90; }
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), O = new THREE.Vector3(), D = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), P = Array.from({ length: 21 }, () => new THREE.Vector3());
  /** h: a described hand or null; at (x, y) goes the point between the thumb and the index, or the tip of the index. */
  function hand(h, x, y, { hold = false, size = 1.5, tip = false, z = 1.6 } = {}) {
    glove.visible = !!h; if (!h) return; const L = h.landmarks, k = size / (h.size || 0.2), a = h.aspect || 1, w = h.gesture === 'fist' ? 0.4 : 1, cx = tip ? L[8].x : ((L[4].x + L[8].x) / 2) * w + h.x * (1 - w), cy = tip ? L[8].y : ((L[4].y + L[8].y) / 2) * w + h.y * (1 - w), f = size / 1.5;
    L.forEach((p, i) => { P[i].set((p.x - cx) * a * k, -(p.y - cy) * k, 0); joints.setMatrixAt(i, M4.compose(P[i], Q.identity(), V.setScalar(([4, 8, 12, 16, 20].includes(i) ? 0.12 : 0.13) * f))); });
    BONES.forEach(([i, j], n) => { V.subVectors(P[j], P[i]); const l = V.length() || 1e-3; Q.setFromUnitVectors(UP, V.divideScalar(l)); bones.setMatrixAt(n, M4.compose(D.addVectors(P[i], P[j]).multiplyScalar(0.5), Q, O.set(0.115 * f, l, 0.115 * f))); });
    const g = palm.geometry.attributes.position; [0, 5, 9, 13, 17].forEach((i, n) => g.setXYZ(n, P[i].x, P[i].y, 0)); g.needsUpdate = true; joints.instanceMatrix.needsUpdate = bones.instanceMatrix.needsUpdate = true; glove.position.set(x, y, z); glove.rotation.z = turned ? -Math.PI / 2 : 0; gloveM.color.set(hold ? '#c9ffdb' : '#dff7ff'); palm.material.color.copy(gloveM.color);
  }

  // ---- Lines between two points, and a label
  const rodG = new THREE.CylinderGeometry(1, 1, 1, 8), A = new THREE.Vector3(), B = new THREE.Vector3(); const rod = (material) => { const m = mesh(rodG, material, false); scene.add(m); return m; }, stretch = (m, ax, ay, bx, by, r = 0.05, z = 0, z2 = z) => { A.set(ax, ay, z); B.set(bx, by, z2); D.subVectors(B, A); const l = D.length() || 1e-3; m.position.addVectors(A, B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(UP, D.divideScalar(l)); m.scale.set(r, l, r); m.visible = true; };
  function tag(text, color, height = 0.7) { const map = pic(640, 96, (c) => { c.font = '800 54px Unbounded, system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 12; c.strokeStyle = 'rgba(8,5,30,.85)'; c.lineJoin = 'round'; c.strokeText(text, 320, 50, 620); c.fillStyle = color; c.fillText(text, 320, 50, 620); }), s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, fog: false })); s.scale.set((height * 640) / 96, height, 1); s.renderOrder = 60; return s; }
  // Words that rise and fade: points won, right where it happened
  let floats = []; function rise(text, x, y, color = '#fff', height = 0.7) { const s = tag(text, color, height); s.position.set(x, y, 2); scene.add(s); floats.push({ s, t: 0 }); if (floats.length > 14) gone(floats.shift()); } const gone = (f) => { scene.remove(f.s); f.s.material.map.dispose(); f.s.material.dispose(); };

  // ---- Camera
  const cam = { x: 0, y: 0, d: 30, tx: 0, ty: 0, td: 30, first: true }; let aspect = 16 / 9, shake = 0, side = 0, turned = false; const half = Math.tan((fov * Math.PI) / 360);
  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = aspect = w / h; camera.updateProjectionMatrix(); } new ResizeObserver(resize).observe(canvas); resize();
  /** Where to look: the middle, and how much must stay in sight. */
  function look(x, y, w, h, quick = false) { cam.tx = x; cam.ty = y; cam.td = Math.max(h / 2 / half, w / 2 / half / aspect); if (quick || cam.first) { cam.x = x; cam.y = y; cam.d = cam.td; cam.first = false; } }
  function render(dt, { push = 0, rate = 5 } = {}) {
    const k = Math.min(1, dt * rate); cam.x += (cam.tx - cam.x) * k; cam.y += (cam.ty - cam.y) * k; cam.d += (cam.td - cam.d) * k; side = push; shake = Math.max(0, shake - dt * 1.5); const sx = (Math.random() - 0.5) * shake * 0.7, sy = (Math.random() - 0.5) * shake * 0.7, px = cam.x - side * cam.d * half * aspect;
    camera.up.set(turned ? 1 : 0, turned ? 0 : 1, 0); camera.position.set(px + sx + (turned ? cam.d * tilt : 0), cam.y + sy + (turned ? 0 : cam.d * tilt), cam.d); camera.lookAt(px + sx * 0.5, cam.y + sy, 0); camera.updateMatrixWorld(); if (shadows) { sun.target.position.set(cam.x, cam.y, 0); sun.position.set(cam.x - 7, cam.y + 13, 13); const s = sun.shadow.camera, r = Math.max(8, cam.d * half * Math.max(1, Math.min(2, aspect)) * 1.05); if (Math.abs(s.right - r) > 0.5) { s.left = -r; s.right = r; s.top = r; s.bottom = -r; s.near = 1; s.far = 60; s.updateProjectionMatrix(); } }
    for (let i = 0; i < sparks; i++) if (life[i] > 0) { life[i] -= dt; if (life[i] <= 0) pos[i * 3 + 1] = 1e5; else { vel[i * 3 + 1] -= grav * dt; for (let j = 0; j < 3; j++) pos[i * 3 + j] += vel[i * 3 + j] * dt; } } pg.attributes.position.needsUpdate = pg.attributes.color.needsUpdate = true;
    floats = floats.filter((f) => { f.t += dt; f.s.position[turned ? 'x' : 'y'] += dt * (1.5 - f.t); f.s.material.opacity = clamp((1.25 - f.t) * 3, 0, 1); const q = 1 + 0.4 * Math.max(0, 1 - f.t * 7); f.s.scale.set((f.s.userData.h ??= f.s.scale.y) * q * (640 / 96), f.s.userData.h * q, 1); if (f.t > 1.25) { gone(f); return false; } return true; }); renderer.render(scene, camera);
  }
  const ray = new THREE.Raycaster(), flat = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), W2 = new THREE.Vector2();
  return {
    THREE, scene, camera, renderer, sun, hemi, rim, dot, plane, block, mesh, burst, hand, rod, stretch, tag, rise, look, render, GREEN, GOLD, RED, cam, get aspect() { return aspect; }, get wide() { return 2 * cam.d * half * aspect; }, get high() { return 2 * cam.d * half; }, get glove() { return glove; },
    sky(top, mid, low, hor = 0.35) { uSky.uTop.value.set(top); uSky.uMid.value.set(mid); uSky.uLow.value.set(low); uSky.uHor.value = hor; }, shake(v) { shake = Math.max(shake, v); }, calm() { life.fill(0); pos.fill(1e5); shake = 0; floats.forEach(gone); floats = []; cam.first = true; }, sparks: dustM,
    /** Phone held upright: the game's left-to-right becomes bottom-to-top. */
    turn(v) { turned = v; }, get turned() { return turned; },
    /** The place in the game under a point of the picture (-1…1 each way). */
    point(u, v) { ray.setFromCamera(W2.set(u, v), camera); const p = ray.ray.intersectPlane(flat, new THREE.Vector3()); return p ? { x: p.x, y: p.y } : { x: 0, y: 0 }; },
  };
}
