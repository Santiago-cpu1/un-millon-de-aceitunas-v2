// La Cooperativa por dentro: puerta abierta, una tragaperras, una mesa y cubos de aceitunas.
import * as THREE from 'three';
import { paint, textured, rbox, rod, ball, lathe, METAL, DARK, WOOD } from './models.js';
import { sign } from './world.js';

export const SLOT = { x:6, z:18.45 }; // donde está la máquina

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

function bucket(scene, solid, x, z) { // cubo lleno de aceitunas
  lathe(scene, [[0, 0], [.17, 0], [.23, .34], [.245, .34], [.245, .37], [.21, .35]], METAL(), x, 0, z, 28);
  const geo = new THREE.SphereGeometry(.026, 8, 6); geo.scale(1, 1.3, 1); const d = new THREE.Object3D();
  for (const [color, n, seed] of [[0x24131f, 70, 0], [0x7c8f24, 45, 40]]) {
    const m = new THREE.InstancedMesh(geo, paint(color, .25), n);
    for (let i = 0; i < n; i++) { const a = (i + seed) * 2.4, r = .19 * Math.sqrt((i + .5) / n); d.position.set(x + Math.cos(a) * r, .325 + .05 * (1 - r / .19) + (seed ? .012 : 0) * Math.sin(i), z + Math.sin(a) * r); d.rotation.set(Math.sin(a) * 1.4, a, Math.cos(a)); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }
    scene.add(m);
  }
  solid(x, .2, z, .22, .2, .22);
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
  const tx = 8.55, tz = 17.3; // mesa con mantel y un porrón
  rbox(scene, 1.05, .06, .75, WOOD(), tx, .76, tz, .015); rbox(scene, .8, .012, .77, paint(0xb8362c, .9), tx, .797, tz, .004); for (const a of [-1, 1]) for (const b of [-1, 1]) rbox(scene, .07, .74, .07, WOOD(), tx + a * .46, .37, tz + b * .31, .012);
  solid(tx, .4, tz, .53, .4, .38);
  lathe(scene, [[0, 0], [.07, 0], [.085, .09], [.03, .18], [.022, .24], [.028, .25]], paint(0x3f7a3a, .12, .2), tx - .18, .805, tz, 20); rod(scene, .035, .03, .08, paint(0xe8e1d0, .2), tx + .15, .845, tz - .12);
  bucket(scene, solid, 2.45, 18.3); bucket(scene, solid, 3.05, 18.45);
  const s = sign(['Socios'], 1.1); s.position.set(3.2, 1.9, Z1 - T - .02); s.rotation.y = Math.PI; scene.add(s);
  const bulb = new THREE.PointLight(0xffd9a0, 7, 7.5, 1.4); bulb.position.set(6, 2.5, 16.8); scene.add(bulb);
  ball(scene, .08, new THREE.MeshStandardMaterial({ color:0xfff3cf, emissive:0xffd58a, emissiveIntensity:1.6 }), 6, 2.68, 16.8); rod(scene, .006, .006, .3, DARK(), 6, 2.84, 16.8);
}
