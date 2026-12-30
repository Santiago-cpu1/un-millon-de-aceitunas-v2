// Decorado y piezas de los easter eggs: talega tras dos piedras, llave y arcón, espantapájaros, caja de galletas y aceituna de oro.
import * as THREE from 'three';
import { PARCELS } from './data.js';
import { paint, textured, WOOD, METAL, rbox, rod, lathe, ball, tube, rockGeo } from './models.js';

// cada secreto en una finca distinta, entre dos filas de olivos
const between = (p, k) => +(PARCELS[p].z0 - PARCELS[p].head - k * (PARCELS[p].z0 - PARCELS[p].head - PARCELS[p].z1) / PARCELS[p].rows).toFixed(1);
export const CROW = { x:3.3, z:between(3, 1) }, CROSS = { x:3.3, z:between(7, 3) }, HUT = { x:-16.4, z:between(11, 4) };
const GOLD = () => paint(0xf5b82e, .22, .8), SACK = () => textured('plaster', 0xc79a5e, .95);
export function sack() {
  const g = new THREE.Group(); lathe(g, [[0, 0], [.17, .01], [.23, .08], [.24, .18], [.19, .3], [.08, .38], [.06, .41], [.11, .48], [.1, .49], [.0, .43]], SACK(), 0, 0, 0, 26);
  const t = new THREE.Mesh(new THREE.TorusGeometry(.07, .014, 8, 20), textured('grain', 0xe8d9b0)); t.rotation.x = Math.PI / 2; t.position.y = .4; g.add(t);
  for (const [x, z, r] of [[.27, .12, 1.4], [.3, -.05, 1.57], [-.26, .16, 1.5]]) rod(g, .055, .055, .014, GOLD(), x, .02, z, 20).rotation.z = r - 1.57; return g;
}
export function addHut(scene, inst, rockM, rocks, rand, solid) {
  const { x, z } = HUT, L = [[], [], []]; // pared de piedra seca entre dos puntos
  const wall = (ax, az, bx, bz, c0, c1) => { const len = Math.hypot(bx - ax, bz - az), a = Math.atan2(bz - az, bx - ax); for (let c = c0; c < c1; c++) for (let s = (c % 2) * .15; s < len;) { const w = rand(.34, .55); L[Math.floor(rand(0, 3))].push({ p:[ax + Math.cos(a) * Math.min(len, s + w / 2), .13 + c * .24, az + Math.sin(a) * Math.min(len, s + w / 2)], r:[rand(-.1, .1), -a + rand(-.15, .15), rand(-.1, .1)], s:[w * .64, .17, .27], c:[0xffffff, 0xe6dcc8, 0xd3cbbb][Math.floor(rand(0, 3))] }); s += w * .9; } };
  wall(x - 1.1, z - 1.05, x - 1.1, z + 1.05, 0, 7); wall(x + 1.1, z - 1.05, x + 1.1, z + 1.05, 0, 7); wall(x - 1.1, z - 1.05, x + 1.1, z - 1.05, 0, 7);
  wall(x - 1.1, z + 1.05, x - .55, z + 1.05, 0, 7); wall(x + .55, z + 1.05, x + 1.1, z + 1.05, 0, 7); wall(x - .7, z + 1.05, x + .7, z + 1.05, 5, 7);
  for (let k = 0; k < 4; k++) { const r = 1.42 - k * .33; for (let i = 0; i < 13 - k * 3; i++) { const a = i / (13 - k * 3) * 6.283; L[i % 3].push({ p:[x + Math.cos(a) * r, 1.78 + k * .17, z + Math.sin(a) * r], r:[rand(-.1, .1), -a, rand(-.1, .1)], s:[.36, .16, .42], c:[0xe6dcc8, 0xffffff, 0xcfc6b2][i % 3] }); } } L[0].push({ p:[x, 2.42, z], s:[.5, .16, .5] });
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, .1, 20), paint(0x4a4236, .95)); lid.position.set(x, 1.72, z); lid.castShadow = true; scene.add(lid); L.forEach((l, i) => l.length && inst(rocks[i], rockM, l));
  solid(x - 1.1, .9, z, .27, .9, 1.32); solid(x + 1.1, .9, z, .27, .9, 1.32); solid(x, .9, z - 1.05, 1.1, .9, .27); solid(x, 2.1, z, 1.4, .5, 1.4); solid(x, 1.4, z + 1.05, .8, .22, .27); for (const k of [-1, 1]) solid(x + k * .83, .9, z + 1.05, .27, .9, .27); // el hueco mide 1,18 m: hay que agacharse
}
export const POT = { x:-2.1, z:15.42 }, CHEST = { x:-14.3, z:1.22 };
export function buildEggs(scene, { solid, clay, bush, gerM }) {
  // talega al fondo del chozo, tapada por dos piedras que se apartan
  const bag = sack(); bag.scale.setScalar(.85); bag.position.set(HUT.x + .05, 0, HUT.z - .56); scene.add(bag);
  const stones = [[-.41, .25, -.14, 3.1], [.41, .24, -.12, 7.7]].map(([x, y, z, seed], i) => { const m = new THREE.Mesh(rockGeo(seed, 3, .22), textured('stone', 0xcfc4ae, .95)); m.scale.set(.45, .33, .22); m.castShadow = m.receiveShadow = true; scene.add(m);
    const from = [HUT.x + x, y, HUT.z + z], to = [HUT.x + (i ? 1 : -1), .24, HUT.z - .3]; m.position.set(...from); return { m, from, to, k:0, col:solid(from[0], .28, from[2], .4, .28, .17), away:false }; });
  // maceta con la llave debajo y arcón cerrado en el almacén
  const pot = new THREE.Group(); pot.position.set(POT.x, 0, POT.z); scene.add(pot); lathe(pot, [[0, 0], [.15, 0], [.21, .3], [.235, .3], [.235, .37], [.18, .37]], clay, 0, 0, 0, 24); const pb = new THREE.Mesh(bush, gerM); pb.scale.setScalar(.6); pb.position.y = .52; pb.castShadow = true; pot.add(pb); const potCol = solid(POT.x, .2, POT.z, .2, .2, .2);
  const key = new THREE.Group(), iron = paint(0xd9a520, .3, .8); key.position.set(POT.x, .025, POT.z); key.visible = false; scene.add(key); { const r = new THREE.Mesh(new THREE.TorusGeometry(.05, .014, 8, 20), iron); r.rotation.x = Math.PI / 2; r.position.x = -.1; key.add(r); rod(key, .013, .013, .2, iron, .04, 0, 0, 8).rotation.z = Math.PI / 2; for (const x of [.1, .135]) rbox(key, .018, .02, .05, iron, x, 0, .03, .004); }
  const chest = new THREE.Group(), lid = new THREE.Group(), wd = WOOD(), hoop = METAL(); chest.position.set(CHEST.x, 0, CHEST.z); scene.add(chest); rbox(chest, .95, .42, .5, wd, 0, .22, 0, .03); rbox(chest, .85, .02, .4, paint(0x140d08, .9), 0, .432, 0, .005); lid.position.set(0, .44, -.25); chest.add(lid);
  { const c = new THREE.Mesh(new THREE.CylinderGeometry(.25, .25, .95, 24, 1), wd); c.rotation.z = Math.PI / 2; c.scale.x = .62; c.position.set(0, .0, .25); c.castShadow = true; lid.add(c); for (const x of [-.33, .33]) { rbox(chest, .07, .43, .52, hoop, x, .22, 0, .01); const b = new THREE.Mesh(new THREE.CylinderGeometry(.258, .258, .07, 24, 1), hoop); b.rotation.z = Math.PI / 2; b.scale.x = .62; b.position.set(x, 0, .25); lid.add(b); } rbox(lid, .13, .16, .05, iron, 0, -.05, .52, .015); }
  const loot = new THREE.Group(); chest.add(loot); for (let i = 0; i < 26; i++) rod(loot, .055, .055, .014, GOLD(), Math.sin(i * 7.3) * .33, .45 + (i % 3) * .013, Math.cos(i * 4.1) * .14, 16).rotation.z = Math.sin(i * 3) * .3; loot.visible = false; solid(CHEST.x, .32, CHEST.z, .48, .32, .26);
  // espantapájaros
  const crow = new THREE.Group(), body = new THREE.Group(); crow.position.set(CROW.x, 0, CROW.z); crow.add(body); scene.add(crow); rod(crow, .05, .06, 1.1, WOOD(), 0, .5, 0);
  body.position.y = 1; const arms = rod(body, .035, .035, 1.7, WOOD(), 0, .38, 0); arms.rotation.z = Math.PI / 2; const shirt = paint(0xb23a2e, .9), jean = paint(0x35557a, .95), straw = textured('grain', 0xffe08a);
  lathe(body, [[.0, -.08], [.2, -.06], [.21, .2], [.24, .42], [.12, .52], [0, .53]], shirt, 0, 0, 0, 22); for (const s of [-1, 1]) { const a = rod(body, .075, .1, .55, shirt, s * .42, .38, 0); a.rotation.z = -s * Math.PI / 2; for (let i = 0; i < 6; i++) { const h = rod(body, .006, .01, .2, straw, s * .78, .38 + (i - 2.5) * .02, (i % 3 - 1) * .03, 5); h.rotation.z = s * (1.57 + (i - 2.5) * .12); } const l = rod(body, .1, .11, .62, jean, s * .11, -.34, 0); l.rotation.z = s * .06; }
  for (let i = 0; i < 4; i++) rbox(body, .06, .06, .02, paint(0xf2d25c, .9), -.1 + (i % 2) * .17, .05 + i * .1, .22, .01); ball(body, .18, SACK(), 0, .7, 0); for (const s of [-1, 1]) ball(body, .025, paint(0x1b1512, .4), s * .065, .74, .16);
  body.add(new THREE.Mesh(tube([[-.08, .64, .155], [0, .61, .172], [.08, .64, .155]], [.009, .009, .009], 6), paint(0x1b1512, .8))); lathe(body, [[.36, .79], [.34, .81], [.17, .83], [.16, .98], [.11, 1.03], [0, 1.03]], straw, 0, 0, 0, 28); const band = new THREE.Mesh(new THREE.TorusGeometry(.17, .016, 8, 28), shirt); band.rotation.x = Math.PI / 2; band.position.y = .85; body.add(band);
  const purse = sack(); purse.scale.setScalar(.8); purse.position.set(CROW.x, 0, CROW.z + .75); purse.visible = false; scene.add(purse);
  // cruz de palos y caja de galletas danesas
  const mark = new THREE.Group(); mark.position.set(CROSS.x, 0, CROSS.z); scene.add(mark); for (const s of [-1, 1]) { const m = new THREE.Mesh(tube([[-.6, .04, 0], [-.1, .055, .03], [.6, .04, -.02]], [.035, .045, .03], 10, .15, s), textured('bark')); m.rotation.y = s * .75; m.position.y = s > 0 ? .03 : 0; m.castShadow = true; mark.add(m); }
  const tin = new THREE.Group(), blue = paint(0x1d4f9c, .3, .4); tin.position.set(CROSS.x, -.3, CROSS.z); tin.visible = false; scene.add(tin); rod(tin, .24, .24, .15, blue, 0, .08, 0, 36); const lidT = new THREE.Group(); tin.add(lidT); rod(lidT, .25, .25, .05, blue, 0, .18, 0, 36); const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d'); c.fillStyle = '#1d4f9c'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#f6e7bf'; c.beginPath(); c.arc(128, 128, 104, 0, 7); c.fill(); c.fillStyle = '#1d4f9c'; c.textAlign = 'center'; c.font = '900 38px Nunito, Trebuchet MS'; c.fillText('GALLETAS', 128, 112); c.font = '700 25px Nunito, Trebuchet MS'; c.fillText('de mantequilla', 128, 150);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const top = new THREE.Mesh(new THREE.CircleGeometry(.235, 36), new THREE.MeshStandardMaterial({ map:tx, roughness:.35 })); top.rotation.x = -Math.PI / 2; top.position.y = .206; lidT.add(top);
  // aceituna de oro
  const gold = new THREE.Group(), gm = new THREE.Mesh(new THREE.SphereGeometry(.085, 20, 14).scale(1, 1.3, 1), new THREE.MeshStandardMaterial({ color:0xffc52e, roughness:.16, metalness:.85, emissive:0x8a5200, emissiveIntensity:.7 })); gm.position.y = .13; gm.castShadow = true; gold.add(gm); gold.visible = false; scene.add(gold);
  // destello en la copa del olivo que guarda la de oro
  const gc = document.createElement('canvas'); gc.width = gc.height = 64; { const c = gc.getContext('2d'); c.translate(32, 32); for (const [r, w] of [[30, 3], [20, 6]]) for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.fillStyle = '#fff3b0'; c.beginPath(); c.moveTo(-w, 0); c.lineTo(0, -r); c.lineTo(w, 0); c.fill(); } }
  const glint = new THREE.Sprite(new THREE.SpriteMaterial({ map:new THREE.CanvasTexture(gc), color:0xffd34a, transparent:true, depthWrite:false })); glint.visible = false; scene.add(glint);
  return { stones, pot, potCol, key, chest, lid, loot, glint, bag, crow, body, purse, mark, tin, gold };
}
