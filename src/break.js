// El rato de descanso: la bolsa del almuerzo, el bocadillo en la mano y el cigarro.
import * as THREE from 'three';
import { paint, rbox, rod, tube, ball, crate } from './models.js';
import { sign } from './world.js';
import { handModel, bocadillo } from './hand.js';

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

function puffTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(.6, 'rgba(225,228,232,.35)'); r.addColorStop(1, 'rgba(220,220,225,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function createBreak(view, { beep, toast }) {
  const eat = new THREE.Group(), smoke = new THREE.Group(); view.add(eat, smoke);
  const food = new THREE.Group(); food.position.set(-.006, -.002, 0); const left = new THREE.Group(), mirror = handModel('bocata').clone(); mirror.scale.x = -1; mirror.position.x = -.018; left.add(mirror); eat.add(food, handModel('bocata'), left); smoke.add(handModel('pitillo')); // se modelan al cargar, para no dar tirones jugando
  const loaves = [0, 1, 2].map(n => bocadillo(n)); const loaf = n => { food.clear(); left.visible = n < 3; left.position.x = [0, .022, .068, 0][n]; if (n < 3) food.add(loaves[n]); }; // la izquierda se corre según se muerde
  const cig = new THREE.Group(); cig.scale.setScalar(.7); smoke.add(cig);
  { const R = new THREE.Euler(0, 2.75, -.26), axis = new THREE.Vector3(-.26, .587, -.767).normalize(); // calculado para que apoye entre los dedos sin atravesarlos
    cig.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis); cig.position.set(-.0315, .0643, -.0144).applyEuler(R); }
  const ember = new THREE.MeshStandardMaterial({ color:0x3a1a0c, emissive:0xff4a0a, emissiveIntensity:1 });
  rod(cig, .0075, .0075, .095, paint(0xf7f5ee, .8), 0, .03, 0, 10); rod(cig, .0078, .0078, .032, paint(0xd99a55, .8), 0, -.033, 0, 10); rod(cig, .0062, .0075, .008, ember, 0, .0815, 0, 10); rod(cig, .0045, .006, .009, paint(0x8d8a86, .95), 0, .09, 0, 8);
  eat.visible = smoke.visible = false;
  const tex = puffTexture(), puffs = Array.from({ length:40 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map:tex, transparent:true, depthWrite:false, opacity:0 })); s.visible = false; view.add(s); return { s, t:1, life:1 }; });
  const puff = (x, y, z, size, life, vx, vy, vz, a) => { const p = puffs.find(p => !p.s.visible); if (!p) return; Object.assign(p, { t:0, life, size, vx, vy, vz, a }); p.s.position.set(x, y, z); p.s.visible = true; };

  const LUNCH = 30, BITES = [7, 16, 25], SMOKE = 24, rest = new THREE.Vector3(.012, -.108, -.5), hold = new THREE.Vector3(.12, -.058, -.46), mouth = new THREE.Vector3(.02, -.135, -.34), tip = new THREE.Vector3();
  const B = { mode:null, t:0, bites:0, wisp:0 };
  B.stop = () => { B.mode = null; eat.visible = smoke.visible = false; };
  B.lunch = done => {
    if (B.mode === 'eat') return; B.stop(); B.done = done; B.mode = 'eat'; B.t = 0; B.bites = 0; eat.visible = true; loaf(0); toast('A almorzar', 1.5); beep(330, .08, 'triangle', .05);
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
      eat.rotation.set(.28 + m * .2, .18 - m * .2, -.04);
      if (B.bites < 3 && B.t >= BITES[B.bites]) {
        loaf(++B.bites); // ¡ñam!
        for (let i = 0; i < 4; i++) setTimeout(() => beep(150 + Math.random() * 120, .05, 'sawtooth', .06), i * 90);
        for (let i = 0; i < 6; i++) puff(eat.position.x - .05, eat.position.y, eat.position.z, .012, .5, (Math.random() - .5) * .1, -.15 - Math.random() * .15, 0, .9);
        toast(['Primer bocado', 'Segundo bocado', '¡Último bocado!'][B.bites - 1], 1.2);
      }
      if (B.t >= LUNCH) { B.stop(); B.done?.(); toast('¡Qué bueno estaba!', 2); beep(523, .15); }
    } else {
      let m = 0; for (let c = 2.5; c < SMOKE - 2; c += 6) { m = Math.max(m, up(B.t, c, .7)); if (before < c + 1.6 && B.t >= c + 1.6) for (let i = 0; i < 14; i++) puff((Math.random() - .5) * .03, -.13, -.32 - i * .006, .07 + Math.random() * .06, 1.6 + Math.random(), (Math.random() - .5) * .07, .03 + Math.random() * .06, -.18 - Math.random() * .16, .5); }
      smoke.position.lerpVectors(hold, mouth, ease(m)); smoke.position.y -= (1 - ease(Math.min(1, B.t / .6))) * .25; smoke.rotation.set(.05 + m * .2, -.12, m * .15);
      ember.emissiveIntensity = .7 + m * 2.5 + Math.sin(B.t * 13) * .15;
      if ((B.wisp += dt) > .16) { B.wisp = 0; smoke.updateMatrixWorld(true); cig.localToWorld(tip.set(0, .085, 0)); puff(tip.x, tip.y, tip.z, .022, 1.5, (Math.random() - .5) * .015, .07, 0, .45); }
      if (B.t >= SMOKE) B.stop();
    }
  };
  B.hint = () => B.mode === 'eat' ? `Almorzando… ${Math.ceil(LUNCH - B.t)} s` : null;
  B.visible = () => !!B.mode || puffs.some(p => p.s.visible);
  return B;
}
