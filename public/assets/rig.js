// A Live2D-style living portrait in the browser: the painted figure is one WebGL mesh,
// and weighted regions of it (head, eyes, raised arm, torso) are deformed every frame by springs.
// Nothing is a video. If WebGL or PixiJS is unavailable the static <img> simply stays.
//
// rig (image pixels, from people.json):
//   head: [cx, cy, rx, ry]  neck: y below which the head stops turning
//   eyes: [[x, y], [x, y]], eyeSize: [w, h], lid: "#rrggbb" (skin tone for the blink)
//   arm: { box: [x0, y0, x1, y1], pivot: [x, y] }   the arm that does the occasional gesture
//   chest: [cx, y0, y1]                             the band that breathes

const PIXI_URL = 'https://cdnjs.cloudflare.com/ajax/libs/pixi.js/7.4.2/pixi.min.js';
let pixiLoading;
function loadPixi() {
  if (window.PIXI) return Promise.resolve(window.PIXI);
  pixiLoading ||= new Promise((ok, no) => {
    const s = Object.assign(document.createElement('script'), { src: PIXI_URL, crossOrigin: 'anonymous' });
    s.onload = () => ok(window.PIXI); s.onerror = () => no(new Error('pixi failed to load'));
    document.head.appendChild(s);
  });
  return pixiLoading;
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
// a critically damped-ish spring toward a target
function spring(k = 90, d = 14) {
  const s = { v: 0, x: 0, to: 0 };
  s.step = dt => { const a = k * (s.to - s.x) - d * s.v; s.v += a * dt; s.x += s.v * dt; return s.x; };
  return s;
}

export async function createRig(fig, src, rig, { imgW, imgH }) {
  const PIXI = await loadPixi();
  const canvas = document.createElement('canvas');
  canvas.className = 'rig';
  const app = new PIXI.Application({ view: canvas, backgroundAlpha: 0, antialias: true, autoDensity: true, resolution: Math.min(devicePixelRatio || 1, 2) });
  const texture = await PIXI.Assets.load(src);
  const COLS = 28, ROWS = 56;
  const plane = new PIXI.SimplePlane(texture, COLS, ROWS);
  app.stage.addChild(plane);
  const lids = new PIXI.Graphics();
  plane.addChild(lids);

  // per-vertex weights, computed once in image pixels
  const buf = plane.geometry.getBuffer('aVertexPosition');
  const base = Float32Array.from(buf.data);
  const n = base.length / 2;
  const sx = imgW / texture.width, sy = imgH / texture.height;   // plane units are texture pixels
  const W = { head: new Float32Array(n), yaw: new Float32Array(n), eye: new Float32Array(n), arm: new Float32Array(n), chest: new Float32Array(n), body: new Float32Array(n) };
  const [hx, hy, hrx, hry] = rig.head;
  for (let i = 0; i < n; i++) {
    const x = base[2 * i] * sx, y = base[2 * i + 1] * sy;
    const r = Math.hypot((x - hx) / hrx, (y - hy) / hry);
    W.head[i] = (1 - smooth(.85, 1.5, r)) * (1 - smooth(rig.neck - 10, rig.neck + 40, y));
    W.yaw[i] = W.head[i] * (1 - clamp(Math.abs(x - hx) / hrx, 0, 1));     // the middle of the face moves most: a turn, not a slide
    W.eye[i] = rig.eyes.reduce((m, [ex, ey]) => Math.max(m, Math.exp(-(((x - ex) / (rig.eyeSize[0] * .9)) ** 2 + ((y - ey) / (rig.eyeSize[1] * 1.6)) ** 2))), 0);
    const [ax0, ay0, ax1, ay1] = rig.arm.box;
    const inArm = (1 - smooth(0, 40, ax0 - x)) * (1 - smooth(0, 40, x - ax1)) * (1 - smooth(0, 40, ay0 - y)) * (1 - smooth(0, 40, y - ay1));
    W.arm[i] = inArm * smooth(0, 140, Math.hypot(x - rig.arm.pivot[0], y - rig.arm.pivot[1]));
    const [, cy0, cy1] = rig.chest;
    W.chest[i] = smooth(cy0 - 60, cy0 + 40, y) * (1 - smooth(cy1 - 80, cy1 + 60, y));
    W.body[i] = 1 - smooth(imgH * .35, imgH * .92, y);                     // feet stay planted
  }

  const S = { yaw: spring(60, 13), pitch: spring(60, 13), eyeX: spring(140, 20), eyeY: spring(140, 20), lift: spring(40, 9) };
  let look = { x: 0, y: 0, at: 0 }, blink = 0, nextBlink = 1.5, gesture = 6, t = 0, paused = false;
  const api = {
    look(x, y) { look = { x: clamp(x, -1, 1), y: clamp(y, -1, 1), at: performance.now() }; },
    pause(v) { paused = v; },
    blinkNow() { blink = 1; nextBlink = 3; },
    cheers() { S.lift.to = 1; gesture = 1.1; },
    destroy() { app.destroy(true, { children: true }); }
  };

  function fit() {
    const w = fig.clientWidth, h = fig.clientHeight;
    app.renderer.resize(w, h);
    const k = Math.min(w / imgW, h / imgH);                 // object-fit: contain, anchored at the bottom like the <img>
    plane.scale.set(k * sx, k * sy);
    plane.position.set((w - imgW * k) / 2, h - imgH * k);
  }
  fit();
  new ResizeObserver(fit).observe(fig);

  const v = buf.data, d2r = Math.PI / 180;
  app.ticker.add(() => {
    if (paused) return;
    const dt = Math.min(app.ticker.deltaMS / 1000, 1 / 20);
    t += dt;
    // idle: after a few seconds without input he glances around on his own
    if (performance.now() - look.at > 3500) { const k = t * .35; look.x = Math.sin(k) * .45; look.y = Math.sin(k * .7 + 1) * .25; }
    S.yaw.to = look.x; S.pitch.to = look.y; S.eyeX.to = look.x; S.eyeY.to = look.y;
    const yaw = S.yaw.step(dt), pitch = S.pitch.step(dt), ex = S.eyeX.step(dt), ey = S.eyeY.step(dt);
    // blink every 2-6 s, sometimes twice
    nextBlink -= dt;
    if (nextBlink <= 0) { blink = 1; nextBlink = Math.random() < .2 ? .25 : 2 + Math.random() * 4; }
    blink = Math.max(0, blink - dt * 7);
    const lid = blink > 0 ? Math.sin(blink * Math.PI) : 0;
    // now and then he raises the can a little, as if to say cheers
    gesture -= dt;
    if (gesture <= 0) { S.lift.to = S.lift.to ? 0 : 1; gesture = S.lift.to ? 1.1 : 7 + Math.random() * 6; }
    const lift = S.lift.step(dt);
    const breath = Math.sin(t * 2 * Math.PI / 4.2);
    const roll = yaw * 3.2 * d2r, armA = -(lift * 10 + Math.sin(t * .9) * .8) * d2r;
    const [px, py] = rig.arm.pivot, [cx] = rig.chest;
    for (let i = 0; i < n; i++) {
      let x = base[2 * i] * sx, y = base[2 * i + 1] * sy;
      // breathing: the upper body rises and the chest widens a touch
      y -= breath * 2.2 * W.body[i];
      x += (x - cx) * .005 * breath * W.chest[i];
      // head: roll around the neck, turn (middle of the face leads), nod
      const wh = W.head[i];
      if (wh > 0) {
        const dx = x - hx, dy = y - rig.neck, c = Math.cos(roll * wh), s = Math.sin(roll * wh);
        x = hx + dx * c - dy * s; y = rig.neck + dx * s + dy * c;
        x += yaw * (10 * wh + 13 * W.yaw[i]);
        y += pitch * (8 * wh + 5 * W.yaw[i]);
      }
      // eyes look a little further than the head
      x += ex * 3.4 * W.eye[i]; y += ey * 2 * W.eye[i];
      // the gesture arm rotates about its elbow and lifts
      const wa = W.arm[i];
      if (wa > 0) {
        const dx = x - px, dy = y - py, c = Math.cos(armA * wa), s = Math.sin(armA * wa);
        x = px + dx * c - dy * s; y = py + dx * s + dy * c - lift * 16 * wa;
      }
      v[2 * i] = x / sx; v[2 * i + 1] = y / sy;
    }
    buf.update();
    // eyelids: a soft skin-toned lid slides down over each eye, with a lash line when nearly shut
    lids.clear();
    if (lid > .02) {
      const skin = PIXI.utils.string2hex(rig.lid), lash = PIXI.utils.string2hex(rig.lash || '#3a2418');
      const hxOff = yaw * 21 + ex * 3.4, hyOff = pitch * 12 + ey * 2 - breath * 2.2;
      for (const [exx, eyy] of rig.eyes) {
        const w = rig.eyeSize[0] * .62, h = rig.eyeSize[1];
        const cx = (exx + hxOff) / sx, top = (eyy - h * 1.1 + hyOff) / sy, bottom = top + (h * 1.7 * lid) / sy;
        // feathered fill: three layers, wider and fainter outward
        for (const [k, a] of [[1.25, .35], [1.1, .6], [1, .95]]) {
          lids.beginFill(skin, a);
          lids.drawEllipse(cx, (top + bottom) / 2, w * k / sx, Math.max(.5, (bottom - top) / 2 * k));
          lids.endFill();
        }
        if (lid > .55) {
          lids.lineStyle(1.6 / sx, lash, .85 * (lid - .55) / .45);
          lids.arc(cx, bottom - w * .9 / sy, w * 1.05 / sx, Math.PI * .28, Math.PI * .72);
          lids.lineStyle(0);
        }
      }
    }
  });
  fig.appendChild(canvas);
  fig.classList.add('rigged');
  fig.rig = api;   // handy for testing: document.querySelector('.giant.center .fig').rig.blinkNow()
  return api;
}
