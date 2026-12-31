import { TOUCH, setupTouch } from './touch.js';
import { ICON } from './uiicons.js';
import * as THREE from 'three';
import { TOOLS, UPGRADES, PARCELS, FARDO_MAX, capacity, robotCap, trailerCap } from './data.js';
import { buildWorld, rand } from './world.js';
import { toolModel, robotModel, tractorModel, trailerModel, paint } from './models.js';
import { createPhysics } from './physics.js';
import { icon, ICONS } from './icons.js';
import { createCoop } from './coop.js';
import { createMusic } from './music.js';
import { SLOT, SOTERO, PAISANOS, animarPaisanos } from './room.js';
import { WHO } from './avatar.js';
import { ragdollStep } from './ragdoll.js';
import { createBreak, BAG } from './break.js';
import { CROW, CROSS, POT, CHEST } from './eggs.js';
import { createSecrets } from './secrets.js';
import { createBoss } from './boss.js';

const $ = id => document.getElementById(id);
const SAVE = 'aceitunas-v3'; // 20 fincas: partida nueva, sin borrar la anterior

// ---------- estado ----------
const fresh = () => ({ money:0, lvl:Object.fromEntries(UPGRADES.map(u => [u.id, 0])), owned:['manos'], tool:'manos',
  bag:0, bagValue:0, parcel:0, taken:PARCELS.map(() => 0), keyReady:0, hasKey:0, time:0, total:0, done:false, eggs:{}, sold:0, gold:0, goldTrees:null, panos:0 }); // panos: finca en la que están puestos, contando desde 1; 0 = guardados
let S = fresh();
// una partida estropeada o tocada a mano nunca debe impedir que el juego arranque: cada dato se comprueba y, si no vale, se queda el inicial
const num = (v, max = 1e15) => typeof v === 'boolean' ? +v : Number.isFinite(v) ? Math.min(max, Math.max(0, v)) : 0;
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
function clean(raw) {
  const s = obj(raw), d = fresh();
  for (const k of ['money', 'bag', 'bagValue', 'keyReady', 'hasKey', 'time', 'total', 'sold', 'gold', 'riding', 'lunch', 'panos']) if (k in s) d[k] = num(s[k]);
  for (const u of UPGRADES) d.lvl[u.id] = Math.floor(num(obj(s.lvl)[u.id], u.max ?? 99));
  if (Array.isArray(s.owned)) d.owned = ['manos', ...TOOLS.map(t => t.id).filter(id => id !== 'manos' && s.owned.includes(id))];
  if (d.owned.includes(s.tool)) d.tool = s.tool;
  d.parcel = Math.floor(num(s.parcel, PARCELS.length - 1)); d.done = s.done === true;
  if (Array.isArray(s.taken)) d.taken = PARCELS.map((_, i) => num(s.taken[i]));
  for (const [k, v] of Object.entries(obj(s.eggs))) if (/^[a-z][a-z0-9]{0,23}$/i.test(k)) d.eggs[k] = num(v);
  if (Array.isArray(s.goldTrees)) d.goldTrees = PARCELS.map((_, i) => Math.floor(num(s.goldTrees[i])));
  return d;
}
try { const s = JSON.parse(localStorage.getItem(SAVE)); if (s) S = clean(s); } catch {}
if (S.riding) { S.money += Math.round(S.riding * (1 + .2 * S.lvl.value)); S.riding = 0; } // lo que llevaban tractor y robots al cerrar, ya cobrado
const PRUEBA = ['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).has('jefe'); // ?jefe
if (PRUEBA) { S = fresh(); S.parcel = PARCELS.length - 1; }
const FINCA = ['localhost', '127.0.0.1'].includes(location.hostname) && +new URLSearchParams(location.search).get('finca') || 0; // ?finca=8: empezar ahí, con dinero y sin guardar
if (FINCA) { S = fresh(); S.parcel = Math.max(0, Math.min(PARCELS.length, Math.floor(FINCA)) - 1); S.money = 1e6; }
const save = () => { if (PRUEBA || FINCA) return; S.riding = riding(); localStorage.setItem(SAVE, JSON.stringify(S)); };

// ---------- escena ----------
const renderer = new THREE.WebGLRenderer({ canvas:$('c'), antialias:true, powerPreference:'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false; renderer.autoClear = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, 1, .08, 420);
camera.rotation.order = 'YXZ';
await Promise.all(['700 40px Fredoka', '600 40px Fredoka', '800 40px Nunito'].map(f => document.fonts.load(f))).catch(() => {}); // los carteles se pintan con estas letras
const W = buildWorld(scene, renderer);
// lo que llevas en la mano se dibuja aparte para que nunca se meta en troncos ni paredes
const view = new THREE.Scene(), viewCam = new THREE.PerspectiveCamera(55, 1, .02, 10);
view.environment = scene.environment; view.environmentIntensity = .9;
{ const l = new THREE.DirectionalLight(0xffeccb, 2.6); l.position.set(1.5, 3, 2); view.add(l, new THREE.HemisphereLight(0xcfe9ff, 0x86793a, .8)); }
const resize = () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = viewCam.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); viewCam.updateProjectionMatrix(); };
addEventListener('resize', resize); resize();
const PH = await createPhysics(W);

// ---------- aceitunas: una malla por olivo, con versión sencilla de lejos ----------
const PER_GROUND = 420, PER_BRANCH = 190, PER = PER_GROUND + PER_BRANCH;
const NEAR = new THREE.SphereGeometry(.05, 10, 7).scale(1, 1.32, 1), FAR = new THREE.IcosahedronGeometry(.055, 0).scale(1, 1.3, 1);
const oliveMat = new THREE.MeshStandardMaterial({ roughness:.24 });
const oliveFar = new THREE.MeshLambertMaterial(), TINY = new THREE.OctahedronGeometry(.062).scale(1, 1.2, 1);
// a lo lejos cada aceituna se engorda un poco, para que se siga viendo que las hay
oliveFar.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed *= clamp(distance((modelMatrix * instanceMatrix[3]).xyz, cameraPosition) / 16., 1., 2.2);'); };
const olives = [], dummy = new THREE.Object3D(), color = new THREE.Color();
const GROUND = 0, BRANCH = 1, FALLING = 2, GONE = 3;
const falling = new Set(), queue = [];
function draw(o) {
  dummy.position.set(o.x, o.y, o.z); dummy.quaternion.copy(o.q); dummy.scale.setScalar(o.state === GONE ? 0 : o.size); dummy.updateMatrix();
  o.tree.mesh.setMatrixAt(o.k, dummy.matrix); o.tree.mesh.instanceMatrix.needsUpdate = true;
}
// solo existen las aceitunas de la finca actual y de la siguiente: así 20 fincas no pesan más que dos
const filled = new Set(), CS = { ground:[0x24131f, 0x43203a, 0x1b1018, 0x5b2743, 0x7c8f24], branch:[0x86a01f, 0x9cb52c, 0x5b2743, 0x24131f, 0x7c8f24] };
function fillParcel(p) {
  const e = new THREE.Euler(); filled.add(p);
  for (const t of W.trees) {
    if (t.parcel !== p) continue;
    t.mesh = new THREE.InstancedMesh(FAR, oliveFar, PER); t.mesh.receiveShadow = true; t.mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(t.x, 1.5, t.z), 7); scene.add(t.mesh);
    t.olives = []; t.reach = 3.2; t.left = PER; const grid = new Set();
    for (let k = 0; k < PER; k++) {
      const o = { k, tree:t, parcel:p, size:rand(.85, 1.18), q:new THREE.Quaternion() };
      if (k < PER_GROUND) {
        let tries = 0, key; // sin montarse unas en otras
        do { const a = rand(0, 6.283), r = .75 + Math.sqrt(rand(0, 1)) * 2.35; o.x = t.x + Math.cos(a) * r; o.z = t.z + Math.sin(a) * r; key = `${Math.round(o.x / .13)},${Math.round(o.z / .13)}`; } while (grid.has(key) && tries++ < 12);
        grid.add(key); o.y = .05; o.state = GROUND; o.q.setFromEuler(e.set(1.57 + rand(-.25, .25), rand(0, 6.28), rand(0, 6.28)));
      } else {
        const q = t.tips[Math.floor(rand(0, t.tips.length))]; o.x = q[0] + rand(-.16, .16); o.y = q[1] - rand(-.06, .18); o.z = q[2] + rand(-.16, .16); o.state = BRANCH; o.q.setFromEuler(e.set(rand(-.3, .3), 0, rand(-.3, .3)));
      }
      olives.push(o); t.olives.push(o);
      t.mesh.setColorAt(k, color.setHex((o.state ? CS.branch : CS.ground)[Math.floor(rand(0, 5))])); draw(o);
    }
    t.mesh.instanceColor.needsUpdate = true;
  }
}
for (const t of W.trees) { t.olives = []; t.reach = 3.2; t.mesh = null; t.left = PER; }
function spawnOlives() {
  const keep = [S.parcel, S.parcel + 1].filter(p => p < PARCELS.length);
  for (const t of W.trees) if (t.mesh && !keep.includes(t.parcel)) { for (const o of t.olives) if (o.body) { PH.remove(o.body); falling.delete(o); } scene.remove(t.mesh); t.mesh.dispose(); t.mesh = null; t.olives = []; }
  for (const p of [...filled]) if (!keep.includes(p)) filled.delete(p);
  olives.splice(0, olives.length, ...olives.filter(o => keep.includes(o.parcel))); queue.splice(0, queue.length, ...queue.filter(o => keep.includes(o.parcel)));
  for (const p of keep) if (!filled.has(p)) fillParcel(p);
}
spawnOlives();
{ let n = S.taken[S.parcel]; for (const o of olives) { if (!n) break; if (o.parcel === S.parcel) { o.state = GONE; o.tree.left--; draw(o); n--; } } } // lo ya cogido al cargar

// barro en El Llano y frío en La Membrilleja: se anda y se trabaja más despacio, y cambia el ambiente
const parcelAt = z => { const i = PARCELS.findIndex(p => z > p.z1); return i < 0 ? PARCELS.length - 1 : i; };
const zoneAt = z => Math.min(4, Math.floor(parcelAt(z) / 4)); // cada 4 fincas cambia el ambiente
const SLOW = [1, .85, .75, .85, .75], ZONE_TXT = ['', 'Barro: andas y trabajas más despacio', 'Frío: el cuerpo tarda en responder', 'Solana: el calor pesa', 'Sierra: cuesta arriba se anda peor'], FOG = [0xb4dcf0, 0xc9b98f, 0xd9e8f4, 0xf2dcb4, 0xbccbe0];
const worth = o => PARCELS[o.parcel].value;
function take(o) { if (o.body) { PH.remove(o.body); o.body = null; } o.state = GONE; falling.delete(o); draw(o); S.taken[o.parcel]++; S.total++; if (--o.tree.left === 0) treeDone(o.tree); return worth(o); }
const MAX_LIVE = 240;
function wake(o, vx, vy, vz) { o.state = FALLING; o.age = 0; o.body = PH.olive(o, vx, vy, vz); falling.add(o); }
function knock(o) { if (o.queued) return; o.queued = true; queue.push(o); }
// si acaba encima de un muro, dentro del remolque o fuera de la finca, vuelve al pie de su olivo: siempre se puede llegar al 100%
function rescue(o) {
  const limit = PARCELS[S.parcel].z1 + .45;
  if (o.y < .3 && Math.abs(o.x) < 17.7 && o.z < 19.6 && o.z > (o.parcel > S.parcel ? PARCELS[o.parcel].z1 + .45 : limit)) return;
  const a = rand(0, 6.283); o.x = o.tree.x + Math.cos(a) * 1.8; o.z = o.tree.z + Math.sin(a) * 1.8; o.y = .05;
}
function runOlives(dt) {
  let n = Math.min(queue.length, MAX_LIVE - falling.size, Math.ceil(260 * dt));
  while (n-- > 0) { const o = queue.shift(); o.queued = false; if (o.state === BRANCH) wake(o, rand(-.9, .9), rand(-.4, .9), rand(-.9, .9)); }
  for (const o of falling) {
    const p = o.body.translation(), r = o.body.rotation(), v = o.body.linvel(); o.x = p.x; o.y = p.y; o.z = p.z; o.q.set(r.x, r.y, r.z, r.w); o.age += dt;
    if (o.age > .5 && (Math.hypot(v.x, v.y, v.z) < .12 || o.age > 6)) { PH.remove(o.body); o.body = null; falling.delete(o); o.state = GROUND; rescue(o); const far = Math.hypot(o.x - o.tree.x, o.z - o.tree.z) + .1; if (far > o.tree.reach) { o.tree.reach = far; o.tree.mesh.boundingSphere.radius = Math.max(7, far + 1); } }
    draw(o);
  }
}
// apartar con los pies, las ruedas o las orugas lo que hay en el suelo
function kick(x, z, r, vx, vz, max = 5) {
  if (falling.size > MAX_LIVE - 40 || Math.hypot(vx, vz) < .4) return;
  for (const o of groundNear(x, z, r, max)) if (o.y < .3) { const a = o.x - x, b = o.z - z, d = Math.hypot(a, b) || 1; wake(o, vx * .45 + a / d * .7, rand(.3, .8), vz * .45 + b / d * .7); }
}
const nearTrees = (x, z, r) => W.trees.filter(t => t.parcel <= S.parcel && Math.hypot(t.x - x, t.z - z) < r); // lo de una parcela cerrada no se toca
function groundNear(x, z, radius, max) {
  const out = [];
  for (const t of W.trees) if (t.parcel <= S.parcel && Math.hypot(t.x - x, t.z - z) < radius + t.reach) for (const o of t.olives)
    if (o.state === GROUND && Math.hypot(o.x - x, o.z - z) < radius) out.push(o);
  return out.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)).slice(0, max);
}
function branchOnRay(origin, dir, reach, radius, max) {
  const out = [], v = new THREE.Vector3();
  for (const t of nearTrees(origin.x, origin.z, reach + 3)) for (const o of t.olives) {
    if (o.state !== BRANCH) continue;
    v.set(o.x - origin.x, o.y - origin.y, o.z - origin.z);
    const along = v.dot(dir);
    if (along < 0 || along > reach) continue;
    const off = v.lengthSq() - along * along;
    if (off < radius * radius) out.push([along + Math.sqrt(off) * 3, o]);
  }
  return out.sort((a, b) => a[0] - b[0]).slice(0, max).map(a => a[1]);
}

// ---------- sonido y avisos ----------
let audio;
function beep(freq, dur = .07, type = 'triangle', vol = .08) {
  if (!audio) return;
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(vol, audio.currentTime);
  g.gain.exponentialRampToValueAtTime(.001, audio.currentTime + dur);
  o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
}
let toastT = 0;
const FRASES = ['¡Buenos días! Buen día para coger aceituna, ¿eh?', 'Primero lo del suelo, que se pasa. Luego ya vareas.', 'Siéntate un rato, hombre, que la aceituna no se va.', 'A la tragaperras ni mirarla. A mí me dejó sin el jornal.'];
let frase = 0, sayT = 0;
function talk() { $('habla').querySelector('p').textContent = FRASES[frase++ % FRASES.length]; $('habla').classList.add('on'); sayT = 4.5; beep(392, .09, 'triangle', .05); }
function toast(text, time = 1.6) { $('toast').textContent = text; $('toast').style.opacity = 1; toastT = time; }

// ---------- jugador ----------
const EYE = .78, STAND = .52, LOW = .14, P = { h:.52, eye:.78, crouch:false, pos:new THREE.Vector3(0, 1.65, 11), yaw:0, pitch:-.08, vy:0, cool:0, swing:0, driving:false, bob:0 };
P.a = PH.actor(PH.capsule(.52, .32), 0, .86, 11);
P.teleport = (x, z) => { P.h = STAND; P.eye = EYE; P.crouch = false; P.vy = 0; P.a.col.setHalfHeight(STAND); P.a.teleport(x, .86, z); P.pos.set(x, .86 + EYE, z); };
function crouch(on) { // cambia también el cuerpo físico, así cabe por huecos bajos; no te levantas si hay techo
  if (on === P.crouch) return; const t = P.a.p, foot = t.y - P.h - .32; if (!on && !PH.fits(t.x, foot + .95, t.z, 0, .24, .72, .24, [P.a.col.handle])) return;
  P.crouch = on; P.h = on ? LOW : STAND; P.a.col.setHalfHeight(P.h); P.a.teleport(t.x, foot + P.h + .32, t.z); P.eye += on ? STAND - LOW : LOW - STAND; if (on) bowed();
}
const keys = {};
let mouse = false;
const playing = () => TOUCH ? $('start').classList.contains('hidden') && !panelOpen() && !modal() && $('fin').classList.contains('hidden') : document.pointerLockElement === $('c');
const stat = () => {
  const t = TOOLS.find(t => t.id === S.tool), L = S.lvl;
  const hand = t.id === 'manos', count = hand ? 1 + L.qty : [t.count, ...t.levels][L['l_' + t.id]];
  return { ...t, count, radius:hand ? t.radius + .06 * L.qty : t.radius, interval:t.interval / (1 + .12 * L.speed) };
};
const bagCap = () => capacity(S.lvl.cap);

let hand = new THREE.Group(); view.add(hand);
const rato = createBreak(view, { beep:(...a) => beep(...a), toast:(...a) => toast(...a) });
function equip(id) {
  if (!S.owned.includes(id)) return;
  S.tool = id; view.remove(hand);
  hand = id === 'manos' ? new THREE.Group() : toolModel(id); view.add(hand); if (id === 'rastrillo') for (const c of [...hand.children]) { const f = hand.userData.f ??= hand.add(new THREE.Group()).children.at(-1); f.rotation.y = Math.PI; f.add(c); } // a mano no se ve nada, como en el original
  const rest = { rastrillo:[.3, -.42, -.42, -1.42, .1], vara:[.3, -.5, -.35, -.98, .16], vareador:[.32, -.55, -.35, -1.0, .14], rulo:[.28, -.4, -.5, -1.42, .08], aspiradora:[.3, -.3, -.28, -1.38, .1], vibrador:[.36, -.52, -.75, -1.2, .1] }[id] || [0, 0, 0, 0, 0];
  hand.userData.rest = rest; hud();
}
// aceitunas recogidas que vuelan hacia ti, y las que echas al remolque
const flyers = [], flyMesh = new THREE.InstancedMesh(NEAR, new THREE.MeshStandardMaterial({ color:0x3a1c30, roughness:.24 }), 120), coinMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(.1, .1, .025, 22), paint(0xf5b82e, .22, .8), 40);
for (const m of [flyMesh, coinMesh]) { m.frustumCulled = false; m.count = 0; scene.add(m); }
const fly = (from, to, time, arc, coin = false, wait = 0) => { if (flyers.length < 150) flyers.push({ from, to, time, arc, coin, t:-wait, s:Math.random() * 6 }); };
function runFlyers(dt) {
  let a = 0, b = 0; const v = new THREE.Vector3();
  for (let i = flyers.length - 1; i >= 0; i--) {
    const f = flyers[i]; f.t += dt; const k = f.t / f.time; if (k >= 1) { flyers.splice(i, 1); continue; } if (k < 0) continue;
    v.copy(f.from).lerp(f.to === 'me' ? new THREE.Vector3(P.pos.x, P.pos.y - .75, P.pos.z) : f.to, k); v.y += Math.sin(k * Math.PI) * f.arc;
    dummy.position.copy(v); dummy.rotation.set(f.coin ? 1.57 : f.s + k * 6, f.s, f.coin ? f.s + k * 9 : 0); dummy.scale.setScalar(f.to === 'me' ? 1 - k * .5 : f.coin ? 1 - k ** 6 : 1); dummy.updateMatrix();
    if (f.coin) { if (b < 40) coinMesh.setMatrixAt(b++, dummy.matrix); } else if (a < 120) flyMesh.setMatrixAt(a++, dummy.matrix);
  }
  flyMesh.count = a; coinMesh.count = b; flyMesh.instanceMatrix.needsUpdate = coinMesh.instanceMatrix.needsUpdate = true;
}
function pour(from, n) { // al remolque, por arriba, y salen monedas
  S.sold = (S.sold + n) % 3000;
  const W0 = nearDump(from); for (let i = 0; i < Math.min(n, 45); i++) fly(from.clone().add(new THREE.Vector3(rand(-.15, .15), rand(-.1, .1), rand(-.15, .15))), new THREE.Vector3(W0.x + rand(-1.2, 1.2), .95, W0.z + rand(-.6, .6)), .75, 1.5, false, i * .014);
  for (let i = 0; i < Math.min(12, 2 + n / 8); i++) { const a = rand(0, 6.28); fly(new THREE.Vector3(W0.x, 1.2, W0.z), new THREE.Vector3(W0.x + Math.cos(a) * .8, 1.75, W0.z + Math.sin(a) * .6), .8, 1.1, true, .6 + i * .04); }
}

// racha: cada aceituna recogida seguida de otra en menos de 1,6 s sube el tono y el contador
const streak = { n:0, t:-9 };
function bump() { const now = performance.now() / 1000; streak.n = now - streak.t < 1.6 ? streak.n + 1 : 1; streak.t = now; }
function collect(list) {
  const n = Math.min(list.length, boss.phase === 'ultima' && boss.spare() === 1 ? 1 : bagCap() - S.bag, boss.spare()); // la última no la coge ninguna herramienta, y entra aunque la espuerta esté llena
  for (let i = 0; i < n; i++) { const o = list[i]; if (i < 24) fly(new THREE.Vector3(o.x, o.y, o.z), 'me', .24 + i * .006, .25); S.bagValue += take(o); S.bag++; }
  if (n) { bump(); beep(420 + Math.min(streak.n, 14) * 38 + Math.random() * 60); }
  return n;
}
const fullWarn = () => { toast('Espuerta llena: llévalas al remolque'); beep(150, .2, 'square'); };

function useTool() {
  const t = stat(), dir = camera.getWorldDirection(new THREE.Vector3()), from = camera.position;
  P.cool = t.interval; P.swing = 1;
  if (secrets.hit()) { P.cool = Math.max(P.cool, .3); return; }
  if (!saw.pot && (t.id === 'rastrillo' || t.id === 'vara')) { // la maceta solo se vuelca de un golpe de rastrillo o de vara
    const v = new THREE.Vector3(POT.x - from.x, .3 - from.y, POT.z - from.z), along = v.dot(dir);
    if (along > 0 && along < 3.6 && v.lengthSq() - along * along < .12) { saw.pot = 1; beep(260, .12, 'sawtooth', .09); toast('¡Debajo había algo!', 1.6); syncEggs(); }
  }
  if (t.on === 'trunk') {
    const tree = nearTrees(P.pos.x, P.pos.z, t.reach).find(tr => (tr.x - from.x) * dir.x + (tr.z - from.z) * dir.z > 0);
    if (!tree) return;
    hitTree(from, dir, t.reach, tree); tree.olives.filter(o => o.state === BRANCH).slice(0, t.count).forEach(knock);
    beep(70, .5, 'sawtooth', .12); return;
  }
  // ramas
  if (t.on === 'tree' || t.on === 'both') {
    const hit = branchOnRay(from, dir, t.reach, t.radius, t.count);
    if (t.id === 'vara' && !hit.length && hitTractor(from, dir)) return;
    if (t.on === 'tree') hitTree(from, dir, t.reach, hit[0]?.tree);
    if (hit.length) {
      if (t.on === 'tree') { hit.forEach(knock); beep(220 + Math.random() * 80, .06, 'square', .05); return; }
      if (hit[0].y < 4.6) { if (!collect(hit)) fullWarn(); return; }
    }
  }
  if (t.on === 'ground' && t.id !== 'rulo') { // lo que tengas en la mira y a mano se coge como con la mano, también si está en una rama; el rulo solo rueda por el suelo
    const q = branchOnRay(from, dir, 3.2, .3 + .06 * S.lvl.qty, 1 + S.lvl.qty);
    if (q.length) { if (!collect(q)) fullWarn(); return; }
  }
  // suelo
  if ((t.on === 'ground' || t.on === 'both') && dir.y < -.05) {
    const k = from.y / -dir.y, x = from.x + dir.x * k, z = from.z + dir.z * k;
    if (Math.hypot(x - from.x, z - from.z) > t.reach) return;
    if (E.gold.visible && Math.hypot(x - E.gold.position.x, z - E.gold.position.z) < t.radius + .2) return takeGold();
    if (t.id === 'rastrillo') dig(x, z);
    const list = groundNear(x, z, t.radius, t.count);
    if (list.length && !collect(list)) fullWarn();
    if (t.id === 'rastrillo') kick(x, z, t.radius * 1.1, -dir.x * 3, -dir.z * 3, 8);
  }
}

function sell(n, value) {
  const gain = Math.round(value * (1 + .2 * S.lvl.value));
  S.money += gain;
  if (gain) { toast(`+${gain} €`); beep(880, .1); setTimeout(() => beep(1320, .15), 80); }
  return gain;
}

// objeto al que se mira, para la tecla E
function context() {
  if (boss.frozen) return null;
  const dir = camera.getWorldDirection(new THREE.Vector3());
  const facing = p => { const v = p.clone().sub(camera.position); const d = v.length(); return { d, dot:v.divideScalar(d).dot(dir) }; };
  if (P.driving) {
    if (T.load && Math.hypot(T.g.position.x - nearDump(T.g.position).x, T.g.position.z - nearDump(T.g.position).z) < 5.5)
      return { text:`E: descargar el tractor (${T.load})`, run:() => { pour(T.trailer.position.clone().setY(1.3), T.load); sell(T.load, T.value); T.load = 0; T.value = 0; } };
    return { text:'E: bajar del tractor', run:dismount };
  }
  if (S.keyReady) { const b = W.box.position, f = facing(new THREE.Vector3(b.x, 1.1, b.z)); if (f.d < 3.2 && f.dot > .75) return { text:'E: coger la llave', run:takeKey }; }
  if (S.hasKey && Math.abs(P.pos.x) < 3 && Math.abs(P.pos.z - PARCELS[S.parcel].z1) < 2.6) return { text:'E: abrir la cancela', run:openNext };
  const well = facing(nearDump(P.pos).clone().setY(1));
  if (well.d < 4.2 && well.dot > .55) { const c = secrets.deliver('remolque'); if (c) return c; }
  if (well.d < 4.2 && well.dot > .55)
    return S.bag ? { text:`E: echar ${S.bag} ${S.bag === 1 ? 'aceituna' : 'aceitunas'} al remolque`, run:() => { pour(P.pos.clone().setY(P.pos.y - .4), S.bag); sell(S.bag, S.bagValue); S.bag = 0; S.bagValue = 0; } }
                 : { text:'El remolque. Echa aquí las aceitunas y te las pagan.' };
  { const v = new THREE.Vector3(), near = (o, r, y = .2) => { const f = facing(v.set(o.x, y, o.z)); return f.d < r && f.dot > .86 || Math.hypot(o.x - P.pos.x, o.z - P.pos.z) < Math.min(1.2, r * .5); };
    if (!rato.hint() && near(BAG, 2.4, .65)) { const tramo = S.parcel; return S.lunch === tramo ? { text:'Ya has almorzado en este tramo' } : { text:'E: almorzar', run:() => rato.lunch(() => { S.lunch = tramo; save(); }) }; } // una vez por tramo
    if (P.pos.z > 15.2 && Math.hypot(P.pos.x - SOTERO.x, P.pos.z - SOTERO.z) < 3.4) { const c = secrets.deliver('mesa'); if (c) return c; }
    if (P.pos.z > 15.2 && near(SOTERO, 2.3, 1.2)) return { text:'E: hablar con Sotero', run:talk };
    if (P.pos.z > 15.2 && near(SLOT, 2.4, 1.15)) return { text:'E: jugar a la tragaperras', run:() => openCoop(() => coop.slot()) };
    if (E.gold.visible && near(E.gold.position, 3.2)) return { text:'E: ¡una aceituna de oro!', run:takeGold };
    const st = E.stones.find(q => !q.away); if (st && near({ x:st.from[0] * .5 - 8.1, z:st.from[2] }, 1.9)) return { text:'E: apartar la piedra', run:moveStone };
    if (!st && E.bag.visible && near(E.bag.position, 1.9)) return { text:'E: coger la talega', run:() => found('talega', 6000, 'La talega del abuelo.') };
    if (E.key.visible && near(POT, 3.2, .05)) return { text:'E: coger la llave', run:() => { S.eggs.llave = 1; toast('Una llave antigua. ¿Qué abrirá?', 2.5); beep(1400, .15); syncEggs(); save(); } };
    if (!S.eggs.arca && near(CHEST, 2.6, .4)) return S.eggs.llave ? { text:'E: abrir el arcón', run:() => found('arca', 250, 'El arcón de la abuela.') } : { text:'Un arcón cerrado con llave' };
    if (E.purse.visible && near(E.purse.position, 2.8)) return { text:'E: coger la bolsa', run:() => found('espanta', 1000, 'Propina del espantapájaros.') };
    if (E.tin.visible && near(E.tin.position, 2.8)) return { text:'E: abrir la caja de galletas', run:() => found('lata', 5000, 'Hilos, agujas… ¡y billetes!') }; }
  for (const s of W.stands) {
    const f = facing(s.pos);
    if (f.d < 4 && f.dot > .9) {
      const t = TOOLS.find(t => t.id === s.id);
      if (S.owned.includes(t.id)) return { text:`${t.name}: ya la tienes` };
      return { text:`E: comprar ${t.name} (${t.price} €). ${t.desc}`, run:() => {
        if (S.money < t.price) return toast('No te llega');
        S.money -= t.price; S.owned.push(t.id); S.lvl['get_' + t.id] = 1; refreshStands(); equip(t.id); toast(`¡${t.name}!`); beep(660, .25);
      } };
    }
  }
  if (S.lvl.tractor && P.pos.distanceTo(T.g.position.clone().setY(1.65)) < 3.5) return { text:'E: subir al tractor', run:mount };
  { const c = secrets.context(); if (c) return c; }
  if (S.lvl.fardos && S.panos) {
    const tree = nearTrees(P.pos.x, P.pos.z, 3.6).find(netOn);
    if (tree) {
      const list = tree.olives.filter(o => o.state === GROUND && Math.hypot(o.x - tree.x, o.z - tree.z) < 2.75);
      if (list.length && dir.y < -.35) return { text:`E: vaciar fardo (${Math.min(list.length, FARDO_MAX)})`, run:() => { if (performance.now() - fardoAt < 2500) return toast('La lona aún se está recogiendo', .8); fardoAt = performance.now(); if (!collect(list.slice(0, FARDO_MAX)) && boss.spare()) fullWarn(); } };
    }
  }
  return null;
}

// ---------- robots ----------
const bots = [];
const netOn = t => !!S.lvl.fardos && S.panos === t.parcel + 1; // los paños solo están donde los has puesto
let fardoAt = -1e9; // los fardos no se pueden vaciar machacando la E
function makeBot(kind) {
  const g = robotModel(kind), n = bots.length; g.position.set(2.6 - (n % 7) * 1.1, 0, W.dump.z + 1.7 + Math.floor(n / 7) * 1.1); scene.add(g);
  bots.push({ g, kind, a:PH.actor(PH.cylinder(.42, .47), g.position.x, .46, g.position.z), load:0, value:0, target:null, t:0, stuck:0, side:1, yaw:0, arm:g.getObjectByName('brazo') });
}
function syncBots() {
  for (const [kind, id] of [['suelo', 'rSuelo'], ['ramas', 'rRamas']])
    while (bots.filter(b => b.kind === kind).length < S.lvl[id]) makeBot(kind);
}
function steer(b, x, z, dt, stop) {
  const p = b.g.position, d = Math.hypot(x - p.x, z - p.z); if (d <= stop) { b.stuck = 0; return true; }
  { // para cambiar de parcela pasa por la cancela más cercana, cada sentido por su carril, y no gira hasta haber salido
    const dir = Math.sign(z - p.z) || 1, lane = -dir * 1.05; let gate = null;
    for (let i = 0; i < PARCELS.length - 1; i++) { const gz = PARCELS[i].z1, past = (p.z - gz) * dir; if ((z - gz) * dir > 0 && (past < 0 || past < .9 && Math.abs(p.x) < 2.1) && (gate === null || Math.abs(p.z - gz) < Math.abs(p.z - gate))) gate = gz; }
    if (gate !== null) { const lined = Math.abs(p.x - lane) < .4 || (p.z - gate) * dir > -.9 && Math.abs(p.x) < 2; x = lane; z = gate + dir * (lined ? 1.5 : -1.5); }
  }
  for (const { m:q } of W.dumps) { // rodea el remolque por el lado más corto en vez de empujarlo
    const c = q.position; if (Math.abs(c.z - p.z) > 9 || c.z < PARCELS[S.parcel].z1 || Math.hypot(x - c.x, z - c.z) < 1) continue;
    const X0 = c.x - 3.7, X1 = c.x + 3.5, H = 1.6, ex = x - p.x, ez = z - p.z; let lo = 0, hi = 1;
    for (const [o, e, a, b] of [[p.x, ex, X0, X1], [p.z, ez, c.z - H, c.z + H]]) { if (Math.abs(e) < 1e-6) { if (o <= a || o >= b) hi = -1; continue; } const u = (a - o) / e, v = (b - o) / e; lo = Math.max(lo, Math.min(u, v)); hi = Math.min(hi, Math.max(u, v)); }
    if (hi - lo < .02) continue;
    const xs = Math.abs(p.x - X0) + Math.abs(x - X0) < Math.abs(p.x - X1) + Math.abs(x - X1) ? X0 - .25 : X1 + .25, sg = Math.sign(p.z - c.z) || 1;
    if (Math.abs(p.x - xs) > .3) { x = xs; z = c.z + sg * (H + .25); if (p.x > X0 && p.x < X1 && Math.abs(p.z - c.z) < H + .1) z = c.z + sg * (H + .6); } else { x = xs; z = c.z + (Math.sign(z - c.z) || 1) * (H + .4); }
  }
  let ax = x - p.x, az = z - p.z; const len = Math.hypot(ax, az) || 1, step = Math.min(len, 2.4 * (1 + .2 * S.lvl.rVel) * dt) * SLOW[zoneAt(p.z)]; ax /= len; az /= len;
  for (const c of W.trunks) { const dx = c.x - p.x, dz = c.z - p.z, q = Math.hypot(dx, dz); if (q < 1.7 && q < len && (dx * ax + dz * az) / q > .3) { const sd = Math.sign(ax * dz - az * dx) || 1; ax += dz / q * sd * 1.1; az -= dx / q * sd * 1.1; } } // rodea los troncos
  if (b.stuck > .6) { const k = ax; ax = -az * b.side; az = k * b.side; if (b.stuck > 1.5) { b.stuck = 0; b.side *= -1; } else b.stuck += dt; }
  const l = Math.hypot(ax, az) || 1, m = b.a.move(ax / l * step, 0, az / l * step); if (Math.hypot(m.mx, m.mz) < step * .3) b.stuck += dt; else if (b.stuck < .6) b.stuck = 0;
  p.x = m.x; p.z = m.z; let dy = Math.atan2(ax, az) - b.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); b.yaw += dy * Math.min(1, dt * 7); b.g.rotation.y = b.yaw; b.g.position.y = Math.abs(Math.sin(performance.now() / 90)) * .008;
  if (b.kind === 'ramas' || b.load >= robotCap(S.lvl.rCap)) kick(p.x + ax * .4, p.z + az * .4, .42, ax / l * 1.5, az / l * 1.5, 2); return false;
}
// una aceituna pegada al remolque se coge desde el borde: la ruta que lo rodea no deja acercarse más
function besideDump(o) {
  for (const { m:q } of W.dumps) { const c = q.position, X0 = c.x - 3.7, X1 = c.x + 3.5, H = 1.6; if (o.x > X0 - .1 && o.x < X1 + .1 && Math.abs(o.z - c.z) < H + .1) return { x:o.x, z:c.z + (o.z < c.z ? -1 : 1) * (H + .3), stop:.5 }; }
  return { x:o.x, z:o.z, stop:.8 };
}
// si en 8 s no se acerca a lo que persigue, lo deja un rato y va a por otra
function giveUp(b, dt) {
  const o = b.target, d = dist(o, b.g.position); if (b.chase !== o || d < b.best - .3) { b.chase = o; b.best = d; b.idle = 0; return false; }
  if ((b.idle += dt) < 8) return false; o.skip = performance.now() + 20000; b.target = b.chase = null; b.stuck = 0; return true;
}
function runBots(dt) {
  if (boss.frozen) return;
  for (const b of bots) {
    if (b.kind === 'suelo') {
      const cap = robotCap(S.lvl.rCap);
      if (b.load < cap) {
        if (!b.target || b.target.state !== GROUND) { const now = performance.now(), free = o => o.state === GROUND && !(o.skip > now); b.target = closest(b.g.position, o => free(o) && !bots.some(x => x !== b && x.kind === 'suelo' && x.target && Math.hypot(x.target.x - o.x, x.target.z - o.z) < 2.2)) || closest(b.g.position, free) || closest(b.g.position, o => o.state === GROUND); }
        if (b.target) {
          const at = besideDump(b.target);
          if (!steer(b, at.x, at.z, dt, at.stop)) giveUp(b, dt); else if ((b.t += dt) > .4) {
            b.t = 0; b.chase = null;
            for (const o of groundNear(b.target.x, b.target.z, .9, Math.min(10, cap - b.load, boss.spare()))) { fly(new THREE.Vector3(o.x, o.y, o.z), new THREE.Vector3(b.g.position.x, .98, b.g.position.z), .3, .5); b.value += take(o); b.load++; }
          }
          continue;
        }
      }
      const d = b.load ? robotDump(b.g.position) : null;
      if (d && steer(b, d.x, d.z, dt, 2.45)) { pour(b.g.position.clone().setY(1.1), b.load); sell(b.load, b.value); b.load = 0; b.value = 0; }
    } else {
      const t = b.target?.olives.some(o => o.state === BRANCH) ? b.target
        : (b.target = W.trees.filter(t => t.parcel <= S.parcel && !bots.some(x => x !== b && x.target === t) && t.olives.some(o => o.state === BRANCH))
          .sort((a, c) => dist(a, b.g.position) - dist(c, b.g.position))[0]);
      if (!t) { const [x, z] = corner(b); steer(b, x, z, dt, .5); continue; } // sin olivos que varear: a la esquina, para no estorbar al tractor
      if (steer(b, t.x + 1.1, t.z + 1.1, dt, .35) && (b.t += dt) > 1.08 / (1 + .2 * S.lvl.rVel)) {
        b.t = 0; t.olives.filter(o => o.state === BRANCH).slice(0, 8).forEach(knock); if (b.arm) b.arm.rotation.z = rand(-.25, .25);
      }
    }
  }
}
// aparcamiento de los vareadores: en fila contra el muro, junto a la entrada de la finca y lejos del remolque
const corner = b => [-16.6, (S.parcel ? PARCELS[S.parcel].z0 : -1) - 1.6 - bots.filter(x => x.kind === 'ramas').indexOf(b) * 1.05];
const dist = (a, p) => Math.hypot(a.x - p.x, a.z - p.z);
function closest(p, test) {
  let best = null, bd = 1e9;
  for (const t of W.trees) {
    if (t.parcel > S.parcel || dist(t, p) - t.reach > bd) continue;
    for (const o of t.olives) if (test(o)) { const d = dist(o, p); if (d < bd) { bd = d; best = o; } }
  }
  return best;
}

// ---------- tractor articulado con remolque ----------
const T = { g:tractorModel(), trailer:trailerModel(), speed:0, yaw:Math.PI, tyaw:Math.PI, load:0, value:0 };
T.g.position.set(12.4, 0, 8); scene.add(T.g, T.trailer);
T.heap = new THREE.InstancedMesh(NEAR, oliveMat.clone(), 420); T.heap.material.color.setHex(0x3a1c30); T.heap.frustumCulled = false; T.trailer.add(T.heap);
for (let i = 0; i < 420; i++) { dummy.position.set(rand(-.73, .73), .72 + i / 420 * .5, -2 + rand(-.92, .92)); dummy.rotation.set(rand(0, 6), rand(0, 6), 0); dummy.scale.setScalar(1.35); dummy.updateMatrix(); T.heap.setMatrixAt(i, dummy.matrix); }
// un montón por remolque: un bloque que crece y una capa de aceitunas encima, copetuda al llenarse
const TOPN = 620, topM = new THREE.InstancedMesh(NEAR, T.heap.material, TOPN), massG = new THREE.BoxGeometry(3.22, 1, 1.9).translate(0, .5, 0), massM = new THREE.MeshStandardMaterial({ color:0x24131c, roughness:.6 });
for (let i = 0; i < TOPN; i++) { const x = rand(-1.55, 1.55), z = rand(-.9, .9); dummy.position.set(x, rand(-.02, .05) + .2 * Math.max(0, 1 - (x / 1.6) ** 2) * Math.max(0, 1 - (z / .95) ** 2), z); dummy.rotation.set(rand(0, 6), rand(0, 6), 0); dummy.scale.setScalar(1.45); dummy.updateMatrix(); topM.setMatrixAt(i, dummy.matrix); }
const heaps = W.dumps.map(({ m:r, p }) => { const mass = new THREE.Mesh(massG, massM), top = new THREE.InstancedMesh(NEAR, T.heap.material, TOPN); top.instanceMatrix = topM.instanceMatrix; mass.position.y = .72; mass.receiveShadow = top.receiveShadow = true; mass.visible = top.visible = false; top.frustumCulled = false; r.add(mass, top); return { mass, top, p }; });
function fillHeaps() {
  heaps.forEach(h => { const p = h.p, f = p < S.parcel ? 1 : p === S.parcel ? Math.min(1, S.taken[p] / total(p)) : 0; h.mass.visible = h.top.visible = f > 0; h.mass.scale.y = .02 + f * .72; h.top.position.y = .74 + f * .72; h.top.count = Math.ceil(TOPN * Math.min(1, .08 + f * 4)); });
}
const closestDump = (from, list) => list.map(d => d.m.position).reduce((a, b) => Math.abs(b.z - from.z) < Math.abs(a.z - from.z) ? b : a);
const nearDump = from => closestDump(from, W.dumps.filter(d => d.p <= S.parcel)); // el remolque que tengas más cerca
const robotDump = from => closestDump(from, W.dumps.filter(d => d.p === S.parcel)); // los robots no se van a otra finca a descargar
T.a = PH.actor(PH.cuboid(.95, .7, 1.54), 0, .75, 0); T.b = PH.actor(PH.cuboid(1.05, .6, 1.09), 0, .75, 0);
const hitch = (p, y) => [p.x - Math.sin(y) * 1.25, p.z - Math.cos(y) * 1.25];
const center = (p, y, k) => [p.x + Math.sin(y) * k, p.z + Math.cos(y) * k];
function placeTractor() {
  const p = T.g.position, [hx, hz] = hitch(p, T.yaw), [ax, az] = center(p, T.yaw, .5), [bx, bz] = center({ x:hx, z:hz }, T.tyaw, -2);
  T.g.rotation.y = T.yaw; T.trailer.position.set(hx, 0, hz); T.trailer.rotation.y = T.tyaw;
  for (const [o, x, z, y] of [[T.a, ax, az, T.yaw], [T.b, bx, bz, T.tyaw]]) { o.body.setNextKinematicTranslation({ x, y:.75, z }); o.body.setNextKinematicRotation(PH.yawQ(y)); }
}
function tractorFits(p, yaw, tyaw) {
  const [ax, az] = center(p, yaw, .5), h = hitch(p, yaw), [bx, bz] = center({ x:h[0], z:h[1] }, tyaw, -2), own = [T.a.col.handle, T.b.col.handle, P.a.col.handle, ...bots.map(b => b.a.col.handle)]; // los robots no lo frenan: los aparta
  return PH.fits(ax, .8, az, yaw, .92, .6, 1.5, own) && PH.fits(bx, .8, bz, tyaw, 1.02, .5, 1.05, own);
}
// aparta a los robots que pilla por delante; si no tienen hueco, pasa sin engancharse
function shoveBots() {
  const own = [T.a.col.handle, T.b.col.handle, P.a.col.handle];
  for (const b of bots) for (const [q, yaw, k, hx, hz] of [[T.g.position, T.yaw, .5, .95, 1.54], [T.trailer.position, T.tyaw, -2, 1.05, 1.09]]) {
    const [cx, cz] = center(q, yaw, k), g = b.g.position, dx = g.x - cx, dz = g.z - cz, sn = Math.sin(yaw), cs = Math.cos(yaw), side = dx * cs - dz * sn, along = dx * sn + dz * cs;
    if (Math.abs(side) > hx + .45 || Math.abs(along) > hz + .45) continue;
    const s1 = Math.sign(side) || 1;
    for (const sd of [s1, -s1]) { const m = sd * (hx + .5) - side, x = g.x + cs * m, z = g.z - sn * m; if (Math.abs(m) < 1.6 && PH.fits(x, .6, z, 0, .4, .4, .4, [...own, ...bots.map(o => o.a.col.handle)])) { b.a.teleport(x, .46, z); g.x = x; g.z = z; break; } }
  }
}
// el sitio libre más cercano (como mucho a 1,5 m: no puede cruzar un muro) desde el que se puede avanzar o retroceder
function freeTractor(dirX = 0, dirZ = 0, gas = 0) {
  const p = T.g.position;
  for (const [run, both] of gas ? [[1.5 * gas, 0], [.8 * gas, 0], [1.2, 1], [.6, 1]] : [[1.2, 1], [.6, 1]]) for (const r of [.15, .3, .5, .7, .9, 1.2, 1.5]) for (const w of [0, .2, -.2, .45, -.45, .8, -.8]) for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, yaw = T.yaw + w; if (Math.cos(a) * dirX + Math.sin(a) * dirZ < 0) continue;
    for (const ty of [T.tyaw, yaw]) if (tractorFits({ x, z }, yaw, ty) && (both ? [run, -run] : [run]).some(d => [.5, 1].every(k => tractorFits({ x:x + Math.sin(yaw) * d * k, z:z + Math.cos(yaw) * d * k }, yaw, ty)))) {
      if (P.driving) P.yaw += yaw - T.yaw; p.x = x; p.z = z; T.yaw = yaw; T.tyaw = ty; T.speed = 0; T.jam = 0; placeTractor(); shoveBots(); return true; }
  }
  return false;
}
// a varazos también se mueve: hacia donde miras
function hitTractor(from, dir) {
  if (!S.lvl.tractor || P.driving) return false;
  const near = [center(T.g.position, T.yaw, .5), center(T.trailer.position, T.tyaw, -2)].some(([x, z]) => { const vx = x - from.x, vz = z - from.z, d = Math.hypot(vx, vz), l = Math.hypot(dir.x, dir.z) || 1; return d < 3.6 && (vx * dir.x + vz * dir.z) / (d * l) > .75; });
  if (!near) return false;
  const l = Math.hypot(dir.x, dir.z) || 1, dx = dir.x / l, dz = dir.z / l, p = T.g.position; let moved = 0;
  for (let i = 0; i < 6; i++) { const x = p.x + dx * .1, z = p.z + dz * .1; if (!tractorFits({ x, z }, T.yaw, T.tyaw)) break; p.x = x; p.z = z; moved++; }
  if (moved < 2) freeTractor(dx, dz) || freeTractor(); else { placeTractor(); shoveBots(); }
  beep(95, .18, 'square', .08); return true;
}
function mount() { crouch(false); rato.stop(); P.driving = true; P.yaw = T.yaw + Math.PI; P.pitch = -.2; P.a.enable(false); hand.visible = false; }
function dismount() {
  for (const [k, back] of [[1.7, 0], [-1.7, 0], [1.7, 1.5], [-1.7, 1.5]]) {
    const x = T.g.position.x + Math.cos(T.yaw) * k + Math.sin(T.yaw) * back, z = T.g.position.z - Math.sin(T.yaw) * k + Math.cos(T.yaw) * back;
    if (!PH.fits(x, .95, z, 0, .33, .8, .33, [P.a.col.handle])) continue;
    P.driving = false; hand.visible = true; T.speed = 0; P.a.enable(true); P.teleport(x, z); return;
  }
  toast('Aquí no hay sitio para bajar');
}
function drive(dt) {
  const sl = SLOW[zoneAt(T.g.position.z)];
  const gas = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0) + (P.jf || 0), turn = (keys.KeyA ? 1 : 0) - (keys.KeyD ? 1 : 0) - (P.jx || 0);
  T.speed += (gas * (gas < 0 ? 2.6 : 5.5) * sl - T.speed) * Math.min(1, dt * 1.8);
  let roll = Math.max(-1, Math.min(1, T.speed / 2.5)); if (gas && Math.abs(roll) < .5) roll = .5 * Math.sign(gas); // también gira casi parado, frenando una rueda
  const p = T.g.position, yaw = T.yaw + turn * dt * 1.6 * roll, n = { x:p.x + Math.sin(yaw) * T.speed * dt, z:p.z + Math.cos(yaw) * T.speed * dt };
  let ty = T.tyaw + T.speed * dt / 2 * Math.sin(yaw - T.tyaw); const bend = Math.atan2(Math.sin(yaw - ty), Math.cos(yaw - ty)); if (Math.abs(bend) > 1) ty = yaw - Math.sign(bend);
  if (T.speed < 0) ty += Math.atan2(Math.sin(yaw - ty), Math.cos(yaw - ty)) * Math.min(1, dt * 2.2); // marcha atrás asistida
  // si no cabe: resbala pegado al obstáculo, cede el remolque o gira en el sitio echándose un poco a un lado
  const cs = Math.cos(yaw) * .05, sn = Math.sin(yaw) * .05, tries = [[n.x, n.z, yaw, ty], [n.x, n.z, T.yaw, ty], [p.x, n.z, yaw, ty], [n.x, p.z, yaw, ty], [p.x, n.z, T.yaw, T.tyaw], [n.x, p.z, T.yaw, T.tyaw]];
  if (gas) for (const k of [1, -1]) tries.push([n.x + cs * k, n.z - sn * k, yaw, ty], [n.x + cs * k, n.z - sn * k, T.yaw, ty], [n.x, n.z, yaw, ty + .04 * k]);
  if (gas && turn) for (const k of [0, 1, -1]) tries.push([p.x + cs * k, p.z - sn * k, yaw, T.tyaw], [p.x + cs * k - sn * Math.sign(gas), p.z - sn * k - cs * Math.sign(gas), yaw, T.tyaw]);
  const ok = tries.find(([x, z, a, b], i) => (i < 2 || Math.abs(x - p.x) + Math.abs(z - p.z) + Math.abs(a - T.yaw) > .004) && tractorFits({ x, z }, a, b));
  if (ok) { P.yaw += ok[2] - T.yaw; p.x = ok[0]; p.z = ok[1]; T.yaw = ok[2]; T.tyaw = ok[3]; if (ok !== tries[0]) T.speed *= 1 - dt * 1.5; } else { if (Math.abs(T.speed) > 1.5) beep(60, .15, 'square', .1); T.speed *= -.25; }
  // si aprietas segundo y medio y sigue en el mismo sitio, aunque se balancee, se desencaja solo
  if (!T.from || Math.hypot(p.x - T.from.x, p.z - T.from.z) > .5 || Math.abs(T.yaw - T.from.yaw) > .7) { T.from = { x:p.x, z:p.z, yaw:T.yaw }; T.jam = 0; } else if (gas) T.jam += dt;
  if (T.jam > 1.5) { T.jam = 0; freeTractor(0, 0, Math.sign(gas)); T.from = null; }
  shoveBots();
  placeTractor(); for (const w of [...T.g.userData.wheels, ...T.trailer.userData.wheels]) w.rotation.x += T.speed * dt / .5; T.g.getObjectByName('cepillo').rotation.x += T.speed * dt * 4; T.g.getObjectByName('volante').rotation.z = turn * .5;
  const cap = trailerCap(S.lvl.trCap), [fx, fz] = center(p, T.yaw, 1.7);
  if (Math.abs(T.speed) > .4 && T.load < cap) {
    const list = groundNear(fx, fz, .75 + S.lvl.trWidth * .18, Math.min(16, cap - T.load, boss.spare())), to = new THREE.Vector3(T.trailer.position.x - Math.sin(T.tyaw) * 2, 1.2, T.trailer.position.z - Math.cos(T.tyaw) * 2);
    list.forEach((o, i) => { if (i < 6) fly(new THREE.Vector3(o.x, o.y, o.z), to, .55, 1.5); T.value += take(o); T.load++; }); if (list.length && Math.random() < .2) beep(120, .08, 'sawtooth', .04);
  } else kick(fx, fz, 1, Math.sin(T.yaw) * T.speed, Math.cos(T.yaw) * T.speed, 8);
  camera.position.set(p.x - Math.sin(T.yaw) * .5, 2.02, p.z - Math.cos(T.yaw) * .5); P.pos.copy(camera.position);
}

const riding = () => T.value + bots.reduce((n, b) => n + b.value, 0);

// ---------- easter eggs y aceituna de oro ----------
const E = W.eggs, saw = { bows:0, digs:0, bow:0, rise:0, pot:0, hits:0, hitAt:0, drop:null, near:1e9 };
const coop = createCoop({ root:$('coop'), money:() => S.money, change:n => { S.money += n; save(); }, refresh:() => hud(), gold:() => S.gold, setGold:v => { S.gold = v; save(); }, beep, onClose:lock,
  onKeep:() => { P.teleport(SLOT.x, SLOT.z - 1.5); P.yaw = Math.PI; P.pitch = -.22; camera.position.copy(P.pos); camera.rotation.set(0, P.yaw, 0); renderer.clear(); renderer.render(scene, camera); coop.slot(true); } });
function lock() { if (TOUCH) return; try { $('c').requestPointerLock()?.catch?.(() => {}); } catch {} } // tras pulsar Esc el navegador puede negarse un momento: se sigue con un clic
const modal = () => coop.isOpen || secrets.isOpen;
const openCoop = f => { mouse = false; document.exitPointerLock(); f(); };
const goldTree = () => { // un olivo secreto por parcela, distinto en cada campaña
  S.goldTrees ??= PARCELS.map((_, p) => Math.floor(Math.random() * W.trees.filter(t => t.parcel === p).length)); return !S.parcel || S.eggs['oro' + S.parcel] ? null : W.trees.filter(t => t.parcel === S.parcel)[S.goldTrees[S.parcel]]; };
function syncEggs() {
  E.bag.visible = !S.eggs.talega; E.purse.visible = saw.bows >= 3 && !S.eggs.espanta; E.mark.visible = !S.eggs.lata; E.tin.visible = saw.digs >= 5 && !S.eggs.lata;
  if (S.eggs.talega) for (const q of E.stones) q.away = true; if (S.eggs.llave || S.eggs.arca) saw.pot = 1; E.key.visible = !!saw.pot && !S.eggs.llave && !S.eggs.arca; E.loot.visible = !!S.eggs.arca;
}
function found(key, euros, text) { S.eggs[key] = 1; const v = euros; S.money += v; toast(`${text} +${v.toLocaleString('es-ES')} €`, 4); [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, .2), i * 110)); syncEggs(); save(); }
// tres golpes de vara al olivo secreto y cae la aceituna de oro
function hitTree(from, dir, reach, aimed) {
  const t = goldTree(); if (!t || E.gold.visible || performance.now() - saw.hitAt < 300) return;
  if (aimed !== t) { if (aimed) return; const v = new THREE.Vector3(t.x - from.x, 2.7 - from.y, t.z - from.z), along = v.dot(dir); if (along < 0 || along > reach + 1.8 || v.lengthSq() - along * along > 3.2) return; }
  saw.hitAt = performance.now(); if (++saw.hits < 3) { toast(['Algo ha brillado ahí arriba…', '¡Se mueve! Dale otra'][saw.hits - 1], 1.5); beep(900 + saw.hits * 200, .12); return; }
  const a = Math.atan2(P.pos.z - t.z, P.pos.x - t.x), r = 1.5; saw.gp = S.parcel; saw.drop = { y:2.6, v:0 }; E.gold.position.set(t.x + Math.cos(a) * r, 2.6, t.z + Math.sin(a) * r); E.gold.visible = true; saw.hits = 0; toast('¡Una aceituna de oro!', 2.5); [1047, 1319, 1568].forEach((f, i) => setTimeout(() => beep(f, .2), i * 90));
}
function takeGold() { if (!E.gold.visible) return; E.gold.visible = false; saw.drop = null; S.eggs['oro' + saw.gp] = 1; S.gold += 50; /* vale 50 € */ save(); beep(1200, .3); openCoop(coop.found); }
function moveStone() { const q = E.stones.find(q => !q.away); if (!q) return; q.away = true; beep(90, .25, 'sawtooth', .09); toast(E.stones.every(q => q.away) ? 'Aquí hay algo…' : 'Una menos', 1.4); }
function dig(x, z) { if (S.eggs.lata || saw.digs >= 5 || Math.hypot(x - CROSS.x, z - CROSS.z) > 1.1) return; saw.digs++; beep(110, .12, 'sawtooth', .09); toast(saw.digs < 5 ? ['Aquí suena hueco…', 'Algo hay…', 'Metálico…', 'Ya casi…'][saw.digs - 1] : '¡Una caja de galletas!', 1.4); syncEggs(); }
function bowed() { // te agachas delante del espantapájaros y él te devuelve la reverencia
  const d = Math.hypot(P.pos.x - CROW.x, P.pos.z - CROW.z); if (d > 3.2 || S.eggs.espanta || saw.bows >= 3) return; const v = camera.getWorldDirection(new THREE.Vector3()); if ((CROW.x - P.pos.x) * v.x + (CROW.z - P.pos.z) * v.z < 0) return;
  saw.bows++; saw.bow = 1; beep(330 + saw.bows * 80, .2); toast(['Te devuelve la reverencia', '¿Se ha movido?', 'Se le ha caído algo'][saw.bows - 1], 2); syncEggs();
}
// los de secrets.js, uno o dos por finca
const secrets = createSecrets({ scene, G:W.secrets, S:() => S, P, camera, W, trunks:W.trunks, toast, beep, found, save, slow:z => SLOW[zoneAt(z)], release:() => { mouse = false; document.exitPointerLock(); }, lock,
  bag:{ pay(n) { if (S.bag < n) return false; S.bagValue -= S.bagValue * n / S.bag; S.bag -= n; return true; } } });
const SECRETOS = secrets.total + 5, secretos = () => secrets.count() + ['talega', 'espanta', 'lata', 'arca'].filter(k => S.eggs[k]).length + (Object.keys(S.eggs).some(k => k.startsWith('oro')) ? 1 : 0);
function runEggs(dt) {
  secrets.tick(dt);
  saw.bow = Math.max(0, saw.bow - dt * .8); E.body.rotation.x = Math.sin(saw.bow * Math.PI) * .75; E.crow.rotation.y = Math.atan2(P.pos.x - CROW.x, P.pos.z - CROW.z);
  if (E.tin.visible) { saw.rise = Math.min(1, saw.rise + dt * 1.5); E.tin.position.y = -.3 + saw.rise * .32; }
  if (saw.drop) { const d = saw.drop; d.v -= 9.8 * dt; d.y += d.v * dt; if (d.y <= 0) { d.y = 0; if (d.v < -1.2) { d.v *= -.42; beep(1500, .06); } else saw.drop = null; } E.gold.position.y = d.y; }
  if (E.gold.visible) E.gold.children[0].rotation.y += dt * 2;
  for (const q of E.stones) { if (q.away && q.k < 1) { q.k = Math.min(1, q.k + dt * 1.8); const e = q.k * q.k * (3 - 2 * q.k); for (let i = 0; i < 3; i++) q.m.position.setComponent(i, q.from[i] + (q.to[i] - q.from[i]) * e); q.m.position.y += Math.sin(e * Math.PI) * .06; q.m.rotation.y = e * 1.2; }
    if (q.away && !q.set) { if (!q.off) { q.off = true; q.col.enable(false); } if (q.k === 1 && Math.abs(P.pos.x - q.to[0]) > .75) { q.set = true; q.off = false; q.col.body.setTranslation({ x:q.to[0], y:.28, z:q.to[2] }); q.col.enable(true); } } }
  E.pot.rotation.z += ((saw.pot ? 1.45 : 0) - E.pot.rotation.z) * Math.min(1, dt * 7); E.pot.position.x = POT.x - Math.sin(E.pot.rotation.z) * .3; { const px = POT.x - (saw.pot ? .6 : 0); if (saw.potX !== px && Math.hypot(P.pos.x - px, P.pos.z - POT.z) > .65) { saw.potX = px; E.potCol.body.setTranslation({ x:px, y:.2, z:POT.z }); } } E.pot.position.y = Math.sin(E.pot.rotation.z) * .2;
  E.lid.rotation.x += ((S.eggs.arca ? -1.75 : 0) - E.lid.rotation.x) * Math.min(1, dt * 5);
  const gt = goldTree(), tw = (performance.now() / 1000) % 3.4; E.glint.visible = !!gt && !E.gold.visible && tw < .7; if (E.glint.visible) { const a = Math.atan2(P.pos.z - gt.z, P.pos.x - gt.x) + .35; E.glint.position.set(gt.x + Math.cos(a) * 2.2, 2.75, gt.z + Math.sin(a) * 2.2); E.glint.scale.setScalar(.5 * Math.sin(tw / .7 * Math.PI)); E.glint.material.rotation = tw * 1.5; }
}
// cuando quedan pocas, un haz de luz señala dónde están
// las últimas 200 se iluminan con un aro dorado que se ve aunque estén entre las hojas; todas en un solo dibujado
const LAST = 200;
const rimTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const glow = g.createRadialGradient(64, 64, 20, 64, 64, 64); glow.addColorStop(0, 'rgba(255,214,70,.45)'); glow.addColorStop(1, 'rgba(255,190,30,0)'); g.fillStyle = glow; g.fillRect(0, 0, 128, 128); for (const [w, col] of [[22, '#6b4300'], [14, '#ffc21f'], [4, '#fff1a8']]) { g.lineWidth = w; g.strokeStyle = col; g.beginPath(); g.arc(64, 64, 40, 0, 6.29); g.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const rimMat = new THREE.PointsMaterial({ map:rimTex, size:20, sizeAttenuation:false, transparent:true, depthTest:false, depthWrite:false, toneMapped:false, fog:false });
rimMat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('gl_PointSize = size;', 'gl_PointSize = size * clamp(5. / -mvPosition.z, 1., 3.);'); }; // de cerca el aro rodea la aceituna
const rims = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(LAST * 3), 3)), rimMat); rims.frustumCulled = false; rims.renderOrder = 10; rims.geometry.setDrawRange(0, 0); scene.add(rims);
let pending = [];
function outline() {
  const a = rims.geometry.attributes.position; let n = 0; for (const o of pending) if (o.state !== GONE) a.setXYZ(n++, o.x, o.y, o.z);
  rims.geometry.setDrawRange(0, n); a.needsUpdate = true;
}
function pointLast() { pending = total(S.parcel) - S.taken[S.parcel] <= LAST ? W.trees.filter(t => t.parcel === S.parcel).flatMap(t => t.olives.filter(o => o.state !== GONE)).slice(0, LAST) : []; }

// ---------- progreso ----------
const total = p => W.trees.filter(t => t.parcel === p).length * (PER_GROUND + PER_BRANCH);
function openGates() {
  W.gates.forEach((g, i) => { g.open = i < S.parcel; g.col.enable(!g.open); });
  W.moveDump(S.parcel); // robots y cajita van al remolque de la finca en la que estás
}
function progress() {
  const p = S.parcel;
  if (S.keyReady || S.hasKey || S.done || S.taken[p] < total(p) || boss.blocks()) return;
  S.keyReady = 1; toast('¡Finca limpia! Tienes la llave en la cajita, junto al remolque', 5); [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => beep(f, .25), i * 110)); save();
}
function takeKey() {
  S.keyReady = 0; beep(1400, .15);
  if (S.parcel === PARCELS.length - 1) return ending();
  S.hasKey = 1; toast(`La llave de ${PARCELS[S.parcel + 1].name}. Abre la cancela`, 3.5); save();
}
function openNext() {
  S.hasKey = 0; S.parcel++; spawnOlives(); openGates(); lod(); toast(`¡Abierta ${PARCELS[S.parcel].name}! Paga x${PARCELS[S.parcel].value}`, 3.5); beep(523, .2); setTimeout(() => beep(784, .4), 180); save();
}
function ending() {

  S.done = true; mouse = false; document.exitPointerLock(); const m = Math.round(S.time / 60);
  $('finData').innerHTML = `<p>Tiempo <b>${Math.floor(m / 60)} h ${m % 60} min</b></p><p>Aceitunas <b>${S.total.toLocaleString('es-ES')}</b></p><p>Secretos <b>${secretos()}/${SECRETOS}</b></p>`;
  $('fin').classList.remove('hidden'); save();
}

// ---------- destello al dejar un olivo limpio ----------
const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,235,1)'); r.addColorStop(.25, 'rgba(255,228,120,.8)'); r.addColorStop(1, 'rgba(255,200,40,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
const glow = () => new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTex, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, fog:false, toneMapped:false }));
const flashes = [];
function treeDone(t) {
  const g = new THREE.Group(), big = glow(), n = 70, pos = new Float32Array(n * 3), vel = []; g.position.set(t.x, 2.6, t.z); big.scale.setScalar(.1); g.add(big);
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = .6 + Math.random() * 1.6; pos.set([Math.cos(a) * r, Math.random() * 1.6 - .8, Math.sin(a) * r], i * 3); vel.push(.5 + Math.random() * 1.4); }
  const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)); const dots = new THREE.Points(geo, new THREE.PointsMaterial({ map:glowTex, size:.32, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, fog:false, toneMapped:false })); g.add(dots);
  scene.add(g); flashes.push({ g, big, dots, vel, age:0 }); [1047, 1319, 1568].forEach((f, i) => setTimeout(() => beep(f, .18, 'sine', .07), i * 70));
}
const bigKey = new THREE.Group(), keyGlow = glow(); { const m = new THREE.MeshStandardMaterial({ color:0xffc52e, metalness:.8, roughness:.2, emissive:0x8a5200, emissiveIntensity:.8 }); const bow = new THREE.Mesh(new THREE.TorusGeometry(.09, .028, 10, 24), m), bar = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .26, 12), m); bow.position.y = .16; bar.position.y = -.05; bigKey.add(bow, bar); for (const y of [-.16, -.09]) { const d = new THREE.Mesh(new THREE.BoxGeometry(.09, .035, .03), m); d.position.set(.05, y, 0); bigKey.add(d); } }
keyGlow.scale.setScalar(1.1); keyGlow.material.opacity = .55; bigKey.add(keyGlow); bigKey.visible = false; scene.add(bigKey);
let lidOpen = 0;
function runFx(dt) {
  for (let i = flashes.length - 1; i >= 0; i--) {
    const f = flashes[i]; f.age += dt; const k = f.age / 1.6;
    f.big.scale.setScalar(1 + Math.min(1, k * 3) * 6); f.big.material.opacity = Math.max(0, 1 - k * 1.3); f.dots.material.opacity = Math.max(0, 1 - k);
    const a = f.dots.geometry.attributes.position; for (let j = 0; j < f.vel.length; j++) a.setY(j, a.getY(j) + f.vel[j] * dt); a.needsUpdate = true;
    if (k >= 1) { scene.remove(f.g); f.dots.geometry.dispose(); f.dots.material.dispose(); f.big.material.dispose(); flashes.splice(i, 1); }
  }
  lidOpen += ((S.keyReady || S.hasKey ? 1 : 0) - lidOpen) * Math.min(1, dt * 4); W.lid.rotation.x = -1.9 * lidOpen;
  bigKey.visible = !!S.keyReady; if (bigKey.visible) { const t = performance.now() / 1000; bigKey.position.set(W.box.position.x, 1.35 + Math.sin(t * 2.5) * .07, W.box.position.z); bigKey.rotation.y = t * 2; }
}
function refreshStands() {
  for (const s of W.stands) { const has = S.owned.includes(s.id); s.model.visible = !has; s.tag.visible = !has; }
}
function applyUpgrades() {
  for (const u of UPGRADES) if (u.buys) { if (S.lvl[u.id] && !S.owned.includes(u.buys)) { S.owned.push(u.buys); refreshStands(); equip(u.buys); } else if (S.owned.includes(u.buys)) S.lvl[u.id] = 1; }
  const on = !!S.lvl.tractor; T.g.visible = T.trailer.visible = on; T.a.enable(on); T.b.enable(on); if (on) placeTractor(); syncBots(); }

// ---------- HUD ----------
// el marcador sigue el tiempo, no las aceitunas: las primeras cosechas cuestan mucho más que las últimas
const MAPA = [[0,0],[.008,.02],[.035,.05],[.078,.1],[.111,.15],[.147,.2],[.225,.3],[.289,.4],[.372,.5],[.457,.6],[.562,.7],[.623,.75],[.695,.8],[.847,.9],[.925,.95],[1,1]];
function percent() {
  let all = 0, done = 0; PARCELS.forEach((_, p) => { all += total(p); done += p < S.parcel ? total(p) : p === S.parcel ? S.taken[p] : 0; });
  
  const h = Math.min(1, done / all), i = Math.max(1, MAPA.findIndex(m => m[0] >= h)), [a, x] = MAPA[i - 1], [b, y] = MAPA[i];
  return Math.floor(100 * (x + (y - x) * (h - a) / (b - a)));
}
function hud() {
  $('mVal').textContent = Math.floor(S.money).toLocaleString('es-ES');
  const cap = P.driving ? trailerCap(S.lvl.trCap) : bagCap(), n = P.driving ? T.load : S.bag;
  $('bagVal').textContent = `${n}/${cap}`; $('bag').classList.toggle('full', n >= cap);
  const p = S.parcel, need = total(p);
  $('gTitle').textContent = `${PARCELS[p].name} · finca ${p + 1}/${PARCELS.length}`;
  $('gText').textContent = `${Math.min(S.taken[p], need).toLocaleString('es-ES')} / ${need.toLocaleString('es-ES')}`;
  $('gBar').style.width = `${Math.min(100, S.taken[p] / need * 100)}%`;
  $('gPay').textContent = `Pago x${PARCELS[p].value}`; $('gGoal').textContent = `Juego ${percent()} %`;
  const got = secretos();
  const pk = `<span title="Secretos">${ICON.secreto}${got}/${SECRETOS}</span>` + (S.hasKey ? `<span title="Llave de la finca">${ICON.llave}</span>` : '') + (S.eggs.llave && !S.eggs.arca ? `<span title="Llave antigua">${ICON.llave}?</span>` : '') + (S.gold ? '<span title="Aceituna de oro"><i></i></span>' : ''); if ($('pocket').dataset.h !== pk) $('pocket').innerHTML = $('pocket').dataset.h = pk;
  const live = performance.now() / 1000 - streak.t < 1.6 && streak.n >= 3; $('streak').textContent = `Racha ×${streak.n}`; $('streak').classList.toggle('hidden', !live);
  const html = P.driving ? '' : slots().map(id => `<div class="${id === S.tool ? 'on' : ''}">${icon(id)}</div>`).join('');
  if ($('tools').dataset.h !== html) { $('tools').innerHTML = html; $('tools').dataset.h = html; };
}
// solo lo mejor de cada tipo: mano, suelo, ramas y tronco
function slots() { if (boss?.frozen) return [boss.fight ? 'vara' : 'manos']; return ['both', 'ground', 'tree', 'trunk'].map(k => TOOLS.filter(t => t.on === k && S.owned.includes(t.id)).pop()?.id).filter(Boolean); }

// ---------- panel de mejoras ----------
let tab = 'Jugador', sel = 'cap';
const panelOpen = () => !$('panel').classList.contains('hidden');
function togglePanel() {
  if (boss.cine || boss.fight) return;
  if (panelOpen()) { $('panel').classList.add('hidden'); lock(); }
  else { $('panel').classList.remove('hidden'); mouse = false; document.exitPointerLock(); renderPanel(); }
}
const locked = u => u.need && !S.lvl[u.need] ? UPGRADES.find(x => x.id === u.need).name : u.tool && !S.owned.includes(u.tool) ? `${TOOLS.find(t => t.id === u.tool).name}, en el almacén` : null;
const can = u => S.lvl[u.id] < u.max && S.money >= u.cost(S.lvl[u.id]) && !locked(u);
const HEAD = { Jugador:'manos', Herramientas:'rastrillo', Robots:'rSuelo', Tractor:'tractor' };
function renderPanel() {
  const tabs = [...new Set(UPGRADES.map(u => u.tab))];
  $('tabs').innerHTML = tabs.map(t => `<button class="${t === tab ? 'on' : ''} ${UPGRADES.some(u => u.tab === t && can(u)) ? 'dot' : ''}" data-tab="${t}">${t}</button>`).join('');
  const list = UPGRADES.filter(u => u.tab === tab); if (!list.some(u => u.id === sel)) sel = list[0].id;
  $('grid').innerHTML = `<div class="row"><div class="it head">${icon(HEAD[tab])}</div>${list.map(u => `<div class="it ${u.id === sel ? 'on' : ''} ${can(u) ? 'can' : ''} ${locked(u) ? 'no' : ''}" data-up="${u.id}">${icon(u.buys || (u.tool && u.id !== 'fardos' ? u.tool : u.id))}<small>${S.lvl[u.id]}/${u.max}</small></div>`).join('')}</div>`;
  $('pVal').textContent = Math.floor(S.money).toLocaleString('es-ES');
  const u = list.find(u => u.id === sel), l = S.lvl[u.id], max = l >= u.max, need = locked(u);
  const puestos = S.panos === S.parcel + 1;
  $('detail').innerHTML = `<div class="big">${icon(u.buys || (u.tool && u.id !== 'fardos' ? u.tool : u.id))}</div><h3>${u.name}</h3><p>${u.desc}</p><p><b>${u.id === 'fardos' && l ? puestos ? `Puestos en ${PARCELS[S.parcel].name}` : 'Guardados' : u.show(l)}</b>${max ? '' : ` → <b>${u.show(l + 1)}</b>`}</p>${u.id === 'fardos' && l ? `<button data-panos>${puestos ? 'Quitar los paños' : `Poner en ${PARCELS[S.parcel].name}`}</button>` : `<button data-buy="${u.id}" ${can(u) ? '' : 'disabled'}>${max ? 'Al máximo' : need ? `Antes: ${need}` : `<i class="coin"></i>${u.cost(l).toLocaleString('es-ES')}`}</button>`}`;
}
$('panel').addEventListener('click', e => {
  const el = e.target.closest('[data-tab],[data-up],[data-buy],[data-panos]');
  if (!el) return;
  if (el.dataset.tab) tab = el.dataset.tab;
  if (el.dataset.up) sel = el.dataset.up;
  if ('panos' in el.dataset) { S.panos = S.panos === S.parcel + 1 ? 0 : S.parcel + 1; lod(); beep(S.panos ? 520 : 330, .15); save(); }
  if (el.dataset.buy) {
    const u = UPGRADES.find(u => u.id === el.dataset.buy);
    S.money -= u.cost(S.lvl[u.id]); S.lvl[u.id]++; applyUpgrades(); beep(660, .2); save();
  }
  renderPanel(); hud();
});
let resetArmed = false;
$('reset').onclick = () => {
  if (!resetArmed) { resetArmed = true; $('reset').textContent = '¿Seguro? Pulsa otra vez'; return; }
  localStorage.removeItem(SAVE); S = null; location.reload();
};

// ---------- controles ----------
$('fumar').onclick = () => { if (P.driving || !$('start').classList.contains('hidden')) return; rato.smoke(); lock(); };
$('finGo').onclick = () => { $('fin').classList.add('hidden'); lock(); };
// música: suena al empezar y se recuerda si la quitas
let music = null, wantMusic = localStorage.getItem('aceitunas-musica') !== 'no';
$('musica').insertAdjacentHTML('beforeend', ICON.musica); $('fumar').insertAdjacentHTML('beforeend', ICON.fumar);
const musicLabel = () => $('musica').classList.toggle('off', !wantMusic);
function toggleMusic() { wantMusic = !wantMusic; localStorage.setItem('aceitunas-musica', wantMusic ? 'si' : 'no'); music?.set(wantMusic); musicLabel(); }
musicLabel(); $('musica').onclick = () => { toggleMusic(); if ($('start').classList.contains('hidden')) lock(); };
$('play').onclick = () => { touch?.full(); audio ??= new AudioContext(); music ??= createMusic(audio); music.set(wantMusic); $('start').classList.add('hidden'); lock(); };
$('c').onclick = () => { if (!playing() && !panelOpen() && !modal()) lock(); };
addEventListener('mousemove', e => {
  if (!playing()) return;
  P.yaw -= e.movementX * .0022; P.pitch = Math.max(-1.45, Math.min(1.45, P.pitch - e.movementY * .0022));
});
addEventListener('mousedown', e => { if (!TOUCH && playing() && e.button === 0) mouse = true; });
addEventListener('mouseup', () => { if (!TOUCH) mouse = false; });
addEventListener('keydown', e => {
  keys[e.code] = true;
  if (e.code === 'Tab') { e.preventDefault(); if (secrets.isOpen) secrets.close(); else if (coop.isOpen) coop.close(); else if ($('start').classList.contains('hidden')) togglePanel(); }
  if (e.code === 'Escape' && panelOpen()) $('panel').classList.add('hidden');
  if (e.code === 'KeyE' && !e.repeat && playing()) { context()?.run?.(); save(); }
  if (e.code === 'KeyM' && !e.repeat) toggleMusic();
  if (e.code === 'KeyF' && !e.repeat && playing() && !P.driving) rato.smoke();
  const id = slots()[+e.key - 1]; if (id && playing() && !P.driving) equip(id);
});
addEventListener('wheel', e => { if (!playing() || P.driving) return; const l = slots(), i = Math.max(0, l.indexOf(S.tool)); equip(l[(i + (e.deltaY > 0 ? 1 : l.length - 1)) % l.length]); });
addEventListener('keyup', e => keys[e.code] = false);
addEventListener('blur', () => { mouse = false; for (const k in keys) keys[k] = false; });
addEventListener('beforeunload', () => { if (S) save(); });

// ---------- móvil ----------
const touch = TOUCH ? setupTouch({ P, keys, playing,
  look:(dx, dy) => { P.yaw -= dx; P.pitch = Math.max(-1.45, Math.min(1.45, P.pitch - dy)); },
  hold:v => mouse = v, use:c => { c.run(); save(); }, panel:() => { if (!modal() && $('start').classList.contains('hidden')) togglePanel(); }, crouch:() => keys.KeyC = !keys.KeyC,
  next:() => { if (P.driving) return; const l = slots(); equip(l[(Math.max(0, l.indexOf(S.tool)) + 1) % l.length]); } }) : null;

// ---------- jefe final ----------
const LASTP = PARCELS.length - 1;
const boss = createBoss({ scene, camera, P, $, touch:TOUCH, beep, fly, equip:id => { S.tool = id; equip(id); },
  isLast:() => S.parcel === LASTP, beaten:() => !!S.eggs.jefe, over:() => S.done || !!S.keyReady, left:() => total(LASTP) - S.taken[LASTP], tool:() => S.tool, dumpZ:() => W.dump.z, colliders:() => W.colliders,
  fighting:on => { mouse = false; rato.stop(); if (!on) { S.tool = 'manos'; equip('manos'); } },
  lastOne() { // todo se para; lo que llevan las máquinas se cobra y la última aceituna queda en el suelo, al alcance
    for (const b of bots) if (b.load) { sell(b.load, b.value); b.load = 0; b.value = 0; }
    if (T.load) { sell(T.load, T.value); T.load = 0; T.value = 0; }
    queue.length = 0; rato.stop(); S.tool = 'manos'; equip('manos');
    const o = olives.find(o => o.parcel === LASTP && o.state !== GONE); if (!o) return;
    if (o.body) { PH.remove(o.body); o.body = null; falling.delete(o); }
    o.queued = false; o.state = GROUND; o.y = .05; o.size = 1.3; o.x = o.tree.x + 1.5; o.z = o.tree.z + 1.5; draw(o); beep(660, .3);
  },
  win() { S.eggs.jefe = 1; S.tool = slots()[0]; equip(S.tool); ending(); } });
if (PRUEBA) { // finca 20 limpia salvo 3 aceitunas, al lado del remolque
  spawnOlives(); const mine = olives.filter(o => o.parcel === LASTP);
  mine.slice(3).forEach(o => { o.state = GONE; o.tree.left--; draw(o); }); S.taken[LASTP] = mine.length - 3;
}

// ---------- bucle ----------
if (!slots().includes(S.tool)) S.tool = slots()[0];
openGates(); applyUpgrades(); refreshStands(); syncEggs(); equip(S.tool); // primero la finca, para que los robots salgan junto a su remolque
if (S.parcel) { T.g.position.set(-9, 0, W.dump.z); T.yaw = T.tyaw = -Math.PI / 2; placeTractor(); }
let last = performance.now(), slow = 0, tick = 0;
// calidad automática: si el equipo no llega, baja resolución, hierba, sombras y aceitunas lejanas; si le sobra, sube
const LEVELS = [[.7, 1500, 12, 26], [.75, 2500, 8, 36], [.85, 3500, 6, 60], [.9, 6000, 4, 60], [1, 9000, 3, 60], [1.25, 12000, 2, 60], [1.5, 13000, 2, 60]];
const Q = { level:4, shadow:3, far:60, n:0, t:0, wait:2, top:TOUCH ? 4 : 6 };
function setQuality(l) { Q.level = l; const [pr, g, s, far] = LEVELS[l]; renderer.setPixelRatio(Math.min(devicePixelRatio * Math.min(1, pr), pr)); W.setGrass(g); Q.shadow = s; Q.far = far; }
function autoQuality(real) { // con tiempo real: cuanto peor va, antes baja y más niveles de golpe
  if (document.hidden || real > 1) { Q.n = Q.t = 0; return; }
  if ((Q.wait -= real) > 0) return; Q.n++; Q.t += real; if (Q.t < (Q.n / Q.t < 30 ? 1 : 2)) return; const fps = Q.n / Q.t; Q.n = Q.t = 0;
  if (fps < 48 && Q.level > 0) { const l = Math.max(0, Q.level - (fps < 20 ? 3 : fps < 32 ? 2 : 1)); Q.top = Math.max(l, Q.level - 1); setQuality(l); Q.wait = .5; } else if (fps > 58 && Q.level < Q.top) { setQuality(Q.level + 1); Q.wait = 1; }
}
setQuality(TOUCH ? 2 : 4);
// tu finca se ve entera, con sus aceitunas, estés donde estés; las demás solo de cerca
function lod() { for (const { m:r } of W.dumps) r.visible = Math.abs(r.position.z - P.pos.z) < 75; for (const t of W.trees) { const d = Math.hypot(t.x - P.pos.x, t.z - P.pos.z), mine = t.parcel === S.parcel, n = d < 7; t.group.visible = mine || d < Q.far + 45; t.leafs.geometry = t.lodGeo[!mine && d > 34 ? 1 : 0]; t.net.visible = netOn(t) && d < 40; if (t.mesh) { t.mesh.geometry = n ? NEAR : d < 26 ? FAR : TINY; t.mesh.material = n ? oliveMat : oliveFar; t.mesh.visible = mine || d < Q.far; } } }
if (FINCA) P.teleport(0, W.dump.z - 1.5);
lod();
function frame(dt, paint = true) {
  if (TOUCH && innerWidth < innerHeight && boss.frozen) return; // con el móvil en vertical la pelea espera // si va por debajo de 20 imágenes por segundo, el mundo avanza en varios pasos: nada de cámara lenta
  if ($('start').classList.contains('hidden')) S.time += dt;
  let moving = 0; runEggs(dt); runFx(dt); if (!P.driving) crouch(!!keys.KeyC);
  boss.update(dt);
  if (boss.frozen && P.driving) { dismount(); T.speed = 0; }
  else if (boss.cine) { if (boss.phase !== 'final') camera.position.copy(P.pos); }
  else if (P.driving) drive(dt);
  else {
    const f = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0) + (P.jf || 0), s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + (P.jx || 0), len = Math.max(1, Math.hypot(f, s)), v = 3.6 * (1 + .1 * S.lvl.walk) * SLOW[zoneAt(P.pos.z)] * (P.crouch ? .5 : keys.ShiftLeft ? 1.6 : 1) / len;
    const vx = (-Math.sin(P.yaw) * f + Math.cos(P.yaw) * s) * v, vz = (-Math.cos(P.yaw) * f - Math.sin(P.yaw) * s) * v; moving = P.speed = Math.hypot(vx, vz);
    P.vy = P.ground && P.vy <= 0 ? (keys.Space && !P.crouch ? 4.3 : -1) : P.vy - 12 * dt;
    const m = P.a.move(vx * dt, P.vy * dt, vz * dt); P.ground = m.ground; if (P.vy > 0 && m.y - P.a.p.y < P.vy * dt * .3) P.vy = 0;
    if (boss.fight) { const [cx, cz] = boss.clamp(m.x, m.z); if (cx !== m.x || cz !== m.z) P.teleport(cx, cz); }
    P.eye += ((P.crouch ? .3 : EYE) - P.eye) * Math.min(1, dt * 11); P.pos.set(m.x, m.y + P.eye, m.z);
    if (Math.abs(m.x) > 18 || m.z > 20 || m.z < PARCELS[S.parcel].z1 + .1) P.teleport(Math.max(-17.5, Math.min(17.5, m.x)), Math.max(PARCELS[S.parcel].z1 + .8, Math.min(19.5, m.z))); // último seguro
    if (P.ground) { P.bob += moving * dt * 2.1; kick(m.x, m.z, .3, vx, vz, 3); }
    camera.position.copy(P.pos); camera.position.y += Math.sin(P.bob * 2) * .022 * Math.min(1, moving);
  }
  camera.rotation.set(P.pitch, P.yaw, 0);
  camera.updateMatrixWorld();
  P.cool -= dt; const using = mouse && !P.driving && !rato.mode && !boss.cine; if (using && P.cool <= 0) { if (boss.fight) { P.cool = .45; P.swing = 1; boss.swing(); } else useTool(); }
  P.swing = Math.max(0, P.swing - dt * 4.5);
  const [x, y, z, rx, rz] = hand.userData.rest, k = Math.sin(P.swing * Math.PI), buzz = using && ['vareador', 'aspiradora', 'vibrador'].includes(S.tool) ? Math.sin(performance.now() / 9) * .006 : 0;
  const bx = Math.cos(P.bob) * .008, by = Math.sin(P.bob * 2) * .008, sweep = S.tool === 'rastrillo' || S.tool === 'rulo', whip = S.tool === 'vara';
  hand.position.set(x + bx + buzz, y + by - (sweep ? k * .1 : 0), z + (sweep ? k * .16 : 0)); hand.rotation.set(rx - (whip ? k * .42 : sweep ? k * .12 : 0) + buzz, 0, rz + (whip ? k * .22 : 0));
  hand.traverse(o => { if (o.name === 'dedo' && using) o.rotation.z = Math.sign(o.rotation.z) * (.38 + Math.sin(performance.now() / 28) * .22); if (o.name === 'rueda' && P.swing) o.rotation.x -= dt * 14; });
  rato.update(dt); hand.visible = !P.driving && !rato.mode && !boss.cine;
  if (sayT > 0 && ((sayT -= dt) <= 0 || Math.hypot(P.pos.x - SOTERO.x, P.pos.z - SOTERO.z) > 3.5)) { sayT = 0; $('habla').classList.remove('on'); }
  runBots(dt); PH.step(dt); runOlives(dt); outline(); runFlyers(dt); W.update(dt, P.pos);
  T.heap.count = Math.round(420 * Math.min(1, T.load / trailerCap(S.lvl.trCap)));
  if (toastT > 0 && (toastT -= dt) <= 0) $('toast').style.opacity = 0;
  animarPaisanos(dt); ragdollStep(dt);
  if ((slow += dt) > .12) { slow = 0; progress(); pointLast(); hud(); lod(); fillHeaps(); for (const g of PAISANOS) g.visible = Math.hypot(P.pos.x - SOTERO.x, P.pos.z - SOTERO.z) < 16; const c = lastCtx = context(); $('hint').textContent = TOUCH ? '' : !playing() && $('start').classList.contains('hidden') ? 'Haz clic para seguir' : c?.text.startsWith('E:') ? c.text : ''; }
  if (!paint) return;
  if (tick++ % Q.shadow === 0) renderer.shadowMap.needsUpdate = true;
  renderer.clear(); renderer.render(scene, camera); if (!P.driving && !boss.cine && (S.tool !== 'manos' || rato.visible())) { renderer.clearDepth(); renderer.render(view, viewCam); }
}
let lastCtx = null;
function loop(now) {
  touch?.state(playing(), lastCtx);
  const real = (now - last) / 1000; let dt = Math.min(.15, real); last = now;
  if (!panelOpen() && !modal() && $('fin').classList.contains('hidden')) { for (; dt > .05; dt -= .05) frame(.05, false); frame(dt); autoQuality(real); scene.fog.color.lerp(new THREE.Color(FOG[zoneAt(P.pos.z)]), Math.min(1, dt * 1.5)); }
  requestAnimationFrame(loop);
}
setInterval(() => S && save(), 5000);
// prepara todos los materiales antes de jugar: si no, la primera vez que aparece cada cosa hay un tirón
{ const off = []; for (const root of [scene, view]) root.traverse(o => { if (!o.visible) { off.push(o); o.visible = true; } }); renderer.compile(scene, camera); renderer.compile(view, viewCam);
  for (const m of [oliveMat, oliveFar]) { for (const t of W.trees) if (t.mesh) t.mesh.material = m; renderer.compile(scene, camera); } for (const o of off) o.visible = false; lod(); }
requestAnimationFrame(loop);

// para probar desde la consola
$('play').disabled = false; $('play').textContent = 'Jugar';
window.__game = { boss, secrets, corner, freeTractor, fillHeaps, heaps, flashes, takeKey, openNext, progress, spawnOlives, rims, rato, context, collect, streak, coop, saw, E, crouch, goldTree, takeGold, hitTree, save, pointLast, scene, THREE, Q, setQuality, PH, falling, queue, camera, take, knock, tractorFits, get S() { return S; }, P, T, W, olives, bots, renderer, frame, equip, applyUpgrades, togglePanel, useTool, context, mount, keys };
