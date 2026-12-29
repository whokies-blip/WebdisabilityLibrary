// The neon tunnel of "Hands up!": pictures only, the rules are in haut-la-main-run.js.
import * as THREE from 'three';
import { RULES } from './haut-la-main-run.js';

export const PALETTES = [
  { a: '#22d3ee', b: '#d946ef', bg: '#07051a' },
  { a: '#c084fc', b: '#f472b6', bg: '#120322' },
  { a: '#34d399', b: '#22d3ee', bg: '#02150f' },
  { a: '#fde047', b: '#fb923c', bg: '#171003' },
  { a: '#e0f2fe', b: '#60a5fa', bg: '#04101f' },
];
const RADIUS = 3.6, LEN = 130, GLOVE = 3.2, RED = '#ff2d55', GREEN = '#4ade80', GOLD = '#ffd24a', LANE = 0.9;
const BONES = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [0, 17], [17, 18], [18, 19], [19, 20]];

export function createScene(canvas, { fistLabel = 'FIST' } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(1.5, devicePixelRatio || 1));
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(75, 16 / 9, 0.1, 160);
  const U = { uDist: { value: 0 }, uTime: { value: 0 }, uBeat: { value: 0 }, uHyper: { value: 0 }, uBend: { value: new THREE.Vector2() }, uA: { value: new THREE.Color(PALETTES[0].a) }, uB: { value: new THREE.Color(PALETTES[0].b) }, uBg: { value: new THREE.Color(PALETTES[0].bg) } };
  /** Everything follows the curve of the tunnel: bent on the graphics card, straight for the rules. */
  const bent = (m) => { m.onBeforeCompile = (s) => { s.uniforms.uBend = U.uBend; s.vertexShader = 'uniform vec2 uBend;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nmvPosition.xy += uBend * mvPosition.z * mvPosition.z; gl_Position = projectionMatrix * mvPosition;'); }; return m; };

  // ---- Tunnel
  const tube = new THREE.CylinderGeometry(RADIUS, RADIUS, LEN, 8, 70, true).rotateX(Math.PI / 2).rotateZ(Math.PI / 8);
  const tunnel = new THREE.Mesh(tube, new THREE.ShaderMaterial({
    uniforms: U, side: THREE.BackSide, depthWrite: false,
    vertexShader: 'uniform vec2 uBend; varying vec2 vUv; void main(){ vUv=uv; vec4 p=modelViewMatrix*vec4(position,1.); p.xy+=uBend*p.z*p.z; gl_Position=projectionMatrix*p; }',
    fragmentShader: `uniform float uDist,uTime,uBeat,uHyper; uniform vec3 uA,uB,uBg; varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){
        float d=(1.-vUv.y)*${LEN}.-5., s=(uDist+d)/4., f=vUv.x*8.;
        vec2 g=vec2(fract(f),fract(s)), w=vec2(fwidth(f),fwidth(s)), e=min(g,1.-g), cell=vec2(floor(f),floor(s));
        vec2 l=1.-smoothstep(vec2(.012,.018),vec2(.012,.018)+w*1.6,e);
        float line=max(l.x,l.y)*.9+exp(-e.x*16.)*.38+exp(-e.y*13.)*.3;
        float h=hash(cell), on=step(.82,h)*(.18+.82*uBeat*step(.5,fract(h*37.+floor(uTime*2.)*.5)));
        vec3 c=mix(uA,uB,.5+.5*sin(cell.x*.8+s*.22+uTime*.4));
        c=mix(c,.55+.45*cos(6.283*(vec3(0.,.33,.67)+s*.08+uTime*.6)),uHyper);
        vec3 o=uBg*(1.2+uBeat*.5)+c*(line*(.75+.4*uBeat+uHyper*.5)+on*.42*smoothstep(0.,.14,min(e.x,e.y)));
        float fog=exp(-max(d,0.)*.024); gl_FragColor=vec4(mix(uBg*.7+c*.05,o,fog),1.);
        #include <colorspace_fragment>
      }`,
  }));
  tunnel.frustumCulled = false; tunnel.renderOrder = -10; scene.add(tunnel);

  // ---- Pictures for doors, walls and signs, drawn once and kept
  const cache = new Map(), PX = 512, K = PX / (RADIUS * 2);
  function picture(key, draw, w = PX, h = PX) {
    if (cache.has(key)) return cache.get(key);
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d'); draw(g, w, h);
    const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; cache.set(key, x); return x;
  }
  const oct = (g, r) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + (i * Math.PI) / 4; g[i ? 'lineTo' : 'moveTo'](PX / 2 + Math.cos(a) * r, PX / 2 + Math.sin(a) * r); } g.closePath(); };
  const glow = (g, color, blur) => { g.shadowColor = color; g.shadowBlur = blur; };
  /** The number asked for, with as many fingers lit below it. */
  function sign(g, o, cx, cy, size, color) {
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; glow(g, color, size * 0.25);
    if (o.label === 'fist') {
      g.font = `${size * 0.85}px system-ui`; g.fillText('✊', cx, cy - size * 0.06);
      g.font = `900 ${size * 0.26}px system-ui`; g.fillText(fistLabel, cx, cy + size * 0.62);
    } else {
      const long = o.label.length > 1; g.font = `900 ${size * (long ? 0.72 : 1.1)}px system-ui`; g.fillText(o.label, cx, cy);
      if (!long) for (let i = 0; i < 5; i++) { const w = size * 0.1, h = size * [0.2, 0.27, 0.3, 0.27, 0.22][i], x = cx + (i - 2) * w * 1.7, on = i < o.n; g.fillStyle = on ? color : 'rgba(255,255,255,.16)'; g.shadowBlur = on ? 14 : 0; g.beginPath(); g.roundRect(x - w / 2, cy + size * 0.9 - h, w, h, w / 2); g.fill(); }
    }
    g.shadowBlur = 0;
  }
  const doorPic = (o, color) => picture(`door ${o.label} ${color}`, (g) => {
    oct(g, PX / 2 - 4); g.save(); g.clip(); const bg = g.createRadialGradient(PX / 2, PX / 2, 20, PX / 2, PX / 2, PX / 2); bg.addColorStop(0, 'rgba(18,16,46,.92)'); bg.addColorStop(1, 'rgba(6,5,20,.97)'); g.fillStyle = bg; g.fillRect(0, 0, PX, PX);
    g.strokeStyle = color; g.globalAlpha = 0.22; g.lineWidth = 2; for (let y = 0; y < 12; y++) for (let x = 0; x < 11; x++) { const px = x * 52 + (y % 2) * 26, py = y * 45; g.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + (i * Math.PI) / 3; g[i ? 'lineTo' : 'moveTo'](px + Math.cos(a) * 26, py + Math.sin(a) * 26); } g.closePath(); g.stroke(); }
    g.globalAlpha = 1; g.restore(); glow(g, color, 26); g.strokeStyle = color; g.lineWidth = 9; oct(g, PX / 2 - 14); g.stroke(); g.stroke(); g.shadowBlur = 0;
    sign(g, o, PX / 2, PX / 2 - 18, 230, color);
  });
  const X = (m) => PX / 2 + m * K, laneBox = (free) => (free === 0 ? [X(-LANE), X(LANE)] : free < 0 ? [0, X(-LANE)] : [X(LANE), PX]);
  const beams = (g, x0, y0, x1, y1, along) => { g.fillStyle = 'rgba(255,20,70,.2)'; g.fillRect(x0, y0, x1 - x0, y1 - y0); glow(g, RED, 18); g.lineWidth = 7; const n = Math.round((along ? x1 - x0 : y1 - y0) / 34); for (let i = 0; i <= n; i++) { const p = i / n, x = x0 + (x1 - x0) * p, y = y0 + (y1 - y0) * p; g.strokeStyle = i % 2 ? '#ff7a93' : RED; g.beginPath(); if (along) { g.moveTo(x, y0); g.lineTo(x, y1); } else { g.moveTo(x0, y); g.lineTo(x1, y); } g.stroke(); } g.shadowBlur = 0; };
  const arrow = (g, cx, cy, s, dir) => { g.strokeStyle = GREEN; g.lineWidth = s * 0.26; g.lineCap = g.lineJoin = 'round'; glow(g, GREEN, 22); for (const q of [-0.5, 0.35]) { g.beginPath(); if (dir === 0) { g.moveTo(cx - s * 0.7, cy + q * s); g.lineTo(cx, cy + (q + 0.6) * s); g.lineTo(cx + s * 0.7, cy + q * s); } else { g.moveTo(cx + q * s * dir, cy - s * 0.7); g.lineTo(cx + (q + 0.6) * s * dir, cy); g.lineTo(cx + q * s * dir, cy + s * 0.7); } g.stroke(); } g.shadowBlur = 0; };
  const wallPic = (free, combo) => picture(`wall ${free} ${combo}`, (g) => {
    oct(g, PX / 2 - 3); g.save(); g.clip(); const [a, b] = laneBox(free); if (a > 0) beams(g, 0, 0, a, PX, true); if (b < PX) beams(g, b, 0, PX, PX, true);
    glow(g, GREEN, 24); g.strokeStyle = GREEN; g.lineWidth = 8; for (const x of [a, b]) if (x > 0 && x < PX) { g.beginPath(); g.moveTo(x + (x === a ? 8 : -8), 0); g.lineTo(x + (x === a ? 8 : -8), PX); g.stroke(); } g.restore(); g.shadowBlur = 0;
    if (!combo && free) arrow(g, (a + b) / 2 - free * 8, PX / 2, 60, free);
  });
  const barPic = () => picture('bar', (g) => { oct(g, PX / 2 - 3); g.save(); g.clip(); const y = PX / 2 + 0.35 * K; beams(g, 0, 0, PX, y, false); glow(g, GREEN, 24); g.strokeStyle = GREEN; g.lineWidth = 8; g.beginPath(); g.moveTo(0, y + 10); g.lineTo(PX, y + 10); g.stroke(); g.restore(); arrow(g, PX / 2, y + 74, 52, 0); });
  const cellPic = (o, color) => picture(`cell ${o.label} ${color}`, (g, w, h) => { g.fillStyle = 'rgba(8,7,28,.9)'; g.fillRect(0, 0, w, h); glow(g, color, 22); g.strokeStyle = color; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20); g.shadowBlur = 0; sign(g, o, w / 2, h / 2 - 14, o.label.length > 1 && o.label !== 'fist' ? 120 : 140, color); }, 192, 400);
  const dotPic = picture('dot', (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, '#fff'); r.addColorStop(0.25, 'rgba(255,255,255,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); }, 64, 64);

  // ---- Obstacles
  const flat = (map, o = {}) => bent(new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...o }));
  const full = new THREE.PlaneGeometry(RADIUS * 2, RADIUS * 2), cellGeo = new THREE.PlaneGeometry(2.05, 4.3);
  const halves = [-1, 1].map((s) => { const g = new THREE.PlaneGeometry(RADIUS, RADIUS * 2).translate((s * RADIUS) / 2, 0, 0), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 0.5 + (s > 0 ? 0.5 : 0)); return g; });
  const live = new Map();
  function build(o) {
    const root = new THREE.Group(), parts = {}, color = PALETTES[o.world % PALETTES.length].a; root.position.z = -o.z;
    if (o.kind === 'door') { parts.halves = halves.map((g) => new THREE.Mesh(g, flat(doorPic(o, color)))); root.add(...parts.halves); }
    if (o.kind === 'wall' || o.kind === 'combo') { parts.laser = new THREE.Mesh(full, flat(wallPic(o.free, o.kind === 'combo'))); root.add(parts.laser); }
    if (o.kind === 'bar') { parts.laser = new THREE.Mesh(full, flat(barPic())); root.add(parts.laser); }
    if (o.kind === 'combo') { parts.cell = new THREE.Mesh(cellGeo, flat(cellPic(o, color))); parts.cell.position.set(o.free * 2, 0, 0.05); root.add(parts.cell); }
    scene.add(root); return { root, parts };
  }
  const drop = (v) => { v.root.traverse((m) => m.material?.dispose()); scene.remove(v.root); };

  // ---- Orbs
  const MAXORB = 90, m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), q4 = new THREE.Quaternion(), one = new THREE.Vector3(), none = new THREE.Matrix4().makeScale(0, 0, 0);
  const orbCore = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.17, 1), bent(new THREE.MeshBasicMaterial({ color: '#fff3c4' })), MAXORB);
  const orbGlow = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.3, 1.3), bent(new THREE.MeshBasicMaterial({ map: dotPic, color: GOLD, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })), MAXORB);
  for (const m of [orbCore, orbGlow]) { m.frustumCulled = false; scene.add(m); }

  // ---- The player's own hand, in light
  const gloveMat = new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.92, depthTest: false }), gloveHalo = new THREE.MeshBasicMaterial({ map: dotPic, color: '#22d3ee', transparent: true, opacity: 0.5, depthTest: false, blending: THREE.AdditiveBlending });
  const joints = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), gloveMat, 21), bones = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8), gloveMat, BONES.length), halo = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), gloveHalo);
  const palmGeo = new THREE.BufferGeometry(); palmGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(18), 3)); palmGeo.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5]);
  const palm = new THREE.Mesh(palmGeo, new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.92, depthTest: false, side: THREE.DoubleSide })), PALM = [0, 1, 5, 9, 13, 17];
  const glove = new THREE.Group(); glove.add(halo, palm, bones, joints); scene.add(glove); for (const m of [joints, bones, palm, halo]) { m.frustumCulled = false; m.renderOrder = 50; } halo.renderOrder = 49;
  const tint = new THREE.Color(), white = new THREE.Color('#fff'), P = Array.from({ length: 21 }, () => new THREE.Vector3()), UP = new THREE.Vector3(0, 1, 0);
  function drawGlove(h, right) {
    glove.visible = !!h; if (!h) return;
    const L = h.landmarks, c = L[9], k = 0.62 / h.size; // palm: 62 cm in the tunnel
    for (let i = 0; i < 21; i++) P[i].set((L[i].x - c.x) * h.aspect * k, (c.y - L[i].y) * k, -(L[i].z || 0) * h.aspect * k * 0.6);
    P.forEach((p, i) => joints.setMatrixAt(i, m4.compose(p, q4.identity(), one.setScalar(i === 0 ? 0.13 : 0.088))));
    PALM.forEach((i, j) => palmGeo.attributes.position.setXYZ(j, P[i].x, P[i].y, P[i].z)); palmGeo.attributes.position.needsUpdate = true;
    BONES.forEach(([a, b], i) => { v3.subVectors(P[b], P[a]); const len = v3.length() || 1e-3; q4.setFromUnitVectors(UP, v3.divideScalar(len)); bones.setMatrixAt(i, m4.compose(v3.addVectors(P[a], P[b]).multiplyScalar(0.5), q4, one.set(0.086, len, 0.086))); });
    joints.instanceMatrix.needsUpdate = bones.instanceMatrix.needsUpdate = true;
    gloveMat.color.set(right ? GREEN : U.uA.value).lerp(white, right ? 0.35 : 0.55); palm.material.color.copy(gloveMat.color); gloveHalo.color.set(right ? GREEN : U.uA.value); gloveHalo.opacity = right ? 0.8 : 0.45;
  }

  // ---- Sparks
  const N = 700, pos = new Float32Array(N * 3).fill(1e4), col = new Float32Array(N * 3), vel = new Float32Array(N * 3), life = new Float32Array(N); let head = 0;
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const sparks = new THREE.Points(pg, bent(new THREE.PointsMaterial({ size: 0.34, map: dotPic, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); sparks.frustumCulled = false; scene.add(sparks);
  function burst(x, y, ahead, color, n, speed, w = 0.3, h = 0.3, drift = 0) {
    tint.set(color);
    for (let i = 0; i < n; i++) { const j = head; head = (head + 1) % N; pos[j * 3] = x + (Math.random() - 0.5) * 2 * w; pos[j * 3 + 1] = y + (Math.random() - 0.5) * 2 * h; pos[j * 3 + 2] = -(run ? run.dist : 0) - ahead; const a = Math.random() * 6.283, r = Math.random() * speed; vel[j * 3] = Math.cos(a) * r; vel[j * 3 + 1] = Math.sin(a) * r; vel[j * 3 + 2] = -drift + (Math.random() - 0.5) * speed; life[j] = 0.5 + Math.random() * 0.6; const b = 0.6 + Math.random() * 0.4; col[j * 3] = tint.r * b; col[j * 3 + 1] = tint.g * b; col[j * 3 + 2] = tint.b * b; }
  }

  // ---- "Record" and "the friend's score" lines
  let marks = [];
  function setMarks(list) {
    marks.forEach((m) => { scene.remove(m); m.material.map.dispose(); m.material.dispose(); });
    marks = list.map(({ dist, text, color }) => {
      const c = Object.assign(document.createElement('canvas'), { width: PX, height: PX }), g = c.getContext('2d'); glow(g, color, 30); g.strokeStyle = color; g.lineWidth = 16; oct(g, PX / 2 - 20); g.stroke(); g.stroke();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '900 44px system-ui'; g.fillText(text, PX / 2, 92, 300);
      const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(full, flat(x)); m.position.z = -dist; scene.add(m); return m;
    });
  }

  let shake = 0, fov = 75, run = null, aspect = 16 / 9;
  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = aspect = w / h; camera.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(canvas); resize();

  function setRun(r) { run = r; live.forEach(drop); live.clear(); life.fill(0); pos.fill(1e4); pg.attributes.position.needsUpdate = true; }
  /** view: { steer, duck, hand: described hand or null, at: { x, y } where it is }, beat: 1 on the beat → 0. */
  function frame(dt, view, beat, time) {
    const S = run, hyper = S.hyperT > 0 ? 1 : 0, pal = PALETTES[S.world.i % PALETTES.length], e = 1 - Math.exp(-dt * 2.2);
    U.uDist.value = S.dist; U.uTime.value = time; U.uBeat.value = beat; U.uHyper.value += (hyper - U.uHyper.value) * (1 - Math.exp(-dt * 8));
    U.uA.value.lerp(tint.set(pal.a), e); U.uB.value.lerp(tint.set(pal.b), e); U.uBg.value.lerp(tint.set(pal.bg), e);
    U.uBend.value.set(Math.sin(S.dist * 0.011) * 0.0011, Math.sin(S.dist * 0.017 + 1) * 0.0007);
    const x = view.steer * RULES.laneX, y = -view.duck * RULES.duckY; shake = Math.max(0, shake - dt * 1.8);
    const k = shake * shake * 0.4; camera.position.set(x + (Math.random() - 0.5) * k, y + (Math.random() - 0.5) * k, GLOVE - S.dist); camera.rotation.z = -view.steer * 0.12;
    const goal = (aspect < 1 ? 98 : 75) + U.uHyper.value * 16 + beat * 0.8; fov += (goal - fov) * (1 - Math.exp(-dt * 7)); camera.fov = fov; camera.updateProjectionMatrix();
    tunnel.position.set(0, 0, camera.position.z - LEN / 2 + 5); U.uDist.value -= GLOVE;

    // Obstacles in sight
    const target = S.door(), seen = new Set();
    for (const o of S.track.obstacles) {
      const d = o.z - S.dist; if (d < -GLOVE - 1) continue; if (d > 118) break;
      if (o.state === 'hit' || o.state === 'smashed') continue;
      seen.add(o); let v = live.get(o); if (!v) live.set(o, (v = build(o)));
      const far = Math.min(1, (118 - d) / 25), p = v.parts, opened = o.open ? Math.min(1, (S.t - o.openT) / 0.22) : 0, s = opened * opened * (3 - 2 * opened);
      if (p.halves) p.halves.forEach((m, i) => { m.position.x = (i ? 1 : -1) * s * RADIUS * 0.94; m.material.opacity = far * (o === target ? 1 : 0.86) * (1 - s * 0.55); });
      if (p.laser) p.laser.material.opacity = far * (0.86 + 0.14 * beat) * Math.max(0, Math.min(1, (d + 1.2) / 4.5)); // fades as it goes by: no wall of colour in the eyes
      if (p.cell) { p.cell.scale.y = Math.max(0.001, 1 - s); p.cell.material.opacity = far * (1 - s); }
    }
    live.forEach((v, o) => { if (!seen.has(o)) { drop(v); live.delete(o); } });

    // The hand, then the orbs that fly to it
    const gx = x + view.at.x * RULES.handX, gy = y + view.at.y * RULES.handY; glove.position.set(gx, gy, -S.dist); glove.rotation.z = camera.rotation.z;
    drawGlove(view.hand, target && view.fingers === target.n);
    let n = 0; const spin = q4.setFromAxisAngle(UP, time * 2).clone();
    for (const b of S.track.orbs) {
      const d = b.z - S.dist; if (d < -1.5) continue; if (d > 80 || n >= MAXORB) break; if (b.state === 'caught') continue;
      const pull = view.hand && d < 7 && Math.hypot(gx - b.x, gy - b.y) < RULES.grab ? 1 - Math.max(0, d) / 7 : 0;
      v3.set(b.x + (gx - b.x) * pull, b.y + (gy - b.y) * pull, -b.z);
      orbCore.setMatrixAt(n, m4.compose(v3, spin, one.setScalar(1))); orbGlow.setMatrixAt(n, m4.compose(v3, camera.quaternion, one.setScalar(1 + beat * 0.25))); n++;
    }
    for (let i = n; i < orbCore.userData.n; i++) { orbCore.setMatrixAt(i, none); orbGlow.setMatrixAt(i, none); }
    orbCore.userData.n = n; orbCore.count = orbGlow.count = Math.max(1, n); if (!n) { orbCore.setMatrixAt(0, none); orbGlow.setMatrixAt(0, none); } orbCore.instanceMatrix.needsUpdate = orbGlow.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < N; i++) { if (life[i] <= 0) continue; life[i] -= dt; if (life[i] <= 0) { pos[i * 3 + 1] = 1e4; continue; } for (let a = 0; a < 3; a++) pos[i * 3 + a] += vel[i * 3 + a] * dt; const f = Math.exp(-dt * 1.6); col[i * 3] *= f; col[i * 3 + 1] *= f; col[i * 3 + 2] *= f; }
    pg.attributes.position.needsUpdate = pg.attributes.color.needsUpdate = true;
    marks.forEach((m) => { const d = -m.position.z - S.dist; m.visible = d > -GLOVE && d < 118; });
    renderer.render(scene, camera);
  }
  return { setRun, setMarks, frame, burst, resize, renderer, GLOVE, colors: { RED, GREEN, GOLD }, shake: (v) => { shake = Math.max(shake, v); } };
}
