// Piezas y modelos: todo con cantos suaves y material PBR.
import * as THREE from 'three';
import { RoundedBoxGeometry } from '../lib/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from '../lib/BufferGeometryUtils.js';
import * as TX from './textures.js';

const cache = new Map();
const once = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
export const tex = name => once('t' + name, () => TX[name]());
export const paint = (color, roughness = .5, metalness = 0) => once(`p${color}|${roughness}|${metalness}`, () => new THREE.MeshStandardMaterial({ color, roughness, metalness }));
export const textured = (name, color = 0xffffff, roughness = .85) => once(`m${name}|${color}`, () => new THREE.MeshStandardMaterial({ ...tex(name), color, roughness }));
export const METAL = () => paint(0x7f8a94, .32, .75), DARK = () => paint(0x23272b, .55, .2), WOOD = () => textured('grain');

const add = (p, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; p.add(m); return m; };
export const rbox = (p, w, h, d, mat, x = 0, y = 0, z = 0, r = .03) => add(p, new RoundedBoxGeometry(w, h, d, Math.max(w, h, d) > .3 && r > .035 ? 2 : 1, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), mat, x, y, z);
export const rod = (p, r1, r2, h, mat, x = 0, y = 0, z = 0, seg = 18) => add(p, new THREE.CylinderGeometry(r1, r2, h, seg), mat, x, y, z);
export const lathe = (p, pts, mat, x = 0, y = 0, z = 0, seg = 36) => add(p, new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(...a)), seg), mat, x, y, z);
export const ball = (p, r, mat, x, y, z) => add(p, new THREE.SphereGeometry(r, 18, 12), mat, x, y, z);
const bolt = (p, x, y, z, axis = 'z') => { const m = rod(p, .014, .014, .014, METAL(), x, y, z, 6); if (axis === 'z') m.rotation.x = Math.PI / 2; if (axis === 'x') m.rotation.z = Math.PI / 2; return m; };

// tubo orgánico (troncos, ramas, mangueras)
export function tube(points, radii, seg = 14, gnarl = 0, seed = 0, steps = 14) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), pos = [], uv = [], idx = [], len = curve.getLength();
  const fr = curve.computeFrenetFrames(steps, false);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, c = curve.getPointAt(t), k = t * (radii.length - 1), j = Math.min(radii.length - 2, Math.floor(k)), r = radii[j] + (radii[j + 1] - radii[j]) * (k - j);
    for (let s = 0; s <= seg; s++) {
      const a = s / seg * Math.PI * 2, g = 1 + gnarl * (Math.sin(a * 3 + t * 5 + seed) * .5 + Math.sin(a * 5 - t * 7 + seed * 2) * .28 + Math.sin(a * 2 + t * 11 + seed) * .25);
      const n = fr.normals[i], b = fr.binormals[i], ca = Math.cos(a) * r * g, sa = Math.sin(a) * r * g;
      pos.push(c.x + n.x * ca + b.x * sa, c.y + n.y * ca + b.y * sa, c.z + n.z * ca + b.z * sa); uv.push(s / seg * 2, t * len * .7);
      if (i < steps && s < seg) { const q = i * (seg + 1) + s; idx.push(q, q + 1, q + seg + 1, q + 1, q + seg + 2, q + seg + 1); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export function rockGeo(seed, detail = 3, rough = .3, layered = 0) {
  let g = new THREE.IcosahedronGeometry(1, detail); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4);
  const p = g.attributes.position, uv = [], v = new THREE.Vector3(), n3 = (x, y, z) => Math.sin(x * 2.1 + seed) * Math.sin(y * 2.7 + seed * 1.7) * Math.sin(z * 2.3 - seed) + .5 * Math.sin(x * 5.2 + z * 3 + seed * 3) * Math.sin(y * 4.7 - seed);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); let k = 1 + rough * n3(v.x, v.y, v.z); if (layered) k += layered * Math.round(Math.sin(v.y * 7 + v.x * 2 + seed) * 2) / 2 + .06 * Math.sin(Math.atan2(v.z, v.x) * 13 + seed);
    v.multiplyScalar(k); for (const ax of ['x', 'y', 'z']) v[ax] = Math.sign(v[ax]) * Math.min(Math.abs(v[ax]), .86 + .05 * Math.sin(seed + i)); p.setXYZ(i, v.x, v.y, v.z); uv.push(Math.atan2(v.z, v.x) / 3.1416 * 1.5, v.y);
  }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}

// ---------- olivo ----------
export function oliveTree(rand, cards = 95, size = .8) {
  const blobs = [], parts = [], h = rand(1.05, 1.3), lean = rand(-.15, .15);
  parts.push(tube([[0, -.15, 0], [lean * .4, h * .35, .05], [lean, h * .75, -.05], [lean, h, 0]], [.62, .4, .33, .36], 22, .3, rand(0, 9), 18));
  for (let k = 0; k < 4; k++) {
    const a = k * 1.571 + rand(-.35, .35), R = rand(1, 1.35), y = rand(2.15, 2.7), c = Math.cos(a), s = Math.sin(a);
    parts.push(tube([[lean, h - .22, 0], [lean + c * .4, h + .35, s * .4], [c * R * .8, y - .35, s * R * .8], [c * R, y + .25, s * R]], [.27, .17, .1, .04], 12, .2, k * 3, 12));
    blobs.push({ x:c * R, y, z:s * R, r:rand(.82, 1.02) });
  }
  blobs.push({ x:lean, y:3.05, z:0, r:1.02 }, { x:rand(-.4, .4), y:2.45, z:rand(-.4, .4), r:.95 });
  const pos = [], nor = [], uv = [], col = [], idx = [], tips = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), o = new THREE.Vector3(), dir = new THREE.Vector3(), n = new THREE.Vector3();
  blobs.forEach(b => { for (let i = 0; i < cards; i++) {
    o.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(); const sh = Math.pow(rand(0, 1), .4) * .92, cx = b.x + o.x * b.r * sh, cy = b.y + o.y * b.r * sh * .82, cz = b.z + o.z * b.r * sh;
    dir.copy(o).add(v.set(rand(-.7, .7), rand(-.7, .35), rand(-.7, .7))).normalize(); q.setFromUnitVectors(up, dir); m.makeRotationFromQuaternion(q).multiply(new THREE.Matrix4().makeRotationY(rand(0, 6.28)));
    const S = size * rand(.75, 1.2), shade = (.42 + .58 * sh) * (.72 + .28 * Math.min(1, Math.max(0, (cy - 1.5) / 1.6))) * rand(.88, 1.12);
    if (sh > .58 && !blobs.some(q => q !== b && Math.hypot(cx - q.x, (cy - q.y) / .82, cz - q.z) < q.r * .8)) tips.push([cx + o.x * (b.r * (1 - sh) + .2), cy + o.y * (b.r * (1 - sh) + .16) - .04, cz + o.z * (b.r * (1 - sh) + .2)]);
    for (const rot of [0, 1.57]) {
      const base = pos.length / 3;
      for (const [x, y] of [[-.5, -.2], [.5, -.2], [-.5, .8], [.5, .8]]) {
        v.set(Math.cos(rot) * x * S, y * S, Math.sin(rot) * x * S + (y > 0 ? .1 * S : 0)).applyMatrix4(m); pos.push(cx + v.x, cy + v.y, cz + v.z);
        n.set(cx + v.x, (cy + v.y - 1.9) * 1.25, cz + v.z).normalize(); n.y += .35; n.normalize(); nor.push(n.x, n.y, n.z); uv.push(x + .5, y < 0 ? 0 : 1); col.push(shade, shade, shade * .95);
      }
      idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  } });
  const leaf = new THREE.BufferGeometry(); leaf.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); leaf.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); leaf.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); leaf.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); leaf.setIndex(idx);
  return { trunk:mergeGeometries(parts), leaf, tips };
}
export const wind = { value:0 };
export function leafMaterial(map, color = 0xffffff) {
  const m = new THREE.MeshLambertMaterial({ map, color, vertexColors:true, alphaTest:.42, side:THREE.DoubleSide });
  m.onBeforeCompile = s => {
    s.uniforms.uWind = wind;
    s.vertexShader = 'uniform float uWind;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed.xz += vec2(sin(uWind*1.6+position.y*2.+position.x*3.), cos(uWind*1.3+position.z*3.))*.022*max(0.,position.y-1.2);`);
    // la normal no se invierte por detrás y pasa algo de luz a través de la hoja
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      .replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb*vec3(.42,.46,.3);\n#include <opaque_fragment>');
  };
  return m;
}

// ---------- herramientas: el mango va en +Y, la punta arriba ----------
const ORANGE = () => paint(0xf07a1c, .38, .1), GREEN = () => paint(0x79b51f, .38, .1), RED = () => paint(0xd23a2a, .4, .1);
const wrap = (g, y, h = .2) => { for (let i = 0; i < 6; i++) { const t = add(g, new THREE.TorusGeometry(.026, .009, 8, 18), paint(0x3a2a1e, .9), 0, y + i * h / 6, 0); t.rotation.x = Math.PI / 2; } };
export function toolModel(id) {
  const g = new THREE.Group();
  const pole = (len, mat = WOOD(), r = .021) => add(g, tube([[0, 0, 0], [.006, len * .4, 0], [-.004, len * .75, 0], [0, len, 0]], [r * 1.15, r, r, r * .95], 12, .05, 2, 10), mat, 0, 0, 0);
  if (id === 'rastrillo') {
    pole(1.25); wrap(g, .18); rod(g, .032, .028, .14, METAL(), 0, 1.24, 0); rbox(g, .56, .045, .045, GREEN(), 0, 1.32, 0, .02); bolt(g, 0, 1.32, .026);
    for (let i = 0; i < 9; i++) { const x = -.25 + i * .0625; add(g, tube([[x, 1.32, 0], [x * 1.04, 1.4, .01], [x * 1.08, 1.44, .06], [x * 1.08, 1.42, .13]], [.009, .009, .008, .004], 8, 0, 0, 8), METAL(), 0, 0, 0); }
  } else if (id === 'vara') {
    add(g, tube([[0, 0, 0], [.012, .6, 0], [-.012, 1.2, .01], [.015, 1.75, 0], [0, 2.1, -.01]], [.027, .024, .019, .013, .007], 12, .12, 4, 18), WOOD(), 0, 0, 0); wrap(g, .12, .28);
  } else if (id === 'vareador') {
    pole(1.5, METAL(), .018); rbox(g, .09, .3, .1, ORANGE(), 0, .12, 0, .035); rbox(g, .07, .14, .12, DARK(), 0, -.08, 0, .02); wrap(g, .5);
    rbox(g, .2, .17, .13, ORANGE(), 0, 1.55, 0, .045); rbox(g, .14, .07, .14, DARK(), 0, 1.55, 0, .02); bolt(g, .07, 1.6, .067); bolt(g, -.07, 1.6, .067);
    for (const s of [-1, 1]) { const f = new THREE.Group(); f.position.set(0, 1.62, 0); f.rotation.z = s * .38; g.add(f); f.name = 'dedo'; for (let i = 0; i < 4; i++) add(f, tube([[i * .024 * s, 0, (i % 2 - .5) * .05], [i * .05 * s, .16, (i % 2 - .5) * .09], [i * .055 * s, .34, (i % 2 - .5) * .06]], [.009, .007, .004], 8, 0, 0, 8), paint(0x1e2326, .4), 0, 0, 0); }
  } else if (id === 'rulo') {
    pole(1.05); wrap(g, .16); for (const s of [-1, 1]) add(g, tube([[0, 1.02, 0], [s * .13, 1.1, 0], [s * .26, 1.18, 0], [s * .27, 1.33, 0]], [.014, .014, .014, .014], 10, 0, 0, 12), METAL(), 0, 0, 0);
    const r = new THREE.Group(); r.position.set(0, 1.33, 0); r.name = 'rueda'; g.add(r);
    for (const s of [-1, 1]) { const d = rod(r, .16, .16, .025, RED(), s * .24, 0, 0, 28); d.rotation.z = Math.PI / 2; }
    for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, w = rod(r, .0045, .0045, .48, METAL(), 0, Math.sin(a) * .148, Math.cos(a) * .148, 6); w.rotation.z = Math.PI / 2; }
  } else if (id === 'aspiradora') {
    const b = rod(g, .13, .13, .34, GREEN(), 0, .3, 0, 30); b.name = 'cuerpo'; for (const y of [.12, .48]) { const t = add(g, new THREE.TorusGeometry(.13, .024, 10, 30), ORANGE(), 0, y, 0); t.rotation.x = Math.PI / 2; for (let i = 0; i < 6; i++) { const a = i * 1.047; bolt(g, Math.cos(a) * .15, y, Math.sin(a) * .15, 'x'); } }
    lathe(g, [[.1, .5], [.075, .58], [.06, .72], [.06, 1.1], [.075, 1.13], [.095, 1.24], [.1, 1.26], [.085, 1.26], [.05, 1.12]], DARK()); rbox(g, .05, .34, .05, WOOD(), 0, .3, .2, .02); for (const y of [.16, .44]) rbox(g, .04, .035, .09, METAL(), 0, y, .155, .01);
    for (const y of [.78, .86, .94]) { const t = add(g, new THREE.TorusGeometry(.062, .008, 8, 24), ORANGE(), 0, y, 0); t.rotation.x = Math.PI / 2; }
  } else if (id === 'vibrador') {
    rbox(g, .24, .3, .22, ORANGE(), 0, .2, 0, .06); rbox(g, .18, .1, .24, DARK(), 0, .24, 0, .02); rod(g, .05, .05, .12, METAL(), .1, .4, 0); rod(g, .03, .03, .95, METAL(), 0, .8, 0);
    add(g, tube([[-.1, .38, 0], [-.17, .5, .06], [-.13, .62, .1], [0, .62, .1]], [.014, .014, .014, .014], 10, 0, 0, 12), DARK(), 0, 0, 0); rbox(g, .16, .1, .1, ORANGE(), 0, 1.28, 0, .03);
    for (const s of [-1, 1]) { add(g, tube([[s * .05, 1.3, 0], [s * .19, 1.36, 0], [s * .2, 1.5, 0], [s * .1, 1.6, 0]], [.03, .032, .03, .022], 12, 0, 0, 12), METAL(), 0, 0, 0); rbox(g, .04, .14, .09, DARK(), s * .15, 1.47, 0, .015); }
  }
  return g;
}

// ---------- robots ----------
export function robotModel(kind) {
  const g = new THREE.Group(), main = kind === 'suelo' ? paint(0x5d7331, .45, .15) : paint(0xe8842a, .42, .15), cream = paint(0xe9dfc4, .55);
  rbox(g, .66, .56, .6, main, 0, .56, 0, .1); rbox(g, .7, .08, .64, cream, 0, .82, 0, .035); rbox(g, .7, .07, .64, DARK(), 0, .3, 0, .03);
  rbox(g, .46, .32, .05, DARK(), 0, .58, .3, .05); const eye = new THREE.MeshBasicMaterial({ color:0xd8ff4a, toneMapped:false }); const eyes = new THREE.Group(); eyes.name = 'ojos'; g.add(eyes);
  for (const s of [-1, 1]) { const e = rbox(eyes, .055, .1, .012, eye, s * .1, .61, .33, .02); e.castShadow = false; } rbox(eyes, .1, .02, .012, eye, 0, .49, .33, .008).castShadow = false;
  for (const x of [-.29, .29]) for (const y of [.4, .74]) bolt(g, x, y, .302);
  for (const s of [-1, 1]) { rbox(g, .15, .2, .74, paint(0x2b2b2b, .85), s * .36, .14, 0, .095); for (const z of [-.22, 0, .22]) { const w = rod(g, .07, .07, .17, METAL(), s * .36, .13, z, 16); w.rotation.z = Math.PI / 2; } }
  rod(g, .012, .012, .22, METAL(), -.22, .96, -.18, 8); ball(g, .03, RED(), -.22, 1.09, -.18);
  if (kind === 'suelo') { crate(g, .6, .26, .42, 0, .98, -.05); for (const s of [-1, 1]) { add(g, tube([[s * .33, .6, .1], [s * .46, .52, .26], [s * .38, .3, .46], [s * .26, .2, .5]], [.035, .035, .03, .03], 12, 0, 0, 12), METAL(), 0, 0, 0); ball(g, .05, main, s * .46, .52, .26); rbox(g, .12, .05, .12, DARK(), s * .25, .16, .5, .02); } }
  else { rod(g, .05, .07, .14, DARK(), .16, .92, 0); const v = toolModel('vareador'); v.position.set(.16, .92, 0); v.name = 'brazo'; g.add(v); }
  return g;
}
export function crate(p, w, h, d, x, y, z) {
  const c = new THREE.Group(); c.position.set(x, y, z); p.add(c); const m = WOOD(); rbox(c, w, .025, d, m, 0, -h / 2, 0, .008);
  for (let i = 0; i < 3; i++) { const yy = -h / 2 + (i + .5) * h / 3; for (const s of [-1, 1]) { rbox(c, w, h / 3 - .015, .022, m, 0, yy, s * d / 2, .008); rbox(c, .022, h / 3 - .015, d, m, s * w / 2, yy, 0, .008); } }
  for (const a of [-1, 1]) for (const b of [-1, 1]) rbox(c, .045, h + .03, .045, m, a * w / 2, 0, b * d / 2, .01); return c;
}

// ---------- tractor y remolque ----------
export function wheel(p, r, w, x, y, z) {
  const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); const rub = paint(0x25262a, .92);
  const t = lathe(g, [[r * .55, -w / 2], [r * .9, -w / 2], [r * .98, -w * .36], [r, 0], [r * .98, w * .36], [r * .9, w / 2], [r * .55, w / 2]], rub); t.rotation.z = Math.PI / 2;
  const n = Math.round(r * 34); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const a = (i + (s > 0 ? .5 : 0)) / n * 6.283, b = rbox(g, w * .5, r * .07, r * .12, rub, s * w * .22, Math.sin(a) * r, Math.cos(a) * r, .008); b.rotation.set(-a + Math.PI / 2, s * .45, 0, 'XYZ'); b.castShadow = false; }
  const h = lathe(g, [[.0, w * .3], [r * .2, w * .3], [r * .25, w * .18], [r * .5, w * .22], [r * .58, w * .5]], paint(0xf2c230, .4, .1)); h.rotation.z = -Math.sign(x || 1) * Math.PI / 2; h.material.side = THREE.DoubleSide; return g;
}
export function tractorModel() {
  const g = new THREE.Group(), red = paint(0xc9341f, .35, .15), wheels = [];
  rbox(g, .62, .5, 1.35, red, 0, .98, .72, .13); rbox(g, .5, .34, .06, DARK(), 0, .96, 1.4, .03); for (const s of [-1, 1]) { ball(g, .07, paint(0xfff3c4, .2), s * .2, 1.12, 1.4); for (let i = 0; i < 4; i++) rbox(g, .02, .04, .5, DARK(), s * .312, .88 + i * .07, .75, .008); }
  rbox(g, .5, .3, 1.9, DARK(), 0, .62, .3, .06); rbox(g, .95, .08, .8, DARK(), 0, .72, -.4, .03);
  for (const s of [-1, 1]) add(g, new THREE.TorusGeometry(.72, .06, 10, 22, Math.PI), red, s * .74, .66, -.55).rotation.y = Math.PI / 2;
  rod(g, .035, .035, .75, METAL(), .2, 1.55, .95); rod(g, .055, .055, .35, DARK(), .2, 1.6, .95); const sw = add(g, new THREE.TorusGeometry(.19, .02, 10, 30), DARK(), 0, 1.42, .02); sw.rotation.x = -1.05; sw.name = 'volante'; const c = rod(g, .02, .02, .4, METAL(), 0, 1.27, .12); c.rotation.x = .5;
  rbox(g, .5, .1, .45, paint(0x2b2320, .7), 0, .98, -.55, .04); rbox(g, .5, .4, .1, paint(0x2b2320, .7), 0, 1.2, -.8, .04);
  for (const s of [-1, 1]) { wheels.push(wheel(g, .62, .36, s * .76, .62, -.55), wheel(g, .38, .24, s * .58, .38, 1.12)); } g.userData.wheels = wheels;
  rbox(g, 1.7, .12, .22, paint(0xf2c230, .4), 0, .26, 1.75, .05); const br = rod(g, .16, .16, 1.65, paint(0x3d7a2a, .9), 0, .2, 1.95, 22); br.rotation.z = Math.PI / 2; br.name = 'cepillo'; for (const s of [-1, 1]) rbox(g, .07, .1, .75, paint(0xf2c230, .4), s * .3, .45, 1.55, .02).rotation.x = .35;
  return g;
}
export function trailerModel() { // el origen es el enganche; el eje queda 2 m por detrás
  const g = new THREE.Group(), wheels = []; rbox(g, .08, .08, 1.1, METAL(), 0, .5, -.5, .02); crate(g, 1.6, .6, 2, 0, .98, -2); rbox(g, 1.5, .1, 1.95, DARK(), 0, .62, -2, .03);
  for (const s of [-1, 1]) wheels.push(wheel(g, .36, .22, s * .95, .36, -2)); g.userData.wheels = wheels; return g;
}
// une en una sola malla por material todo lo que no se mueve
export function mergeStatic(scene, skip) {
  const by = new Map(); scene.updateMatrixWorld(true);
  const visit = o => { if (skip.has(o)) return; if (o.isMesh && !o.isInstancedMesh && o.geometry.attributes.uv && !o.material.transparent && !o.geometry.isInstancedBufferGeometry) { const k = o.material.uuid + o.castShadow + !!o.geometry.attributes.color; if (!by.has(k)) by.set(k, []); by.get(k).push(o); } o.children.forEach(visit); };
  scene.children.forEach(visit); let n = 0;
  for (const l of by.values()) { if (l.length < 2) continue;
    const gs = l.map(o => { let g = o.geometry.clone().applyMatrix4(o.matrixWorld); if (g.index) g = g.toNonIndexed(); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(a)) g.deleteAttribute(a); g.clearGroups(); return g; });
    const m = new THREE.Mesh(mergeGeometries(gs), l[0].material); m.castShadow = l[0].castShadow; m.receiveShadow = true; scene.add(m); l.forEach(o => o.removeFromParent()); n += l.length; }
  return n;
}
