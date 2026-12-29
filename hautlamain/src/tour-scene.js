// "The Tower", in pictures: a night town, a crane, a tower that climbs to space. The rules are in tour-run.js.
import * as THREE from 'three';
import { RULES, ZONES } from './tour-run.js';

const DEPTH = 2.4, GREEN = '#4ade80', GOLD = '#ffd24a', RED = '#ff5c7a';
const PAINT = ['#ff7a59', '#ffb938', '#38c6a3', '#4b8dff', '#a873ff', '#ff6fa5'];
// Sky at each zone: top, bottom, light of the scene
const SKY = [[0, '#1b1446', '#ff7e5f', 1], [10, '#141344', '#8a4fa3', 0.95], [20, '#0d1a4d', '#5b8fd6', 1.05], [35, '#060a2e', '#2b4fa8', 0.95], [50, '#02020c', '#10123a', 0.9], [75, '#010108', '#1a0f33', 0.9]];
const BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [0, 17], [17, 18], [18, 19], [19, 20]];
const pic = (w, h, draw) => { const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
let seedR = 7; const rnd = () => { seedR = (seedR * 16807) % 2147483647; return seedR / 2147483647; };

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(1.5, devicePixelRatio || 1));
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 900); scene.fog = new THREE.Fog('#8a4fa3', 40, 210);
  const hemi = new THREE.HemisphereLight('#cfd6ff', '#51406e', 1.7), sun = new THREE.DirectionalLight('#ffe2c0', 2.1), rim = new THREE.DirectionalLight('#7aa7ff', 0.9); sun.position.set(-5, 9, 11); rim.position.set(8, 2, -4); scene.add(hemi, sun, rim);

  // ---- Sky, stars, moon, clouds, town
  const uSky = { uTop: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uHor: { value: 0.55 } };
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: uSky, depthTest: false, depthWrite: false, vertexShader: 'varying float h; void main(){ h=uv.y; gl_Position=vec4(position.xy,1.,1.); }', fragmentShader: 'uniform vec3 uTop,uLow; uniform float uHor; varying float h; void main(){ gl_FragColor=vec4(mix(uLow,uTop,smoothstep(uHor-.02,uHor+.5,h)),1.);\n#include <colorspace_fragment>\n}' })); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
  const dot = pic(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(0.35, 'rgba(255,255,255,.65)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const back = new THREE.Group(); scene.add(back); // follows the camera: far away things
  const starG = new THREE.BufferGeometry(), sp = []; for (let i = 0; i < 900; i++) sp.push((rnd() - 0.5) * 560, (rnd() - 0.4) * 330, -300); starG.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); const starM = new THREE.PointsMaterial({ size: 2.2, map: dot, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }); back.add(new THREE.Points(starG, starM));
  const moon = new THREE.Mesh(new THREE.CircleGeometry(15, 48), new THREE.MeshBasicMaterial({ fog: false, map: pic(256, 256, (g) => { g.fillStyle = '#f3efdf'; g.fillRect(0, 0, 256, 256); g.fillStyle = 'rgba(160,155,150,.35)'; for (const [x, y, r] of [[80, 90, 30], [160, 70, 18], [150, 160, 40], [70, 180, 20], [200, 130, 14]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } }) })); moon.position.set(78, 60, -290); back.add(moon);
  const cloudPic = pic(256, 128, (g) => { for (let i = 0; i < 26; i++) { const x = 40 + rnd() * 176, y = 58 + (rnd() - 0.5) * 34, r = 18 + rnd() * 26, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 128); } });
  const clouds = Array.from({ length: 34 }, (_, i) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudPic, transparent: true, opacity: 0.75, depthWrite: false, fog: false })), near = i % 7 === 0, s = near ? 9 : 16 + rnd() * 26; m.scale.set(s * 2, s, 1); m.position.set((rnd() - 0.5) * 120, near ? 23 + rnd() * 16 : 17 + rnd() * 24, near ? 3.6 : -14 - rnd() * 60); m.userData.v = 0.4 + rnd() * 0.9; m.material.opacity = near ? 0.26 : 0.6; scene.add(m); return m; });
  const facade = (lit, cols, rows, base) => pic(cols * 16, rows * 16, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) { g.fillStyle = rnd() < lit ? (rnd() < 0.75 ? '#b98a58' : '#6f87b8') : 'rgba(10,8,34,.45)'; g.fillRect(x * 16 + 5, y * 16 + 4, 6, 8); } });
  const roof = new THREE.MeshBasicMaterial({ color: '#30245c' }), townMat = [0.2, 0.3, 0.13].map((l, i) => { const m = new THREE.MeshBasicMaterial({ map: facade(l, 6, 18, ['#231a4b', '#1c1641', '#2a1f53'][i]) }); return [m, m, roof, roof, m, m]; }), box = new THREE.BoxGeometry(1, 1, 1), town = new THREE.Group(); scene.add(town);
  for (const [k, mat] of townMat.entries()) { const N = 60, m = new THREE.InstancedMesh(box, mat, N), M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(); for (let i = 0; i < N; i++) { const z = -9 - rnd() * 95, w = 3 + rnd() * 5, h = 3 + rnd() * rnd() * (z < -30 ? 34 : 13); let x = (rnd() - 0.5) * (50 - z * 1.7); if (z > -22 && Math.abs(x) < 7) x += x < 0 ? -8 : 8; m.setMatrixAt(i, M.compose(p.set(x, h / 2 - 1.2, z), q, s.set(w, h, w))); } m.userData.k = k; town.add(m); }
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 400), new THREE.MeshBasicMaterial({ color: '#1a1440' })); ground.rotation.x = -Math.PI / 2; ground.position.set(0, -1.2, -120); town.add(ground);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.2, DEPTH + 1.2), new THREE.MeshStandardMaterial({ color: '#8d86b8', roughness: 0.9 })); slab.position.y = -0.6; scene.add(slab);

  // ---- Floors
  const shapes = new Map(), mats = new Map(), glow = new Map();
  function shape(w) {
    if (!shapes.has(w)) { const r = 0.1, a = w / 2 - 0.04, b = 0.46, s = new THREE.Shape(); s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); const g = new THREE.ExtrudeGeometry(s, { depth: DEPTH - 0.08, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 4 }); g.translate(0, 0.5, -DEPTH / 2 + 0.04); shapes.set(w, g); }
    return shapes.get(w);
  }
  const front = (w, lit) => { const k = `${w} ${lit}`; if (!glow.has(k)) { const n = Math.max(2, Math.round(w / 0.62)), t = pic(n * 64, 128, (g, W, H) => { g.clearRect(0, 0, W, H); for (let i = 0; i < n; i++) { const on = lit === 2 || (lit === 1 && (i * 7 + n) % 3 !== 0), x = i * 64 + 13; g.fillStyle = on ? '#ffe7a6' : '#1d1840'; g.beginPath(); g.roundRect(x, 26, 38, 70, 7); g.fill(); if (on) { g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(x + 5, 32, 11, 58); } g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x - 4, 98, 46, 7); } }); glow.set(k, new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false })); } return glow.get(k); };
  const paint = (b) => { const k = b.kind === 'steel' ? 'steel' : b.kind === 'gold' ? 'gold' : PAINT[(b.hue + Math.floor(b.n / 6)) % PAINT.length]; if (!mats.has(k)) mats.set(k, k === 'steel' ? new THREE.MeshStandardMaterial({ color: '#aebbd0', metalness: 0.25, roughness: 0.3 }) : k === 'gold' ? new THREE.MeshStandardMaterial({ color: '#ffc21f', metalness: 0.2, roughness: 0.25, emissive: '#8a5a00', emissiveIntensity: 0.7 }) : new THREE.MeshStandardMaterial({ color: k, roughness: 0.62 })); return mats.get(k); };
  const plane = new THREE.PlaneGeometry(1, 1);
  function floor(b, lit = 0) { const g = new THREE.Group(), m = new THREE.Mesh(shape(b.w), paint(b)), f = new THREE.Mesh(plane, front(b.w, lit)); f.scale.set(b.w - 0.3, 0.86, 1); f.position.set(0, 0.5, DEPTH / 2 + 0.05); g.add(m, f); g.userData = { b, f }; return g; }
  const light = (g, lit) => { g.userData.f.material = front(g.userData.b.w, lit); };
  const cementM = new THREE.MeshBasicMaterial({ color: GOLD });

  // ---- Crane, ropes, landing light, glove
  const ropeM = new THREE.MeshBasicMaterial({ color: '#efeaff' }), rod = new THREE.CylinderGeometry(0.035, 0.035, 1, 6), ropes = [0, 1, 2].map(() => { const m = new THREE.Mesh(rod, ropeM); scene.add(m); return m; }), hook = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 8, 24), new THREE.MeshBasicMaterial({ color: '#fff' })), ring = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.045, 8, 48), new THREE.MeshBasicMaterial({ color: GREEN, transparent: true })), timer = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.08, 72, 1, Math.PI / 2, Math.PI * 2), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.9, depthTest: false, side: THREE.DoubleSide })); timer.renderOrder = 49; timer.scale.x = -1; scene.add(hook, ring, timer);
  const A = new THREE.Vector3(), B = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), D = new THREE.Vector3(); const rope = (m, ax, ay, bx, by, z = 0) => { A.set(ax, ay, z); B.set(bx, by, z); D.subVectors(B, A); const l = D.length() || 1e-3; m.position.addVectors(A, B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(UP, D.divideScalar(l)); m.scale.set(1, l, 1); m.visible = true; };
  const beamPic = pic(8, 128, (g) => { const q = g.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, 'rgba(255,255,255,.05)'); q.addColorStop(1, 'rgba(255,255,255,.8)'); g.fillStyle = q; g.fillRect(0, 0, 8, 128); }), beam = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ map: beamPic, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending })), foot = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.55, depthWrite: false })); foot.rotation.x = -Math.PI / 2; scene.add(beam, foot);
  const gloveM = new THREE.MeshBasicMaterial({ color: '#dff7ff', transparent: true, opacity: 0.88, depthTest: false }), joints = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), gloveM, 21), bones = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8), gloveM, BONES.length), palm = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#dff7ff', transparent: true, opacity: 0.88, depthTest: false, side: THREE.DoubleSide })), glove = new THREE.Group(); palm.geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(15), 3)); palm.geometry.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4]); glove.add(palm, bones, joints); scene.add(glove); for (const m of [joints, bones, palm]) { m.frustumCulled = false; m.renderOrder = 50; }
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), O = new THREE.Vector3(), P = Array.from({ length: 21 }, () => new THREE.Vector3());
  /** The hand, drawn around the point that holds the rope: between the tips of the thumb and the index. */
  function drawGlove(h, x, y, holding) {
    glove.visible = !!h; if (!h) return; const L = h.landmarks, k = 1.5 / (h.size || 0.2), a = h.aspect || 1, cx = (L[4].x + L[8].x) / 2, cy = (L[4].y + L[8].y) / 2, w = h.gesture === 'fist' ? 0.4 : 1, px = cx * w + h.x * (1 - w), py = cy * w + h.y * (1 - w);
    L.forEach((p, i) => { P[i].set((p.x - px) * a * k, -(p.y - py) * k, 0); joints.setMatrixAt(i, M4.compose(P[i], Q.identity(), V.setScalar([4, 8, 12, 16, 20].includes(i) ? 0.12 : 0.13))); });
    BONES.forEach(([i, j], n) => { V.subVectors(P[j], P[i]); const l = V.length() || 1e-3; Q.setFromUnitVectors(UP, V.divideScalar(l)); bones.setMatrixAt(n, M4.compose(D.addVectors(P[i], P[j]).multiplyScalar(0.5), Q, O.set(0.115, l, 0.115))); });
    const g = palm.geometry.attributes.position; [0, 5, 9, 13, 17].forEach((i, n) => g.setXYZ(n, P[i].x, P[i].y, 0)); g.needsUpdate = true; joints.instanceMatrix.needsUpdate = bones.instanceMatrix.needsUpdate = true;
    glove.position.set(x, y, DEPTH / 2 + 0.4); gloveM.color.set(holding ? '#c9ffdb' : '#dff7ff'); palm.material.color.copy(gloveM.color);
  }

  // ---- Dust and sparks
  const MAX = 700, pos = new Float32Array(MAX * 3).fill(1e5), col = new Float32Array(MAX * 3), vel = new Float32Array(MAX * 3), life = new Float32Array(MAX); let next = 0; const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3)); const dust = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.34, map: dot, vertexColors: true, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); dust.frustumCulled = false; scene.add(dust); const C = new THREE.Color();
  function burst(x, y, w, color, n, speed = 4, up = 2) { C.set(color); for (let i = 0; i < n; i++) { const k = next = (next + 1) % MAX, s = Math.random() * 2 - 1; pos.set([x + s * w / 2, y, DEPTH / 2 * (Math.random() * 1.4 - 0.2)], k * 3); vel.set([s * speed * (0.4 + Math.random()), Math.random() * up, Math.random() * speed * 0.6], k * 3); col.set([C.r, C.g, C.b], k * 3); life[k] = 0.5 + Math.random() * 0.7; } }

  // ---- The run on screen
  let run = null, floors = [], held = null, heldFor = null, debris = [], marks = [], strips = [], camY = 3, dist = 17, shake = 0, squash = 0, aspect = 16 / 9, showAll = 0, first = true;
  const drop = (g) => { scene.remove(g); };
  function setRun(r) { run = r; floors.forEach(drop); debris.forEach((d) => drop(d.g)); strips.forEach(drop); floors = []; debris = []; strips = []; if (held) drop(held); held = null; heldFor = null; life.fill(0); pos.fill(1e5); showAll = 0; first = true; }
  /** Lines at the heights to beat: { dist, text, color }. */
  function setMarks(list) {
    marks.forEach((m) => { scene.remove(m); m.children.forEach((c) => { c.material.map?.dispose(); c.material.dispose(); }); });
    marks = list.map(({ dist: d, text, color }, i) => { const g = new THREE.Group(), line = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, fog: false })), tag = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({ transparent: true, fog: false, depthWrite: false, map: pic(512, 80, (c) => { c.font = '800 46px Unbounded, system-ui'; c.textBaseline = 'middle'; c.lineWidth = 9; c.strokeStyle = 'rgba(8,5,30,.85)'; c.strokeText(text, 8, 42, 496); c.fillStyle = color; c.fillText(text, 8, 42, 496); }) })); line.scale.set(16, 0.045, 1); tag.scale.set(5.1, 0.8, 1); tag.position.set(i % 2 ? 4.7 : -3.9, 0.48, 0.1); g.add(line, tag); g.position.set(0, d, -DEPTH / 2 - 0.3); scene.add(g); return g; });
  }
  const land = (b, perfect) => { const g = floor(b, perfect ? 2 : 1); scene.add(g); floors.push(g); squash = perfect ? 0.24 : 0.12; const i = floors.length - 1, x = run.at(i); burst(x, i + 0.05, b.w, perfect ? GOLD : '#cfc6ff', perfect ? 46 : 18, perfect ? 5 : 3, perfect ? 4 : 1.4); if (!perfect) shake = Math.max(shake, 0.12); };
  function cement(base) { const g = new THREE.Mesh(new THREE.BoxGeometry(run.topW + 0.24, 0.14, DEPTH + 0.24), cementM); scene.add(g); strips.push(g); g.userData.i = base - 1; for (let i = Math.max(0, base - 6); i < base; i++) { light(floors[i], 2); burst(run.at(i), i + 0.5, floors[i].userData.b.w + 0.4, GOLD, 16, 3, 3); } }
  function fall(from, side) { floors.splice(from).forEach((g, k) => debris.push({ g, vx: side * (1.4 + k * 0.7), vy: -k * 0.1, vr: -side * (0.6 + 0.25 * k), t: 0 })); strips = strips.filter((s) => { if (s.userData.i >= from) { drop(s); return false; } return true; }); shake = 0.7; }
  /** A block that touched the edge and slid off comes with the floors that fall. */
  function edge(b, x, y, side) { const g = floor(b, 0); g.position.set(x, y, 0); scene.add(g); debris.push({ g, vx: side * 2.2, vy: 1, vr: -side * 2, t: 0 }); shake = 0.4; }

  const cloudTint = new THREE.Color(), white = new THREE.Color('#fff'), top = new THREE.Color(), low = new THREE.Color(), c2 = new THREE.Color();
  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = aspect = w / h; camera.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(canvas); resize();
  /** view: { hand: described hand or null }; over: show the whole tower; side: how far to push the tower to the right of the picture (menus on the left). */
  function frame(dt, view, clock, { over = false, side = 0 } = {}) {
    const S = run; if (!S) return; const n = S.tower.length;
    floors.forEach((g, i) => { const x = S.at(i); g.position.set(x, i, 0); g.rotation.z = -(S.at(i + 1 < n ? i + 1 : i) - S.at(i) - ((S.tower[i + 1]?.x ?? S.tower[i]?.x ?? 0) - (S.tower[i]?.x ?? 0))) * 0.6; });
    if (squash > 0) { squash = Math.max(0, squash - dt); const g = floors[n - 1]; if (g) { const q = Math.sin(squash * 26) * squash * 0.5; g.scale.set(1 + q, 1 - q, 1 + q); if (!squash) g.scale.set(1, 1, 1); } }
    strips.forEach((g) => g.position.set(S.at(g.userData.i), g.userData.i + 1, 0)); 
    debris = debris.filter((d) => { d.t += dt; d.vy -= 16 * dt; d.g.position.x += d.vx * dt; d.g.position.y += d.vy * dt; d.g.position.z += dt * 0.8; d.g.rotation.z += d.vr * dt; if (d.t > 3.5) { drop(d.g); return false; } return true; });

    const b = S.block; if (heldFor !== b) { if (held) drop(held); held = null; heldFor = b; if (b) { held = floor(b, 0); scene.add(held); } }
    ropes.forEach((r) => { r.visible = false; }); hook.visible = ring.visible = beam.visible = foot.visible = timer.visible = false;
    if (b && held) {
      const lead = S.lead || 0, bx = b.x + b.vx * lead, by = b.y - (b.state === 'drop' ? b.vy * lead : 0), hx = b.state === 'held' ? S.x : b.x, a = b.w / 2 - 0.35; held.position.set(bx, by, b.past ? 1.6 : 0); held.rotation.z = b.state === 'held' ? clamp((hx - bx) * -0.16, -0.35, 0.35) : b.past ? held.rotation.z + dt * 1.5 * Math.sign(bx - S.topX || 1) * -1 : held.rotation.z * 0.9;
      if (b.state !== 'drop') {
        rope(ropes[0], hx, b.hook, bx - a, by + 0.98); rope(ropes[1], hx, b.hook, bx + a, by + 0.98); hook.visible = true; hook.position.set(hx, b.hook + 0.05, 0); const left = S.left; timer.visible = b.in > 0.9; timer.position.set(hx, b.hook, 0.35); timer.geometry.setDrawRange(0, Math.ceil(left * 72) * 6); timer.material.color.set(left > 0.3 ? '#ffffff' : RED); timer.material.opacity = left > 0.3 ? 0.55 : 0.75 + 0.25 * Math.sin(clock * 16);
        if (b.state === 'hang') { rope(ropes[2], hx, b.hook, hx, b.hook + 30); ring.visible = b.in >= 0.6; const p = 1 + 0.12 * Math.sin(clock * 7); ring.position.set(hx, b.hook, 0.3); ring.scale.setScalar(p); ring.material.opacity = 0.55 + 0.4 * Math.sin(clock * 7); }
        else { const off = bx - S.topX, reach = (b.w + S.topW) / 2; if (Math.abs(off) < reach + 1.5) { const good = Math.abs(off) <= RULES.perfect, safe = Math.abs(off) < S.topW / 2 * 0.86, color = good ? GREEN : safe ? '#ffffff' : RED, gap = Math.max(0.05, by - n); beam.visible = foot.visible = true; beam.scale.set(b.w, gap, 1); beam.position.set(bx, n + gap / 2, DEPTH / 2 - 0.05); beam.material.color.set(color); beam.material.opacity = good ? 0.75 : 0.36; foot.scale.set(b.w, DEPTH, 1); foot.position.set(bx, n + 0.02, 0); foot.material.color.set(color); foot.material.opacity = good ? 0.85 : 0.4; } }
      }
    }
    drawGlove(view.hand, S.x, S.y, b?.state === 'held');

    // Camera: just above the top while playing, far enough for the whole tower at the end
    showAll += ((over ? 1 : 0) - showAll) * Math.min(1, dt * 1.6); const wide = Math.max(1, 1.45 / aspect), tall = Math.max(9, n + 5), far = (tall / 2) / Math.tan((camera.fov * Math.PI) / 360) + 4; const near = 17.5 * Math.min(2.35, wide);
    const ty = (S.view + 2.1) * (1 - showAll) + (tall / 2 - 1.4) * showAll, td = near * (1 - showAll) + Math.max(near, far) * showAll; if (first) { camY = ty; dist = td; first = false; } camY += (ty - camY) * Math.min(1, dt * 7); dist += (td - dist) * Math.min(1, dt * 7);
    shake = Math.max(0, shake - dt * 1.3); const sx = (Math.random() - 0.5) * shake * 0.6, sy = (Math.random() - 0.5) * shake * 0.6, px = -side * dist * Math.tan((camera.fov * Math.PI) / 360) * aspect; camera.position.set(sx + px, camY + sy + 0.9 * (1 - showAll), dist); camera.lookAt(sx * 0.5 + px, camY + sy, 0);
    uSky.uHor.value = 0.5 + (0.45 * (1 - showAll)) / dist / Math.tan((camera.fov * Math.PI) / 360); back.position.set(camera.position.x, camera.position.y, 0); scene.updateMatrixWorld();

    const alt = Math.max(0, camY - 2); let k = 0; while (k + 2 < SKY.length && alt >= SKY[k + 1][0]) k++; const [a0, t0, l0, e0] = SKY[k], [a1, t1, l1, e1] = SKY[k + 1], f = clamp((alt - a0) / (a1 - a0), 0, 1); top.set(t0).lerp(c2.set(t1), f); low.set(l0).lerp(c2.set(l1), f); uSky.uTop.value.copy(top); uSky.uLow.value.copy(low); scene.fog.color.copy(low); cloudTint.copy(low).lerp(white, 0.42); for (const c of clouds) c.material.color.copy(cloudTint); sun.intensity = 2.1 * (e0 + (e1 - e0) * f);
    starM.opacity = clamp((alt - 6) / 30, 0.12, 1); moon.position.y = 60 - Math.min(34, alt * 0.55); town.visible = camY < 60 || showAll > 0.05; for (const c of clouds) { c.position.x += c.userData.v * dt; if (c.position.x > 64) c.position.x = -64; }
    for (let i = 0; i < MAX; i++) if (life[i] > 0) { life[i] -= dt; if (life[i] <= 0) pos[i * 3 + 1] = 1e5; else { vel[i * 3 + 1] -= 7 * dt; for (let j = 0; j < 3; j++) pos[i * 3 + j] += vel[i * 3 + j] * dt; } } pg.attributes.position.needsUpdate = pg.attributes.color.needsUpdate = true;
    renderer.render(scene, camera);
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  /** The place in the game under a point of the picture (-1…1 each way). */
  function point(u, v) { const h = dist * Math.tan((camera.fov * Math.PI) / 360); return { x: camera.position.x + u * h * aspect, y: camY + v * h }; }
  /** White streaks in the wind. */
  function wind(x, y, w) { if (Math.random() > 0.55) return; const k = next = (next + 1) % MAX, s = Math.sign(w); pos.set([x - s * (3 + Math.random() * 3), y + (Math.random() - 0.5) * 5, (Math.random() - 0.3) * 3], k * 3); vel.set([s * (9 + Math.abs(w) * 2.5), 2.5, 0], k * 3); col.set([0.55, 0.75, 1], k * 3); life[k] = 0.75; }
  /** Forgets the dust of the floors put there at once. */
  function calm() { life.fill(0); pos.fill(1e5); shake = squash = 0; }
  return { point, wind, calm, setRun, setMarks, frame, land, cement, fall, edge, burst, shake(v) { shake = Math.max(shake, v); }, GREEN, GOLD, RED, ZONES };
}
