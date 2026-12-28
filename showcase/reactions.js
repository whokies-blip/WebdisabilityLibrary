/* Facial reactions, one reader per person: happy, curious, wants more info, disgusted, not interested.
   Everything is measured against the person's own neutral face, learnt silently while nothing happens. It reads
   expressions, not feelings. */
(function (root) {
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const KEYS = ['happy', 'curious', 'info', 'disgust', 'bored'];
  // What a neutral face can reach at most: someone already smiling when they arrive does not make the smile their neutral face.
  const CAP = { browUp: 0.3, eyeWide: 0.15, smile: 0.12, sneer: 0.12, upperLip: 0.12, frown: 0.2, browDown: 0.3, squint: 0.5, blink: 0.3, jaw: 0.12 };
  function features(b) {
    const m = (a) => ((b[a + 'Left'] || 0) + (b[a + 'Right'] || 0)) / 2;
    return { browUp: Math.max(b.browInnerUp || 0, m('browOuterUp')), eyeWide: m('eyeWide'), smile: m('mouthSmile'), sneer: m('noseSneer'), upperLip: m('mouthUpperUp'), frown: m('mouthFrown'), browDown: m('browDown'), squint: m('eyeSquint'), blink: m('eyeBlink'), jaw: b.jawOpen || 0 };
  }
  const HOLD = 350, HOLD_AWAY = 1200, TH = 0.42, LEARN = 1200;
  function reader() {
    const R = { state: null, scores: Object.fromEntries(KEYS.map((k) => [k, 0])), ready: false }; let base = null, learn = [], t0 = 0, last = 0, cand = null, since = 0, talk = 0, jaw = null;
    /** bs: blendshapes; o.scale: size of the face; o.yaw: degrees; o.away: looks elsewhere; o.hidden: something covers the mouth. */
    R.update = (bs, o, now) => {
      const dt = last ? Math.min(250, now - last) : 0; last = now;
      const x = { ...features(bs), scale: o.scale }, side = Math.abs(o.yaw || 0) > 32;
      if (!base) {
        if (side || o.hidden) return R.state;
        t0 ||= now; learn.push(x); if (now - t0 < LEARN || learn.length < 5) return R.state;
        base = {}; for (const k in x) { const s = learn.map((y) => y[k]).sort((a, b) => a - b); base[k] = Math.min(CAP[k] ?? Infinity, s[s.length >> 1]); } learn = []; R.ready = true;
      }
      talk = talk * Math.exp(-dt / 600) + (jaw == null ? 0 : Math.abs(x.jaw - jaw)); jaw = x.jaw;
      const d = (k) => Math.max(0, x[k] - base[k]), quiet = 1 - clamp(talk / 0.35), noSmile = 1 - clamp((d('smile') - 0.1) / 0.3), lean = x.scale / base.scale;
      const yawn = clamp((d('jaw') - 0.45) / 0.3) * clamp(d('blink') / 0.4 + 0.3);
      // From the side, or with a product in front of the mouth, the expression is not readable: only what stays true is kept.
      const sc = {
        happy: side || o.hidden ? 0 : clamp((d('smile') - 0.12) / 0.3),
        curious: side ? 0 : quiet * noSmile * clamp(clamp((d('browUp') - 0.06) / 0.22) + clamp((d('eyeWide') - 0.05) / 0.2) * 0.35),
        info: clamp(Math.max(clamp((lean - 1.08) / 0.12), side ? 0 : quiet * noSmile * clamp((d('squint') - 0.08) / 0.22) * (0.75 + clamp(d('browDown') / 0.2) * 0.25))),
        disgust: side || o.hidden ? 0 : quiet * noSmile * clamp((d('sneer') * 1.6 + d('upperLip') * 0.6 + d('browDown') * 0.4 + d('frown') * 0.3 - 0.08) / 0.27),
        bored: Math.max(o.away ? 1 : 0, o.hidden ? 0 : yawn),
      };
      const a = 1 - Math.exp(-dt / 90); let best = null, v = TH;
      for (const k of KEYS) { R.scores[k] += (sc[k] - R.scores[k]) * a; if (R.scores[k] > v) { v = R.scores[k]; best = k; } }
      if (!best && R.state && R.scores[R.state] >= TH * 0.7) best = R.state; // no flicker around the limit
      if (best !== cand) { cand = best; since = now; }
      if (best !== R.state && now - since >= (best === 'bored' ? HOLD_AWAY : HOLD)) R.state = best;
      // The neutral face follows slow changes: distance and light quickly, the expression slowly.
      if (!R.state && Math.max(...Object.values(sc)) < 0.25) for (const k in x) base[k] = Math.min(CAP[k] ?? Infinity, base[k] + (x[k] - base[k]) * (dt / (k === 'scale' ? 5000 : 20000)));
      else base.scale += (x.scale - base.scale) * (dt / 9000); // someone who stays closer has moved, they are no longer leaning in
      return R.state;
    };
    return R;
  }
  root.Reactions = { KEYS, reader, features };
})(typeof window === 'undefined' ? globalThis : window);
