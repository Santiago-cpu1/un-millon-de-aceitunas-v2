// Un secreto por finca (en alguna, dos): minijuegos y tesoros. Los cinco primeros, más antiguos, están en eggs.js.
import * as THREE from 'three';
import { PARCELS } from './data.js';
import { paint, textured, WOOD, METAL, rbox, rod, lathe, ball, tube, rockGeo } from './models.js';

const row = (p, k) => { const q = PARCELS[p], a = q.z0 - q.head; return +(a - k * (a - q.z1) / q.rows).toFixed(1); };
// finca (contando desde 0), sitio, premio y lo que se lee al acercarse por primera vez
export const SECRETS = {
  liebre:  { p:1,  x:0,    z:row(1, 1),  euros:800,   aviso:'Algo se mueve entre la hierba… ¡una liebre!' },
  bicha:   { p:2,  x:7.5,  z:row(2, 2),  euros:1500,  aviso:'¡Cuidado, una bicha! Échala a varazos' },
  gol:     { p:3,  x:-7.5, z:row(3, 3),  euros:2000,  aviso:'Una pelota y una portería. Tú sabrás' },
  moneda:  { p:4,  x:-9.9, z:row(4, 4),  euros:4000,  aviso:'Ahí brilla algo, medio enterrado' },
  movil:   { p:5,  x:9.9,  z:row(5, 2),  euros:5000,  aviso:'Está sonando un móvil por aquí…' },
  latas:   { p:6,  x:-3.3, z:row(6, 4),  euros:6000,  aviso:'Latas en fila y un montón de piedras…' },
  topos:   { p:7,  x:-9.9, z:row(7, 6),  euros:7000,  aviso:'La tierra se mueve: aquí hay topos' },
  panal:   { p:8,  x:9.9,  z:row(8, 5),  euros:9000,  aviso:'Bzzz… Un panal. Yo no lo tocaría' },
  anfora:  { p:9,  x:-3.3, z:row(9, 3),  euros:12000, aviso:'Un trozo de barro muy viejo. Habrá más' },
  gallinas:{ p:10, x:3.3,  z:row(10, 6), euros:14000, aviso:'Se han escapado las gallinas del corral' },
  grillo:  { p:11, x:3.3,  z:row(11, 8), euros:15000, aviso:'Cri, cri… Se calla si andas de pie' },
  pozo:    { p:12, x:-9.9, z:row(12, 6), euros:18000, aviso:'Un pozo de los deseos' },
  jabali:  { p:13, x:-3.3, z:row(13, 7), euros:22000, aviso:'¡Un jabalí! Que se estampe contra un olivo' },
  ovni:    { p:14, x:3.3,  z:row(14, 8), euros:25000, aviso:'¿Y esas luces…?' },
  cencerros:{ p:15, x:-9.9, z:row(15, 5), euros:28000, aviso:'Cuatro cencerros colgados. Suenan solos' },
  carrera: { p:16, x:3.3,  z:row(16, 3), euros:32000, aviso:'Una salida con banderines. ¿Te atreves?' },
  trilero: { p:17, x:9.9,  z:row(17, 6), euros:36000, aviso:'Tres cubiletes sobre un barril' },
  abuela:  { p:18, x:-3.3, z:row(18, 9), euros:42000, aviso:'Hay una anciana ahí… y se transparenta' },
  espada:  { p:19, x:3.3,  z:row(19, 6), euros:60000, aviso:'Una vara de oro clavada en una piedra' },
};
// los tesoros que se llevan encima: a quién y con qué frase
export const BOTIN = { liebre:'la liebre', moneda:'la moneda romana', anfora:'el ánfora' };

const FUR = c => textured('plaster', c, .95), BLACK = () => paint(0x15110e, .35), GOLD = () => paint(0xf5b82e, .22, .8), CLAY = () => textured('plaster', 0xb8683a, .9);
const blob = (g, m, x, y, z, sx, sy, sz) => { const b = ball(g, 1, m, x, y, z); b.scale.set(sx, sy, sz); return b; };
const sub = (g, x = 0, y = 0, z = 0) => { const s = new THREE.Group(); s.position.set(x, y, z); g.add(s); return s; };
const legs = (g, m, list, r = .025, h = .16) => list.map(([x, z]) => { const l = sub(g, x, h, z); rod(l, r * 1.25, r, h, m, 0, -h / 2, 0, 10); return l; });
function label(draw, w, h, sx, sy) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.PlaneGeometry(sx, sy), new THREE.MeshStandardMaterial({ map:t, transparent:true, roughness:.9, polygonOffset:true, polygonOffsetFactor:-2 })); }

const make = {
  liebre(g) {
    const m = FUR(0xa9794a), w = FUR(0xe9dcc4), b = g.userData.b = sub(g); blob(b, m, 0, .2, -.03, .1, .115, .2); blob(b, m, 0, .19, -.15, .115, .13, .12); blob(b, w, 0, .22, -.27, .045, .045, .045);
    const h = g.userData.h = sub(b, 0, .3, .17); blob(h, m, 0, 0, 0, .07, .075, .09); blob(h, w, 0, -.025, .06, .04, .035, .04); blob(h, BLACK(), 0, -.005, .098, .012, .009, .01);
    for (const s of [-1, 1]) { blob(h, BLACK(), s * .058, .02, .035, .014, .016, .014); const e = blob(h, m, s * .035, .15, -.03, .024, .12, .013); e.rotation.x = -.25; e.rotation.z = -s * .14; const i = blob(h, paint(0xd79a86, .8), s * .035, .15, -.019, .013, .09, .008); i.rotation.copy(e.rotation); }
    g.userData.l = legs(b, m, [[-.05, .12], [.05, .12], [-.07, -.15], [.07, -.15]], .022, .15); g.scale.setScalar(1.35);
  },
  bicha(g) {
    const m = paint(0x5d7a35, .45), d = paint(0x34461f, .5), seg = g.userData.seg = []; for (let i = 0; i < 26; i++) { const r = .055 * Math.sin(Math.min(1, (i + 3) / 8) * 1.57) * (i > 14 ? 1 - (i - 14) / 13 : 1); const s = ball(g, 1, i % 3 ? m : d, 0, .05, 0); s.scale.set(r + .012, r + .008, .075); seg.push(s); }
    const h = g.userData.h = sub(g, 0, .1, 0); blob(h, m, 0, 0, .05, .06, .04, .09); for (const s of [-1, 1]) { blob(h, paint(0xf0c12e, .3), s * .04, .025, .07, .013, .013, .013); blob(h, BLACK(), s * .045, .027, .078, .006, .01, .008); } const t = g.userData.t = sub(h, 0, -.005, .14); rbox(t, .008, .004, .07, paint(0xc22626, .6), 0, 0, .03, .001); for (const s of [-1, 1]) rbox(t, .006, .004, .035, paint(0xc22626, .6), s * .008, 0, .075, .001).rotation.y = s * .5;
  },
  gol(g) {
    const w = paint(0xf4f1ea, .5), goal = g.userData.goal = sub(g, 0, 0, -4.4); for (const s of [-1, 1]) rod(goal, .045, .045, 1.5, w, s * 1.3, .75, 0); rod(goal, .045, .045, 2.7, w, 0, 1.5, 0).rotation.z = Math.PI / 2;
    const net = new THREE.LineBasicMaterial({ color:0xffffff, transparent:true, opacity:.55 }), pts = []; for (let i = 0; i <= 13; i++) pts.push(-1.3 + i * .2, 1.5, 0, -1.3 + i * .2, 0, -.7); for (let i = 0; i <= 7; i++) { const k = i / 7; pts.push(-1.3, 1.5 * (1 - k), -.7 * k, 1.3, 1.5 * (1 - k), -.7 * k); } goal.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)), net));
    const b = g.userData.ball = sub(g, 0, .17, 0), k = new THREE.Mesh(new THREE.IcosahedronGeometry(.17, 4), w); k.castShadow = true; b.add(k); const v = new THREE.IcosahedronGeometry(.158, 0).attributes.position, seen = new Set(); for (let i = 0; i < v.count; i++) { const n = new THREE.Vector3().fromBufferAttribute(v, i), key = n.toArray().map(q => q.toFixed(2)).join(); if (seen.has(key)) continue; seen.add(key); const c = new THREE.Mesh(new THREE.CircleGeometry(.055, 5), new THREE.MeshStandardMaterial({ color:0x1c1c1c, roughness:.6, side:THREE.DoubleSide })); c.position.copy(n).setLength(.1705); c.lookAt(n.multiplyScalar(3)); b.add(c); }
  },
  moneda(g) { const c = g.userData.c = sub(g, 0, .07, 0); const m = rod(c, .13, .13, .022, GOLD(), 0, 0, 0, 36); m.rotation.x = 1.2; const l = label(x => { x.fillStyle = '#8a5c0c'; x.font = '900 30px Georgia, serif'; x.textAlign = 'center'; x.fillText('CAESAR', 64, 42); x.font = '900 44px Georgia, serif'; x.fillText('♛', 64, 88); }, 128, 128, .2, .2); l.position.set(0, .013 * Math.cos(1.2) + .002, .013); l.rotation.x = 1.2 - Math.PI / 2; c.add(l); blob(g, textured('dirt'), 0, .0, -.06, .3, .07, .22); },
  movil(g) {
    const f = g.userData.f = sub(g, 0, .03, 0); rbox(f, .17, .025, .34, paint(0x1a1c20, .3, .4), 0, 0, 0, .012); const s = g.userData.s = label(x => { x.fillStyle = '#1d3d5c'; x.fillRect(0, 0, 128, 256); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '700 40px Nunito, sans-serif'; x.fillText('12:07', 64, 70); ['#e33b2e', '#2f7de0', '#f2c21c', '#3fae49'].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.arc(25 + i * 26, 140, 9, 0, 7); x.fill(); }); }, 128, 256, .155, .315); s.position.y = .0145; s.rotation.x = -Math.PI / 2; s.material.emissive = new THREE.Color(0xffffff); s.material.emissiveMap = s.material.map; s.material.emissiveIntensity = .7; f.add(s); g.rotation.y = .7;
  },
  latas(g, solid, o) {
    for (const s of [-1, 1]) rbox(g, .12, .72, .12, WOOD(), s * 1.1, .36, -3, .02); rbox(g, 2.6, .08, .3, WOOD(), 0, .76, -3, .02); solid(o.x, .4, o.z - 3, 1.3, .4, .15);
    const col = [0xc9302c, 0x2d6fb8, 0x2f8f46, 0xd9a21b, 0xc9302c, 0x2d6fb8]; g.userData.cans = col.map((c, i) => { const k = sub(g, -1 + i * .4, .8, -3); rod(k, .068, .068, .19, paint(c, .35, .3), 0, .1, 0, 22); for (const y of [.004, .197]) rod(k, .064, .068, .012, METAL(), 0, y, 0, 22); k.userData = { x:k.position.x, up:true, vy:0 }; return k; });
    for (let i = 0; i < 9; i++) { const r = new THREE.Mesh(rockGeo(i * 2.3 + 1, 2, .2), textured('stone', 0xcfc4ae, .95)); r.scale.setScalar(.07); r.position.set(Math.sin(i * 2.4) * .14 * (i % 3), .05 + (i > 5 ? .09 : 0), 2 + Math.cos(i * 2.4) * .14 * (i % 3)); r.castShadow = true; g.add(r); }
    g.userData.stone = new THREE.Mesh(rockGeo(5, 2, .2), textured('stone', 0xcfc4ae, .95)); g.userData.stone.scale.setScalar(.06); g.userData.stone.visible = false; g.add(g.userData.stone);
  },
  topos(g) {
    g.userData.t = [[-1.1, -.7], [0, -1.1], [1.1, -.7], [-1.1, .7], [0, .3], [1.1, .7]].map(([x, z]) => { const h = blob(g, textured('dirt'), x, 0, z, .38, .13, .38), m = sub(g, x, -.4, z), f = FUR(0x4a3b34); h.castShadow = false; blob(m, f, 0, .12, 0, .15, .24, .15); blob(m, paint(0xe59a94, .6), 0, .2, .155, .04, .03, .04); for (const s of [-1, 1]) { blob(m, BLACK(), s * .06, .27, .115, .014, .014, .014); const p = blob(m, paint(0xe3b09a, .7), s * .13, .1, .12, .05, .025, .06); p.rotation.y = s * .4; } m.userData.up = 0; return m; });
  },
  panal(g, solid, o) {
    rod(g, .07, .09, 1.5, textured('bark'), 0, .75, 0, 12); rod(g, .035, .05, .7, textured('bark'), .3, 1.48, 0, 10).rotation.z = Math.PI / 2; solid(o.x, .75, o.z, .1, .75, .1);
    const h = g.userData.h = sub(g, .45, 1.45, 0); lathe(h, [[0, 0], [.1, -.02], [.17, -.1], [.2, -.22], [.17, -.34], [.1, -.43], [0, -.46]], textured('grain', 0xe2a63a), 0, 0, 0, 26); for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry([.145, .195, .19, .145][i], .018, 8, 26), textured('grain', 0xc98a24)); r.rotation.x = Math.PI / 2; r.position.y = -.08 - i * .095; h.add(r); } rod(h, .035, .035, .03, BLACK(), 0, -.3, .175, 14).rotation.x = Math.PI / 2;
    const n = 46, bees = g.userData.bees = new THREE.InstancedMesh(new THREE.SphereGeometry(.018, 8, 6).scale(1, 1, 1.6), paint(0xe7a91a, .5), n); bees.frustumCulled = false; g.add(bees);
    const j = g.userData.jar = sub(g, .45, 0, .4); lathe(j, [[0, 0], [.1, 0], [.115, .03], [.115, .17], [.085, .2], [.085, .22]], paint(0xe08a12, .15), 0, 0, 0, 24); rod(j, .095, .095, .04, paint(0xc9302c, .5), 0, .235, 0, 24); j.visible = false;
  },
  anfora(g, solid, o) {
    // cuatro trozos repartidos por la finca
    const at = [[0, 0], [-9.9, 9.5], [9.9, -11], [3.3, -24]]; g.userData.bits = at.map(([x, dz], i) => { const b = sub(g, i ? x - o.x : 0, .05, i ? dz : 0), s = new THREE.Mesh(new THREE.SphereGeometry(.42, 24, 10, i * 1.3, 3.6 + i * .4, 0, .85), new THREE.MeshStandardMaterial({ ...CLAY(), map:CLAY().map, color:0xb8683a, roughness:.9, side:THREE.DoubleSide })); s.rotation.set(.12, i, .1); s.position.y = -.27; s.castShadow = true; b.add(s); return b; });
  },
  gallinas(g, solid, o) {
    const pen = [[-1.2, -1.2, 1.2, -1.2], [-1.2, 1.2, -1.2, -1.2], [1.2, -1.2, 1.2, 1.2]]; for (const [ax, az, bx, bz] of pen) { const l = Math.hypot(bx - ax, bz - az), a = Math.atan2(bz - az, bx - ax); for (const y of [.18, .42]) { const r = rbox(g, l, .06, .04, WOOD(), (ax + bx) / 2, y, (az + bz) / 2, .01); r.rotation.y = -a; } solid(o.x + (ax + bx) / 2, .3, o.z + (az + bz) / 2, Math.abs(bx - ax) / 2 + .04, .3, Math.abs(bz - az) / 2 + .04); } for (const [x, z] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) rbox(g, .09, .6, .09, WOOD(), x, .3, z, .02);
    blob(g, textured('grain', 0xffe08a), 0, .03, -.5, .6, .07, .5);
    g.userData.h = [0xf1ece0, 0xb5622c, 0x3a2d28, 0xd9a35a].map((c, i) => { const h = sub(g, [-6, 5, 7, -4][i], 0, [7, 9, -6, -9][i]), m = FUR(c), b = sub(h); blob(b, m, 0, .25, 0, .12, .125, .17); const t = blob(b, m, 0, .36, -.16, .035, .11, .07); t.rotation.x = -.5; const k = sub(b, 0, .38, .13); blob(k, m, 0, .05, 0, .055, .085, .055); blob(k, paint(0xd3261f, .6), 0, .145, .005, .014, .035, .04); blob(k, paint(0xd3261f, .6), 0, .015, .06, .015, .03, .012); const p = rod(k, .001, .02, .05, paint(0xeaa021, .5), 0, .06, .07, 10); p.rotation.x = Math.PI / 2; for (const s of [-1, 1]) { blob(k, BLACK(), s * .046, .075, .025, .009, .009, .009); const w = blob(b, m, s * .115, .26, -.02, .03, .08, .12); w.rotation.z = s * .15; } h.userData = { b, k, l:legs(h, paint(0xeaa021, .5), [[-.05, .01], [.05, .01]], .012, .14), t:i, home:[-.7 + i * .45, -.5 + (i % 2) * .6] }; return h; });
  },
  grillo(g) { const m = paint(0x2c211a, .35), b = g.userData.b = sub(g, 0, .05, 0); blob(b, m, 0, .03, 0, .045, .04, .1); blob(b, m, 0, .045, .1, .045, .042, .04); blob(b, paint(0x6d4a22, .4), 0, .06, -.02, .04, .018, .09); for (const s of [-1, 1]) { blob(b, BLACK(), s * .025, .06, .13, .008, .01, .008); const l = tube([[s * .04, .03, -.03], [s * .09, .13, -.07], [s * .1, -.04, -.13]], [.014, .009, .005], 7, 0, 0, 8), k = new THREE.Mesh(l, m); k.castShadow = true; b.add(k); b.add(new THREE.Mesh(tube([[s * .015, .07, .13], [s * .05, .15, .2], [s * .07, .16, .3]], [.003, .002, .001], 5, 0, 0, 8), m)); } g.scale.setScalar(1.7); },
  pozo(g, solid, o) {
    const st = textured('stone', 0xd8cfba, .95); for (let c = 0; c < 4; c++) for (let i = 0; i < 12; i++) { const a = (i + (c % 2) * .5) / 12 * 6.283, r = rbox(g, .42, .2, .26, st, Math.sin(a) * .72, .1 + c * .2, Math.cos(a) * .72, .05); r.rotation.y = a; } rod(g, .62, .62, .02, paint(0x0e2a35, .08, .3), 0, .45, 0, 30); solid(o.x, .4, o.z, .78, .4, .78);
    for (const s of [-1, 1]) rbox(g, .11, 1.5, .11, WOOD(), s * .82, 1.3, 0, .02); const r = rod(g, .05, .05, 1.7, WOOD(), 0, 1.75, 0); r.rotation.z = Math.PI / 2; for (const s of [-1, 1]) { const t = rbox(g, 2.1, .06, .85, textured('plaster', 0xb5532f, .9), 0, 2.2, s * .34, .02); t.rotation.x = s * .62; } rod(g, .008, .008, .7, textured('grain', 0xe8d9b0), .1, 1.4, 0, 6); lathe(g, [[0, 0], [.1, 0], [.13, .2], [.12, .2], [.09, .02]], WOOD(), .1, .85, 0, 18);
    g.userData.coin = rod(g, .06, .06, .012, GOLD(), 0, 0, 0, 20); g.userData.coin.visible = false;
  },
  jabali(g) {
    const m = FUR(0x4b3a2e), b = g.userData.b = sub(g); blob(b, m, 0, .48, -.08, .24, .28, .46); blob(b, m, 0, .55, .2, .22, .27, .26); for (let i = 0; i < 9; i++) blob(b, paint(0x2a1f18, .95), 0, .79 - Math.abs(i - 5) * .015, .34 - i * .09, .03, .07, .06); const h = g.userData.h = sub(b, 0, .48, .46); blob(h, m, 0, 0, 0, .15, .16, .18); blob(h, m, 0, -.05, .2, .085, .08, .16); blob(h, paint(0x9a6a5c, .6), 0, -.045, .355, .055, .05, .025);
    for (const s of [-1, 1]) { blob(h, BLACK(), s * .02, -.045, .378, .011, .015, .008); blob(h, BLACK(), s * .1, .05, .13, .016, .018, .016); const e = blob(h, m, s * .12, .16, -.05, .05, .09, .025); e.rotation.z = -s * .4; h.add(new THREE.Mesh(tube([[s * .065, -.1, .24], [s * .12, -.08, .3], [s * .115, .02, .33]], [.017, .013, .004], 8, 0, 0, 8), paint(0xf3ead2, .35))); }
    g.userData.l = legs(b, paint(0x2a1f18, .9), [[-.13, .22], [.13, .22], [-.13, -.32], [.13, -.32]], .045, .32); const st = g.userData.st = sub(g, 0, 1.1, .4); for (let i = 0; i < 4; i++) blob(st, GOLD(), Math.sin(i * 1.571) * .28, 0, Math.cos(i * 1.571) * .28, .04, .04, .04); st.visible = false;
  },
  ovni(g) {
    const u = g.userData.u = sub(g, 0, 5, 0); lathe(u, [[0, -.18], [.5, -.16], [1.15, -.02], [1.2, .03], [1.1, .08], [.55, .2], [0, .22]], paint(0xaab4bd, .22, .75), 0, 0, 0, 48); const dome = new THREE.Mesh(new THREE.SphereGeometry(.52, 28, 14, 0, 6.283, 0, 1.57), new THREE.MeshStandardMaterial({ color:0x8fe8ff, transparent:true, opacity:.38, roughness:.08 })); dome.position.y = .18; u.add(dome);
    g.userData.lights = Array.from({ length:12 }, (_, i) => { const l = new THREE.Mesh(new THREE.SphereGeometry(.055, 10, 8), new THREE.MeshBasicMaterial({ color:0xffd34a, toneMapped:false })); l.position.set(Math.sin(i * .5236) * 1.08, -.05, Math.cos(i * .5236) * 1.08); u.add(l); return l; });
    const beam = g.userData.beam = new THREE.Mesh(new THREE.CylinderGeometry(.42, 1.25, 1, 30, 1, true), new THREE.MeshBasicMaterial({ color:0xa8ffd0, transparent:true, opacity:.2, side:THREE.DoubleSide, depthWrite:false, blending:THREE.AdditiveBlending })); beam.position.y = 0; g.add(beam);
    const a = g.userData.a = sub(g, 0, 0, 0), m = paint(0x7cc36a, .45); lathe(a, [[0, .12], [.1, .13], [.13, .28], [.09, .46], [.04, .52], [0, .52]], paint(0x9aa7c9, .4, .3), 0, 0, 0, 20); blob(a, m, 0, .7, 0, .2, .22, .18); for (const s of [-1, 1]) { const e = blob(a, paint(0x0b0b12, .08), s * .085, .7, .145, .06, .085, .035); e.rotation.z = -s * .5; blob(a, m, s * .16, .3, .05, .03, .13, .03).rotation.z = s * .5; blob(a, m, s * .055, .07, .02, .045, .07, .06); }
  },
  cencerros(g, solid, o) {
    for (const s of [-1, 1]) rbox(g, .12, 1.75, .12, WOOD(), s * 1.35, .87, 0, .02); rbox(g, 2.9, .11, .11, WOOD(), 0, 1.7, 0, .02); solid(o.x - 1.35, .8, o.z, .08, .8, .08); solid(o.x + 1.35, .8, o.z, .08, .8, .08);
    g.userData.c = [0xc0522d, 0xd9a21b, 0x3f8f4a, 0x2d6fb8].map((c, i) => { const k = sub(g, -.93 + i * .62, 1.62, 0); rod(k, .008, .008, .2, textured('bark'), 0, -.1, 0, 6); const s = 1.2 - i * .13, b = lathe(k, [[0, 0], [.07, -.005], [.09, -.04], [.105, -.2], [.12, -.26], [.11, -.26], [.09, -.18]], new THREE.MeshStandardMaterial({ color:c, roughness:.35, metalness:.55, emissive:c, emissiveIntensity:0 }), 0, -.2, 0, 26); b.scale.setScalar(s); ball(k, .025, METAL(), 0, -.2 - .27 * s, 0); k.userData = { m:b.material, s:0 }; return k; });
  },
  carrera(g, solid, o) {
    for (const s of [-1, 1]) rod(g, .04, .04, 2, WOOD(), s * 1.1, 1, 0); const l = label(x => { x.fillStyle = '#f6e7bf'; x.fillRect(0, 0, 512, 96); for (let i = 0; i < 32; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) { x.fillStyle = '#1c1512'; x.fillRect(i * 16, j ? 80 : 0, 16, 16); } x.fillStyle = '#a5251d'; x.font = '900 52px Nunito, sans-serif'; x.textAlign = 'center'; x.fillText('SALIDA', 256, 66); }, 512, 96, 2.2, .42); l.position.y = 1.82; l.material.side = THREE.DoubleSide; g.add(l);
    // vuelta por las calles: arriba por una, abajo por la otra
    g.userData.f = [[0, -9], [-6.6, -14], [-6.6, -24], [0, -30], [6.6, -24], [6.6, -14], [0, -5], [0, 0]].map(([x, z], i) => { const f = sub(g, x, 0, z); rod(f, .025, .03, 1.7, paint(0xf4f1ea, .5), 0, .85, 0, 10); const c = rbox(f, .5, .32, .02, new THREE.MeshStandardMaterial({ color:i === 7 ? 0xf5b82e : 0xd3261f, roughness:.7 }), .26, 1.5, 0, .005); const r = new THREE.Mesh(new THREE.TorusGeometry(1.1, .05, 8, 40), new THREE.MeshBasicMaterial({ color:0xffd34a, toneMapped:false })); r.rotation.x = Math.PI / 2; r.position.y = .08; f.add(r); f.userData = { r, c }; f.visible = false; return f; });
  },
  trilero(g, solid, o) {
    lathe(g, [[0, 0], [.27, 0], [.34, .2], [.36, .4], [.34, .6], [.27, .8], [0, .8]], WOOD(), 0, 0, 0, 30); for (const y of [.12, .68]) { const r = new THREE.Mesh(new THREE.TorusGeometry(y < .3 ? .315 : .325, .018, 8, 34), METAL()); r.rotation.x = Math.PI / 2; r.position.y = y; g.add(r); } rod(g, .62, .62, .04, WOOD(), 0, .82, 0, 36); solid(o.x, .42, o.z, .4, .42, .4);
    g.userData.o = blob(g, paint(0x3a1c30, .2), 0, .88, 0, .035, .045, .035); g.userData.c = [-.32, 0, .32].map((x, i) => { const c = sub(g, x, .84, 0); lathe(c, [[.105, 0], [.115, 0], [.085, .2], [.07, .215], [0, .215]], paint(0xb03a2a, .4), 0, 0, 0, 28); const r = new THREE.Mesh(new THREE.TorusGeometry(.109, .009, 8, 30), GOLD()); r.rotation.x = Math.PI / 2; r.position.y = .012; c.add(r); c.userData = { slot:i, x, lift:0 }; return c; });
  },
  abuela(g) {
    const gh = c => { const m = new THREE.MeshStandardMaterial({ color:c, roughness:.8, transparent:true, opacity:.62, emissive:0x6fa8d8, emissiveIntensity:.35 }); return m; }, dress = gh(0x3b4664), skin = gh(0xd9d4d0), hair = gh(0xe8eef5); const b = g.userData.b = sub(g, 0, .1, 0);
    lathe(b, [[.36, 0], [.3, .25], [.21, .62], [.2, .78], [.22, .98], [.12, 1.12], [0, 1.14]], dress, 0, 0, 0, 30); blob(b, skin, 0, 1.28, .02, .115, .14, .12); blob(b, hair, 0, 1.34, -.035, .13, .12, .125); blob(b, hair, 0, 1.42, -.12, .06, .06, .06); for (const s of [-1, 1]) { blob(b, BLACK(), s * .042, 1.3, .13, .012, .014, .008); const a = blob(b, dress, s * .22, .86, .08, .06, .2, .07); a.rotation.set(-.6, 0, s * .2); blob(b, skin, s * .12, .74, .22, .04, .035, .045); const r = new THREE.Mesh(new THREE.TorusGeometry(.034, .004, 6, 18), GOLD()); r.position.set(s * .042, 1.3, .138); b.add(r); } blob(b, gh(0xb8475a), 0, .72, .27, .07, .07, .07);
  },
  espada(g, solid, o) {
    const r = new THREE.Mesh(rockGeo(17, 4, .16), textured('stone', 0xd8cfba, .95)); r.scale.set(.75, .45, .65); r.position.y = .22; r.castShadow = r.receiveShadow = true; g.add(r); solid(o.x, .3, o.z, .55, .3, .5);
    const v = g.userData.v = sub(g, 0, .5, 0); const m = new THREE.Mesh(tube([[0, -.2, 0], [.02, .6, .01], [-.01, 1.3, 0], [.02, 1.75, 0]], [.03, .027, .022, .013], 12, .08, 3, 20), new THREE.MeshStandardMaterial({ color:0xffc52e, metalness:.85, roughness:.2, emissive:0x8a5200, emissiveIntensity:.55 })); m.castShadow = true; v.add(m); v.rotation.z = .1;
  },
};

// se monta con el mundo, antes de las físicas, para que lo sólido lo sea de verdad
export function buildSecrets(scene, solid) {
  const out = {}; for (const [k, o] of Object.entries(SECRETS)) { const g = new THREE.Group(); g.position.set(o.x, 0, o.z); make[k](g, solid, o); g.visible = false; scene.add(g); out[k] = g; }
  // los cuatro números del móvil, pintados en pequeño por la finca 6: poste, muro, tronco y remolque
  out.nums = []; return out;
}

export function createSecrets({ scene, G, S, P, camera, W, trunks, toast, beep, found, save, slow, playing, release, lock, bag }) {
  // marcador de los minijuegos, arriba y pequeño para no tapar
  const bar = document.createElement('div'); bar.id = 'reto'; document.body.appendChild(bar); let barT = 0; const score = t => { barT = .3; if (bar.textContent !== t) bar.textContent = t; bar.classList.add('on'); };
  const V = THREE.Vector3, rnd = (a, b) => a + Math.random() * (b - a), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), seen = {}, st = {};
  const has = k => !!S().eggs[k], carry = k => !has(k) && !!S().eggs['b' + k], ud = k => G[k].userData, me = () => P.pos;
  const dir = new V(), to = new V();
  // ¿se está apuntando a este sitio? distancia de la mira al punto
  const aimed = (x, y, z, r, max = 4) => { camera.getWorldDirection(dir); to.set(x, y, z).sub(camera.position); const a = to.dot(dir); return a > 0 && a < max && to.lengthSq() - a * a < r * r; };
  const win = (k, text) => found(k, SECRETS[k].euros, text), far = (x, z) => Math.hypot(me().x - x, me().z - z), tone = (f, d = .12, t = 'triangle', v = .08) => beep(f, d, t, v);
  const take = (k, text) => { S().eggs['b' + k] = 1; G[k].visible = false; toast(text, 4); tone(880, .15); setTimeout(() => tone(1175, .2), 110); save(); };
  // un bicho que corre: no sale de su finca ni atraviesa olivos
  function run(o, p, vx, vz, dt, r = .6) {
    const q = PARCELS[p]; o.x += vx * dt; o.z += vz * dt;
    for (const t of trunks) { const dx = o.x - t.x, dz = o.z - t.z, d = Math.hypot(dx, dz); if (d < r + .48 && d > .001) { o.x = t.x + dx / d * (r + .48); o.z = t.z + dz / d * (r + .48); } }
    o.x = Math.max(-16.2, Math.min(16.2, o.x)); o.z = Math.max(q.z1 + 1.4, Math.min(q.z0 - q.head - .6, o.z));
  }
  // hacia dónde huir: lejos de ti y del borde
  function flee(o, p, wob = 0) {
    const q = PARCELS[p]; let ax = o.x - me().x, az = o.z - me().z; const l = Math.hypot(ax, az) || 1; ax /= l; az /= l;
    const edge = (v, lo, hi) => (v - lo < 3.5 ? (3.5 - (v - lo)) / 2 : 0) - (hi - v < 3.5 ? (3.5 - (hi - v)) / 2 : 0); ax += edge(o.x, -16.2, 16.2); az += edge(o.z, q.z1 + 1.4, q.z0 - q.head - .6);
    const a = Math.atan2(ax, az) + wob; return a;
  }
  const local = (k, o) => { G[k].position.set(o.x, 0, o.z); G[k].rotation.y = o.yaw; };
  const turnTo = (o, a, dt, w = 7) => { o.yaw += wrap(a - o.yaw) * Math.min(1, dt * w); };
  const gait = (l, t, amp) => l.forEach((q, i) => { q.rotation.x = Math.sin(t + (i % 2 ? Math.PI : 0) + (i > 1 ? 1.2 : 0)) * amp; });
  const spot = k => ({ x:SECRETS[k].x, z:SECRETS[k].z, yaw:0, t:0 });

  // ---- cada secreto: qué se puede hacer (ctx), qué pasa si golpeas (hit) y cómo vive (tick) ----
  const play = {
    liebre:{ tick(dt) {
      const o = st.liebre ??= { ...spot('liebre'), tired:0, run:0 }, d = far(o.x, o.z), s = slow(o.z), u = ud('liebre');
      if (d < 8) o.run = 1.6; o.run -= dt; const on = o.run > 0; o.tired = Math.max(0, Math.min(1, o.tired + (on ? dt / 13 : -dt / 9)));
      const v = on ? (5.6 - 2.9 * o.tired) * s : 0; o.t += dt * (on ? 15 : 2); if (on) turnTo(o, flee(o, 1, Math.sin(o.t * .11) * .7), dt); run(o, 1, Math.sin(o.yaw) * v, Math.cos(o.yaw) * v, dt);
      local('liebre', o); u.b.position.y = on ? Math.abs(Math.sin(o.t * .5)) * .16 : 0; u.b.rotation.x = on ? Math.cos(o.t) * .16 : 0; u.h.rotation.y = on ? 0 : Math.sin(o.t * .7) * .5; gait(u.l, o.t, on ? .9 : 0);
      if (on && o.tired > .75 && !o.said) { o.said = true; toast('Se está cansando: ¡a por ella!', 2); }
      if (d < 1.15) take('liebre', '¡La tienes! Llévasela a la mesa de la cooperativa');
    } },
    bicha:{ hit() {
      const o = st.bicha; if (!o || o.gone || !aimed(o.x, .1, o.z, .75, 4.2)) return false; o.hits = (o.hits || 0) + 1; o.back = .5; tone(180, .12, 'sawtooth');
      if (o.hits >= 4) { o.gone = 2.2; toast('¡Fuera de aquí!', 1.5); } else toast(['¡Toma!', 'Se revuelve…', '¡Una más!'][o.hits - 1], 1); return true;
    }, tick(dt) {
      const o = st.bicha ??= { ...spot('bicha'), trail:[] }, d = far(o.x, o.z), u = ud('bicha'), s = slow(o.z); o.t += dt; o.back = Math.max(0, (o.back || 0) - dt); o.bite = Math.max(0, (o.bite || 0) - dt);
      let v = .5, a = Math.sin(o.t * .5) * 3; const A = Math.atan2(me().x - o.x, me().z - o.z); if (o.gone) { o.gone -= dt; v = 6; a = A + Math.PI; } else if (o.back) { v = 4; a = A + Math.PI; } else if (d < 7) { v = o.bite ? 0 : 2.3; a = A; }
      turnTo(o, a, dt, 5); const w = Math.sin(o.t * 9) * .45 * Math.min(1, v); run(o, 2, Math.sin(o.yaw + w) * v * s, Math.cos(o.yaw + w) * v * s, dt, .3);
      const T = o.trail; if (!T.length) for (let i = 0; i < 90; i++) T.push([o.x, o.z - i * .02]); if (Math.hypot(T[0][0] - o.x, T[0][1] - o.z) > .02) T.unshift([o.x, o.z]); T.length = Math.min(T.length, 160);
      G.bicha.position.set(0, 0, 0); G.bicha.rotation.y = 0; let j = 0, acc = 0; u.seg.forEach((m, i) => { const want = i * .062; while (acc < want && j < T.length - 1) { acc += Math.hypot(T[j][0] - T[j + 1][0], T[j][1] - T[j + 1][1]); j++; } const q = T[j], r = T[Math.max(0, j - 2)]; m.position.x = q[0]; m.position.z = q[1]; m.rotation.y = Math.atan2(r[0] - q[0], r[1] - q[1]); });
      const up = d < 7 && !o.gone ? .2 : 0; u.h.position.set(o.x, .09 + up, o.z); u.h.rotation.y = o.yaw; u.seg[0].position.y = .05 + up * .7; u.seg[1].position.y = .05 + up * .45; u.seg[2].position.y = .05 + up * .2; u.t.visible = Math.sin(o.t * 6) > .3;
      if (!o.gone && !o.back && !o.bite && d < .85) { o.bite = 2.2; toast('¡Te ha mordido! Dale con la vara', 1.6); tone(120, .3, 'sawtooth'); shove(me().x - o.x, me().z - o.z, 1.2); }
      if (o.gone && o.gone < .3) win('bicha', 'Has echado a la bicha.');
    } },
    gol:{ hit() { const o = st.gol; if (!o) return false; const b = o.b; if (!aimed(G.gol.position.x + b.x, .17, G.gol.position.z + b.z, .45, 3)) return false; camera.getWorldDirection(dir); const l = Math.hypot(dir.x, dir.z) || 1; b.vx = dir.x / l * 8; b.vz = dir.z / l * 8; b.vy = 1.6; tone(140, .1); return true; }, tick(dt) {
      const o = st.gol ??= { b:{ x:0, y:.17, z:0, vx:0, vy:0, vz:0 }, n:0 }, b = o.b, g = G.gol.position, u = ud('gol'), wx = g.x + b.x, wz = g.z + b.z, d = far(wx, wz);
      if (d < .55 && !P.driving) { const k = 5.2 + (P.speed || 0) * .35, l = d || 1; b.vx = (wx - me().x) / l * k; b.vz = (wz - me().z) / l * k; b.vy = Math.max(b.vy, 1.1); if (!o.kick) tone(150, .08); o.kick = .3; } o.kick = Math.max(0, (o.kick || 0) - dt);
      const z0 = b.z, q = { x:wx, z:wz }; run(q, 3, b.vx, b.vz, dt, .17); const nx = q.x - g.x, nz = q.z - g.z; if (Math.abs(nx - b.x - b.vx * dt) > .002) b.vx *= -.55; if (Math.abs(nz - b.z - b.vz * dt) > .002) b.vz *= -.55; b.x = nx; b.z = nz;
      b.vy -= 9.8 * dt; b.y += b.vy * dt; if (b.y < .17) { b.y = .17; b.vy = b.vy < -1 ? -b.vy * .5 : 0; } const f = Math.max(0, 1 - dt * 1.1); b.vx *= f; b.vz *= f;
      u.ball.position.set(b.x, b.y, b.z); u.ball.rotateOnWorldAxis(new V(b.vz, 0, -b.vx).normalize().lengthSq() ? new V(b.vz, 0, -b.vx).normalize() : new V(1, 0, 0), Math.hypot(b.vx, b.vz) * dt / .17);
      if (z0 > -4.4 && b.z <= -4.4 && Math.abs(b.x) < 1.2 && b.y < 1.4) { o.n++; b.vx *= .1; b.vz *= .1; if (o.n >= 3) return win('gol', '¡Triplete! El balón es tuyo.'); toast(`¡GOOOL! ${o.n} de 3`, 1.8);[523, 659, 784].forEach((q, i) => setTimeout(() => tone(q, .15), i * 90)); o.reset = 1; }
      if (o.reset > 0 && (o.reset -= dt) <= 0) o.b = { x:rnd(-1.5, 1.5), y:.8, z:rnd(.2, 1.5), vx:0, vy:0, vz:0 };
    } },
    moneda:{ ctx() { const o = SECRETS.moneda; if (far(o.x, o.z) < 2.2) return { text:'E: desenterrar', run:() => { st.moneda = (st.moneda || 0) + 1; tone(120 + st.moneda * 30, .12, 'sawtooth'); if (st.moneda >= 3) take('moneda', '¡Una moneda romana de oro! En la cooperativa te la compran'); else toast(['Está dura la tierra…', 'Ya asoma…'][st.moneda - 1], 1); } }; }, tick(dt) { const c = ud('moneda').c; c.position.y += (.03 + (st.moneda || 0) * .04 - c.position.y) * Math.min(1, dt * 8); } },
    movil:{ ctx() { const o = SECRETS.movil; if (far(o.x, o.z) < 2.2) return { text:'E: mirar el móvil', run:phone }; }, tick(dt) { const o = st.movil ??= { t:0 }; o.t += dt; const r = o.t % 4 < 1.2; ud('movil').f.position.x = r ? Math.sin(o.t * 70) * .008 : 0; if (r && !o.r && far(SECRETS.movil.x, SECRETS.movil.z) < 14) { tone(1320, .1, 'sine', .05); setTimeout(() => tone(1568, .12, 'sine', .05), 130); } o.r = r; } },
    latas:{ ctx() { const o = SECRETS.latas, s = st.latas; if ((!s || !s.on) && far(o.x, o.z + 2) < 1.9) return { text:'E: coger piedras y tirar a las latas', run:() => { st.latas = { on:22, n:8, down:0 }; for (const c of ud('latas').cans) { c.userData.up = true; c.position.set(c.userData.x, .8, -3); c.rotation.set(0, 0, 0); } toast('Apunta y dispara: 6 latas, 8 piedras', 2); s?.on; } }; },
      hit() { const s = st.latas; if (!s?.on) return false; if (s.fly || s.n < 1) return true; if (far(SECRETS.latas.x, SECRETS.latas.z - 3) < 3.4) { toast('Más lejos, tramposo', 1); return true; } camera.getWorldDirection(dir); s.n--; s.fly = { p:camera.position.clone().sub(G.latas.position), v:dir.clone().multiplyScalar(17).add(new V(0, 1.1, 0)), t:0 }; tone(420, .06); return true; },
      tick(dt) { const s = st.latas, u = ud('latas'); for (const c of u.cans) if (!c.userData.up && c.position.y > .07) { const q = c.userData; q.vy -= 9.8 * dt; c.position.y = Math.max(.07, c.position.y + q.vy * dt); c.position.z -= dt * 2.4; c.position.x += q.vx * dt; c.rotation.x -= dt * 9; } if (!s?.on) { u.stone.visible = false; return; }
        s.on -= dt; if (s.fly) { const f = s.fly; for (let i = 0; i < 5 && s.fly; i++) { const h = dt / 5; f.v.y -= 9.8 * h; f.p.addScaledVector(f.v, h); f.t += h; const c = u.cans.find(c => c.userData.up && Math.abs(c.position.x - f.p.x) < .14 && Math.abs(c.position.y + .1 - f.p.y) < .17 && Math.abs(c.position.z - f.p.z) < .16); if (c) { c.userData.up = false; c.userData.vy = 1.8; c.userData.vx = f.v.x * .1 + rnd(-.5, .5); s.down++; s.fly = null; tone(1900, .09, 'square', .05); tone(900, .16); } else if (f.p.y < 0 || f.t > 1.4) s.fly = null; } if (s.fly) u.stone.position.copy(f.p); } u.stone.visible = !!s.fly;
        if (s.down >= 6) { s.on = 0; return win('latas', '¡Ni una en pie! Menuda puntería.'); } if (s.on <= 0 || !s.n && !s.fly) { s.on = 0; toast(`${s.down} de 6. Coge más piedras y prueba otra vez`, 2.4); tone(160, .3, 'sawtooth'); return; } score(`Latas ${s.down}/6 · piedras ${s.n} · ${Math.ceil(s.on)} s`); } },
    topos:{ ctx() { const o = SECRETS.topos; if (!st.topos?.on && far(o.x, o.z) < 2.6) return { text:'E: empezar a dar a los topos', run:() => { st.topos = { on:25, n:0, w:0 }; toast('¡Dales con lo que lleves! 10 topos', 1.6); } }; },
      hit() { const s = st.topos; if (!s?.on) return false; const g = G.topos.position, m = ud('topos').t.filter(m => m.userData.up > .35).find(m => aimed(g.x + m.position.x, .2, g.z + m.position.z, .36, 4)); if (m) { m.userData.hit = true; m.userData.life = 0; s.n++; tone(700 + s.n * 60, .08, 'square', .06); if (s.n >= 10) { s.on = 0; win('topos', '¡Los topos se mudan!'); } } else tone(110, .05); return true; },
      tick(dt) { const s = st.topos, T = ud('topos').t; for (const m of T) { const u = m.userData; u.life = Math.max(0, (u.life || 0) - dt); u.up += ((u.life ? 1 : 0) - u.up) * Math.min(1, dt * (u.hit ? 22 : 13)); m.position.y = -.4 + u.up * .4; m.rotation.y = Math.atan2(me().x - G.topos.position.x - m.position.x, me().z - G.topos.position.z - m.position.z); if (!u.life && u.up < .05) u.hit = false; }
        if (!s?.on) { if (Math.random() < dt * .5) T[Math.floor(rnd(0, 6))].userData.life = .7; return; } s.on -= dt; if ((s.w -= dt) <= 0) { s.w = rnd(.45, .8); const f = T.filter(m => !m.userData.life && m.userData.up < .1); if (f.length) f[Math.floor(rnd(0, f.length))].userData.life = rnd(.9, 1.25); } if (s.on <= 0) { s.on = 0; toast(`${s.n} de 10. Se están riendo de ti`, 2.2); return; } if (s.n < 10) score(`Topos ${s.n}/10 · ${Math.ceil(s.on)} s`); } },
    panal:{ hit() { const o = SECRETS.panal, s = st.panal ??= {}; if (s.ang || s.jar || !aimed(o.x + .45, 1.2, o.z, .4, 4.2)) return false; s.ang = 11; s.x = o.x; s.z = o.z; s.y = 1.2; toast('¡Las has cabreado! ¡CORRE!', 2); tone(90, .5, 'sawtooth'); return true; }, ctx() { const o = SECRETS.panal; if (st.panal?.jar && far(o.x + .45, o.z + .4) < 2.2) return { text:'E: coger la miel', run:() => win('panal', 'Miel de la buena.') }; },
      tick(dt) { const o = SECRETS.panal, s = st.panal ??= {}, u = ud('panal'); s.t = (s.t || 0) + dt; s.x ??= o.x + .45; s.z ??= o.z; s.y ??= 1.2; const home = [o.x + .45, 1.2, o.z]; if (s.ang) { s.ang = Math.max(0, s.ang - dt); const dx = me().x - s.x, dz = me().z - s.z, d = Math.hypot(dx, dz) || 1, v = 4.7 * slow(s.z); s.x += dx / d * v * dt; s.z += dz / d * v * dt; s.y += (1.3 - s.y) * dt * 3; if ((s.b = (s.b || 0) - dt) < 0) { s.b = .16; tone(rnd(170, 210), .16, 'sawtooth', .02); } score(`¡Corre! ${Math.ceil(s.ang)} s`); if (d < .8 && s.ang < 10) { s.ang = 0; toast('¡Ay, ay, ay! Te han pillado. Si le das otra vez al panal…', 3); tone(140, .4, 'sawtooth'); } else if (!s.ang) { s.jar = true; toast('Se han cansado. ¡Vuelve a por la miel!', 3); } } else { s.x += (home[0] - s.x) * dt * 2; s.y += (home[1] - s.y) * dt * 2; s.z += (home[2] - s.z) * dt * 2; }
        u.jar.visible = !!s.jar; const m = new THREE.Matrix4(), g = G.panal.position; for (let i = 0; i < 46; i++) { const a = s.t * (2.2 + i % 5 * .6) + i * 1.7, r = .28 + (i % 7) * .05; m.makeRotationY(a); m.setPosition(s.x - g.x + Math.cos(a) * r, s.y + Math.sin(a * 1.7 + i) * .28, s.z - g.z + Math.sin(a) * r); u.bees.setMatrixAt(i, m); } u.bees.count = s.jar ? 0 : 46; u.bees.instanceMatrix.needsUpdate = true; } },
    anfora:{ ctx() { const g = G.anfora.position, i = ud('anfora').bits.findIndex(b => b.visible && far(g.x + b.position.x, g.z + b.position.z) < 1.9); if (i >= 0) return { text:'E: coger el trozo', run:() => { S().eggs['tiesto' + i] = 1; ud('anfora').bits[i].visible = false; const n = bits(); if (n === 4) take('anfora', '¡Ánfora completa! Déjala en el remolque: vienen a por ella'); else { toast(`Trozo de ánfora: ${n} de 4`, 2); tone(500 + n * 120, .15); save(); } } }; }, tick() { ud('anfora').bits.forEach((b, i) => { b.visible = !S().eggs['tiesto' + i]; }); } },
    gallinas:{ tick(dt) { const g = G.gallinas.position, H = ud('gallinas').h, s = st.gallinas ??= { n:0 }; for (const h of H) { const u = h.userData; u.t += dt; const o = { x:g.x + h.position.x, z:g.z + h.position.z, yaw:h.rotation.y }, d = far(o.x, o.z); let v = 0; if (u.in) { h.position.x += (u.home[0] - h.position.x) * dt * 4; h.position.z += (u.home[1] - h.position.z) * dt * 4; h.position.y = Math.max(0, h.position.y - dt * 1.4); } else { const sc = d < 5.5; v = (sc ? 3.9 : Math.sin(u.t * .8 + u.home[0] * 9) > .3 ? .5 : 0) * slow(o.z); turnTo(o, sc ? flee(o, 10, Math.sin(u.t * 5) * .8) : o.yaw + Math.sin(u.t) * .5, dt, sc ? 8 : 1); run(o, 10, Math.sin(o.yaw) * v, Math.cos(o.yaw) * v, dt, .3); h.position.x = o.x - g.x; h.position.z = o.z - g.z; h.rotation.y = o.yaw; h.position.y = sc ? Math.abs(Math.sin(u.t * 12)) * .06 : 0;
          if (d < 1.05) { u.in = true; h.position.y = 1; s.n++; tone(900, .06, 'square', .05); setTimeout(() => tone(650, .1, 'square', .05), 80); if (s.n === 4) win('gallinas', 'Todas al corral.'); else toast(`¡Cooo! ${s.n} de 4 al corral`, 1.6); } }
        gait(u.l, u.t * (v > 1 ? 20 : 8), v ? .6 : 0); u.k.rotation.x = v ? 0 : Math.max(0, Math.sin(u.t * 2.3)) * 1.1; } } },
    grillo:{ ctx() { const o = SECRETS.grillo; if (st.grillo && !st.grillo.hop && far(st.grillo.x, st.grillo.z) < 1.5) return { text:'E: coger el grillo', run:() => win('grillo', 'Un grillo cantor. ¡Trae suerte!') }; }, tick(dt) { const s = st.grillo ??= { ...spot('grillo'), n:0 }; s.t += dt; const d = far(s.x, s.z), b = ud('grillo').b; if (s.hop) { s.hop = Math.max(0, s.hop - dt); const k = 1 - s.hop / .7; s.x = s.fx + (s.gx - s.fx) * k; s.z = s.fz + (s.gz - s.fz) * k; b.position.y = .03 + Math.sin(k * Math.PI) * .9; } else { b.position.y = .03; const quiet = P.crouch || (P.speed || 0) < .3; if (d < 5 && !quiet) { const a = Math.atan2(s.x - me().x, s.z - me().z) + rnd(-.9, .9), o = { x:s.x, z:s.z }; for (let i = 0; i < 20; i++) run(o, 11, Math.sin(a) * 5, Math.cos(a) * 5, .05, .3); s.fx = s.x; s.fz = s.z; s.gx = o.x; s.gz = o.z; s.yaw = a; s.hop = .7; tone(1200, .05); if (++s.n % 2) toast('¡Ha saltado! Acércate agachado', 1.8); } else if (d < 16 && s.t % 1.1 < dt) { tone(4200, .04, 'sine', .025); setTimeout(() => tone(4200, .04, 'sine', .025), 70); setTimeout(() => tone(4200, .05, 'sine', .025), 140); } } G.grillo.position.set(s.x, 0, s.z); G.grillo.rotation.y = s.yaw; } },
    pozo:{ ctx() { const o = SECRETS.pozo, s = st.pozo ??= { n:0 }; if (!s.fly && far(o.x, o.z) < 2.4) return { text:'E: echar un euro y pedir un deseo', run:() => { if (S().money < 1) return toast('Ni un euro llevas encima', 1.4); S().money -= 1; s.fly = 1.3; s.from = me().clone().sub(G.pozo.position); tone(1500, .07); } }; }, tick(dt) { const s = st.pozo, c = ud('pozo').coin; if (!s?.fly) { c.visible = false; return; } s.fly = Math.max(0, s.fly - dt); const k = 1 - s.fly / 1.3; c.visible = k < .8; c.position.set(s.from.x * (1 - k), 1.4 + Math.sin(k * 3.14) * .6 - k * 1.1, s.from.z * (1 - k)); c.rotation.x = k * 20; if (!s.fly) { s.n++; tone(300, .35, 'sine'); toast(['Plop. No ha pasado nada', 'Plop. El agua ha burbujeado…', 'Plop. Se oye una risa abajo', 'Plop. Algo sube…'][s.n - 1] || '', 2); if (s.n >= 5) win('pozo', 'El pozo te devuelve el favor.'); } } },
    jabali:{ hit() { const o = st.jabali; if (!o || !(o.stun > 0) || !aimed(o.x, .5, o.z, .9, 4)) return false; if (o.cd > 0) return true; o.cd = .4; o.hp = (o.hp ?? 3) - 1; o.stun = Math.min(o.stun, .5); tone(130, .2, 'sawtooth', .1); if (o.hp <= 0) win('jabali', 'El jabalí se larga y deja una trufa enorme.'); else toast(`¡Buen varazo! Quedan ${o.hp}`, 1.4); return true; }, tick(dt) {
      const o = st.jabali ??= { ...spot('jabali'), mode:'pace', w:1 }, d = far(o.x, o.z), u = ud('jabali'), s = slow(o.z), A = Math.atan2(me().x - o.x, me().z - o.z); o.t += dt; o.w -= dt; o.cd = Math.max(0, (o.cd || 0) - dt); o.stun = Math.max(0, (o.stun || 0) - dt); let v = 0;
      if (o.stun) { /* mareado */ } else if (o.mode === 'pace') { v = .8; turnTo(o, d < 12 ? A : o.yaw + Math.sin(o.t) * .5, dt, 2.5); if (d < 12 && o.w < 0) { o.mode = 'aim'; o.w = 1; tone(85, .5, 'sawtooth', .09); toast('¡Va a embestir! Ponte delante de un olivo y apártate', 1.6); } } else if (o.mode === 'aim') { turnTo(o, A, dt, 6); if (o.w < 0) { o.mode = 'go'; o.w = 2.6; } } else {
        v = 8.2 * s; turnTo(o, A, dt, .55); const px = o.x + Math.sin(o.yaw) * v * dt, pz = o.z + Math.cos(o.yaw) * v * dt; if (trunks.some(t => Math.hypot(px - t.x, pz - t.z) < 1.05)) { o.stun = 3.4; o.mode = 'pace'; o.w = 1.5; v = 0; tone(70, .4, 'square', .1); toast('¡Se ha estampado! ¡Dale ahora!', 1.8); } else if (d < 1.1) { o.mode = 'pace'; o.w = 1.8; shove(Math.sin(o.yaw), Math.cos(o.yaw), 2.6); toast('¡Te ha llevado por delante!', 1.6); tone(90, .3, 'sawtooth', .1); } else if (o.w < 0) { o.mode = 'pace'; o.w = 1.2; } }
      run(o, 13, Math.sin(o.yaw) * v, Math.cos(o.yaw) * v, dt, .5); local('jabali', o); gait(u.l, o.t * (v > 2 ? 18 : 6), v ? .7 : 0); u.b.position.y = v > 2 ? Math.abs(Math.sin(o.t * 18)) * .05 : 0; u.b.rotation.z = o.stun ? Math.sin(o.t * 9) * .06 : 0; u.h.rotation.x = o.mode === 'aim' ? .35 + Math.sin(o.t * 14) * .08 : o.stun ? .3 : 0; u.st.visible = o.stun > 0; u.st.rotation.y = o.t * 5;
    } },
    ovni:{ ctx() { const o = SECRETS.ovni, s = st.ovni; if (s?.k > .95 && !s.bye && far(o.x, o.z) < 2.6) return { text:'E: darle 20 aceitunas', run:() => { if (!bag.pay(20)) return toast('Señala tu espuerta y levanta dos dedos y un cero: quiere 20 aceitunas', 3); s.bye = 3; toast('«Mmm… virgen extra»', 2.6);[660, 880, 990, 495, 740].forEach((f, i) => setTimeout(() => tone(f, .25, 'sine'), i * 190)); } }; }, tick(dt) { const o = SECRETS.ovni, s = st.ovni ??= { k:0, t:0 }, u = ud('ovni'), d = far(o.x, o.z); s.t += dt; if (s.bye) { s.bye -= dt; s.up = (s.up || 0) + dt * dt * 60 + (s.up || 0) * dt * 2; } else s.k = Math.max(0, Math.min(1, s.k + (d < 9 ? dt / 2.5 : -dt / 4))); u.u.position.y = 9 - s.k * 5 + (s.up || 0) + Math.sin(s.t * 1.5) * .12; u.u.rotation.y = s.t * .8; u.lights.forEach((l, i) => l.material.color.setHex(Math.floor(s.t * 8 + i) % 3 ? 0xffd34a : 0xff4a7a)); u.beam.visible = s.k > .3 && !(s.up > 2); u.beam.scale.y = u.u.position.y; u.beam.position.y = u.u.position.y / 2; u.beam.material.opacity = .16 + Math.sin(s.t * 6) * .04; const a = s.bye ? Math.max(0, s.bye / 3) : Math.max(0, (s.k - .4) / .6); u.a.visible = a > .02; u.a.position.y = (1 - a) * (u.u.position.y - 1); u.a.rotation.y = Math.atan2(me().x - o.x, me().z - o.z); if (s.bye && s.bye < .2) win('ovni', 'Te ha dejado una piedra que brilla sola.'); } },
    cencerros:{ ctx() { const o = SECRETS.cencerros, s = st.cencerros; if (far(o.x, o.z) > 3.2) return; if (!s?.seq) return { text:'E: escuchar la melodía', run:() => { st.cencerros = { seq:[0, 1, 2].map(() => Math.floor(rnd(0, 4))), i:0, show:.7, at:-1 }; toast('Escucha y repite', 1.6); } }; if (s.at === undefined || s.show !== null) return; const i = [0, 1, 2, 3].find(i => aimed(o.x - .93 + i * .62, 1.3, o.z, .28, 4)); if (i !== undefined) return { text:'E: tocar el cencerro', run:() => ring(i) }; }, hit() { const c = play.cencerros.ctx(); if (!c || !st.cencerros?.seq) return false; c.run(); return true; },
      tick(dt) { const s = st.cencerros; for (const c of ud('cencerros').c) { const u = c.userData; u.s = Math.max(0, u.s - dt * 1.6); c.rotation.x = Math.sin(u.s * 16) * u.s * .5; u.m.emissiveIntensity = u.s * 1.1; } if (s?.seq && s.show !== null && (s.show -= dt) < 0) { if (++s.at < s.seq.length) { bell(s.seq[s.at]); s.show = .6; } else { s.show = null; s.i = 0; toast('Te toca', 1); } } } },
    carrera:{ ctx() { const o = SECRETS.carrera; if (!st.carrera?.on && far(o.x, o.z) < 2.2) return { text:'E: empezar la carrera', run:() => { st.carrera = { on:27, i:0, go:0 }; toast('¡YA! Pasa por todos los banderines', 1.5); tone(880, .4); } }; }, tick(dt) { const s = st.carrera, F = ud('carrera').f, g = G.carrera.position; F.forEach((f, i) => { f.visible = !!s?.on && i >= s.i && i < s.i + 2; f.userData.r.visible = !!s?.on && i === s.i; }); if (!s?.on) return; if (P.driving) { s.on = 0; return toast('Con el tractor no vale', 2); } s.on -= dt; F[s.i].userData.r.scale.setScalar(1 + Math.sin(s.on * 8) * .08); if (far(g.x + F[s.i].position.x, g.z + F[s.i].position.z) < 1.5) { tone(600 + s.i * 90, .12); if (++s.i >= F.length) { s.on = 0; return win('carrera', '¡Meta! Récord de la comarca.'); } } if (s.on <= 0) { s.on = 0; toast('Se acabó el tiempo. Otra vez desde la salida', 2.4); tone(160, .3, 'sawtooth'); return; } score(`Banderín ${s.i + 1}/${F.length} · ${s.on.toFixed(1)} s`); } },
    trilero:{ ctx() { const o = SECRETS.trilero, s = st.trilero ??= { win:0, mode:'idle' }; if (far(o.x, o.z) > 2.6) return; if (s.mode === 'idle') return { text:`E: jugar (${s.win} de 3 seguidas)`, run:() => { s.mode = 'show'; s.w = 1.3; s.pos = 1; s.n = 5 + s.win * 3; toast('No pierdas de vista la aceituna', 1.4); } }; if (s.mode === 'pick') { const c = ud('trilero').c.find(c => aimed(o.x + c.position.x, .94, o.z, .15, 3.4)); if (c) return { text:'E: levantar este', run:() => { s.pick = c; s.mode = 'open'; s.w = 1.4; } }; } }, tick(dt) {
      const s = st.trilero ??= { win:0, mode:'idle' }, u = ud('trilero'), C = u.c, X = [-.32, 0, .32]; const under = C.find(c => c.userData.ball) || (C[1].userData.ball = true, C[1]); s.w = (s.w || 0) - dt;
      const lift = c => s.mode === 'show' && s.w > .35 && c === under || s.mode === 'open' && (c === s.pick || s.w < .7 && c === under); for (const c of C) { c.userData.lift += ((lift(c) ? 1 : 0) - c.userData.lift) * Math.min(1, dt * 10); c.position.y = .84 + c.userData.lift * .26; }
      if (s.mode === 'show' && s.w < 0) { s.mode = 'mix'; s.sw = null; } if (s.mode === 'mix') { if (!s.sw) { if (s.n-- <= 0) { s.mode = 'pick'; toast('¿Dónde está?', 1.4); } else { const a = Math.floor(rnd(0, 3)), b = (a + 1 + Math.floor(rnd(0, 2))) % 3; s.sw = { a:C[a], b:C[b], k:0, T:.5 - s.win * .11 }; tone(260, .04); } } else { const w = s.sw; w.k = Math.min(1, w.k + dt / w.T); const e = w.k * w.k * (3 - 2 * w.k), xa = X[w.a.userData.slot], xb = X[w.b.userData.slot]; w.a.position.x = xa + (xb - xa) * e; w.b.position.x = xb + (xa - xb) * e; w.a.position.z = Math.sin(e * 3.14) * .17; w.b.position.z = -Math.sin(e * 3.14) * .17; if (w.k === 1) { [w.a.userData.slot, w.b.userData.slot] = [w.b.userData.slot, w.a.userData.slot]; s.sw = null; } } }
      if (s.mode === 'open' && s.w < 0) { s.mode = 'idle'; if (s.pick === under) { if (++s.win >= 3) return win('trilero', 'Tres de tres. A ti no te la cuelan.'); toast(`¡Ahí está! ${s.win} de 3`, 1.8); tone(1047, .2); } else { s.win = 0; toast('Nada por aquí… Se empieza de cero', 2); tone(160, .3, 'sawtooth'); } }
      u.o.position.set(under.position.x, .88, under.position.z); u.o.visible = under.userData.lift > .05;
    } },
    abuela:{ tick(dt) { const o = SECRETS.abuela, s = st.abuela ??= { w:2, look:false, k:0, t:0 }, b = ud('abuela').b, d = far(o.x, o.z); s.t += dt; s.k += ((s.look ? 1 : 0) - s.k) * Math.min(1, dt * 9); const A = Math.atan2(me().x - o.x, me().z - o.z); G.abuela.rotation.y = A + Math.PI * (1 - s.k); b.position.y = .1 + Math.sin(s.t * 1.6) * .06; if (d > 14) { s.said = false; return; } if (!s.said) { s.said = true; toast('Acércate solo cuando esté de espaldas', 2.6); } if ((s.w -= dt) < 0) { s.look = !s.look; s.w = s.look ? rnd(1.1, 1.9) : rnd(1.3, 2.9); s.g = .4; tone(s.look ? 520 : 300, .16, 'sine', .06); } s.g = Math.max(0, (s.g || 0) - dt);
        if (s.look && !s.g && d > 1.9 && d < 11 && (P.speed || 0) > .4) { shove(me().x - o.x, me().z - o.z, 6); toast('«¡Te he visto, granuja!»', 2); tone(220, .5, 'sine'); s.look = false; s.w = 2; } if (d < 1.9) win('abuela', '«Toma, hijo, para un helado.»'); } },
    espada:{ ctx() { const o = SECRETS.espada; if (far(o.x, o.z) < 2.5) return { text:'E: tirar de la vara (¡dale rápido!)', run:() => { const s = st.espada ??= { k:0 }; s.k += .105; tone(140 + s.k * 260, .06, 'sawtooth', .05); if (s.k >= 1) win('espada', 'La vara de oro es tuya. Digna de Las 3000.'); } }; }, tick(dt) { const s = st.espada ??= { k:0 }; s.k = Math.max(0, s.k - dt * .3); ud('espada').v.position.y = .5 + s.k * .35; ud('espada').v.rotation.z = .1 + (s.k > .05 ? Math.sin(performance.now() / 25) * .02 : 0); } },
  };
  const bits = () => [0, 1, 2, 3].filter(i => S().eggs['tiesto' + i]).length;
  const bell = i => { ud('cencerros').c[i].userData.s = 1; tone([392, 523, 659, 784][i], .4, 'triangle', .1); };
  function ring(i) { const s = st.cencerros; bell(i); if (s.seq[s.i] !== i) { st.cencerros = {}; toast('Esa no era. Vuelve a escucharla', 2); setTimeout(() => tone(130, .35, 'sawtooth'), 250); return; } if (++s.i < s.seq.length) return; if (s.seq.length >= 6) return win('cencerros', 'Qué oído. Ni el pastor.'); s.seq.push(Math.floor(rnd(0, 4))); s.at = -1; s.show = 1.1; toast('¡Bien! Ahora con una más', 1.4); }
  function shove(x, z, m) { const l = Math.hypot(x, z) || 1, q = P.a.move(x / l * m, 0, z / l * m); P.teleport(q.x, q.z); }

  // ---- el móvil: los números están pintados por la finca, cada uno del color de su punto ----
  const COL = ['#e33b2e', '#2f7de0', '#f2c21c', '#3fae49'], code = () => { const s = S(); if (!s.eggs.pin) { s.eggs.pin = Math.floor(rnd(1000, 9999)); save(); } return String(s.eggs.pin).padStart(4, '0').slice(-4); };
  function paintCode() {
    const q = PARCELS[5], T = W.trees.filter(t => t.parcel === 5), t = T[Math.floor(T.length * .55)], c = code();
    // muro del fondo, poste de la cancela, remolque y tronco
    const at = [[-8.4, .5, q.z1 + .36, 0], [2.42, .95, q.z1 + .135, 0], [6 - 1.1, 1.18, q.dumpZ - 1.06, Math.PI], [t.x + .5, .72, t.z + .12, 1.3]];
    G.nums = at.map(([x, y, z, ry], i) => { const l = label(k => { k.font = '900 100px "Comic Sans MS", Nunito, sans-serif'; k.textAlign = 'center'; k.lineWidth = 12; k.strokeStyle = '#fff8e6'; k.strokeText(c[i], 64, 98); k.fillStyle = COL[i]; k.fillText(c[i], 64, 98); }, 128, 128, .27, .27); l.position.set(x, y, z); l.rotation.y = ry; scene.add(l); return l; });
  }
  const box = document.createElement('div'); box.id = 'telefono'; box.className = 'hidden'; document.body.appendChild(box); let typed = '';
  const drawPhone = msg => { box.innerHTML = `<div class="tel"><small>${msg || 'Introduce el código'}</small><div class="pts">${COL.map((c, i) => `<i style="--c:${c}">${typed[i] ?? ''}</i>`).join('')}</div><div class="kb">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, '✕'].map(k => `<button data-k="${k}">${k}</button>`).join('')}</div><p>Cada número está escrito por la finca, de su color</p></div>`; };
  function phone() { typed = ''; drawPhone(); box.classList.remove('hidden'); release(); }
  function hang() { box.classList.add('hidden'); lock(); }
  function key(k) {
    if (k === '✕') return hang(); if (k === '⌫') { typed = typed.slice(0, -1); return drawPhone(); } if (typed.length >= 4) return; typed += k; tone(600 + +k * 40, .06, 'sine'); drawPhone(); if (typed.length < 4) return;
    if (typed === code()) { drawPhone('¡Desbloqueado!'); setTimeout(() => { hang(); win('movil', 'Era del cartero. Te da las gracias y una propina.'); }, 700); } else { tone(150, .3, 'sawtooth'); drawPhone('Código incorrecto'); setTimeout(() => { if (typed.length === 4) { typed = ''; drawPhone(); } }, 900); }
  }
  box.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) key(b.dataset.k); });
  addEventListener('keydown', e => { if (box.classList.contains('hidden')) return; if (/^\d$/.test(e.key)) key(e.key); if (e.key === 'Backspace') key('⌫'); if (e.key === 'Escape') hang(); });

  let numbers = false;
  const near = k => { const o = SECRETS[k]; return S().parcel >= o.p && me().z < PARCELS[o.p].z0 + 2 && me().z > PARCELS[o.p].z1 - 2; };
  return {
    play, st, key, at:SECRETS,
    get isOpen() { return !box.classList.contains('hidden'); }, close:hang,
    count:() => Object.keys(SECRETS).filter(has).length, total:Object.keys(SECRETS).length,
    // lo que llevas encima: la liebre y la moneda, a la mesa de la cooperativa; el ánfora, al remolque
    deliver(where) { const k = (where === 'mesa' ? ['liebre', 'moneda', 'anfora'] : ['anfora']).find(carry); return k && { text:`E: entregar ${BOTIN[k]}`, run:() => { delete S().eggs['b' + k]; win(k, { liebre:'«¡Buena liebre! Esta noche, arroz.»', moneda:'«Esto es de cuando los romanos, chaval.»', anfora:'El de la cooperativa se la lleva al museo.' }[k]); } }; },
    carrying:() => Object.keys(BOTIN).filter(carry),
    context() { if (P.driving) return null; for (const k in play) if (near(k) && !has(k) && !carry(k) && play[k].ctx) { const c = play[k].ctx(); if (c) return c; } return null; },
    hit() { for (const k in play) if (near(k) && !has(k) && !carry(k) && play[k].hit?.()) return true; return false; },
    tick(dt) {
      if (barT > 0 && (barT -= dt) <= 0) bar.classList.remove('on');
      if (!numbers && S().parcel >= 5 && !has('movil')) { numbers = true; paintCode(); } for (const n of G.nums) n.visible = !has('movil') && Math.abs(n.position.z - me().z) < 60;
      for (const k in play) { const on = !has(k) && !carry(k) && S().parcel >= SECRETS[k].p, d = Math.abs(SECRETS[k].z - me().z); G[k].visible = on && d < 60; if (!on || !near(k) && k !== 'panal') continue; if (d < 60) play[k].tick?.(dt); if (!seen[k] && !P.driving && far(SECRETS[k].x, SECRETS[k].z) < 9.5) { seen[k] = true; toast(SECRETS[k].aviso, 3); } }
    },
  };
}
