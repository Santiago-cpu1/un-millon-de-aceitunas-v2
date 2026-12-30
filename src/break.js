// El rato de descanso: la bolsa del almuerzo, el bocadillo en la mano y el cigarro.
import * as THREE from 'three';
import { paint, rbox, rod, tube, ball, crate } from './models.js';
import { sign } from './world.js';

export const BAG = { x:8.6, z:14.55 };
const plastic = () => paint(0xeef3f6, .28, .05);

export function buildBag(scene, solid) { // caja de madera junto a la Cooperativa con la bolsa encima
  const { x, z } = BAG; crate(scene, .72, .46, .52, x, .23, z); rbox(scene, .74, .03, .54, paint(0x8a5a2e, .8), x, .47, z, .008); // con tapa, que la bolsa no flote
  solid(x, .23, z, .36, .23, .26);
  const geo = new THREE.SphereGeometry(.2, 20, 14), p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { // arrugas, ancha abajo y recogida arriba
    v.fromBufferAttribute(p, i); const k = v.y / .2, w = (1 + .09 * Math.sin(v.x * 61 + v.y * 23) + .08 * Math.sin(v.z * 57 - v.y * 37)) * (k > 0 ? 1 - .45 * k * k : 1);
    p.setXYZ(i, v.x * 1.15 * w, Math.max(v.y, -.13), v.z * .85 * w);
  }
  geo.computeVertexNormals();
  const bag = new THREE.Mesh(geo, plastic()); bag.position.set(x, .61, z); bag.castShadow = true; scene.add(bag);
  for (const s of [-1, 1]) { const asa = new THREE.Mesh(new THREE.TorusGeometry(.055, .012, 8, 18), plastic()); asa.position.set(x + s * .05, .81, z); asa.rotation.z = -s * .45; scene.add(asa); }
  const s = sign(['Almuerzo'], .72); s.position.set(x, .98, 14.86); s.rotation.y = Math.PI; scene.add(s);
}

function arm() { // mano y antebrazo, vistos desde los ojos
  const g = new THREE.Group(), skin = paint(0xc98a62, .7), shirt = paint(0x3d5c7a, .9);
  const limb = (pts, radii, mat) => { g.add(new THREE.Mesh(tube(pts, radii, 12, 0, 0, 10), mat)); ball(g, radii[0], mat, ...pts[0]); ball(g, radii.at(-1), mat, ...pts.at(-1)); }; // con las puntas cerradas
  limb([[.2, -.3, .28], [.11, -.16, .15], [.05, -.075, .06]], [.06, .05, .036], shirt);
  limb([[.055, -.082, .065], [.02, -.05, .02], [0, -.038, -.005]], [.032, .032, .036], skin);
  for (let i = 0; i < 4; i++) { const x = -.04 + i * .024; limb([[x, -.04, 0], [x - .004, -.038, -.04], [x - .006, -.008, -.056], [x - .006, .012, -.044]], [.014, .012, .011, .009], skin); }
  limb([[.038, -.04, .02], [.05, -.008, .03], [.034, .022, .026]], [.018, .015, .011], skin);
  return g;
}
function sandwich() { // tres trozos: cada bocado se lleva uno
  const g = new THREE.Group(), pan = paint(0xd49a4c, .75), miga = paint(0xf3ddb0, .9), jamon = paint(0xb8433a, .55), queso = paint(0xf2c440, .5);
  for (let i = 0; i < 3; i++) {
    const t = new THREE.Group(); t.position.set(-.075 + i * .062, 0, 0); g.add(t);
    rbox(t, .064, .03, .085, pan, 0, .037, 0, .014); rbox(t, .064, .008, .08, miga, 0, .019, 0, .003); rbox(t, .066, .009, .09, jamon, 0, .01, 0, .003);
    rbox(t, .064, .007, .086, queso, 0, .002, 0, .002); rbox(t, .064, .008, .08, miga, 0, -.006, 0, .003); rbox(t, .064, .022, .085, pan, 0, -.02, 0, .01);
  }
  return g;
}
function puffTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(.6, 'rgba(225,228,232,.35)'); r.addColorStop(1, 'rgba(220,220,225,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function createBreak(view, { beep, toast }) {
  const eat = new THREE.Group(), smoke = new THREE.Group(); view.add(eat, smoke);
  eat.add(arm()); const food = sandwich(); food.position.set(.005, .048, -.028); eat.add(food);
  smoke.add(arm()); const cig = new THREE.Group(); cig.position.set(-.022, .038, -.052); cig.rotation.set(.45, 0, 1.05); smoke.add(cig);
  const ember = new THREE.MeshStandardMaterial({ color:0x552211, emissive:0xff5a1a, emissiveIntensity:1 });
  rod(cig, .0075, .0075, .095, paint(0xf7f5ee, .8), 0, .03, 0, 10); rod(cig, .0078, .0078, .032, paint(0xd99a55, .8), 0, -.033, 0, 10); ball(cig, .0078, ember, 0, .079, 0);
  eat.visible = smoke.visible = false;
  const tex = puffTexture(), puffs = Array.from({ length:40 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map:tex, transparent:true, depthWrite:false, opacity:0 })); s.visible = false; view.add(s); return { s, t:1, life:1 }; });
  const puff = (x, y, z, size, life, vx, vy, vz, a) => { const p = puffs.find(p => !p.s.visible); if (!p) return; Object.assign(p, { t:0, life, size, vx, vy, vz, a }); p.s.position.set(x, y, z); p.s.visible = true; };

  const LUNCH = 30, BITES = [7, 16, 25], SMOKE = 24, rest = new THREE.Vector3(.15, -.17, -.52), mouth = new THREE.Vector3(.02, -.135, -.34), tip = new THREE.Vector3();
  const B = { mode:null, t:0, bites:0, wisp:0 };
  B.stop = () => { B.mode = null; eat.visible = smoke.visible = false; };
  B.lunch = done => {
    if (B.mode === 'eat') return; B.stop(); B.done = done; B.mode = 'eat'; B.t = 0; B.bites = 0; eat.visible = true; food.visible = true;
    food.children.forEach(c => c.visible = true); toast('A almorzar', 1.5); beep(330, .08, 'triangle', .05);
  };
  B.smoke = () => {
    if (B.mode === 'eat') return toast('Primero termina el bocadillo', 1.2);
    if (B.mode === 'smoke') return B.stop();
    B.mode = 'smoke'; B.t = 0; B.wisp = 0; smoke.visible = true; beep(1900, .03, 'square', .03); setTimeout(() => beep(1500, .04, 'square', .025), 130);
  };
  // cuánto está la mano en la boca (0..1) alrededor del instante c
  const up = (t, c, hold) => { const d = Math.abs(t - c); return d < hold ? 1 : Math.max(0, 1 - (d - hold) / .8); };
  const ease = k => k * k * (3 - 2 * k);
  B.update = dt => {
    for (const p of puffs) if (p.s.visible) {
      p.t += dt; const k = p.t / p.life; if (k >= 1) { p.s.visible = false; continue; }
      p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt; p.s.position.z += p.vz * dt; p.s.scale.setScalar(p.size * (.4 + k * 1.6)); p.s.material.opacity = p.a * Math.min(1, k * 6) * (1 - k);
    }
    if (!B.mode) return;
    const before = B.t; B.t += dt;
    if (B.mode === 'eat') {
      let m = 0; for (const c of BITES) m = Math.max(m, up(B.t, c, .35));
      const enter = Math.min(1, B.t / .6), chew = BITES.some(c => B.t > c + .5 && B.t < c + 4) ? Math.sin(B.t * 11) * .004 : 0;
      eat.position.lerpVectors(rest, mouth, ease(m)); eat.position.y += chew - (1 - ease(enter)) * .25;
      eat.rotation.set(.18 + m * .25, .5 - m * .35, -.05);
      if (B.bites < 3 && B.t >= BITES[B.bites]) {
        food.children[B.bites++].visible = false; // ¡ñam!
        for (let i = 0; i < 4; i++) setTimeout(() => beep(150 + Math.random() * 120, .05, 'sawtooth', .06), i * 90);
        for (let i = 0; i < 6; i++) puff(eat.position.x - .05, eat.position.y, eat.position.z, .012, .5, (Math.random() - .5) * .1, -.15 - Math.random() * .15, 0, .9);
        toast(['Primer bocado', 'Segundo bocado', '¡Último bocado!'][B.bites - 1], 1.2);
      }
      if (B.t >= LUNCH) { B.stop(); B.done?.(); toast('¡Qué bueno estaba!', 2); beep(523, .15); }
    } else {
      let m = 0; for (let c = 2.5; c < SMOKE - 2; c += 6) { m = Math.max(m, up(B.t, c, .7)); if (before < c + 1.6 && B.t >= c + 1.6) for (let i = 0; i < 14; i++) puff((Math.random() - .5) * .03, -.13, -.32 - i * .006, .07 + Math.random() * .06, 1.6 + Math.random(), (Math.random() - .5) * .07, .03 + Math.random() * .06, -.18 - Math.random() * .16, .5); }
      smoke.position.lerpVectors(rest, mouth, ease(m)); smoke.position.y -= (1 - ease(Math.min(1, B.t / .6))) * .25; smoke.rotation.set(.15 + m * .2, .35 - m * .25, 0);
      ember.emissiveIntensity = .7 + m * 2.5 + Math.sin(B.t * 13) * .15;
      if ((B.wisp += dt) > .16) { B.wisp = 0; smoke.updateMatrixWorld(true); cig.localToWorld(tip.set(0, .085, 0)); puff(tip.x, tip.y, tip.z, .022, 1.5, (Math.random() - .5) * .015, .07, 0, .45); }
      if (B.t >= SMOKE) B.stop();
    }
  };
  B.hint = () => B.mode === 'eat' ? `Almorzando… ${Math.ceil(LUNCH - B.t)} s` : null;
  B.visible = () => !!B.mode || puffs.some(p => p.s.visible);
  return B;
}
