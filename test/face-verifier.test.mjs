// Decision logic of the privacy shield's face recognition (extension-privacy/src/face-id.js):
// grimaces cannot keep a stranger in, one bad check does not blur the owner, recognition expires.
// Usage: node test/face-verifier.test.mjs
import { FaceVerifier, ACCEPT, REJECT, faceDistance } from '../extension-privacy/src/face-id.js';
let ok = true; const check = (n, c, x = '') => { console.log(c ? 'OK  ' : 'FAIL', n, x); if (!c) ok = false; };
const v = new FaceVerifier(); let t = 0; const push = (d, n = 1) => { for (let i = 0; i < n; i++) { t += 160; v.push(d, t); } };
check('a new face starts as "verify" (blurred)', v.state === 'verify');
push(0.3, 2); check('two good checks are not enough', v.state === 'verify');
push(0.3, 1); check('three good checks: owner', v.state === 'owner');
push(0.7, 1); check('one bad check changes nothing', v.state === 'owner');
push(0.7, 2); check('three bad checks: back to "verify" (blurred) at once', v.state === 'verify');
push(0.7, 8); check('more than 1 s above the threshold: stranger', v.state === 'stranger');
v.reset(); push(0.3, 3); v.tick(t + 1600); check('recognition expires after 1.5 s without a fresh check', v.state === 'verify');
v.reset(); for (let i = 0; i < 30; i++) push(i % 3 ? 0.62 : 0.4); check('a stranger who matches one frame in three never gets in', v.state !== 'owner', v.state);
check('thresholds', ACCEPT === 0.45 && REJECT === 0.5);
check('distance', Math.abs(faceDistance([0, 3], [4, 0]) - 5) < 1e-9);
console.log(ok ? 'ALL OK' : 'SOME FAILED'); if (!ok) process.exit(1);
