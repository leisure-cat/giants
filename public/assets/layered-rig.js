// A Live2D-style living portrait built from separately painted layers (see public/img/live2d/<id>/manifest.json).
// All layers share one canvas, so each is a full-size image in a stacked box; motion is CSS transforms
// about the manifest's pivots, driven by springs. Nothing is a video and no WebGL is needed.
// If any layer fails to load, the static <img> stays (the caller's fallback).

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function spring(k = 70, d = 13) {
  const s = { v: 0, x: 0, to: 0 };
  s.step = dt => { s.v += (k * (s.to - s.x) - d * s.v) * dt; s.x += s.v * dt; return s.x; };
  return s;
}
// the stacking and grouping the layers were painted for
const TREE = [
  ['body'],
  ['g:arm', ['arm_can']],
  ['g:newspaper', ['newspaper']],
  ['g:neck', ['neck']],
  ['g:head', ['head_base', 'hair', ['g:face', ['eye_white_L', 'eye_white_R', 'iris_L', 'iris_R', 'eyelid_L', 'eyelid_R', 'brow_L', 'brow_R', 'mouth', 'mouth_smile']], 'glasses']]
];

export async function createLayeredRig(fig, { manifest, images }) {
  const m = await fetch(manifest).then(r => { if (!r.ok) throw new Error('manifest ' + r.status); return r.json(); });
  const W = m.canvas.width, H = m.canvas.height, L = new Map(m.layers.map(l => [l.id, l]));
  const pct = (x, y) => `${(x / W * 100).toFixed(3)}% ${(y / H * 100).toFixed(3)}%`;
  const box = document.createElement('div');
  box.className = 'rig-layers';
  box.setAttribute('aria-hidden', 'true');
  const el = {}, loads = [];
  const pivots = { 'g:arm': m.rigPivots.arm_can, 'g:newspaper': m.rigPivots.newspaper, 'g:neck': m.rigPivots.neck, 'g:head': m.rigPivots.head, 'g:face': m.rigPivots.head };
  const build = (parent, nodes) => nodes.forEach(n => {
    if (Array.isArray(n)) {
      const [name, kids] = n;
      if (!kids) { build(parent, [name]); return; }
      const g = document.createElement('div');
      g.className = 'rig-g'; g.style.transformOrigin = pct(pivots[name].x, pivots[name].y);
      parent.appendChild(g); el[name] = g; build(g, kids);
      return;
    }
    const l = L.get(n);
    if (!l) throw new Error('layer missing in manifest: ' + n);
    const img = new Image();
    img.className = 'rig-l'; img.alt = ''; img.draggable = false; img.decoding = 'async';
    img.src = images + l.file.replace(/\.png$/, '.webp');
    img.style.transformOrigin = pct(l.anchor.x, l.anchor.y);
    if (l.defaultVisible === false) img.style.opacity = 0;
    parent.appendChild(img); el[n] = img;
    loads.push(img.decode());
  });
  build(box, TREE);
  await Promise.all(loads);        // all or nothing: a half-loaded rig would look broken

  // the box sits exactly where the still <img> draws (object-fit: contain, bottom centre)
  const fit = () => {
    const w = fig.clientWidth, h = fig.clientHeight, k = Math.min(w / W, h / H);
    Object.assign(box.style, { width: W * k + 'px', height: H * k + 'px', left: (w - W * k) / 2 + 'px', top: h - H * k + 'px' });
  };
  fit(); new ResizeObserver(fit).observe(fig);
  fig.appendChild(box);
  fig.classList.add('rigged');

  const S = { turn: spring(55, 12), pitch: spring(55, 12), gaze: spring(120, 18), gazeY: spring(120, 18), arm: spring(32, 8), smile: spring(20, 7), brow: spring(60, 12) };
  let lidHold = null, look = { x: 0, y: 0, at: 0 }, t = 0, blinkT = -1, nextBlink = 1.2, nextArm = 5, armUntil = 0, nextSmile = 9, smileUntil = 0, paused = false, last = performance.now(), raf = 0;
  const px = (v, axis) => `${(v / (axis === 'x' ? W : H) * 100).toFixed(3)}%`;
  const api = {
    look(x, y) { look = { x: clamp(x, -1, 1), y: clamp(y, -1, 1), at: performance.now() }; },
    pause(v) { paused = v; if (!v && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } },
    destroy() { cancelAnimationFrame(raf); raf = 0; box.remove(); fig.classList.remove('rigged'); },
    blinkNow() { blinkT = 0; },
    cheers() { nextArm = 0; },
    laugh() { nextSmile = 0; },
    holdLid(v) { lidHold = v; }   // testing only: pin the eyelids (0..1), null to release
  };

  function frame(now) {
    raf = 0;
    if (paused) return;
    const dt = Math.min((now - last) / 1000, 1 / 20); last = now; t += dt;
    // after a few quiet seconds he glances around on his own
    if (now - look.at > 3500) { look.x = Math.sin(t * .4) * .5; look.y = Math.sin(t * .63 + 1) * .3; }
    S.turn.to = look.x * 10; S.pitch.to = look.y * 5; S.gaze.to = look.x * 3.2; S.gazeY.to = look.y * 1.6;
    // a raised can every 8-14 s, a laugh every 10-18 s (brows lift with it)
    nextArm -= dt; if (nextArm <= 0) { armUntil = t + 1.4; nextArm = 8 + Math.random() * 6; }
    S.arm.to = t < armUntil ? 15 : Math.sin(t * 1.1) * 1.2;
    nextSmile -= dt; if (nextSmile <= 0) { smileUntil = t + 2.6; nextSmile = 10 + Math.random() * 8; }
    S.smile.to = t < smileUntil ? 1 : 0;
    S.brow.to = (t < smileUntil ? 2 : 0) + look.y * -1;
    const turn = S.turn.step(dt), pitch = S.pitch.step(dt), gaze = S.gaze.step(dt), gazeY = S.gazeY.step(dt);
    const arm = S.arm.step(dt), smile = clamp(S.smile.step(dt), 0, 1), brow = S.brow.step(dt);
    // blink every 2-6 s, now and then a double blink
    nextBlink -= dt; if (nextBlink <= 0 && blinkT < 0) { blinkT = 0; nextBlink = Math.random() < .2 ? .35 : 2 + Math.random() * 4; }
    let lid = 0;
    // close fast, stay shut for a beat, open a little slower: a blink you can actually see
    if (blinkT >= 0) { blinkT += dt; lid = blinkT < .08 ? blinkT / .08 : blinkT < .17 ? 1 : blinkT < .29 ? 1 - (blinkT - .17) / .12 : 0; if (blinkT >= .29) blinkT = -1; }
    if (lidHold != null) lid = lidHold;
    const breath = Math.sin(t * 2 * Math.PI / 4.2);

    box.style.transform = `translateY(${(-breath * .25).toFixed(3)}%) scaleY(${(1 + breath * .0025).toFixed(4)})`;
    el['g:head'].style.transform = `translate(${px(turn * .25, 'x')}, ${px(pitch, 'y')}) rotate(${turn.toFixed(2)}deg)`;
    el['g:neck'].style.transform = `rotate(${(turn * .28).toFixed(2)}deg)`;
    el['g:face'].style.transform = `translate(${px(turn * .35, 'x')}, ${px(pitch * .25, 'y')})`;
    el.glasses.style.transform = `translate(${px(turn * .48, 'x')}, ${px(pitch * .32, 'y')})`;
    el.hair.style.transform = `translate(${px(-turn * .14, 'x')}, ${px(-pitch * .08, 'y')})`;
    const iris = `translate(${px(gaze, 'x')}, ${px(pitch * .12 + gazeY, 'y')})`;
    el.iris_L.style.transform = iris; el.iris_R.style.transform = iris;
    el.eyelid_L.style.opacity = el.eyelid_R.style.opacity = lid.toFixed(3);
    const b = `translateY(${px(-brow + lid * 1.5, 'y')})`;
    el.brow_L.style.transform = b; el.brow_R.style.transform = b;
    el.mouth.style.opacity = (1 - smile).toFixed(3); el.mouth_smile.style.opacity = smile.toFixed(3);
    el['g:arm'].style.transform = `rotate(${arm.toFixed(2)}deg)`;
    el['g:newspaper'].style.transform = `rotate(${(Math.cos(t * 1.1) * 1.5 - arm * .12).toFixed(2)}deg)`;
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  fig.rig = api;   // handy for testing: document.querySelector('.giant.center .fig').rig.cheers()
  return api;
}
