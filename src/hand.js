// Mano derecha y bocadillo: una sola superficie lisa sacada de formas suaves (surface nets).
import * as THREE from 'three';

export function mesh(f, min, max, h, color, mat) { // f(x,y,z) < 0 es dentro
  const n = min.map((m, i) => Math.ceil((max[i] - m) / h) + 1), [nx, ny, nz] = n, val = new Float32Array(nx * ny * nz), id = (x, y, z) => x + nx * (y + ny * z);
  for (let bz = 0; bz < nz; bz += 4) for (let by = 0; by < ny; by += 4) for (let bx = 0; bx < nx; bx += 4) { // por bloques: lejos de la superficie no hace falta afinar
    const v = f(min[0] + (bx + 1.5) * h, min[1] + (by + 1.5) * h, min[2] + (bz + 1.5) * h), far = Math.abs(v) > h * 8;
    for (let z = bz; z < Math.min(nz, bz + 4); z++) for (let y = by; y < Math.min(ny, by + 4); y++) for (let x = bx; x < Math.min(nx, bx + 4); x++) val[id(x, y, z)] = far ? v : f(min[0] + x * h, min[1] + y * h, min[2] + z * h);
  }
  const vid = new Int32Array(nx * ny * nz).fill(-1), pos = [], nor = [], col = [], idx = [], c = new THREE.Color();
  const corner = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1];
  const edges = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) edges.push([a, a | b]);
  const u = new Float32Array(8);
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const o = id(x, y, z); let inside = 0; for (let k = 0; k < 8; k++) { u[k] = val[o + corner[k]]; if (u[k] < 0) inside++; }
    if (!inside || inside === 8) continue;
    let sx = 0, sy = 0, sz = 0, m = 0;
    for (const [a, b] of edges) if ((u[a] < 0) !== (u[b] < 0)) {
      const t = u[a] / (u[a] - u[b]); sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; m++;
    }
    const X = min[0] + (x + sx / m) * h, Y = min[1] + (y + sy / m) * h, Z = min[2] + (z + sz / m) * h, e = h * .6;
    const gx = f(X + e, Y, Z) - f(X - e, Y, Z), gy = f(X, Y + e, Z) - f(X, Y - e, Z), gz = f(X, Y, Z + e) - f(X, Y, Z - e), l = Math.hypot(gx, gy, gz) || 1;
    vid[o] = pos.length / 3; pos.push(X, Y, Z); nor.push(gx / l, gy / l, gz / l); color(c, X, Y, Z); col.push(c.r, c.g, c.b);
  }
  const step = [1, nx, nx * ny];
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const o = id(x, y, z), here = val[o] < 0;
    for (let a = 0; a < 3; a++) {
      const there = val[o + step[a]] < 0; if (here === there) continue;
      const i = step[(a + 1) % 3], j = step[(a + 2) % 3], q = [vid[o - i - j], vid[o - j], vid[o], vid[o - i]]; if (there) q.reverse();
      idx.push(q[0], q[1], q[2], q[0], q[2], q[3]);
    }
  }
  const g = new THREE.BufferGeometry(); g.setIndex(idx);
  for (const [k, a] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3));
  return new THREE.Mesh(g, mat);
}

export const smin = (a, b, k) => { const t = Math.max(0, Math.min(1, .5 + .5 * (b - a) / k)); return b + (a - b) * t - k * t * (1 - t); };
// cadena de falanges: puntos y radio en cada punto
export const chain = (pts, rad) => {
  const S = pts.slice(1).map((b, i) => { const a = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; return { ax:a[0], ay:a[1], az:a[2], dx, dy, dz, l:dx * dx + dy * dy + dz * dz, r:rad[i], dr:rad[i + 1] - rad[i] }; });
  return (x, y, z) => {
    let d = 9;
    for (let i = 0; i < S.length; i++) {
      const s = S[i]; let t = ((x - s.ax) * s.dx + (y - s.ay) * s.dy + (z - s.az) * s.dz) / s.l; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const u = x - s.ax - s.dx * t, v = y - s.ay - s.dy * t, w = z - s.az - s.dz * t, e = Math.sqrt(u * u + v * v + w * w) - s.r - s.dr * t; if (e < d) d = e;
    }
    return d;
  };
};

// Posturas calcadas de dos fotos de referencia. p: articulaciones (nudillo → yema); out: hacia dónde mira la uña.
const F = [.0122, .0102, .0114, .0094, .0101, .0086], T = [.0185, .0128, .0142, .0108, .0115, .0094]; // los dedos se estrechan entre articulaciones
const POSES = {
  // cigarro: se ve la palma, como al llevárselo a la boca; dorso; índice y corazón casi estirados con el pitillo entre ellos, anular y meñique recogidos y el pulgar saliendo de su músculo
  pitillo:{ rz:-.26, ry:2.75, wrist:[.012, -.072, -.006], fingers:[
      { p:[[-.030, .012, 0], [-.042, .050, -.003], [-.047, .076, -.010], [-.049, .095, -.019]], out:[0, .3, 1], r:[.0128,.0108,.0117,.0096,.0102,.0085] },
      { p:[[-.006, .020, .002], [-.008, .064, 0], [-.008, .094, -.009], [-.007, .115, -.020]], out:[0, .3, 1], r:[.0132,.0110,.0120,.0098,.0104,.0087] },
      { p:[[.017, .014, -.001], [.023, .046, -.024], [.022, .030, -.046], [.019, .012, -.044]], out:[0, 0, -1], nail:0, r:[.0124,.0106,.0114,.0095,.0100,.0084] },
      { p:[[.036, .001, -.006], [.044, .026, -.024], [.042, .013, -.042], [.037, .000, -.039]], out:[0, 0, -1], nail:0, r:[.0112,.0096,.0102,.0086,.0090,.0075] },
    ], thumb:{ p:[[-.010, -.052, -.008], [-.046, -.024, -.010], [-.060, .006, -.018], [-.063, .030, -.027]], out:[-1, .1, .55], r:[.022,.0150,.0124,.0096], nail:.95 },
    knob:.0085, arm:[[.012, -.072, -.006], [.004, -.118, -.004], [-.030, -.20, -.028], [-.085, -.31, -.085]],
      lines:[[[-.040, -.006], [-.012, -.004], [.030, -.012]], [[-.040, -.012], [-.012, -.024], [.022, -.038]], [[-.034, -.012], [-.018, -.034], [-.012, -.062]]] },
  // bocadillo: una mano en cada punta (la izquierda es esta en espejo), pulgar por delante y los demás dedos por detrás
  bocata:{ wrist:[.136, -.074, .022], fingers:[
      { p:[[.120, .010, -.022], [.103, .032, -.040], [.081, .041, -.038], [.063, .041, -.026]], nail:0 },
      { p:[[.125, -.010, -.030], [.101, .004, -.053], [.077, .007, -.056], [.057, .007, -.051]], nail:0 },
      { p:[[.125, -.030, -.028], [.102, -.022, -.051], [.080, -.020, -.053], [.063, -.019, -.048]], nail:0 },
      { p:[[.122, -.047, -.018], [.103, -.046, -.040], [.087, -.044, -.044], [.072, -.042, -.041]], k:.88, nail:0 },
    ], thumb:{ p:[[.122, -.066, .034], [.115, -.034, .051], [.093, -.017, .052], [.071, -.011, .048]], out:[.1, .55, 1], r:[.021, .0145, .0122, .0098], nail:.95 },
    arm:[[.136, -.074, .022], [.160, -.108, .050], [.205, -.19, .105], [.26, -.29, .17]] },
};

const cache = {};
export function handModel(pose) {
  if (cache[pose]) return cache[pose];
  const P = POSES[pose], W = P.wrist, five = [...P.fingers, P.thumb];
  const bones = P.fingers.map(f => { // tres falanges con la articulación marcada
    const [a, b, c, d] = f.p, mid = (u, v) => u.map((n, i) => (n + v[i]) / 2);
    return chain([a, mid(a, b), b, mid(b, c), c, d], f.r ?? F.map(r => r * (f.k ?? 1)));
  });
  const thumb = chain([P.thumb.p[0], P.thumb.p[1], P.thumb.p[2], P.thumb.p[3]], P.thumb.r ?? [T[0], T[2], T[3], T[5]]);
  const palm = [...P.fingers.map(f => chain([W, f.p[0]], [.019, .0132])), chain([W, P.thumb.p[1]], [.024, .0135])];
  const web = chain([P.thumb.p[1], P.fingers[0].p[0]], [.009, .009]); // la membrana entre pulgar e índice
  const knobs = P.knob ? P.fingers.map((f, i) => chain([[f.p[0][0], f.p[0][1] - .002, f.p[0][2] + .005], [f.p[0][0], f.p[0][1] + .002, f.p[0][2] + .005]], [P.knob * (1 - i * .07), P.knob * (1 - i * .07)])) : [];
  const arm = chain(P.arm, [.0245, .027, .04, .049]);
  const f = (x, y, z) => {
    let p = arm(x, y, z); for (const c of palm) p = smin(p, c(x, y, z), .014);
    p = smin(p, web(x, y, z), .02);
    let d = 9; for (const c of bones) d = smin(d, c(x, y, z), .0035); d = smin(d, thumb(x, y, z), .003);
    for (const c of knobs) p = smin(p, c(x, y, z), .004);
    return smin(p, d, .009);
  };
  const all = [...five.flatMap(a => a.p), ...P.arm];
  const min = [0, 1, 2].map(i => Math.min(...all.map(p => p[i])) - .055), max = [0, 1, 2].map(i => Math.max(...all.map(p => p[i])) + .055);
  const skin = new THREE.Color(0xd79566), pink = new THREE.Color(0xc5705a), fold = new THREE.Color(0xa9663f);
  const tips = five.map(a => a.p.at(-1)), knuckles = P.fingers.map(f => f.p[0]), joints = five.flatMap(a => [a.p[1], a.p[2]]);
  const near = (list, x, y, z, r) => { let k = 0; for (const t of list) k = Math.max(k, 1 - Math.hypot(x - t[0], y - t[1], z - t[2]) / r); return k; };
  const g = new THREE.Group();
  g.add(mesh(f, min, max, .0022, (c, x, y, z) => { // yemas y nudillos sonrosados, pliegues en las articulaciones
    c.copy(skin).lerp(pink, Math.min(.75, near(tips, x, y, z, .022) * .8 + near(knuckles, x, y, z, .02) * .55 + near(joints, x, y, z, .016) * .35));
    const line = Math.max(0, Math.sin((x * .6 + y) * 1500)) ** 6; c.lerp(fold, near(joints, x, y, z, .0145) * line * .8);
    if (P.lines && z < .004) { let k = 9; for (const L of P.lines) for (let i = 0; i < L.length - 1; i++) { const [ax, ay] = L[i], dx = L[i + 1][0] - ax, dy = L[i + 1][1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); k = Math.min(k, Math.hypot(x - ax - dx * t, y - ay - dy * t)); } c.lerp(fold, Math.max(0, 1 - k / .0028) * .34); } // rayas de la palma
    const n = Math.sin(x * 910 + y * 370) * Math.sin(z * 830 - y * 540); c.multiplyScalar(1 + n * .035); // la piel no es lisa del todo
  }, new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.6 })));
  const nail = new THREE.MeshStandardMaterial({ color:0xe9ad98, roughness:.24 }), V = v => new THREE.Vector3(...v);
  for (const d of P.noNails ? [] : five) { // uñas sobre la última falange
    if (d.nail === 0) continue;
    const a = V(d.p.at(-2)), b = V(d.p.at(-1)), along = b.clone().sub(a).normalize(), n = V(d.out ?? [0, .6, -1]); n.addScaledVector(along, -n.dot(along)).normalize();
    const big = d === P.thumb ? d.nail ?? 1.2 : 1, m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), nail);
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(along, n), along, n)); m.scale.set(.0062 * big, .0088 * big, .0026);
    m.position.copy(b).addScaledVector(along, -.0035).addScaledVector(n, .0074 * big); g.add(m);
  }
  g.rotation.set(0, P.ry ?? 0, P.rz ?? 0);
  return cache[pose] = g;
}

// ---------- bocadillo de barra con jamón, queso y lechuga; bites = mordiscos dados ----------
const loaves = [];
export function bocadillo(bites) {
  if (loaves[bites]) return loaves[bites];
  const xc = [-9, -.072, -.022][bites];
  const edge = (y, z) => xc + .02 * Math.max(0, 1 - (z / .036) ** 2) - .006 * Math.abs(Math.sin(z * 190 + y * 60)) - .003 * Math.abs(Math.sin(y * 260));
  const foot = (x, y, z) => { const dx = (x - (x < -.092 ? -.092 : x > .074 ? .074 : x)) * 1.25, v = y * 1.08, w = z * .92; return Math.sqrt(dx * dx + v * v + w * w) - .036; };
  const p = [0, 0, 0, 0, 0];
  const parts = (x, y, z) => { // corteza de arriba, de abajo, jamón, queso y lechuga
    const s = foot(x, y, z), flat = foot(x, 0, z), wave = .0032 * Math.sin(x * 150 + z * 60) * Math.cos(z * 130);
    const score = y > .012 ? Math.max(0, Math.sin((x + z * .75) * 118) - .82) * .019 : 0;
    const crust = s + score + .0008 * Math.sin(x * 430) * Math.sin(z * 390 + y * 300);
    p[0] = Math.max(crust, .0085 + wave * .5 - y); p[1] = Math.max(crust, y + .0095 - wave * .3);
    p[2] = Math.max(flat - .0045 - .003 * Math.sin(x * 210 + z * 90), Math.abs(y - .0008 - wave) - .0038);
    p[3] = Math.max(flat - .002, Math.abs(y + .0062 - wave * .5) - .0029);
    p[4] = Math.max(flat - .006 - .004 * Math.sin(x * 260 + z * 170), Math.abs(y - .0062 - wave * 1.3) - .0024);
    return p;
  };
  const f = (x, y, z) => { parts(x, y, z); return Math.max(Math.min(p[0], p[1], p[2], p[3], p[4]), edge(y, z) - x); };
  const C = [0xc47a2c, 0xc47a2c, 0xa83a34, 0xf0bc38, 0x6f9a2a].map(h => new THREE.Color(h)), miga = new THREE.Color(0xf4ddae), dark = new THREE.Color(0x8e4d17), pale = new THREE.Color(0xe9bd72), fat = new THREE.Color(0xe8a59a);
  return loaves[bites] = mesh(f, [-.14, -.05, -.055], [.12, .055, .055], .0019, (c, x, y, z) => {
    parts(x, y, z); const i = p.indexOf(Math.min(...p)); c.copy(C[i]);
    if (i === 2) { if (Math.sin(x * 330 + z * 210) * Math.sin(z * 270 - x * 90) > .45) c.copy(fat); return; } // vetas del jamón
    if (i > 2) return;
    const cut = edge(y, z) - x > p[i] - .0016, inside = (i === 0 && y < .0125) || (i === 1 && y > -.0135), deep = foot(x, y, z);
    if (cut && deep < -.0028 || inside && deep < -.0015) return void c.copy(miga);
    if (i === 0) { c.lerp(dark, Math.max(0, Math.min(1, (y - .02) * 40 + .3 * Math.sin(x * 70 + z * 55)))); if (Math.sin((x + z * .75) * 118) > .84 && y > .012) c.copy(pale); }
  }, new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.68 }));
}
