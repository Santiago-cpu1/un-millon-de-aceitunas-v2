// La Cooperativa por dentro: la tragaperras, la oficina de los socios, la mesa de los parroquianos, barriles y cubos.
import * as THREE from 'three';
import { paint, textured, rbox, rod, ball, lathe, METAL, DARK, WOOD } from './models.js';
import { sign } from './world.js';

export const SLOT = { x:6, z:18.45 }; // donde está la máquina
export const SOTERO = { x:8.5, z:17.95 }; // sentado a la mesa, de cara a la puerta

function panel(w, h, draw, pw, ph, glow = 0) {
  const cv = document.createElement('canvas'); cv.width = pw; cv.height = ph; draw(cv.getContext('2d'), pw, ph);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map:t, roughness:.35, emissive:0xffffff, emissiveMap:t, emissiveIntensity:glow })); m.rotation.y = Math.PI; return m; // mira a la puerta
}

function machine(scene, solid) {
  const { x, z } = SLOT, red = paint(0xb4231c, .3, .2), gold = paint(0xe0a92a, .28, .75), white = paint(0xf6f1e4, .4), F = z - .29;
  rbox(scene, .82, .9, .6, red, x, .45, z, .05); rbox(scene, .76, .62, .52, red, x, 1.2, z + .02, .06); rbox(scene, .86, .07, .66, gold, x, .9, z, .025); rbox(scene, .86, .1, .66, DARK(), x, .05, z, .02);
  rbox(scene, .68, .34, .04, gold, x, 1.22, F + .06, .015);
  for (const i of [-1, 0, 1]) { // tres ventanas blancas con sus dibujos
    const s = panel(.19, .27, (g, w, h) => { g.fillStyle = '#fdfaf2'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 92px Fredoka, Trebuchet MS'; g.fillStyle = '#d02b22'; g.fillText('7', w / 2, h / 2 + 4); g.globalAlpha = .35; g.font = '60px serif'; g.fillText('🍒', w / 2, 16); g.fillText('🔔', w / 2, h - 14); }, 128, 180, .35);
    s.position.set(x + i * .21, 1.22, F + .035); scene.add(s);
  }
  const top = panel(.78, .2, (g, w, h) => { g.fillStyle = '#7a120e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffd25e'; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#ffe9a8'; g.font = '900 62px Fredoka, Trebuchet MS'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TRAGAPERRAS', w / 2, h / 2 + 3); }, 512, 130, .8);
  rbox(scene, .82, .24, .34, red, x, 1.63, z + .05, .07); top.position.set(x, 1.63, z + .05 - .175); scene.add(top);
  for (let i = 0; i < 7; i++) ball(scene, .018, new THREE.MeshStandardMaterial({ color:0xfff1b0, emissive:0xffd25e, emissiveIntensity:1.4 }), x - .36 + i * .12, 1.78, z - .1);
  rbox(scene, .5, .1, .1, gold, x, .62, F - .02, .03); rbox(scene, .42, .06, .06, DARK(), x, .66, F - .045, .01); // bandeja de monedas
  for (const [i, c] of [0x2f8f4e, 0xf2c230, 0x2573a8].entries()) rod(scene, .032, .032, .03, paint(c, .25), x - .16 + i * .16, .95, F - .02);
  rbox(scene, .06, .14, .12, gold, x - .44, 1.02, z, .02); rod(scene, .016, .016, .46, METAL(), x - .47, 1.27, z - .02); ball(scene, .058, paint(0xd42a1e, .2), x - .47, 1.52, z - .02); // palanca
  solid(x, .9, z, .47, .9, .32);
}

function olives(scene, x, y, z, R) { // el colmo de aceitunas de un cubo o un barril
  const geo = new THREE.SphereGeometry(.026, 8, 6); geo.scale(1, 1.3, 1); const d = new THREE.Object3D();
  for (const [color, n, seed] of [[0x24131f, 70, 0], [0x7c8f24, 45, 40]]) {
    const m = new THREE.InstancedMesh(geo, paint(color, .25), n);
    for (let i = 0; i < n; i++) { const a = (i + seed) * 2.4, r = R * Math.sqrt((i + .5) / n); d.position.set(x + Math.cos(a) * r, y + .05 * (1 - r / R) + (seed ? .012 : 0) * Math.sin(i), z + Math.sin(a) * r); d.rotation.set(Math.sin(a) * 1.4, a, Math.cos(a)); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }
    scene.add(m);
  }
}
function bucket(scene, solid, x, z) { // cubo lleno de aceitunas
  lathe(scene, [[0, 0], [.17, 0], [.23, .34], [.245, .34], [.245, .37], [.21, .35]], METAL(), x, 0, z, 28);
  olives(scene, x, .325, z, .19); solid(x, .2, z, .22, .2, .22);
}
function barrel(scene, solid, x, z) { // barril de madera abierto, hasta arriba
  lathe(scene, [[0, 0], [.21, 0], [.25, .16], [.275, .36], [.25, .58], [.22, .72], [.2, .72], [.2, .68]], WOOD(), x, 0, z, 30);
  for (const [y, r] of [[.09, .236], [.27, .266], [.47, .269], [.66, .235]]) lathe(scene, [[r, -.02], [r + .012, -.02], [r + .012, .02], [r, .02]], DARK(), x, y, z, 30);
  olives(scene, x, .68, z, .18); solid(x, .37, z, .28, .37, .28);
}

const Y = new THREE.Vector3(0, 1, 0);
function limb(p, a, b, r, mat) { // tramo redondeado entre dos puntos
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), m = new THREE.Mesh(new THREE.CapsuleGeometry(r, d.length(), 4, 12), mat);
  m.position.copy(A).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(Y, d.normalize()); m.castShadow = m.receiveShadow = true; p.add(m); return m;
}
const place = (scene, x, z, turn) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = turn; scene.add(g); return g; }; // turn = hacia dónde mira

function chair(scene, solid, x, z, turn) {
  const g = place(scene, x, z, turn), w = WOOD();
  rbox(g, .44, .05, .42, w, 0, .45, 0, .015);
  for (const a of [-.18, .18]) { for (const b of [-.17, .17]) rbox(g, .05, .44, .05, w, a, .22, b, .01); rbox(g, .05, .52, .05, w, a, .72, -.18, .01); }
  for (const y of [.74, .92]) rbox(g, .4, .09, .035, w, 0, y, -.18, .012);
  solid(x, .45, z, .22, .45, .22);
}

function person(scene, x, z, turn, shirt, cap, hair = 0x8c8a86, moustache = true) { // paisano sentado, con las manos en la mesa
  const g = place(scene, x, z, turn), skin = paint(0xd79566, .65), cloth = paint(shirt, .85), legs = paint(0x3d4450, .9), hat = paint(cap, .9), hr = paint(hair, .9), black = paint(0x1c1512, .4);
  const torso = lathe(g, [[0, .47], [.165, .48], [.17, .62], [.195, .86], [.165, 1.0], [.075, 1.07], [0, 1.08]], cloth, 0, 0, -.02, 24); torso.scale.z = .72;
  for (const s of [-1, 1]) {
    limb(g, [s * .09, .53, -.02], [s * .11, .53, .3], .072, legs); limb(g, [s * .11, .52, .31], [s * .11, .1, .34], .058, legs); rbox(g, .11, .08, .2, black, s * .11, .06, .39, .035);
    limb(g, [s * .17, .97, -.02], [s * .25, .79, .1], .056, cloth); limb(g, [s * .25, .79, .1], [s * .13, .85, .36], .046, cloth); ball(g, .045, skin, s * .12, .85, .41);
    ball(g, .03, skin, s * .128, 1.22, 0); ball(g, .016, black, s * .045, 1.245, .115); limb(g, [s * .025, 1.278, .118], [s * .072, 1.274, .105], .009, hr);
    if (moustache) limb(g, [0, 1.175, .125], [s * .06, 1.163, .108], .016, hr);
  }
  rod(g, .05, .055, .08, skin, 0, 1.09, 0); ball(g, .128, skin, 0, 1.22, 0); ball(g, .028, skin, 0, 1.21, .128);
  if (!moustache) limb(g, [-.03, 1.162, .114], [.03, 1.162, .114], .006, paint(0x9c4a3c, .6));
  ball(g, .122, hr, 0, 1.232, -.022);
  const top = ball(g, .14, hat, 0, 1.33, -.012); top.scale.set(1.06, .42, 1.08); rbox(g, .15, .022, .08, hat, 0, 1.318, .12, .01); ball(g, .016, hat, 0, 1.395, -.012); // la boina
}

function sheet(scene, x, y, z, turn) { // un papel escrito encima de la mesa
  const m = panel(.21, .29, (g, w, h) => { g.fillStyle = '#fbf8ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a4252'; g.fillRect(18, 18, w * .5, 10); g.fillStyle = '#8b90a0'; for (let i = 0; i < 11; i++) g.fillRect(18, 46 + i * 15, (w - 36) * (.55 + .45 * Math.abs(Math.sin(i * 7))), 4); }, 148, 204);
  m.rotation.set(-Math.PI / 2, 0, turn); m.position.set(x, y, z); scene.add(m);
}

function office(scene, solid) { // la mesa de los socios, con sus cuentas
  const x = 3.3, z = 17.55, w = WOOD(), Y0 = .806;
  rbox(scene, 1.35, .06, .7, w, x, .77, z, .015); rbox(scene, 1.25, .5, .035, w, x, .47, z - .31, .01);
  for (const s of [-1, 1]) rbox(scene, .06, .74, .64, w, x + s * .62, .37, z, .012);
  rbox(scene, .36, .46, .6, w, x + .42, .5, z, .015); for (const y of [.37, .52, .66]) rbox(scene, .12, .018, .018, METAL(), x + .42, y, z - .31, .006); // cajonera
  solid(x, .4, z, .69, .4, .36);
  for (const [dx, dz, t] of [[-.12, -.06, .15], [.02, .08, -.35], [-.36, -.12, .5], [.2, -.14, 2.9]]) sheet(scene, x + dx, Y0 + (dx + 1) * .002, z + dz, t);
  for (let i = 0; i < 7; i++) rbox(scene, .24, .014, .31, paint(i % 3 ? 0xf4f0e2 : 0xe6d9a8, .9), x + .45 + Math.sin(i * 5) * .012, Y0 + i * .015, z + .08, .003); // montón de facturas
  for (const [i, c] of [0x2f6a3f, 0xa8352c, 0x24517a].entries()) rbox(scene, .07, .3, .24, paint(c, .6), x - .6 + i * .078, Y0 + .15, z + .16, .008); // archivadores
  rod(scene, .08, .09, .02, DARK(), x - .28, Y0 + .01, z + .2); rod(scene, .012, .012, .3, METAL(), x - .28, Y0 + .16, z + .2); rod(scene, .05, .1, .1, paint(0x2f6a3f, .35), x - .28, Y0 + .32, z + .2); // flexo
  rbox(scene, .13, .03, .18, DARK(), x + .2, Y0 + .012, z + .2, .008); rod(scene, .008, .008, .16, paint(0x1f4fa0, .3), x + .06, Y0 + .012, z - .16).rotation.z = Math.PI / 2;
  chair(scene, solid, x - .05, z + .65, Math.PI); person(scene, x - .05, z + .65, Math.PI, 0xd9d2bd, 0x4a3b2c, 0x3b2a1e, false); // quien lleva las cuentas
  chair(scene, solid, x + .25, z - .75, -.25); // la silla de las visitas
}

export function buildRoom(scene, solid, wallM) {
  const X0 = 1.8, X1 = 10.2, Z0 = 15, Z1 = 19, H = 3, T = .2, D0 = 5.35, D1 = 6.65, DH = 2.25, band = textured('plaster', 0xe0b04a, .9);
  const wall = (ax, bx, az, bz, y0 = 0, y1 = H) => { // tramo de muro entre dos esquinas
    const w = bx - ax, d = bz - az, x = (ax + bx) / 2, z = (az + bz) / 2;
    rbox(scene, w, y1 - y0, d, wallM, x, (y0 + y1) / 2, z, .03); solid(x, (y0 + y1) / 2, z, w / 2, (y1 - y0) / 2, d / 2);
    if (!y0) rbox(scene, w + .03, .55, d + .03, band, x, .27, z, .02);
  };
  wall(X0, D0, Z0, Z0 + T); wall(D1, X1, Z0, Z0 + T); wall(D0, D1, Z0, Z0 + T, DH); wall(X0, X1, Z1 - T, Z1); wall(X0, X0 + T, Z0 + T, Z1 - T); wall(X1 - T, X1, Z0 + T, Z1 - T);
  const tri = new THREE.Shape(); tri.moveTo(-2, 0); tri.lineTo(2, 0); tri.lineTo(0, .95);
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.ShapeGeometry(tri), wallM); m.rotation.y = s * Math.PI / 2; m.position.set(6 + s * 4.18, H, 17); scene.add(m); }
  rbox(scene, 8.3, .08, 3.9, paint(0xd9c7a3, .95), 6, H - .02, 17, .01); for (const x of [3.4, 6, 8.6]) rbox(scene, .16, .14, 3.7, WOOD(), x, H - .1, 17, .02);
  for (let i = 0; i < 16; i++) for (let j = 0; j < 8; j++) rbox(scene, .49, .02, .44, paint((i + j) % 2 ? 0xb4603c : 0xc97a50, .8), 2.25 + i * .5, .035, 15.45 + j * .45, .004); // suelo de barro
  // puerta abierta hacia dentro y su marco
  for (const x of [D0 - .03, D1 + .03]) rbox(scene, .1, DH, .26, band, x, DH / 2, Z0 + .09, .02); rbox(scene, D1 - D0 + .16, .1, .26, band, 6, DH + .03, Z0 + .09, .02);
  const blue = paint(0x2573a8, .45), lx = D0 - .07, lz = Z0 + T + .6;
  rbox(scene, .08, 2.15, 1.18, blue, lx, 1.09, lz, .02); for (const y of [.5, 1.1, 1.7]) rbox(scene, .03, .42, .8, paint(0x1f6291, .5), lx + .05, y, lz, .01); ball(scene, .035, paint(0xd9a520, .3, .7), lx + .08, 1.05, lz + .45);
  solid(lx, 1.1, lz, .05, 1.1, .6);

  machine(scene, solid);
  const tx = SOTERO.x, tz = 17.3; // la mesa de los parroquianos, con mantel, porrón y aceitunas para picar
  rbox(scene, 1.05, .06, .75, WOOD(), tx, .76, tz, .015); rbox(scene, .8, .012, .77, paint(0xb8362c, .9), tx, .797, tz, .004); for (const a of [-1, 1]) for (const b of [-1, 1]) rbox(scene, .07, .74, .07, WOOD(), tx + a * .46, .37, tz + b * .31, .012);
  solid(tx, .4, tz, .53, .4, .38);
  lathe(scene, [[0, 0], [.07, 0], [.085, .09], [.03, .18], [.022, .24], [.028, .25]], paint(0x3f7a3a, .12, .2), tx - .26, .805, tz - .04, 20); rod(scene, .035, .03, .08, paint(0xe8e1d0, .2), tx + .28, .845, tz - .14);
  lathe(scene, [[0, 0], [.07, 0], [.11, .045], [.095, .045]], paint(0xb06a3c, .5), tx + .02, .805, tz - .1, 24); olives(scene, tx + .02, .83, tz - .1, .075);
  chair(scene, solid, SOTERO.x, SOTERO.z, Math.PI); person(scene, SOTERO.x, SOTERO.z, Math.PI, 0x5d7331, 0x2b2b2e); // Sotero
  chair(scene, solid, tx + .78, tz, -Math.PI / 2); person(scene, tx + .78, tz, -Math.PI / 2, 0x8a3b32, 0x5a5348, 0x55504a);
  chair(scene, solid, tx - .8, tz + .05, Math.PI / 2 + .25); chair(scene, solid, tx - .1, tz - .72, .15);
  office(scene, solid);
  for (const [bx, bz] of [[2.32, 18.45], [2.93, 18.52], [2.3, 17.83], [9.62, 18.45]]) barrel(scene, solid, bx, bz);
  for (const [bx, bz] of [[4.3, 18.5], [4.8, 18.3], [2.35, 15.65], [2.9, 15.55], [7.45, 18.5]]) bucket(scene, solid, bx, bz);
  const s = sign(['Socios'], 1.1); s.position.set(3.2, 1.9, Z1 - T - .02); s.rotation.y = Math.PI; scene.add(s);
  const bulb = new THREE.PointLight(0xffd9a0, 7, 7.5, 1.4); bulb.position.set(6, 2.5, 16.8); scene.add(bulb);
  ball(scene, .08, new THREE.MeshStandardMaterial({ color:0xfff3cf, emissive:0xffd58a, emissiveIntensity:1.6 }), 6, 2.68, 16.8); rod(scene, .006, .006, .3, DARK(), 6, 2.84, 16.8);
}
