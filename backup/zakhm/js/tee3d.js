// ZAKHM — procedural 3D sports tee on an optional muscular mannequin (three.js). Units: cm.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {Reflector} from 'three/addons/objects/Reflector.js';

const PX = 25.6, TW = 2560;                      // texture covers x∈[-50,50], y∈[5,-95]
const toPx = (x, y) => [(x + 50) * PX, (5 - y) * PX];
const FLOOR = -185;

// ---------- shape presets ----------
const FITS = {
  compression: {P: [22.5, -21.5], W: 18.6, H: 19.6, A: [19, -5.5], R: 10.6, m: 1, ease: 0.1, folds: 0.05},
  athletic:    {P: [23.2, -21.2], W: 20.6, H: 21.8, A: [19.5, -5.2], R: 11, m: 0.6, ease: 0.7, folds: 0.2},
  regular:     {P: [25.5, -23.5], W: 24.6, H: 25.2, A: [21.5, -4.6], R: 11.6, m: 0.15, ease: 1.9, folds: 0.55},
};
const SLEEVES = {short: {th: 45, L: {compression: 17, athletic: 16.5, regular: 18.5}}, mid: {th: 52, L: 29}, long: {th: 60, L: 53}, none: null};
const NECKS = {crew: {NW: 7.8, front: 8, back: 2.2}, mock: {NW: 6.8, front: 3, back: 1.2}};
// muscular arm: [distance from shoulder, radius]
const ARM = [[0, 6.6], [5, 6.4], [11, 5.6], [16, 6.0], [21, 5.5], [27, 4.5], [29, 4.4], [33, 5.1], [39, 4.6], [47, 3.5], [52, 3.0], [54, 3.0]];
const armR = s => { for (let i = 1; i < ARM.length; i++) if (s <= ARM[i][0]) { const [s0, r0] = ARM[i - 1], [s1, r1] = ARM[i], t = (s - s0) / (s1 - s0), e = t * t * (3 - 2 * t); return r0 + (r1 - r0) * e; } return ARM[ARM.length - 1][1]; };

function geomOf(shape) {
  const F = FITS[shape.fit] || FITS.compression, N = NECKS[shape.neck] || NECKS.crew, S = SLEEVES[shape.sleeve];
  const G = {F, N, fit: shape.fit, sleeve: shape.sleeve, neck: shape.neck, A: F.A, P: F.P};
  if (S) {
    const th = S.th * Math.PI / 180, L = typeof S.L === 'number' ? S.L : S.L[shape.fit] || 17;
    const a = [Math.cos(th), -Math.sin(th)], n = [-Math.sin(th), -Math.cos(th)];
    const wc = 2 * (armR(L) + F.ease);
    const C1 = [F.A[0] + a[0] * L, F.A[1] + a[1] * L], C2 = [C1[0] + n[0] * wc, C1[1] + n[1] * wc];
    Object.assign(G, {th, L, a, n, wc, C1, C2});
  }
  return G;
}

function lerpPts(a, b, n, bend = 0) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    const cx = mx - dy / L * bend, cy = my + dx / L * bend;
    out.push([(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * cx + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * cy + t * t * b[1]]);
  }
  return out;
}
const nseg = (a, b, k = 1) => Math.max(4, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) * k));
// right-half segments: [tag, points, role]; tag 'c' = seam (front meets back), 'o' = opening
function segments(G, side) {
  const {F, N} = G, depth = N[side], NW = N.NW, segs = [];
  const nk = []; for (let i = 0; i <= 16; i++) { const t = i / 16 * Math.PI / 2; nk.push([NW * Math.sin(t), -depth * Math.cos(t)]); }
  segs.push(['o', nk, 'neck']);
  const P = F.P, W = [F.W, -47], H = [F.H, -70.5];
  if (G.sleeve === 'none') {
    const S = [NW + 5.2, -1.6], Pt = [P[0] - 1.2, P[1] - 2];
    segs.push(['c', lerpPts([NW, 0], S, 6, 0.1), 'shoulder']);
    segs.push(['o', lerpPts(S, Pt, 22, -4.2), 'armhole']);
    G.Pt = Pt;
    segs.push(['c', lerpPts(Pt, W, nseg(Pt, W), -0.5), 'side']);
  } else {
    segs.push(['c', lerpPts([NW, 0], F.A, nseg([NW, 0], F.A, 0.9), 0.5), 'shoulder']);
    segs.push(['c', lerpPts(F.A, G.C1, nseg(F.A, G.C1), 0.6), 'stop']);
    segs.push(['o', lerpPts(G.C1, G.C2, 8, -0.2), 'cuff']);
    segs.push(['c', lerpPts(G.C2, P, nseg(G.C2, P), 0.3), 'under']);
    segs.push(['c', lerpPts(P, W, nseg(P, W), -0.6), 'side']);
  }
  segs.push(['c', lerpPts(W, H, nseg(W, H), -0.4), 'side']);
  segs.push(['o', lerpPts(H, [0, -71.5], 26, 0.4), 'hem']);
  return segs;
}
function outline(G, side) {
  const right = [], tags = [], roles = [];
  segments(G, side).forEach(([t, p, role], si) => p.forEach((q, i) => {
    if (si && !i) return;
    if (right.length) { tags.push(t); roles.push(role); }
    right.push({x: q[0], y: q[1]});
  }));
  const loop = right.concat(right.slice(1, -1).reverse().map(p => ({x: -p.x, y: p.y})));
  const T = tags.concat(tags.slice().reverse()), Ro = roles.concat(roles.slice().reverse());
  const E = loop.map((a, i) => ({a, b: loop[(i + 1) % loop.length], closed: T[i] === 'c', role: Ro[i]}));
  return {loop, E};
}
function segDist(px, py, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy || 1;
  let t = ((px - a.x) * dx + (py - a.y) * dy) / L; t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - a.x - t * dx, py - a.y - t * dy);
}
function inside(px, py, loop) {
  let c = false;
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    const a = loop[i], b = loop[j];
    if ((a.y > py) !== (b.y > py) && px < (b.x - a.x) * (py - a.y) / (b.y - a.y) + a.x) c = !c;
  }
  return c;
}
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const smin = (a, b, k) => -k * Math.log(Math.exp(-a / k) + Math.exp(-b / k));
const ga = (x, y, cx, cy, rx, ry) => Math.exp(-((x - cx) ** 2) / (rx * rx) - ((y - cy) ** 2) / (ry * ry));

// depth of the garment surface above the side seam plane
function makeZ(G, E, side) {
  const closed = E.filter(e => e.closed), neckE = E.filter(e => e.role === 'neck');
  const top = E.filter(e => e.role === 'stop'), under = E.filter(e => e.role === 'under');
  const {F} = G, m = F.m, fr = side === 'front';
  const dmin = (x, y, L) => { let d = 1e9; for (const e of L) d = Math.min(d, segDist(x, y, e.a, e.b)); return d; };
  return (x, y) => {
    const ax = Math.abs(x), d = dmin(x, y, closed);
    let R = F.R, sl = 0;
    if (G.sleeve !== 'none') {
      // signed distance beyond the armhole line A→P (outer side = sleeve)
      const [Ax, Ay] = F.A, [Px, Py] = F.P, lx = Px - Ax, ly = Py - Ay, ll = Math.hypot(lx, ly);
      const sd = ((ax - Ax) * ly - (y - Ay) * lx) / ll * -1;
      sl = sstep(-1, 4, sd);
      if (sl > 0) { const hw = (dmin(x, y, top) + dmin(x, y, under)) / 2; R = R + (Math.max(2, hw * 1.02) - R) * sl; }
    }
    let z = d < R ? Math.sqrt(d * (2 * R - d)) : R;
    // flatten towards the neckline (the collar sits on the base of the neck)
    const dn = dmin(x, y, neckE), cap = (fr ? 6.3 : 5.2) + 0.62 * dn;
    z = smin(z, cap, 0.9);
    const e = sstep(0.5, 6, d) * (1 - sl), md = sstep(0.3, 3.5, d);
    let b = 0;
    if (fr) {
      b += 1.5 * (ga(ax, y, 8.6, -16.5, 7.2, 5.6)) - 0.9 * ga(ax, y, 9, -23.2, 6.5, 1.8) * sstep(-26, -20, y);
      b -= 0.55 * Math.exp(-(x * x) / 2.2) * sstep(-27, -10, y) * (1 - sstep(-10, -6, y));
      for (const yy of [-30.5, -37.5, -44.5]) b += 0.28 * ga(ax, y, 3.7, yy, 3.2, 2.9);
      b -= 0.32 * Math.exp(-(x * x) / 1.1) * sstep(-52, -27, y) * (1 - sstep(-27, -25, y));
      b += 0.55 * ga(ax, y, 13.5, -43, 3.5, 8) + 0.35 * ga(ax, y, 15.5, -30, 2.2, 5); // obliques, serratus
    } else {
      b += 1.0 * ga(ax, y, 7, -4, 5.5, 4.5);                          // traps
      b += 0.95 * ga(ax, y, 8.8, -14.5, 6, 6.5) - 0.3 * ga(ax, y, 13.5, -15, 2, 6);  // scapulae
      b += 1.15 * ga(ax, y, 15.5, -29, 5.5, 10);                      // lats
      b -= 0.8 * Math.exp(-(x * x) / 2.6) * sstep(-62, -6, y);        // spine
      b += 0.5 * ga(ax, y, 3.4, -50, 2.4, 10);                        // erectors
    }
    z += m * e * b;
    // deltoids & arms show through the sleeve
    if (G.sleeve !== 'none') z += m * md * 1.1 * ga(ax, y, F.A[0] + 2.5, F.A[1] - 4.5, 5.5, 5.5);
    // fabric folds (looser fits wrinkle more)
    const k = sstep(1, 8, d);
    z += F.folds * k * (Math.sin(x * 0.21 + y * 0.09) * Math.cos(y * 0.13) * 1.2 + Math.sin(y * 0.33 + x * 0.05) * 0.8);
    return z;
  };
}

function panel(G, side) {
  const {loop, E} = outline(G, side), zf = makeZ(G, E, side);
  const pts = loop.map(p => [p.x, p.y]);
  const step = 1.05;
  for (let y = 4; y > -94; y -= step) for (let x = -49; x <= 49; x += step) {
    const jx = x + (Math.round(y / step) % 2 ? step / 2 : 0);
    if (!inside(jx, y, loop)) continue;
    let d = 1e9; for (const e of E) d = Math.min(d, segDist(jx, y, e.a, e.b));
    if (d > step * 0.45) pts.push([jx, y]);
  }
  const del = window.Delaunator.from(pts), T = del.triangles, idx = [];
  for (let i = 0; i < T.length; i += 3) {
    const a = pts[T[i]], b = pts[T[i + 1]], c = pts[T[i + 2]];
    if (inside((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, loop)) idx.push(T[i], T[i + 1], T[i + 2]);
  }
  const s = side === 'front' ? 1 : -1, pos = [], uv = [];
  for (const [x, y] of pts) { pos.push(x, y, s * zf(x, y)); uv.push((s * x + 50) / 100, (y + 95) / 100); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  // winding: outward normals (+z front, −z back)
  const [i0, i1, i2] = idx, P = pts;
  const cr = (P[i1][0] - P[i0][0]) * (P[i2][1] - P[i0][1]) - (P[i1][1] - P[i0][1]) * (P[i2][0] - P[i0][0]);
  if (Math.sign(cr) !== s) for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
  g.setIndex(idx); g.computeVertexNormals();
  // neckline in 3D, ordered from x=−NW to +NW
  const NW = G.N.NW;
  const neck = loop.filter(p => p.y <= 0.01 && p.y >= -G.N[side] - 0.01 && Math.abs(p.x) <= NW + 0.01 && (p.y < -0.001 || Math.abs(Math.abs(p.x) - NW) < 0.01))
    .sort((a, b) => a.x - b.x).map(p => new THREE.Vector3(p.x, p.y, s * Math.max(0, zf(p.x, p.y))));
  return {g, neck};
}

function noiseTile(n, amp, seed = 1) {
  const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n);
  let r = seed * 9301; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n * n; i++) {
    const yy = Math.floor(i / n), xx = i % n;
    const knit = 128 + amp * (Math.sin(xx * Math.PI / 2) * 0.6 + Math.sin(yy * Math.PI / 3 + (xx % 4 < 2 ? 1 : 0)) * 0.4) + (rnd() - 0.5) * amp;
    im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = knit; im.data[i * 4 + 3] = 255;
  }
  x.putImageData(im, 0, 0); return c;
}
function canvasTex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}

// tube along a centre line with radius function → BufferGeometry
function tubeAlong(samples, segs = 24) {
  const pos = [], idx = [], Z = new THREE.Vector3(0, 0, 1);
  samples.forEach((sm, i) => {
    const t = (samples[Math.min(i + 1, samples.length - 1)].c.clone().sub(samples[Math.max(i - 1, 0)].c)).normalize();
    const u = new THREE.Vector3().crossVectors(t, Z).normalize(), w = new THREE.Vector3().crossVectors(u, t).normalize();
    for (let j = 0; j <= segs; j++) {
      const f = j / segs * Math.PI * 2, c = Math.cos(f), s = Math.sin(f);
      const r = sm.r * (1 + (sm.bf || 0) * Math.max(0, s) ** 2 + (sm.bb || 0) * Math.max(0, -s) ** 2);
      const p = sm.c.clone().addScaledVector(u, r * c).addScaledVector(w, r * 0.95 * s);
      pos.push(p.x, p.y, p.z);
    }
  });
  for (let i = 0; i < samples.length - 1; i++) for (let j = 0; j < segs; j++) {
    const a = i * (segs + 1) + j, b = a + segs + 1;
    idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export function createTee(host) {
  const renderer = new THREE.WebGLRenderer({antialias: true, alpha: true, preserveDrawingBuffer: true});
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.92;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  const cam = new THREE.PerspectiveCamera(30, 1, 1, 3000);
  cam.position.set(0, -30, 175);
  const ctl = new OrbitControls(cam, renderer.domElement);
  ctl.target.set(0, -34, 0); ctl.enableDamping = true; ctl.minDistance = 50; ctl.maxDistance = 380; ctl.enablePan = false;
  ctl.update();
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(60, 80, 120); scene.add(key);
  key.castShadow = true; Object.assign(key.shadow.camera, {left: -140, right: 140, top: 140, bottom: -140, near: 1, far: 700}); key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.6;
  const rim = new THREE.DirectionalLight(0xffe2d0, 0.9); rim.position.set(-90, 40, -100); scene.add(rim);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x222222, 0.35); scene.add(hemi);
  const amb = new THREE.AmbientLight(0xffffff, 0); scene.add(amb);

  const knit = new THREE.CanvasTexture(noiseTile(64, 34, 3));
  knit.wrapS = knit.wrapT = THREE.RepeatWrapping; knit.repeat.set(190, 190);
  const S = {color: '#111111', guides: false, front: null, back: null, sleeveL: null, sleeveR: null,
    shape: {fit: 'compression', sleeve: 'short', neck: 'crew'}, trim: {panel: '', stitch: ''}, model: 'none', scene: 'studio', light: 'soft'};
  let G = geomOf(S.shape);
  const fabricOverlay = noiseTile(256, 26, 7);
  const sides = {};
  for (const side of ['front', 'back']) {
    const cv = document.createElement('canvas'); cv.width = cv.height = TW;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const mat = new THREE.MeshPhysicalMaterial({map: tex, bumpMap: knit, bumpScale: 0.22, roughness: 0.6, metalness: 0, envMapIntensity: 0.55, sheen: 0.3, sheenRoughness: 0.5, sheenColor: new THREE.Color(0x5a5a5a), side: THREE.FrontSide});
    const inner = new THREE.MeshStandardMaterial({color: 0x333333, roughness: 1, side: THREE.BackSide, bumpMap: knit, bumpScale: 0.2});
    sides[side] = {cv, tex, mat, inner};
  }
  const rib = new THREE.MeshStandardMaterial({color: 0x111111, roughness: 0.85, bumpMap: knit, bumpScale: 0.5, side: THREE.DoubleSide});
  const shirt = new THREE.Group(); scene.add(shirt);
  let neckLoop = [];
  function buildShirt() {
    shirt.children.slice().forEach(o => { shirt.remove(o); o.geometry?.dispose(); });
    G = geomOf(S.shape);
    const nk = {};
    for (const side of ['front', 'back']) {
      const {g, neck} = panel(G, side); nk[side] = neck;
      const m1 = new THREE.Mesh(g, sides[side].mat), m2 = new THREE.Mesh(g, sides[side].inner);
      m1.castShadow = m2.castShadow = true; m1.receiveShadow = true;
      shirt.add(m1, m2);
    }
    // closed neck loop: front (−NW→NW) then back (NW→−NW)
    neckLoop = nk.front.concat(nk.back.slice(1, -1).reverse());
    const curve = new THREE.CatmullRomCurve3(neckLoop, true);
    if (G.neck === 'mock') {
      const n = 120, rows = 8, pos = [], idx = [], H = 4.2;
      const base = curve.getSpacedPoints(n);
      for (let r = 0; r <= rows; r++) {
        const t = r / rows;
        for (let i = 0; i <= n; i++) {
          const p = base[i % n], k = 1 - 0.1 * t + 0.03 * Math.sin(t * Math.PI);
          pos.push(p.x * k, p.y * (1 - t) + t * (H + 0.4 * p.y), (p.z - 0.6) * k + 0.6);
        }
      }
      for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const a = r * (n + 1) + i, b = a + n + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      const band = new THREE.Mesh(g, rib); band.castShadow = true; shirt.add(band);
      const topPts = []; for (let i = 0; i < n; i++) topPts.push(new THREE.Vector3(pos[(rows * (n + 1) + i) * 3], pos[(rows * (n + 1) + i) * 3 + 1], pos[(rows * (n + 1) + i) * 3 + 2]));
      shirt.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(topPts, true), 120, 0.45, 8, true), rib));
    }
    shirt.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 160, 0.6, 10, true), rib));
    buildModel();
  }

  // ---------- mannequin ----------
  const model = new THREE.Group(); scene.add(model);
  const mats = {
    grey: new THREE.MeshPhysicalMaterial({color: 0x8f9297, roughness: 0.38, metalness: 0.05, clearcoat: 0.5, clearcoatRoughness: 0.35}),
    skin: new THREE.MeshPhysicalMaterial({color: 0xb08d74, roughness: 0.55, sheen: 0.4, sheenRoughness: 0.6, sheenColor: new THREE.Color(0x8a5a40)}),
  };
  const chrome = new THREE.MeshStandardMaterial({color: 0xdddddd, metalness: 1, roughness: 0.18});
  const shortsM = new THREE.MeshStandardMaterial({color: 0x0c0c0c, roughness: 0.8, bumpMap: knit, bumpScale: 0.3});
  function buildModel() {
    model.children.slice().forEach(o => { model.remove(o); o.geometry?.dispose(); });
    model.visible = S.model !== 'none'; if (!model.visible) return;
    const M = mats[S.model] || mats.grey, add = (g, m = M) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; model.add(o); return o; };
    // neck flaring into the trapezius / upper chest
    const prof = [[0.01, -9], [7.6, -8], [7.4, -5], [6.6, -2], [6.0, 1], [5.7, 5], [5.7, 8.6], [0.01, 8.6]].map(([r, y]) => new THREE.Vector2(r, y));
    const neck = add(new THREE.LatheGeometry(prof, 40)); neck.scale.set(G.N.NW / 7.8, 1, G.neck === "mock" ? 0.7 : 0.76); neck.position.z = 0.6;
    const cap = add(new THREE.CylinderGeometry(5.75, 5.75, 0.9, 40), chrome); cap.scale.z = 0.8; cap.position.set(0, 8.9, 0.6);
    // arms
    const F = G.F, m = F.m;
    for (const sg of [1, -1]) {
      let th, a, n, start, S0, L;
      if (G.sleeve === 'none') {
        th = 48 * Math.PI / 180; a = new THREE.Vector3(sg * Math.cos(th), -Math.sin(th), 0); n = new THREE.Vector3(-sg * Math.sin(th), -Math.cos(th), 0);
        S0 = new THREE.Vector3(sg * (F.A[0] - 1.5), F.A[1] - 5, 0); start = 0; L = 0;
        const delt = add(new THREE.SphereGeometry(6.4, 32, 20)); delt.position.copy(S0).addScaledVector(a, 2.5); delt.position.y += 1; delt.scale.set(1, 1, 0.95);
      } else {
        th = G.th; a = new THREE.Vector3(sg * G.a[0], G.a[1], 0); n = new THREE.Vector3(sg * G.n[0], G.n[1], 0); L = G.L;
        const Cc = new THREE.Vector3(sg * (G.C1[0] + G.n[0] * G.wc / 2), G.C1[1] + G.n[1] * G.wc / 2, 0);
        S0 = Cc.clone().addScaledVector(a, -L); start = L - 1.2;
      }
      const straight = G.sleeve === 'long', E = S0.clone().addScaledVector(a, 29);
      const bend = straight ? 0 : 0.3;
      const a2 = a.clone().applyAxisAngle(new THREE.Vector3(0, 0, 1), -sg * bend).add(new THREE.Vector3(0, 0, straight ? 0 : 0.22)).normalize();
      const at = s => s <= 29 || straight ? S0.clone().addScaledVector(a, s) : E.clone().addScaledVector(a2, s - 29);
      const smp = [];
      for (let s = start; s <= 52.01; s += 0.8) {
        const bump = s < 29 ? m * 0.12 * Math.exp(-((s - 16) ** 2) / 20) : m * 0.06 * Math.exp(-((s - 33) ** 2) / 12);
        const tri = s < 29 ? m * 0.08 * Math.exp(-((s - 11) ** 2) / 20) : 0;
        smp.push({c: at(s), r: armR(s) * (G.sleeve === 'long' ? 0.92 : 1), bf: bump, bb: tri});
      }
      add(tubeAlong(smp));
      // fist
      const wr = at(52), dir = (straight ? a : a2).clone();
      const fist = add(new THREE.SphereGeometry(1, 28, 20));
      fist.position.copy(wr).addScaledVector(dir, 4.4);
      const u = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 0, 1)).normalize(), w = new THREE.Vector3().crossVectors(u, dir);
      fist.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(u, dir, w)); fist.scale.set(3.9, 5.2, 3.0);
      const wristCap = add(new THREE.SphereGeometry(3.0, 20, 14)); wristCap.position.copy(wr);
    }
    // hips / shorts as a dress-form base
    const hb = Math.max(F.H, F.W) - 0.7, hz = F.R - 0.4;
    const hips = add(new THREE.CylinderGeometry(1, 0.94, 30, 48, 4), shortsM); hips.scale.set(hb, 1, hz); hips.position.y = -76;
    const band = add(new THREE.CylinderGeometry(1.01, 1.01, 1.2, 48), new THREE.MeshStandardMaterial({color: 0x8a8a8a, roughness: 0.6})); band.scale.set(hb * 0.94, 1, hz * 0.94); band.position.y = -90.4;
    const bot = add(new THREE.CylinderGeometry(1, 1, 1.2, 48), chrome); bot.scale.set(hb * 0.9, 1, hz * 0.9); bot.position.y = -91.4;
    const pole = add(new THREE.CylinderGeometry(1.2, 1.2, -92 - FLOOR, 20), chrome); pole.position.y = (-92 + FLOOR) / 2;
    const base = add(new THREE.CylinderGeometry(20, 22, 2, 56), chrome); base.position.y = FLOOR + 1;
  }

  // ---------- scenes ----------
  const env = new THREE.Group(); scene.add(env);
  const spots = [];
  let mirror = null, catcher = null;
  function clearEnv() {
    spots.length = 0; mirror?.dispose?.(); mirror = null; catcher = null;
    env.traverse(o => { o.geometry?.dispose(); });
    env.children.slice().forEach(o => env.remove(o));
  }
  function buildRoom() {
    const wood = canvasTex(512, 512, (x, w, h) => {
      for (let i = 0; i < 8; i++) {
        const y0 = i * h / 8, base = [62, 44, 30].map(v => v + (i * 37 % 13) - 6);
        x.fillStyle = `rgb(${base})`; x.fillRect(0, y0, w, h / 8);
        for (let k = 0; k < 40; k++) { x.strokeStyle = `rgba(${k % 2 ? '20,12,6' : '120,90,60'},${0.08 + (k % 5) * 0.02})`; x.lineWidth = 1 + k % 3; x.beginPath(); const yy = y0 + (k * 7.3 % (h / 8)); x.moveTo(0, yy); x.bezierCurveTo(w * 0.3, yy + 3, w * 0.6, yy - 3, w, yy + 1); x.stroke(); }
        x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(0, y0, w, 2); x.fillRect(((i * 211) % w), y0, 2, h / 8);
      }
    }, [5, 5]);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), new THREE.MeshStandardMaterial({map: wood, roughness: 0.55, metalness: 0}));
    floor.rotation.x = -Math.PI / 2; floor.position.y = FLOOR; floor.receiveShadow = true; env.add(floor);
    const slat = canvasTex(256, 256, (x, w, h) => {
      x.fillStyle = '#26221f'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#2c2723' : '#231f1c'; x.fillRect(i * w / 8, 0, w / 8 - 3, h); x.fillStyle = '#100e0c'; x.fillRect(i * w / 8 + w / 8 - 3, 0, 3, h); }
    }, [6, 1]);
    const wm = new THREE.MeshStandardMaterial({map: slat, roughness: 0.85});
    const back = new THREE.Mesh(new THREE.PlaneGeometry(260, 300), wm); back.position.set(0, -40, -85); back.receiveShadow = true; env.add(back);
    for (const sg of [1, -1]) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(260, 300), wm); w.rotation.y = -sg * Math.PI / 2; w.position.set(sg * 130, -40, 45); w.receiveShadow = true; env.add(w);
    }
    const front = new THREE.Mesh(new THREE.PlaneGeometry(260, 300), wm); front.rotation.y = Math.PI; front.position.set(0, -40, 175); env.add(front);
    // full-length mirror with warm LED frame
    mirror = new Reflector(new THREE.PlaneGeometry(84, 172), {textureWidth: 1024, textureHeight: 2048, color: 0xb8b8b8, clipBias: 0.003});
    mirror.position.set(0, FLOOR + 6 + 86, -84.4); env.add(mirror);
    const led = new THREE.MeshBasicMaterial({color: 0xffd7a0});
    for (const [w, h, x, y] of [[88, 1.2, 0, FLOOR + 6 + 172.6], [88, 1.2, 0, FLOOR + 5.4], [1.2, 174, -43.6, FLOOR + 92], [1.2, 174, 43.6, FLOOR + 92]]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.8), led); b.position.set(x, y, -84.2); env.add(b);
    }
    // velvet curtain on the left
    const cg = new THREE.PlaneGeometry(110, 230, 80, 1), cp = cg.attributes.position;
    for (let i = 0; i < cp.count; i++) cp.setZ(i, 4 * Math.sin(cp.getX(i) * 0.33) + 1.5 * Math.sin(cp.getX(i) * 0.9));
    cg.computeVertexNormals();
    const curtain = new THREE.Mesh(cg, new THREE.MeshPhysicalMaterial({color: 0x4a070d, roughness: 0.9, sheen: 1, sheenColor: new THREE.Color(0xa0202a), sheenRoughness: 0.4, side: THREE.DoubleSide}));
    curtain.rotation.y = Math.PI / 2; curtain.position.set(-122, FLOOR + 117, 30); curtain.castShadow = true; env.add(curtain);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 130, 12), chrome); rod.rotation.x = Math.PI / 2; rod.position.set(-120, FLOOR + 234, 30); env.add(rod);
    // brand sign
    new THREE.TextureLoader().load('brand/logo.png', t => {
      t.colorSpace = THREE.SRGBColorSpace;
      const r = t.image.height / t.image.width, sign = new THREE.Mesh(new THREE.PlaneGeometry(38, 38 * r), new THREE.MeshBasicMaterial({map: t, transparent: true}));
      sign.position.set(78, 12, -84.6); env.add(sign);
    });
    // hooks + bench
    const bench = new THREE.Mesh(new THREE.BoxGeometry(70, 6, 34), new THREE.MeshStandardMaterial({color: 0x3b2a1c, roughness: 0.6}));
    bench.position.set(92, FLOOR + 42, -60); bench.castShadow = bench.receiveShadow = true; env.add(bench);
    for (const x of [60, 124]) { const l = new THREE.Mesh(new THREE.BoxGeometry(3, 39, 30), chrome); l.position.set(x, FLOOR + 19.5, -60); env.add(l); }
    // ceiling spotlights
    for (const [x, z, cs] of [[0, 70, true], [-50, -30, false]]) {
      const sp = new THREE.SpotLight(0xffe4c4, 1.2, 0, 0.55, 0.7, 0); sp.position.set(x, 95, z); sp.target.position.set(0, -40, 0);
      sp.castShadow = cs; if (cs) { sp.shadow.mapSize.set(2048, 2048); sp.shadow.bias = -0.0005; sp.shadow.normalBias = 0.5; sp.shadow.camera.near = 20; sp.shadow.camera.far = 600; }
      env.add(sp, sp.target); spots.push(sp);
      const can = new THREE.Mesh(new THREE.CylinderGeometry(4, 5, 6, 20, 1, true), new THREE.MeshStandardMaterial({color: 0x111111, side: THREE.DoubleSide})); can.position.set(x, 98, z); env.add(can);
      const bulb = new THREE.Mesh(new THREE.CircleGeometry(3.6, 20), new THREE.MeshBasicMaterial({color: 0xfff1dc})); bulb.rotation.x = Math.PI / 2; bulb.position.set(x, 95.5, z); env.add(bulb);
    }
  }
  function setScene(s) {
    S.scene = s; clearEnv();
    if (s === 'room') { scene.background = new THREE.Color(0x0d0b0a); buildRoom(); }
    else if (s === 'black') scene.background = new THREE.Color(0x070707);
    else if (s === 'white') scene.background = new THREE.Color(0xededed);
    else scene.background = null;
    if (s === 'white' || s === 'black' || s === 'studio') {
      catcher = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.ShadowMaterial({opacity: s === 'white' ? 0.22 : 0.45}));
      catcher.rotation.x = -Math.PI / 2; catcher.position.y = FLOOR; catcher.receiveShadow = true; env.add(catcher);
    }
    setLight(S.light);
  }

  // ---------- lighting ----------
  const LIGHTS = {
    soft:     {key: [1.6, 0xffffff, [60, 80, 120]], rim: [0.9, 0xffe2d0], hemi: 0.35, env: 0.55, exp: 0.92, spot: 1.1},
    dramatic: {key: [2.8, 0xfff4e8, [130, 50, 50]], rim: [2.4, 0x9ab8ff], hemi: 0.05, env: 0.18, exp: 0.95, spot: 2.2},
    warm:     {key: [1.5, 0xffc996, [70, 70, 110]], rim: [0.8, 0xff8f5a], hemi: 0.3, env: 0.4, exp: 1.0, spot: 1.4},
    flat:     {key: [0, 0xffffff, [60, 80, 120]], rim: [0, 0xffffff], hemi: 0, env: 0, exp: 1, spot: 0, amb: Math.PI},
  };
  function setLight(l) {
    S.light = LIGHTS[l] ? l : 'soft'; const L = LIGHTS[S.light], room = S.scene === 'room';
    key.intensity = L.key[0] * (room ? 0.55 : 1); key.color.set(L.key[1]); key.position.set(...L.key[2]);
    rim.intensity = L.rim[0]; rim.color.set(L.rim[1]);
    hemi.intensity = L.hemi; amb.intensity = L.amb || 0;
    spots.forEach(s => s.intensity = L.spot);
    renderer.toneMapping = S.light === 'flat' ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = L.exp;
    scene.traverse(o => { const m = o.material; if (m && 'envMapIntensity' in m && m !== chrome) { m.envMapIntensity = L.env; m.needsUpdate = true; } });
    for (const sd of Object.values(sides)) sd.mat.sheen = S.light === 'flat' ? 0 : 0.3;
    if (catcher) catcher.visible = S.light !== 'flat';
  }

  // ---------- texture painting ----------
  function shade(hex, k) { const c = new THREE.Color(hex); c.multiplyScalar(k); return c; }
  function sleeveFrame(sg) {
    const a = [sg * G.a[0], G.a[1]], nin = sg > 0 ? [a[1], -a[0]] : [-a[1], a[0]], ud = sg > 0 ? a : [-a[0], -a[1]];
    return {a, nin, ud, A: [sg * G.A[0], G.A[1]]};
  }
  function paint(side) {
    const {cv, tex, inner} = sides[side], x = cv.getContext('2d'), fr = side === 'front';
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'source-over'; x.fillStyle = S.color; x.fillRect(0, 0, TW, TW);
    const NW = G.N.NW, dep = G.N[side];
    const lineP = (pts) => { x.beginPath(); pts.forEach((p, i) => { const [u, v] = toPx(p[0], p[1]); i ? x.lineTo(u, v) : x.moveTo(u, v); }); };
    // contrast side panels (side seam to underarm)
    const sideLine = sg => G.sleeve === 'none' ? [[sg * G.Pt[0], G.Pt[1]], [sg * G.F.W, -47], [sg * G.F.H, -70.5], [sg * G.F.H, -80]] : [(() => { const dx = G.C2[0] - G.P[0], dy = G.C2[1] - G.P[1], k = Math.min(1, 7 / Math.hypot(dx, dy)); return [sg * (G.P[0] + dx * k), G.P[1] + dy * k]; })(), [sg * G.P[0], G.P[1]], [sg * G.F.W, -47], [sg * G.F.H, -70.5], [sg * G.F.H, -80]];
    if (S.trim.panel) {
      x.save(); x.lineJoin = 'round'; x.lineCap = 'butt';
      for (const sg of [1, -1]) { lineP(sideLine(sg)); x.lineWidth = 10.5 * PX; x.strokeStyle = S.trim.panel; x.stroke(); }
      x.restore();
    }
    const stitch = S.trim.stitch || 'rgba(255,255,255,.2)';
    const seam = (pts, offs) => {
      x.save(); x.lineCap = 'round';
      lineP(pts); x.lineWidth = 0.55 * PX; x.strokeStyle = 'rgba(0,0,0,.42)'; x.stroke();
      for (const o of offs) { x.save(); x.translate(o[0] * PX, o[1] * PX); lineP(pts); x.lineWidth = 0.11 * PX; x.setLineDash([0.32 * PX, 0.22 * PX]); x.strokeStyle = stitch; x.globalAlpha = S.trim.stitch ? 0.95 : 1; x.stroke(); x.restore(); }
      x.restore();
    };
    // raglan seams: from the neckline to the armpit
    if (G.sleeve !== 'none') for (const sg of [1, -1]) {
      const nx = NW * 0.8, ny = -dep * Math.sqrt(1 - 0.64), P = G.P;
      const pts = lerpPts([sg * nx, ny], [sg * P[0], P[1]], 30, sg * (fr ? -2.2 : -1.6));
      seam(pts, [[-0.18, 0], [0.18, 0]]);
    }
    if (S.trim.panel) for (const sg of [1, -1]) { const pts = sideLine(sg).map(([px, py]) => [px - sg * 5.2, py]); seam(pts, [[0, 0]]); }
    // main print
    const d = S[side];
    if (d && d.img) {
      const top = -dep - d.y, [px, py] = toPx(d.x, top), w = d.w * PX, h = d.h * PX;
      x.save(); x.translate(px, py + h / 2); x.rotate((d.rot || 0) * Math.PI / 180);
      x.drawImage(d.img, -w / 2, -h / 2, w, h); x.restore();
    }
    // sleeve prints wrap over the sleeve's top fold: part on the front panel, the rest on the back
    if (G.sleeve !== 'none') for (const [k, sg] of [['sleeveL', 1], ['sleeveR', -1]]) {
      const q = S[k]; if (!q || !q.img) continue;
      const {a, nin, ud, A} = sleeveFrame(sg), vs = fr ? 1 : -1;
      const p0 = [A[0] + a[0] * q.y, A[1] + a[1] * q.y];
      x.save();
      x.setTransform((fr ? 1 : -1) * PX, 0, 0, -PX, 50 * PX, 5 * PX);
      x.transform(ud[0], ud[1], vs * nin[0], vs * nin[1], p0[0], p0[1]);
      x.beginPath(); fr ? x.rect(-80, 0, 160, 60) : x.rect(-80, -60, 160, 60); x.clip();
      x.translate(0, q.x); x.rotate((q.rot || 0) * Math.PI / 180);
      x.drawImage(q.img, -q.w / 2, -q.h / 2, q.w, q.h);
      x.restore();
    }
    if (S.guides) {
      x.save(); x.setLineDash([18, 12]); x.lineWidth = 4; x.strokeStyle = 'rgba(255,60,60,.9)';
      const [gx, gy] = toPx(-15, -dep - 5); x.strokeRect(gx, gy, 30 * PX, 40 * PX);
      x.beginPath(); const [lx, ly] = toPx(0, -dep); x.moveTo(lx, ly); x.lineTo(lx, ly + 48 * PX); x.stroke(); x.restore();
    }
    // knit texture on top of everything (ink sits in the fabric)
    x.globalAlpha = 0.09; x.globalCompositeOperation = 'overlay';
    x.fillStyle = x.createPattern(fabricOverlay, 'repeat'); x.fillRect(0, 0, TW, TW);
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    tex.needsUpdate = true;
    inner.color = shade(S.color, 0.55); rib.color = shade(S.color, 0.92);
  }
  const paintAll = () => { paint('front'); paint('back'); };

  function size() {
    const w = host.clientWidth || 600, h = host.clientHeight || 600;
    renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
    cam.aspect = w / h; cam.fov = cam.aspect < 0.9 ? Math.min(58, 27 / cam.aspect) : 30; cam.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(size); ro.observe(host); size();
  buildShirt(); setScene('studio'); paintAll();
  let alive = true;
  (function loop() { if (!alive) return; requestAnimationFrame(loop); ctl.update(); renderer.render(scene, cam); })();
  function view(side, dist = 175) {
    const k = dist / 175;
    if (side === 'sleeveL' || side === 'sleeveR') {
      const sg = side === 'sleeveL' ? 1 : -1, L = G.sleeve === 'none' ? 10 : Math.min(G.L, 24), tx = sg * (G.A[0] + (G.a?.[0] || 0.7) * L / 2), ty = G.A[1] + (G.a?.[1] || -0.7) * L / 2 - 3;
      cam.position.set(sg * 118 * k, (ty + 30) * k, 95 * k); ctl.target.set(tx, ty, 0); ctl.update(); return;
    }
    if (side === 'full') { cam.position.set(0, -70, 330 * k); ctl.target.set(0, -80, 0); ctl.update(); return; }
    const s = side === 'back' ? -1 : 1; cam.position.set(0, -30, s * dist); ctl.target.set(0, -34, 0); ctl.update();
  }
  return {
    setColor(c) { S.color = c; paintAll(); },
    setDesign(side, d) { S[side] = d; if (side === 'front' || side === 'back') paint(side); else paintAll(); },
    setGuides(b) { S.guides = b; paintAll(); },
    setAuto(b) { ctl.autoRotate = b; ctl.autoRotateSpeed = 2.2; },
    setShape(sh) { const n = {...S.shape, ...sh}; if (JSON.stringify(n) === JSON.stringify(S.shape)) return; S.shape = n; buildShirt(); setLight(S.light); paintAll(); },
    setTrim(t) { S.trim = {...S.trim, ...t}; paintAll(); },
    setModel(m) { S.model = m; buildModel(); setLight(S.light); },
    setScene, setLight,
    info() { return {sleeve: G.sleeve, L: G.L || 0}; },
    view,
    snapshot(side, w = 900, h = 1000) {
      const pr = renderer.getPixelRatio(), ow = host.clientWidth, oh = host.clientHeight;
      const g = S.guides; if (g) { S.guides = false; paintAll(); }
      const p = cam.position.clone(), t = ctl.target.clone();
      renderer.setPixelRatio(1); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
      view(side, 190); renderer.render(scene, cam);
      const url = renderer.domElement.toDataURL('image/png');
      cam.position.copy(p); ctl.target.copy(t); ctl.update(); renderer.setPixelRatio(pr); renderer.setSize(ow, oh, false); size();
      if (g) { S.guides = true; paintAll(); }
      return url;
    },
    dispose() { alive = false; ro.disconnect(); clearEnv(); renderer.dispose(); renderer.domElement.remove(); }
  };
}
