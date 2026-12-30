// "The Snake", in pictures: snakes of light on a floor that changes with the place, seen from above. Draws the solo game and the arena. The rules are in serpent-run.js.
import * as THREE from 'three';
import { RULES, KINDS, widthOf } from './serpent-run.js';

const GREEN = '#4ade80', GOLD = '#ffd24a', RED = '#ff5c7a', TAU = Math.PI * 2, POINTS = 14000, FRUITS = 1500, BITS = 700;
// Two colours and a pattern for each snake.
export const SKINS = [['#35e08a', '#d8ff5c', 0], ['#ff4f9a', '#ffc24a', 1], ['#3fb6ff', '#c7f3ff', 2], ['#ffb020', '#ff5a36', 0], ['#a06bff', '#ffa7f0', 1], ['#1fe0d0', '#0f6fff', 0], ['#ff6b5c', '#ffe9c7', 2], ['#8dff6b', '#0fa36b', 1], ['#ff8ad6', '#7a4bff', 2], ['#ffe14a', '#2ad4a4', 1], ['#5c8dff', '#ff7ad9', 0], ['#f4f2ff', '#ff4f6b', 2]];
// Each place: floor, lines, light, and the kind of floor: 0 tiles, 1 water, 2 embers, 3 ice, 4 stars
const LOOK = [['#08231f', '#1fae7a', '#0b0a22', 0], ['#052238', '#2fc7ff', '#04101f', 1], ['#260a10', '#ff7a3c', '#120510', 2], ['#141a3f', '#a9c8ff', '#090b22', 3], ['#0d0726', '#c77bff', '#05030f', 4]];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), dist = (x, y) => Math.sqrt(x * x + y * y), hue = (i) => SKINS[((i % SKINS.length) + SKINS.length) % SKINS.length];

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 16 / 9, 0.1, 600), HALF = Math.tan((camera.fov * Math.PI) / 360), col = (c) => new THREE.Color(c), skinA = SKINS.map((s) => col(s[0])), skinB = SKINS.map((s) => col(s[1]));

  // ---- Floor: one big square, the picture is made in the shader
  const floorU = { t: { value: 0 }, box: { value: new THREE.Vector3(RULES.X, RULES.Y, 0) }, ground: { value: col(LOOK[0][0]) }, line: { value: col(LOOK[0][1]) }, far: { value: col(LOOK[0][2]) }, kind: { value: 0 }, was: { value: 0 }, mix_: { value: 1 }, heads: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 0)) }, tint: { value: Array.from({ length: 4 }, () => col('#fff')) }, hurt: { value: 0 } };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: floorU, vertexShader: 'varying vec2 p; void main(){ vec4 w = modelMatrix * vec4(position, 1.); p = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: `
    varying vec2 p; uniform float t, kind, was, mix_, hurt; uniform vec3 box, ground, line, far; uniform vec4 heads[4]; uniform vec3 tint[4];
    float h1(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); } vec2 h2(vec2 q){ return vec2(h1(q), h1(q + 17.3)); }
    float hex(vec2 q){ q *= .62; vec2 r = vec2(1., 1.732), h = r * .5, a = mod(q, r) - h, b = mod(q - h, r) - h, g = dot(a, a) < dot(b, b) ? a : b; g = abs(g); return .5 - max(dot(g, normalize(vec2(1., 1.732))), g.x); }
    vec2 cells(vec2 q){ vec2 n = floor(q), f = fract(q); float a = 8., b = 8.; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), o = h2(n + g); vec2 r = g + o - f; float d = dot(r, r); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return vec2(sqrt(a), sqrt(b) - sqrt(a)); }
    float draw(float k){
      if (k < .5) { float d = hex(p); return smoothstep(.05, .0, d) * .55 + .05 * smoothstep(.5, .0, d); }
      if (k < 1.5) { vec2 q = p * .55; for (int i = 0; i < 3; i++) q += .55 * vec2(sin(q.y * 1.7 + t * .5), cos(q.x * 1.5 - t * .42)); return pow(abs(sin(q.x * 1.9) * cos(q.y * 1.7)), 5.) * .8 + .05; }
      if (k < 2.5) { vec2 c = cells(p * .42); return smoothstep(.09, .0, c.y) * (.55 + .45 * sin(t * 1.4 + p.x * .6 + p.y * .4)) + .06; }
      if (k < 3.5) { vec2 c = cells(p * .3 + 4.); float s = cells(p * .85).y; return smoothstep(.05, .0, c.y) * .6 + smoothstep(.04, .0, s) * .14 + .12 * c.x; }
      vec2 n = floor(p * 1.7), o = h2(n) * .8 + .1; float d = length(fract(p * 1.7) - o), b = h1(n + 3.); return smoothstep(.07, .0, d) * step(.55, b) * (.5 + .5 * sin(t * 2. + b * 40.)) + .10 * smoothstep(.6, .0, abs(fract(length(p) * .12 - t * .02) - .5));
    }
    void main(){
      float d, a = mix(draw(was), draw(kind), mix_); vec3 c = ground * (.75 + .25 * h1(floor(p * 90.))) + line * a * .62;
      if (box.z > .5) d = box.x - length(p); else { vec2 q = abs(p) - box.xy + 1.; d = -(length(max(q, 0.)) + min(max(q.x, q.y), 0.) - 1.); }
      for (int i = 0; i < 4; i++) if (heads[i].z > 0.) { float r = length(p - heads[i].xy); c += tint[i] * (.17 * exp(-r * r * .09) + a * .5 * exp(-r * .42)) * heads[i].z; }
      float edge = exp(-abs(d) * 2.4), danger = exp(-max(d, 0.) * .8); vec3 wall = mix(vec3(1., .28, .42), line, box.z > .5 ? 0. : .35);
      if (d < 0.) { float s = step(.5, fract((p.x + p.y) * .5 - t * .12)); c = far + wall * (.05 + .05 * s) * exp(d * .22) ; }
      c += wall * (edge * .42 + smoothstep(.09, .0, abs(d)) * 1.5 + danger * .035); c += vec3(1., .15, .3) * hurt * .35; gl_FragColor = vec4(c, 1.);
#include <colorspace_fragment>

    }` }));
  scene.add(floor); floor.frustumCulled = false;

  // ---- Bodies: one ribbon for all, lit like a round tube
  const geo = new THREE.BufferGeometry(), buf = (n, k) => { const a = new THREE.BufferAttribute(new Float32Array(POINTS * 2 * n), n); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, a); return a; }, aC = buf(3, 'position'), aN = buf(3, 'side'), aS = buf(4, 'more'), idx = new Uint32Array(POINTS * 6);
  for (let i = 0; i < POINTS - 1; i++) idx.set([2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2], i * 6); geo.setIndex(new THREE.BufferAttribute(idx, 1)); // side: across the body, and which edge. more: distance from the head, skin, half width, state
  const bodyU = { t: { value: 0 }, a: { value: skinA }, b: { value: skinB }, kinds: { value: SKINS.map((s) => s[2]) }, wide: { value: 1 } }, vert = `attribute vec3 side; attribute vec4 more; uniform float wide; varying float u, s, w, f; varying vec2 n; flat varying int k; void main(){ u = side.z; s = more.x; k = int(more.y + .5); w = more.z; f = more.w; float l = length(side.xy); n = l > 0. ? side.xy / l : vec2(0.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy + side.xy * side.z * wide, position.z, 1.); }`;
  const body = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: bodyU, transparent: true, depthWrite: true, side: THREE.DoubleSide, vertexShader: vert, fragmentShader: `uniform float t; uniform vec3 a[${SKINS.length}], b[${SKINS.length}]; uniform int kinds[${SKINS.length}]; varying float u, s, w, f; varying vec2 n; flat varying int k;
    void main(){ if (abs(u) > 1.) discard; float z = sqrt(max(0., 1. - u * u)), g = s; vec3 A = a[k], B = b[k]; int m = kinds[k]; float q = m == 0 ? smoothstep(-.25, .25, sin(g * 1.7 + abs(u) * 1.6)) : m == 1 ? smoothstep(.62, .5, length(vec2(fract(g * .34) - .5, u * .62) * vec2(1.7, 1.))) : smoothstep(-.1, .1, sin(g * 1.1)) * smoothstep(.95, .75, abs(u));
      vec3 c = mix(A, B, q); vec3 N = normalize(vec3(n * u, z)); float li = max(0., dot(N, normalize(vec3(-.35, .55, .76)))), sp = pow(max(0., dot(N, normalize(vec3(-.25, .42, .87)))), 26.), scale = .93 + .07 * sin(g * 9. + u * 5.) * sin(g * 9. - u * 5.);
      c = c * (.30 + .80 * li) * scale + vec3(1.) * sp * .55 + A * pow(1. - z, 2.) * .55; if (f > 0. && f < 1.5) c += vec3(1., .95, .7) * f * (.25 + .5 * pow(1. - z, 1.5)) * (.7 + .3 * sin(g * 3. + t * 26.)); if (f > 1.5) c = mix(c, vec3(1.), .55 * step(0., sin(t * 26.)));
      gl_FragColor = vec4(c, smoothstep(1., .9, abs(u)));
#include <colorspace_fragment>
}` }));
  const glow = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { ...bodyU, wide: { value: 2.1 } }, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: vert, fragmentShader: `uniform vec3 a[${SKINS.length}], b[${SKINS.length}]; varying float u, s, w, f; varying vec2 n; flat varying int k; void main(){ float e = 1. - abs(u); gl_FragColor = vec4(mix(a[k], vec3(1., .9, .6), clamp(f, 0., 1.) * .5) * e * e * (.34 + .5 * clamp(f, 0., 1.)), 1.); }` }));
  for (const m of [glow, body]) { m.frustumCulled = false; scene.add(m); } glow.renderOrder = 1; body.renderOrder = 3;

  // ---- Eyes
  const ball = new THREE.SphereGeometry(1, 14, 10), eyes = new THREE.InstancedMesh(ball, new THREE.MeshBasicMaterial({ color: '#fff' }), 160), pupils = new THREE.InstancedMesh(ball, new THREE.MeshBasicMaterial({ color: '#0b0820' }), 160), M = new THREE.Matrix4(); for (const m of [eyes, pupils]) { m.frustumCulled = false; m.renderOrder = 4; scene.add(m); }

  // ---- Fruits: painted once on a small sheet
  const sheet = Object.assign(document.createElement('canvas'), { width: 1024, height: 512 }); {
    const c = sheet.getContext('2d'), cell = (i, f) => { c.save(); c.translate((i % 4) * 256 + 128, Math.floor(i / 4) * 256 + 128); f(); c.restore(); }, orb = (x, y, r, a, b, d) => { const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r); g.addColorStop(0, a); g.addColorStop(0.45, b); g.addColorStop(1, d); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }, shine = (x, y, w, h) => { c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(x, y, w, h, -0.6, 0, TAU); c.fill(); }, leaf = (x, y, a, k = '#7dff9a') => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = k; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(26, -26, 58, -4); c.quadraticCurveTo(28, 18, 0, 0); c.fill(); c.restore(); }, stem = () => { c.strokeStyle = '#7a4a2a'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -48); c.quadraticCurveTo(2, -74, 14, -88); c.stroke(); };
    const apple = (a, b, d) => { orb(-26, 10, 58, a, b, d); orb(26, 10, 58, b, b, d); orb(0, 14, 66, a, b, d); stem(); leaf(6, -66, -0.35); shine(-34, -12, 11, 20); };
    cell(0, () => { const g = c.createRadialGradient(0, 0, 0, 0, 0, 110); g.addColorStop(0, '#fff'); g.addColorStop(0.3, '#e8e8e8'); g.addColorStop(0.42, 'rgba(190,190,190,.55)'); g.addColorStop(1, 'rgba(120,120,120,0)'); c.fillStyle = g; c.fillRect(-128, -128, 256, 256); }); // small light of the arena, takes any colour
    cell(1, () => apple('#ffb1a8', '#ff3f5e', '#a80f3a')); cell(2, () => apple('#fff6c8', '#ffd24a', '#c77a10')); cell(4, () => { orb(0, 12, 70, '#ffe0a8', '#ff9a2e', '#c2540c'); leaf(-4, -56, -0.5); leaf(-4, -56, -2.4); shine(-30, -14, 10, 20); }); cell(5, () => { c.strokeStyle = '#59c06a'; c.lineWidth = 7; c.beginPath(); c.moveTo(-36, 20); c.quadraticCurveTo(-20, -50, 24, -84); c.quadraticCurveTo(30, -30, 40, 30); c.stroke(); orb(-40, 38, 44, '#ffb0cf', '#ff2f6d', '#8f0b3c'); orb(42, 46, 44, '#ffb0cf', '#ff2f6d', '#8f0b3c'); leaf(22, -82, 0.4); shine(-54, 22, 8, 13); shine(28, 30, 8, 13); }); cell(6, () => { orb(0, 10, 66, '#e8c9ff', '#9d5cff', '#4b1a9e'); leaf(0, -52, -0.9); leaf(0, -52, -2.2); shine(-26, -14, 10, 18); });
    cell(3, () => { const g = c.createRadialGradient(-20, -30, 10, 0, 0, 100); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.75, 'rgba(120,210,255,.28)'); g.addColorStop(1, 'rgba(180,240,255,.9)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 98, 0, TAU); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 11; c.lineCap = 'round'; for (const k of [-1, 1]) { c.beginPath(); c.arc(28 * k, 42, 17, 0, TAU); c.moveTo(18 * k, 28); c.lineTo(-24 * k, -56); c.stroke(); } });
    cell(7, () => { const g = c.createRadialGradient(0, 0, 30, 0, 0, 126); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.35, 'rgba(255,255,255,.28)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-128, -128, 256, 256); }); // halo
  }
  const paint = new THREE.CanvasTexture(sheet); paint.colorSpace = THREE.SRGBColorSpace; paint.anisotropy = 4;
  function sprites(max, blending, order) {
    const g = new THREE.InstancedBufferGeometry(); g.index = new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); const at = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4), tint = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); for (const a of [at, tint]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('at', at); g.setAttribute('tint', tint);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { map: { value: paint } }, transparent: true, depthWrite: false, depthTest: false, blending, vertexShader: 'attribute vec4 at, tint; varying vec2 q; varying vec4 c; void main(){ float cell = floor(tint.w); q = (vec2(mod(cell, 4.), 1. - floor(cell / 4.)) + (position.xy * .5 + .5) * .98 + .01) / vec2(4., 2.); c = vec4(tint.rgb, fract(tint.w) * 1.02); vec4 w = modelViewMatrix * vec4(at.xyz, 1.); w.xy += position.xy * at.w; gl_Position = projectionMatrix * w; }', fragmentShader: 'uniform sampler2D map; varying vec2 q; varying vec4 c; void main(){ vec4 k = texture2D(map, q); gl_FragColor = vec4(k.rgb * c.rgb, k.a * c.a);\n#include <colorspace_fragment>\n}' })); m.frustumCulled = false; m.renderOrder = order; scene.add(m); let n = 0;
    return { add(x, y, z, size, r, gr, b, cell, alpha = 0.97) { if (n >= max) return; at.setXYZW(n, x, y, z, size); tint.setXYZW(n, r, gr, b, cell + clamp(alpha, 0, 0.97)); n++; }, end() { g.instanceCount = n; at.needsUpdate = tint.needsUpdate = true; n = 0; } };
  }
  const halos = sprites(FRUITS, THREE.AdditiveBlending, 2), items = sprites(FRUITS, THREE.NormalBlending, 5), sparks = sprites(BITS, THREE.AdditiveBlending, 6);

  // ---- Rocks
  const stone = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#8a86b8', flatShading: true, roughness: 0.8 }), 12); { const p = stone.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.86 + 0.2 * Math.abs(Math.sin(p.getX(i) * 7 + p.getY(i) * 13 + p.getZ(i) * 5)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k * 0.8); } stone.geometry.computeVertexNormals(); } stone.frustumCulled = false; stone.count = 0; scene.add(stone);
  const sun = new THREE.DirectionalLight('#fff', 2.4); sun.position.set(-4, 7, 9); scene.add(sun, new THREE.HemisphereLight('#cfd6ff', '#281c50', 1.1));

  // ---- Names over the heads
  const tags = new Map(); function tag(S, text, color) { let T = tags.get(S); if (!T || T.text !== text) { if (T) drop(S); const c = Object.assign(document.createElement('canvas'), { width: 512, height: 80 }), x = c.getContext('2d'); x.font = '700 42px Figtree, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 9; x.lineJoin = 'round'; x.strokeStyle = 'rgba(5,3,20,.85)'; x.strokeText(text, 256, 40, 500); x.fillStyle = color; x.fillText(text, 256, 40, 500); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; T = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false })); T.renderOrder = 7; T.text = text; scene.add(T); tags.set(S, T); } T.seen = true; return T; } function drop(S) { const T = tags.get(S); scene.remove(T); T.material.map.dispose(); T.material.dispose(); tags.delete(S); }

  // ---- Sparks
  const bits = Array.from({ length: BITS }, () => ({ life: 0 })); let nextBit = 0; const rnd = () => Math.random();
  function burst(x, y, color, n = 16, v = 5, size = 0.22) { const c = col(color); for (let i = 0; i < n; i++) { const a = rnd() * TAU, s = v * (0.25 + rnd()); Object.assign(bits[nextBit], { x, y, z: 0.4, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + rnd() * 0.6, size: size * (0.5 + rnd()), c }); nextBit = (nextBit + 1) % BITS; } }
  /** A dead snake bursts all along its body. */
  function shatter(S) { const [a, b] = hue(S.skin), tail = S.s - S.len; let d = -1e9; const every = Math.max(0.5, S.len / 40); for (let i = S.from; i < S.D.length; i++) if (S.D[i] > tail && S.D[i] - d > every) { d = S.D[i]; burst(S.X[i], S.Y[i], i % 2 ? a : b, 4, 2.6, 0.3); } burst(S.x, S.y, '#fff', 18, 6, 0.3); }

  // ---- One picture
  let nPts = 0, girth = 1, shakeT = 0, look = 0, W = 0, H = 0, eye = { x: 0, y: 0, h: 9 }, hurt = 0; const heads = [], near = { x: 0 }; const put = (x, y, z, nx, ny, w, s, skin, f) => { if (nPts >= POINTS - 1) return; for (let k = 0; k < 2; k++) { const i = nPts * 2 + k; aC.setXYZ(i, x, y, z); aN.setXYZ(i, nx * w, ny * w, k ? 1 : -1); aS.setXYZW(i, s / girth, skin, w, f); } nPts++; };
  /** S: a snake; x, y: where its head is drawn; s: the path length at that place. */
  function snake(S, x, y, s, f) {
    const w = girth = widthOf(S.len), tail = Math.max(S.D[S.from], s - S.len), skin = ((S.skin % SKINS.length) + SKINS.length) % SKINS.length, { X, Y, D } = S; let i = S.from; while (i < D.length - 1 && D[i + 1] <= tail) i++; const every = S.len > 70 ? 2 : 1;
    let px = X[i], py = Y[i]; if (i < D.length - 1) { const k = clamp((tail - D[i]) / (D[i + 1] - D[i] || 1), 0, 1); px += (X[i + 1] - px) * k; py += (Y[i + 1] - py) * k; } let nx = -S.hy, ny = S.hx, first = true; const line = [];
    line.push([px, py, tail]); for (i++; i < D.length && D[i] < s - 0.08; i += every) line.push([X[i], Y[i], D[i]]); line.push([x, y, s]);
    for (let j = 0; j < line.length; j++) { const [a, b, d] = line[j], q = line[Math.min(line.length - 1, j + 1)], p = line[Math.max(0, j - 1)], dx = q[0] - p[0], dy = q[1] - p[1], l = dist(dx, dy); if (l > 1e-5 && j < line.length - 1) { nx = -dy / l; ny = dx / l; } else if (j === line.length - 1) { nx = -S.hy; ny = S.hx; } const back = s - d, thick = w * (0.25 + 0.75 * Math.min(1, (d - tail) / 2.2)) * (1 + 0.24 * Math.exp(-((back - 0.35) * (back - 0.35)) * 3.2)), z = 0.25 + Math.min(0.2, (d - tail) * 0.002); if (first) { put(a, b, z, 0, 0, 0, back, skin, f); first = false; } put(a, b, z, nx, ny, thick, back, skin, f); }
    const top = w * 1.2, z = 0.46; for (const k of [0.3, 0.55, 0.75, 0.9, 1]) put(x + S.hx * top * k, y + S.hy * top * k, z, -S.hy, S.hx, top * Math.sqrt(1 - k * k), -top * k, skin, f); put(x + S.hx * top, y + S.hy * top, z, 0, 0, 0, 0, skin, f); heads.push([S, x, y, w]);
  }

  const api = {
    GREEN, GOLD, RED, renderer, camera, burst, shatter, skin: (i) => hue(i)[0], shake(v) { shakeT = Math.max(shakeT, v); }, hurt(v) { hurt = v; }, setLook(i, now) { if (i === look && !now) return; look = i; const L = LOOK[i % LOOK.length]; floorU.was.value = now ? L[3] : floorU.kind.value; floorU.kind.value = L[3]; floorU.mix_.value = now ? 1 : 0; if (now) { floorU.ground.value.set(L[0]); floorU.line.value.set(L[1]); floorU.far.value.set(L[2]); } }, get eye() { return eye; }, get look() { return look; },
    /** Where a place of the world is on the screen, in pixels. */
    screen(x, y) { spot.set(x, y, 0.3).project(camera); return [(spot.x * 0.5 + 0.5) * W, (0.5 - spot.y * 0.5) * H]; },
    /** Half the size of what is seen around a snake in the arena: { w, h }. */
    window(zoom = 1) { const a = W / H || 1.7, h = Math.max(7.8, 7.2 / a) * zoom; return [h * a, h]; },
    /** o: { snakes: [{ S, lead, name, color, f }], fruits, big, rocks, disc, X, Y, eye, aims, side } */
    frame(dt, o, clock) {
      const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1; if (w !== W || h !== H) { W = w; H = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
      floorU.t.value = bodyU.t.value = clock; const L = LOOK[look % LOOK.length], k = Math.min(1, dt * 2.5); floorU.mix_.value += (1 - floorU.mix_.value) * k; floorU.ground.value.lerp(col(L[0]), k); floorU.line.value.lerp(col(L[1]), k); floorU.far.value.lerp(col(L[2]), k); hurt = Math.max(0, hurt - dt * 2.2); floorU.hurt.value = hurt; floorU.box.value.set(o.disc || RULES.X, RULES.Y, o.disc ? 1 : 0);
      // Where from: the whole field, or above the head
      if (o.eye) { const e = Math.min(1, dt * 7); if (o.jump) { eye.x = o.eye.x; eye.y = o.eye.y; eye.h = o.eye.h; } eye.x += (o.eye.x - eye.x) * e; eye.y += (o.eye.y - eye.y) * e; eye.h += (o.eye.h - eye.h) * Math.min(1, dt * 1.5); } else { const phone = w / h < 1, top = o.menu ? 0.4 : phone ? 1.2 : 1.35, hh = Math.max(RULES.Y + top, (RULES.X + 0.5) / (w / h)); eye.h = hh; eye.x = (o.side || 0) * hh * (w / h); if (phone && o.follow) { const hw = 6.4, q = RULES.X + 0.5 - hw, x = clamp(o.follow.x + o.follow.hx * 1.5, -q, q); eye.h = hw / (w / h); near.x += (x - near.x) * Math.min(1, dt * 4); eye.x = near.x; } eye.y = o.menu ? 0 : phone ? 0 : 0.55; }
      shakeT = Math.max(0, shakeT - dt * 1.8); const q = shakeT * shakeT * 0.6, tilt = 0.2, D = (eye.h / HALF) * 1.02; camera.position.set(eye.x + Math.sin(clock * 61) * q, eye.y - D * Math.sin(tilt) + Math.cos(clock * 53) * q, D * Math.cos(tilt)); camera.up.set(0, 1, 0); camera.lookAt(eye.x, eye.y, 0); floor.position.set(eye.x, eye.y, 0); floor.scale.setScalar(eye.h * Math.max(1, w / h) * 5);
      // Snakes
      nPts = 0; heads.length = 0; for (const T of tags.values()) T.seen = false; o.snakes.forEach((s) => { const S = s.S, v = s.lead || 0; snake(S, S.x + S.hx * v, S.y + S.hy * v, (S.show ?? S.s) + v, s.f || 0); if (s.name) { const T = tag(S, s.name, s.color || '#fff'), z = eye.h * 0.088; T.position.set(S.x, S.y + widthOf(S.len) * 1.4 + eye.h * 0.07, 1); T.scale.set(z * 6.4, z, 1); } });
      for (const [S, T] of tags) if (!T.seen) drop(S); geo.setDrawRange(0, Math.max(0, nPts - 1) * 6); for (const a of [aC, aN, aS]) { a.clearUpdateRanges(); a.addUpdateRange(0, nPts * 2 * a.itemSize); a.needsUpdate = true; }
      let e = 0; for (const [S, x, y, r] of heads) { if (e > 156) break; const lx = S.tx ?? S.hx, ly = S.ty ?? S.hy; for (const side of [-1, 1]) { const ex = x + S.hx * r * 0.42 - S.hy * side * r * 0.62, ey = y + S.hy * r * 0.42 + S.hx * side * r * 0.62; M.makeScale(r * 0.46, r * 0.46, r * 0.3).setPosition(ex, ey, 0.75); eyes.setMatrixAt(e, M); M.makeScale(r * 0.25, r * 0.25, r * 0.2).setPosition(ex + lx * r * 0.2, ey + ly * r * 0.2, 0.98); pupils.setMatrixAt(e, M); e++; } } eyes.count = pupils.count = e; eyes.instanceMatrix.needsUpdate = pupils.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 4; i++) { const s = o.lights?.[i]; if (s) { floorU.heads.value[i].set(s.x, s.y, 1, 0); floorU.tint.value[i].set(hue(s.skin)[0]); } else floorU.heads.value[i].z = 0; }
      // Fruits
      for (const f of o.fruits) {
        const grow = Math.min(1, (f.age ?? 1) * 4), pulse = 1 + 0.08 * Math.sin(clock * 4 + f.id); let x = f.x, y = f.y, z = 0.5, size;
        if (o.big) { const cell = f.kind === KINDS.gold ? 2 : f.kind === KINDS.scissors ? 3 : [1, 4, 5, 6][f.id % 4], c = f.kind === KINDS.gold ? [1, 0.75, 0.2] : f.kind === KINDS.scissors ? [0.4, 0.8, 1] : [[1, 0.25, 0.35], [1, 0.6, 0.2], [1, 0.2, 0.45], [0.65, 0.35, 1]][f.id % 4], low = f.life < 1e8 && f.t < 2.5 && Math.sin(clock * 16) < -0.2 ? 0.35 : 0.97; size = 0.78 * grow * pulse * (f.kind === KINDS.gold ? 1.2 : 1); halos.add(x, y, 0.2, size * 2.1, ...c, 7, 0.42); items.add(x, y + 0.08 * Math.sin(clock * 3 + f.id), z, size, 1, 1, 1, cell, low); }
        else { const c = hue(f.id * 7 + f.v)[0], C = tints.get(c) || tints.set(c, col(c)).get(c); if (f.eaten && o.mouth) { const m = clamp((performance.now() - f.eaten) / 130, 0, 1); x += (o.mouth.x - x) * m; y += (o.mouth.y - y) * m; size = (1 - m); if (m >= 1) continue; } else size = 1; size *= (0.32 + 0.11 * f.v) * grow * pulse; halos.add(x, y, 0.2, size * 2.2, C.r, C.g, C.b, 7, 0.32); items.add(x, y, z, size, 0.35 + C.r, 0.35 + C.g, 0.35 + C.b, 0); }
      }
      for (const a of o.aims || []) { const c = col(hue(a.skin)[0]); for (let i = 0; i < 4; i++) halos.add(a.x + a.dx * (1.1 + i * 0.42), a.y + a.dy * (1.1 + i * 0.42), 0.6, 0.30 - i * 0.045, c.r + 0.3, c.g + 0.3, c.b + 0.3, 7, (a.on ? 0.95 : 0.35) - i * 0.12); }
      const rocks = o.rocks || []; rocks.forEach((r, i) => { const g = Math.min(1, Math.max(0, (o.t ?? 9) - r.born) * 2); M.makeRotationZ(r.x * 5).scale(new THREE.Vector3(r.r, r.r, r.r).multiplyScalar(Math.max(0.01, g))).setPosition(r.x, r.y, 0.1); stone.setMatrixAt(i, M); halos.add(r.x, r.y, 0.05, r.r * 2.4, 0.6, 0.5, 1, 7, 0.35); }); stone.count = rocks.length; stone.instanceMatrix.needsUpdate = true;
      for (const b of bits) if (b.life > 0) { b.life -= dt; const d = Math.exp(-dt * 2.6); b.vx *= d; b.vy *= d; b.x += b.vx * dt; b.y += b.vy * dt; const a = clamp(b.life * 2, 0, 1); sparks.add(b.x, b.y, b.z, b.size * (0.5 + a), b.c.r, b.c.g, b.c.b, 7, a); }
      halos.end(); items.end(); sparks.end(); renderer.render(scene, camera);
    },
  };
  const tints = new Map(), spot = new THREE.Vector3(); api.setLook(0, true); return api;
}
