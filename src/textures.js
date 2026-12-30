// Texturas generadas al arrancar: nada que descargar y pesan cero en disco.
import * as THREE from 'three';

const hash = (x, y, s) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function noise(u, v, fx, fy, s) { // ruido suave que casa en los bordes
  const x = u * fx, y = v * fy, xi = Math.floor(x), yi = Math.floor(y), a = x - xi, b = y - yi;
  const sx = a * a * (3 - 2 * a), sy = b * b * (3 - 2 * b), m = (n, k) => ((n % k) + k) % k;
  const p = (i, j) => hash(m(i, fx), m(j, fy), s);
  return (p(xi, yi) * (1 - sx) + p(xi + 1, yi) * sx) * (1 - sy) + (p(xi, yi + 1) * (1 - sx) + p(xi + 1, yi + 1) * sx) * sy;
}
export function fbm(u, v, fx, fy, oct, s = 1) { let a = .5, t = 0, n = 0; for (let i = 0; i < oct; i++) { t += a * noise(u, v, fx << i, fy << i, s + i); n += a; a *= .5; } return t / n; }
const hex = h => [h >> 16 & 255, h >> 8 & 255, h & 255];
const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

function make(size, fn, strength = 2, repeat = 1) {
  const data = new Uint8Array(size * size * 4), H = new Float32Array(size * size), nrm = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const [c, h] = fn(x / size, y / size), i = y * size + x; H[i] = h;
    data[i * 4] = cl(c[0], 0, 255); data[i * 4 + 1] = cl(c[1], 0, 255); data[i * 4 + 2] = cl(c[2], 0, 255); data[i * 4 + 3] = 255;
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const g = (a, b) => H[((b + size) % size) * size + (a + size) % size], i = (y * size + x) * 4;
    const dx = (g(x - 1, y) - g(x + 1, y)) * strength * 8, dy = (g(x, y - 1) - g(x, y + 1)) * strength * 8, l = Math.hypot(dx, dy, 1);
    nrm[i] = (dx / l * .5 + .5) * 255; nrm[i + 1] = (dy / l * .5 + .5) * 255; nrm[i + 2] = (1 / l * .5 + .5) * 255; nrm[i + 3] = 255;
  }
  const tex = (d, srgb) => { const t = new THREE.DataTexture(d, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.repeat.setScalar(repeat); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  return { map:tex(data, true), normalMap:tex(nrm) };
}

const pebbles = Array.from({ length:46 }, (_, i) => ({ x:hash(i, 1, 9), y:hash(i, 2, 9), r:.004 + hash(i, 3, 9) ** 3 * .014, t:hash(i, 4, 9) }));
export const dirt = () => make(512, (u, v) => {
  const a = fbm(u, v, 3, 3, 5, 3), b = fbm(u, v, 24, 24, 3, 8);
  let c = mix(hex(0x7d4526), hex(0xb87546), cl(a * 1.5 - .25)), h = a * .6 + b * .25; c = mix(c, hex(0x5f341d), cl(b * 1.6 - .95));
  for (const p of pebbles) { let dx = Math.abs(u - p.x), dy = Math.abs(v - p.y); dx = Math.min(dx, 1 - dx); dy = Math.min(dy, 1 - dy);
    const d = Math.hypot(dx, dy * 1.3) / p.r; if (d < 1) { const k = Math.sqrt(1 - d * d); c = mix(c, mix(hex(0x9c7b5c), hex(0xd8bf9c), p.t), cl(k * 2)); h += k * .22; } }
  return [c, h]; }, 1.6);
export const bark = () => make(512, (u, v) => {
  const w = fbm(u, v, 4, 3, 3, 21) * .16, r = 1 - Math.abs(fbm(u + w, v, 14, 3, 4, 5) * 2 - 1), f = fbm(u, v, 30, 12, 3, 14), h = r * .8 + f * .3;
  return [mix(mix(hex(0x4d3f31), hex(0xa8957a), cl(h * 1.25 - .3)), hex(0x7d8a55), cl(fbm(u, v, 4, 4, 3, 33) * 2.2 - 1.35) * .5), h]; }, 2.4);
export const wood = () => make(512, (u, v) => {
  const n = 4, k = Math.floor(u * n), f = u * n - k, tone = hash(k, 5, 5);
  const g = fbm(u, v, 48, 2, 4, 40 + k), ring = fbm(u, v, 12, 2, 3, 60 + k), gap = cl(Math.min(f, 1 - f) * 26);
  let c = mix(hex(0x6f4322), hex(0xba8048), cl(ring * .8 + g * .5 - .15 + (tone - .5) * .35)); c = mix(hex(0x2e1a0d), c, gap * .85 + .15);
  return [c, (g * .35 + ring * .15 + .5) * gap]; }, 1.6);
export const grain = () => make(256, (u, v) => { const g = fbm(u, v, 24, 2, 4, 71), r = fbm(u, v, 6, 1, 3, 77); return [mix(hex(0x7a4c26), hex(0xc48f55), cl(g * .7 + r * .6 - .15)), g * .5]; }, 1.2);
export const stone = () => make(512, (u, v) => {
  const a = fbm(u, v, 4, 4, 5, 91), b = fbm(u, v, 20, 20, 3, 97), crack = cl(Math.abs(fbm(u, v, 5, 5, 4, 99) * 2 - 1) * 14);
  return [mix(hex(0x6b655b), mix(hex(0x97907f), hex(0xcfc5ae), cl(a * 1.6 - .3)), crack * .5 + .5), a * .7 + b * .3 + crack * .1]; }, 2);
export const plaster = () => make(256, (u, v) => { const a = fbm(u, v, 3, 3, 5, 120), b = fbm(u, v, 30, 30, 2, 130); return [mix(hex(0xe4dcc9), hex(0xfffdf6), cl(a * 1.4 - .1)), a * .3 + b * .12]; }, 1);

// ramita de olivo: hojas lanceoladas sobre un tallo
export function sprig(size = 512, cols = ['#5b7d2b', '#7a9e3a', '#93b84a', '#a9c878', '#6c8f38']) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size; const g = cv.getContext('2d', { willReadFrequently:true });
  let s = 5; const R = () => hash(s++, 7, 3);
  g.scale(size / 512, size / 512);
  const stem = (x0, y0, ang, len, n) => {
    let x = x0, y = y0, a = ang; const pts = [];
    for (let i = 0; i <= n; i++) { pts.push([x, y, a]); a += (R() - .5) * .22; x += Math.sin(a) * len / n; y -= Math.cos(a) * len / n; }
    g.strokeStyle = '#75683f'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke();
    pts.forEach((p, i) => { if (!i) return; for (const sd of [-1, 1]) leaf(p[0], p[1], p[2] + sd * (.55 + R() * .55), 74 + R() * 42); }); leaf(x, y, a, 96);
  };
  const leaf = (x, y, a, L) => {
    g.save(); g.translate(x, y); g.rotate(a); const w = L * .15; const gr = g.createLinearGradient(-w, 0, w, 0), c = cols[Math.floor(R() * cols.length)];
    gr.addColorStop(0, c); gr.addColorStop(.49, c); gr.addColorStop(.5, '#c3d694'); gr.addColorStop(.56, cols[Math.floor(R() * cols.length)]); gr.addColorStop(1, c);
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-w * 1.3, -L * .3, -w, -L * .75, 0, -L); g.bezierCurveTo(w, -L * .75, w * 1.3, -L * .3, 0, 0); g.fill(); g.restore();
  };
  stem(256, 508, 0, 380, 10); stem(256, 400, -.75, 210, 6); stem(256, 370, .75, 210, 6); stem(256, 260, -.6, 150, 4); stem(256, 240, .6, 150, 4);
  return cutout(g, size, hex(parseInt(cols[1].slice(1), 16)));
}
function cutout(g, size, edge) { // relleno verde en lo transparente para que no salgan halos
  const im = g.getImageData(0, 0, size, size).data, out = new Uint8Array(im.length);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = (y * size + x) * 4, o = ((size - 1 - y) * size + x) * 4, a = im[i + 3];
    for (let k = 0; k < 3; k++) out[o + k] = a > 20 ? im[i + k] : edge[k]; out[o + 3] = a; }
  const t = new THREE.DataTexture(out, size, size); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
