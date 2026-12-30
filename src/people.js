// Los paisanos de la cooperativa: cuerpo y cabeza de una sola superficie lisa, como las manos.
import * as THREE from 'three';
import { mesh, smin, chain } from './hand.js';

const ell = (cx, cy, cz, rx, ry, rz) => (x, y, z) => {
  const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, k0 = Math.sqrt(a * a + b * b + c * c), k1 = Math.sqrt(a * a / (rx * rx) + b * b / (ry * ry) + c * c / (rz * rz));
  return k1 ? k0 * (k0 - 1) / k1 : -Math.min(rx, ry, rz);
};
const union = (list, k) => (x, y, z) => { let d = 9; for (const f of list) d = smin(d, f(x, y, z), k); return d; };
const C = h => new THREE.Color(h), clamp = v => Math.max(0, Math.min(1, v));
const mats = {};
const mat = (rough = .72) => mats[rough] ??= new THREE.MeshStandardMaterial({ vertexColors:true, roughness:rough });
const solidColor = h => mats['c' + h] ??= new THREE.MeshStandardMaterial({ color:h, roughness:.35 });
function add(g, m) { m.castShadow = m.receiveShadow = true; g.add(m); return m; }
const ball = (g, r, color, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = add(g, new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), solidColor(color))); m.position.set(x, y, z); m.scale.set(sx, sy, sz); return m; };
const tube = (g, pts, r, color) => add(g, new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 8, r, 5), solidColor(color)));
const front = (f, x, y) => { let z = .5; while (z > -.1 && f(x, y, z) > 0) z -= .003; return z; }; // dónde queda la piel mirando de frente

function stripes(o) { // rayas (o cuadros) de la camisa, calculadas en la tarjeta gráfica para que no salgan dentadas
  const m = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.8 }), other = C(o.shirt[1]), checks = o.checks ? 1 : 0;
  m.onBeforeCompile = sh => {
    sh.uniforms.raya = { value:other }; sh.uniforms.cuadros = { value:checks };
    sh.vertexShader = 'attribute float camisa; varying float vCamisa; varying vec3 vLocal;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vCamisa = camisa; vLocal = position;');
    sh.fragmentShader = 'uniform vec3 raya; uniform float cuadros; varying float vCamisa; varying vec3 vLocal;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n if (vCamisa > .5) { float h = step(.5, fract(vLocal.y / .056)), v = step(.5, fract((vLocal.x + vLocal.z) / .056)); diffuseColor.rgb = mix(diffuseColor.rgb, raya, mix(h, (h + v) * .5, cuadros)); }');
  };
  m.customProgramCacheKey = () => 'camisa';
  return m;
}

function body(g, o) {
  const F = o.fat, sides = [-1, 1];
  const trunk = union([ell(0, .58, -.02, .15 + F * .07, .12 + F * .02, .13 + F * .05), ell(0, .75, F * .035, .145 + F * .115, .17 + F * .04, .11 + F * .11), ell(0, .93, -.015, .18 + F * .04, .14, .115 + F * (o.alive ? .012 : .045)), ...(o.alive ? [ell(0, .99, -.025, .235, .07, .095)] : [])], o.alive ? .15 : .07);
  const neck = chain([[0, 1.0, -.01], [0, 1.12, 0]], [.058 + F * .02, .052 + F * .02]);
  const L = o.stand ? LIFT : 0; // de pie: las piernas bajan rectas y el resto se sube
  const legs = union(sides.flatMap(s => o.stand ? [chain([[s * .09, .55, -.02], [s * .1, .13, 0]], [.085 + F * .035, .068 + F * .02]), chain([[s * .1, .13, 0], [s * .11, -.27, -.01]], [.062 + F * .014, .044 + F * .006])] : [chain([[s * .09, .55, -.02], [s * .13, .53, .29]], [.085 + F * .035, .068 + F * .02]), chain([[s * .13, .52, .30], [s * .135, .13, .34]], [.062 + F * .014, .044 + F * .006])]), .025);
  const upper = union(sides.map(s => chain([[s * (.17 + F * .05), .98, -.02], o.alive ? [s * (.255 + F * .08), .75, -.01] : [s * (.27 + F * .06), .79, .05]], [.066 + F * (o.alive ? .008 : .024), .05 + F * .014])), .02);
  const X = F * .08, fore = o.alive ? union([chain([[-.255 - X, .75, -.01], [-.275 - X, .53, .045]], [.049 + F * .016, .032 + F * .006]), ell(-.277 - X, .485, .058, .03, .058, .042), chain([[-.252 - X, .505, .07], [-.245 - X, .465, .095]], [.017, .012])], .014) : union(sides.flatMap(s => [chain([[s * (.27 + F * .06), .79, .05], [s * .17, .835, .30]], [.047 + F * .014, .03 + F * .006]), ell(s * .15, .832, .345, .042 + F * .008, .026 + F * .006, .055), chain([[s * .125, .832, .33], [s * .095, .828, .372]], [.018, .012]),
    ...[-1.5, -.5, .5, 1.5].map(i => chain([[s * (.15 + i * .019), .828, .37], [s * (.15 + i * .02), .815, .41]], [.0125 + F * .002, .01]))]), .012);
  const stubs = union(sides.map(s => chain([[s * .13, .97, -.02], [s * (.2 + F * .025), .95, -.015]], [.072, .064])), .02);
  const shoes = union(sides.map(s => ell(s * .137, .065 - L, o.stand ? .05 : .40, .065, .06, .11)), .01), sole = (x, y, z) => Math.max(shoes(x, y, z), .012 - L - y);
  const f = (x, y, z) => { let d = smin(trunk(x, y, z), neck(x, y, z), .035); d = smin(d, legs(x, y, z), .045); if (!o.alive) { d = smin(d, upper(x, y, z), .04); d = smin(d, fore(x, y, z), .016); } else d = smin(d, stubs(x, y, z), .09); return Math.min(d, sole(x, y, z)); };
  const skin = C(o.skin), pants = C(o.pants), seam = pants.clone().multiplyScalar(.6), s1 = C(o.shirt[0]), s2 = C(o.shirt[1]), shoe = C(o.shoes), white = C(0xe9e6dc), vest = o.vest && C(o.vest);
  const m = add(g, mesh(f, [-.46, -L, -.28], [.46, 1.15, .53], o.alive ? .0095 : .0115, (c, x, y, z) => {
    const ax = Math.abs(x), d = [trunk(x, y, z), upper(x, y, z), fore(x, y, z), legs(x, y, z), neck(x, y, z), sole(x, y, z)], part = d.indexOf(Math.min(...d));
    const cloth = () => { // camisa: rayas o cuadros
      c.copy(s1);
    };
    if (part === 5) { c.copy(shoe); if (y < .033) c.copy(white); else if (y > .085 && z > .37 && z < .47 && (Math.floor(z / .016) & 1) && ax > .1 && ax < .175) c.copy(white); return; }
    if (o.mono && part !== 4) { // mono de mecánico: de una pieza, manga y pierna largas
      if (part === 2 && (o.alive ? y < .53 : z > .292)) return void c.copy(skin); // las manos
      c.copy(pants);
      const cuff = part === 2 && (o.alive ? y < .56 : z > .262) || part === 3 && y < .175 && z > .2, belt = part !== 2 && part !== 1 && part !== 3 && y > .665 && y < .69;
      const pocket = part === 0 && z > 0 && Math.abs(y - .915) < .006 && ax > .055 && ax < .135, collar = part === 0 && y > 1.012 - Math.max(0, .06 - ax) * (z > 0 ? 1.2 : 0);
      if (cuff || belt || pocket || collar) c.copy(seam);
      if (part === 0 && z > 0 && ax < .008 && y > .62 && y < 1.03) c.set(0xc9ced4); // la cremallera
      return;
    }
    if (part === 4 || part === 2) return void c.copy(skin);
    if (part === 3) { if (o.shorts && y < .40 && z > .2) c.copy(y < .16 ? white : skin); else c.copy(o.shorts && y < .425 && z > .2 ? seam : pants); return; }
    if (part === 1) return cloth();
    if (o.dungarees) { // mono: cintura, peto y tirantes
      const bib = z > 0 && y < .935 && ax < .165, strap = y >= .9 && Math.abs(ax - (.118 + F * .012)) < .022, back = z < 0 && y < .84;
      if (y < .8 || bib || back || strap) { c.copy(pants); if (bib && (y > .918 || ax > .15) || y > .793 && y < .8 && !bib) c.copy(seam); return; }
      return cloth();
    }
    if (y < .66) return void c.copy(y > .635 ? seam : pants);
    if (vest && !(z > 0 && ax < .025 + clamp(y - .86) * .5)) return void c.copy(vest);
    cloth();
  }, stripes(o)));
  const col = m.geometry.attributes.color, mark = new Float32Array(col.count), near = (a, b) => Math.abs(a - b) < 1e-4;
  for (let i = 0; i < col.count; i++) mark[i] = near(col.getX(i), s1.r) && near(col.getY(i), s1.g) && near(col.getZ(i), s1.b) ? 1 : 0;
  m.geometry.setAttribute('camisa', new THREE.BufferAttribute(mark, 1));
  if (o.alive && o.mono) {
    const dark = C(o.pants).multiplyScalar(.62).getHex();
    for (const s of sides) {
      const lapel = ball(g, .045, dark, s * .058, 1.022, front(f, s * .058, 1.022) + .004, 1.25, .42, .3); lapel.rotation.z = s * .62; lapel.rotation.x = -.5;
      const flap = ball(g, .045, dark, s * .11, .925, front(f, s * .11, .925) + .001, 1, .24, .22); flap.rotation.y = s * .42;
      ball(g, .008, 0xb9bec4, s * .11, .915, front(f, s * .11, .915) + .012, 1, 1, .5);
    }
  }
  if (o.dungarees) for (const s of sides) { const x = s * (.118 + F * .012); ball(g, .019, 0xc9ced4, x, .918, front(f, x, .918), 1, 1, .5); }
  else if (vest) for (const y of [.72, .8, .88]) ball(g, .011, 0x2a1d14, 0, y, front(f, 0, y), 1, 1, .5);
}

export function head(g, o) {
  const F = o.fat, h = new THREE.Group(); h.position.set(0, 1.235, .012); h.rotation.x = .04; g.add(h);
  const skull = ell(0, .012, -.008, .112, .128, .115), ears = [-1, 1].map(s => ell(s * (.116 + F * .012), -.004, -.012, .018, .036, .026));
  const face = union([skull, ell(0, -.045, .012, .095 + F * .045, .082 + F * .012, .095 + F * .012), ...(F > .5 ? [ell(0, -.095, .015, .09, .045, .08), ell(-.062, -.038, .055, .058, .052, .052), ell(.062, -.038, .055, .058, .052, .052)] : [ell(0, -.098, .05, .04, .03, .035)])], .028);
  const nose = union([chain([[0, .022, .1], [0, -.016, .122]], [.011, .019]), ell(0, -.022, .118, .026 + F * .006, .019, .022)], .008);
  const sockets = [-1, 1].map(s => ell(s * .042, .02, .128, .03, .02, .028));
  const f = (x, y, z) => { let d = smin(face(x, y, z), nose(x, y, z), .012); for (const e of ears) d = smin(d, e(x, y, z), .008); if (o.alive) for (const k of sockets) d = Math.max(d, -k(x, y, z)); return d; };
  const skin = C(o.skin), pink = C(0xd9705c), lip = C(0x8f3b30), shade = skin.clone().multiplyScalar(.82), stub = C(0x9a938a);
  add(h, mesh(f, [-.17, -.17, -.15], [.17, .16, .17], o.alive ? .004 : .0052, (c, x, y, z) => {
    c.copy(skin);
    if (o.alive && z > .02) { // ojeras, aletas de la nariz, surcos y barba de dos días
      for (const s of [-1, 1]) { c.lerp(shade, clamp(1 - Math.hypot(x - s * .042, (y - .012) * 1.5) / .042) * .75); c.lerp(lip, clamp(1 - Math.hypot(x - s * .012, y + .034, z - .128) / .009) * .8); c.lerp(shade, clamp(1 - Math.abs(Math.abs(x) - .034 + (y + .05) * .45) / .006) * clamp((-.028 - y) * 60) * clamp((y + .082) * 60) * .5); }
      const beard = clamp((-.038 - y) * 40) * clamp(1.25 - Math.abs(x) / .1) * (1 - clamp(1 - Math.hypot(x, (y + .067) * 2) / .045));
      c.lerp(C(0x2a1c18), beard * (.16 + .2 * clamp(Math.sin(x * 1900) * Math.sin(y * 2100) * Math.sin(z * 1700) * 3)));
    }
    for (const s of [-1, 1]) { c.lerp(pink, clamp(1 - Math.hypot(x - s * .066, y + .036, z - .095) / .045) * o.blush); c.lerp(pink, clamp(1 - Math.hypot(x - s * (.128 + F * .012), y, z) / .03) * .35); }
    c.lerp(pink, clamp(1 - Math.hypot(x, y + .022, z - .14) / .036) * o.blush * 1.3);
    if (o.old) { if (y < -.04 && z > 0) c.lerp(stub, .28 * clamp((-.04 - y) * 30) * (Math.sin(x * 900) * Math.sin(y * 800) > -.2 ? 1 : .4)); if (z > .06 && Math.abs(x) < .06 && (Math.abs(y - .066 - x * x) < .0028 || Math.abs(y - .083 - x * x) < .0025)) c.lerp(shade, .8); }
    if (z > .05) { const smile = -.066 + x * x * 7; if (Math.abs(x) < .038 && Math.abs(y - smile) < .0038) c.copy(lip); else if (Math.abs(x) < .022 && Math.abs(y - smile + .008) < .004) c.lerp(pink, .5); }
  }, mat(.6)));
  for (const s of [-1, 1]) { // ojos, párpados y cejas
    const x = s * .04, y = .018, z = front(f, x, y) - .004;
    ball(h, .0175, 0xf4f1ea, x, y, z, 1.1, .86, .55); ball(h, .0085, o.eyes, x, y - .001, z + .0085, 1, 1, .5); ball(h, .0045, 0x0c0806, x, y - .001, z + .0118, 1, 1, .4); ball(h, .0018, 0xffffff, x + .003, y + .003, z + .0138);
    tube(h, [-1, 0, 1].map(i => [x + i * .019, y + .013 - i * i * .004, z + .011 - i * i * .004]), .0032, o.skin);
    tube(h, [-1, 0, 1].map(i => [x + i * .024, y + (o.alive ? .03 : .038) - i * i * .007 + (o.old ? -.004 : 0), front(f, x + i * .024, y + (o.alive ? .03 : .038)) + .002]), o.old ? .0065 : o.alive ? .0058 : .0048, o.hair);
  }
  if (o.alive) { // boca que se abre al hablar y párpados que pestañean
    const z = front(f, 0, -.068), mouth = ball(h, .02, 0x2c0d0b, 0, -.069, z - .004, 1.15, .02, .35), lip = ball(h, .02, 0xa65345, 0, -.074, z - .001, 1.2, .2, .32);
    const lids = [-1, 1].map(s => ball(h, .0185, o.skin, s * .04, .019, front(f, s * .04, .018) - .003, 1.14, .02, .62));
    g.userData.vivo = { head:h, mouth, lip, lids };
  }
  const tuft = F > .5 ? [ell(-.012, .126, -.004, .07, .028, .07), ell(.034, .126, -.02, .062, .028, .07)] : []; // sin apenas flequillo: el volumen va arriba, hacia atrás
  const shell = union([(x, y, z) => skull(x, y, z) - .012 - .0045 * Math.sin(x * 130 + y * 40) * Math.sin(z * 120 - y * 70), ...tuft], .02);
  const hair = (x, y, z) => { // nace en la frente y baja por los lados y la nuca; las orejas quedan fuera
    const line = .082 + (F > .5 ? .018 : 0) - Math.max(0, Math.min(.135, (.055 - z) * 1.6)) + .006 * Math.sin(x * 120); let d = Math.max(shell(x, y, z), line - y);
    for (const s of [-1, 1]) d = Math.max(d, .034 - Math.hypot(x - s * (.12 + F * .012), y + .004, z + .004)); return d; };
  const base = C(o.hair), light = base.clone().multiplyScalar(1.5);
  add(h, mesh(hair, [-.16, -.09, -.15], [.16, .19, .15], .0062, (c, x, y, z) => c.copy(base).lerp(light, clamp(Math.sin(x * 260 + z * 90) * Math.sin(y * 70 + z * 210)) * .7), mat(.85)));
  if (o.moustache) for (const s of [-1, 1]) add(h, mesh(chain([[s * .004, -.042, .116], [s * .03, -.047, .11], [s * .058, -.064, .09]], [.012, .0105, .004]), [-.08, -.09, .07], [.08, -.02, .14], .003, c => c.copy(base).lerp(light, .3), mat(.85)));
  if (o.glasses) { for (const s of [-1, 1]) { const m = add(h, new THREE.Mesh(new THREE.TorusGeometry(.028, .0028, 5, 20), solidColor(0x26201c))); m.position.set(s * .042, .016, .122); tube(h, [[s * .07, .018, .118], [s * .112, .016, .06], [s * .125, .012, -.01]], .0028, 0x26201c); } tube(h, [[-.014, .022, .124], [0, .028, .128], [.014, .022, .124]], .0028, 0x26201c); }
  if (o.boina) { // la boina
    const b = union([ell(.008, .122, -.022, .15, .036, .145), ell(0, .098, -.004, .114, .034, .116), chain([[.008, .15, -.022], [.014, .178, -.026]], [.008, .006])], .012), col = C(o.boina);
    add(h, mesh(b, [-.17, .05, -.19], [.18, .19, .15], .0055, c => c.copy(col), mat(.95)));
  }
}

export function person(scene, x, z, turn, o) { // sentado y con las manos en la mesa
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = turn; scene.add(g);
  const P = { fat:0, skin:0xd99a72, blush:.3, eyes:0x4a2e1c, shoes:0x4a3426, ...o };
  let up = g; if (P.stand) { up = new THREE.Group(); up.position.y = LIFT; g.add(up); }
  body(up, P); head(up, P);
  if (P.alive) life(g, up, P);
  return g;
}
export const SOTERO_LOOK = { old:true, fat:.15, skin:0xc4835a, blush:.28, hair:0xb4b0a8, moustache:true, boina:0x24262b, shirt:[0x6f7f4a, 0xcfc7a8], checks:true, vest:0x5a4330, pants:0x3b332b, eyes:0x4d5f6b };
export const GORDO_LOOK = { fat:1, skin:0xf0b48e, blush:.45, hair:0x15100d, shirt:[0x2f517f, 0x2f517f], mono:true, pants:0x2f517f, shoes:0x2b2522 };
export const CUENTAS_LOOK = { fat:.35, hair:0x241812, glasses:true, shirt:[0xd9d2bd, 0xcbc3ab], vest:0x394a63, pants:0x2f333b };

// ---------- ladrones: de pie, con camiseta de rayas, gorro y antifaz. Las piernas van aparte para que anden ----------
const LIFT = .36;
export function thief() {
  const g = new THREE.Group(), skin = C(0xd99a72), white = C(0xe8e4d8), black = C(0x1d1d22), pants = C(0x2a2c33), shoe = C(0x18130f);
  const trunk = union([ell(0, .58, -.02, .16, .13, .13), ell(0, .75, 0, .16, .18, .115), ell(0, .93, -.015, .2, .14, .12)], .07), neck = chain([[0, 1.0, -.01], [0, 1.12, 0]], [.06, .053]);
  const arms = union([-1, 1].flatMap(s => [chain([[s * .18, .98, -.02], [s * .29, .77, .03]], [.07, .052]), chain([[s * .29, .77, .03], [s * .19, .84, .27]], [.05, .032]), ell(s * .185, .85, .31, .046, .046, .05)]), .015);
  const up = (x, y, z) => smin(smin(trunk(x, y, z), neck(x, y, z), .035), arms(x, y, z), .03);
  add(g, mesh((x, y, z) => up(x, y - LIFT, z), [-.46, .8, -.22], [.46, 1.52, .4], .0125, (c, x, y, z) => {
    const h = y - LIFT;
    if (neck(x, h, z) < .006 && h > 1.02 || h > .8 && Math.hypot(Math.abs(x) - .185, h - .85, z - .31) < .062) return void c.copy(skin);
    if (h < .62) return void c.copy(h > .595 ? black : pants);
    c.copy(Math.floor(y / .07) & 1 ? black : white);
  }, mat(.8)));
  const legs = [-1, 1].map(s => {
    const pivot = new THREE.Group(); pivot.position.set(s * .095, .93, -.01); g.add(pivot);
    const leg = union([chain([[0, 0, 0], [s * .012, -.42, .012]], [.095, .068]), chain([[s * .012, -.42, .012], [s * .02, -.83, 0]], [.064, .048])], .02), foot = ell(s * .022, -.87, .05, .065, .055, .115);
    add(pivot, mesh((x, y, z) => Math.min(leg(x, y, z), foot(x, y, z)), [-.16, -.95, -.14], [.16, .1, .2], .0125, (c, x, y, z) => c.copy(y < -.815 ? shoe : pants), mat(.85)));
    return pivot;
  });
  const h = new THREE.Group(); head(h, { fat:0, skin:0xd99a72, blush:.2, eyes:0x2c1c12, hair:0x1d1712, old:false, boina:0x17181c });
  h.children[0].position.y += LIFT; g.add(h.children[0]);
  const mask = new THREE.Mesh(new THREE.TorusGeometry(.108, .022, 8, 28), solidColor(0x101014)); mask.position.set(0, 1.25 + LIFT, .01); mask.rotation.x = Math.PI / 2; mask.scale.set(1.04, 1.1, 1.5); g.add(mask);
  return g;
}

// el personaje de las escenas: brazos con hombro y codo, manos abiertas o señalando, grano en piel y tela y sombra en los pliegues
export function arms(parent, o, sx, sy, sleeveColor, thick = 0) {
  const F = o.fat ?? 0, skin = C(o.skin), cloth = C(sleeveColor), cuff = cloth.clone().multiplyScalar(.6);
  return [-1, 1].map(s => {
    const shoulder = new THREE.Group(); shoulder.name = 'brazo'; shoulder.position.set(s * sx, sy, -.015); parent.add(shoulder);
    add(shoulder, mesh(chain([[0, 0, 0], [0, -.23, 0]], [.068 + F * .006 + thick, .05 + F * .012 + thick]), [-.12, -.32, -.12], [.12, .1, .12], .0085, c => c.copy(cloth), mat(.7)));
    const elbow = new THREE.Group(); elbow.name = 'codo'; elbow.position.y = -.23; shoulder.add(elbow);
    const sleeve = chain([[0, 0, 0], [0, -.19, 0]], [.05 + F * .012 + thick, .035 + F * .005 + thick * .5]), palm = ell(0, -.245, 0, .024, .052, .042);
    const part = (hand, name) => {
      const f = union([sleeve, hand], .01), m = mesh(f, [-.11, -.37, -.11], [.11, .09, .11], .0052, (c, x, y, z) => { if (sleeve(x, y, z) > hand(x, y, z) || y < -.205) c.copy(skin); else c.copy(y < -.17 ? cuff : cloth); }, mat(.7));
      m.name = name; add(elbow, m); return m;
    };
    const finger = (i, len) => chain([[0, -.27, i * .02], [0, -.27 - len, i * .024]], [.0125, .0095]), thumb = chain([[0, -.225, .034], [-s * .004, -.268, .062]], [.016, .011]);
    part(union([palm, thumb, ...[-1.5, -.5, .5, 1.5].map(i => finger(i, i > 1 ? .04 : .056))], .007), 'abierta');
    part(union([palm, chain([[0, -.228, .034], [-s * .012, -.272, .032]], [.016, .012]), finger(1, .082), ...[-1.3, -.4, .5].map(i => chain([[0, -.272, i * .019], [-s * .02, -.29, i * .019], [-s * .022, -.264, i * .019]], [.013, .012, .01]))], .006), 'senala').visible = false;
    return { shoulder, elbow, s };
  });
}
export function grain(g) {
  g.traverse(m => {
    if (!m.isMesh) return; const col = m.geometry.attributes.color, pos = m.geometry.attributes.position, nor = m.geometry.attributes.normal;
    if (!col) return;
    for (let i = 0; i < col.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const n = (1 + .07 * Math.sin(x * 410 + z * 130) * Math.sin(y * 370 - z * 290) + .06 * Math.sin(x * 61 + y * 47) * Math.sin(z * 53 - y * 29)) * (.74 + .26 * clamp(nor.getY(i) * .8 + .75));
      col.setXYZ(i, col.getX(i) * n, col.getY(i) * n, col.getZ(i) * n); }
  });
}
function life(g, up, o) {
  up.userData.vivo.arms = arms(up, o, .205 + o.fat * .03, .955, o.mono ? o.pants : o.shirt[0]);
  g.userData.vivo = up.userData.vivo; grain(g);
}
