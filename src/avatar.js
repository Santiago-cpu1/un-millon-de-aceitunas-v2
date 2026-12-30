// Las personas: un humano de Microsoft Rocketbox (licencia MIT) con esqueleto y animaciones capturadas de Quaternius (CC0).
// Cada personaje es el mismo cuerpo con su ropa, su cara, su corpulencia y sus complementos.
import * as THREE from 'three';
import { GLTFLoader } from '../lib/GLTFLoader.js';
import { clone } from '../lib/SkeletonUtils.js';

const loader = new THREE.TextureLoader(), cache = {};
const tex = f => cache[f] ??= loader.loadAsync(`./src/assets/${f}`).then(t => { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; });
let base = null;
const load = () => base ??= new GLTFLoader().loadAsync('./src/assets/ladron.glb');

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const std = (color, o) => new THREE.MeshStandardMaterial({ color, roughness:.75, ...o });

// engorda el tronco en la postura de reposo: empuja los vértices de cadera y columna hacia fuera, más por delante
function fatten(mesh, k) {
  const g = mesh.geometry.clone(), pos = g.attributes.position, nor = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  const bones = mesh.skeleton.bones, part = bones.map(b => /Pelvis|Spine$|Spine1$|Spine_1|Spine1_/.test(b.name) ? 1 : /Spine2|Spine_2/.test(b.name) ? .55 : /Thigh/.test(b.name) ? .35 : /UpperArm/.test(b.name) ? .25 : /Neck|Head/.test(b.name) ? .12 : 0);
  const M = mesh.bindMatrix, I = M.clone().invert(), p = V(), n = V(), box = new THREE.Box3();
  for (let i = 0; i < pos.count; i++) box.expandByPoint(p.fromBufferAttribute(pos, i).applyMatrix4(M));
  const H = box.max.y - box.min.y, belly = box.min.y + H * .585;
  for (let i = 0; i < pos.count; i++) {
    let w = 0; for (let j = 0; j < 4; j++) w += sw.getComponent(i, j) * part[si.getComponent(i, j)];
    if (w < .01) continue;
    p.fromBufferAttribute(pos, i).applyMatrix4(M); n.fromBufferAttribute(nor, i).transformDirection(M); n.y = 0; n.normalize();
    const front = Math.max(0, n.z), bump = Math.exp(-(((p.y - belly) / (H * .085)) ** 2));
    p.addScaledVector(n, H * k * w * (.016 + bump * (.012 + front * .048))); p.applyMatrix4(I); pos.setXYZ(i, p.x, p.y, p.z);
  }
  g.computeBoundingSphere(); mesh.geometry = g;
}

// complementos, colocados sobre la cabeza y el pecho en la postura de reposo
function extras(root, o, top) {
  const bone = n => root.getObjectByName(n) || root.getObjectByName(n.replace(/ /g, '_')) || root.getObjectByName(n.replace(/ /g, ''));
  const head = bone('Bip01 Head'), chest = bone('Bip01 Spine2'); if (!head || !chest) return;
  const at = (parent, y, z = 0) => { const g = new THREE.Group(); root.add(g); const p = parent.getWorldPosition(V()); g.position.set(p.x, y ?? p.y, p.z + z); g.updateMatrixWorld(true); parent.attach(g); return g; };
  const put = (g, geo, m, x = 0, y = 0, z = 0) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.castShadow = true; g.add(k); return k; };
  const h = at(head, top, .012), dark = std(o.hatColor ?? 0x15161a);
  const dome = (r, a) => new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, a);
  if (o.hat === 'gorro') { put(h, dome(.108, Math.PI * .5).scale(1, 1.05, 1.12), dark, 0, -.083, -.006); put(h, new THREE.CylinderGeometry(.112, .11, .035, 32, 1, true).scale(1, 1, 1.12), std(o.hatColor ?? 0x1b1c21, { roughness:.95, side:THREE.DoubleSide }), 0, -.084, -.006); }
  if (o.hat === 'gorra') { put(h, dome(.106, Math.PI * .5).scale(1, .8, 1.12), dark, 0, -.072, -.006); put(h, new THREE.CylinderGeometry(.075, .075, .008, 32, 1, false, -Math.PI / 2, Math.PI).scale(1, 1, 1.25), dark, 0, -.068, .092).rotation.x = .12; }
  if (o.hat === 'capucha') { const m = put(h, new THREE.SphereGeometry(.122, 36, 24, Math.PI * .8, Math.PI * 1.4, 0, Math.PI * .76).scale(1, 1.1, 1.12), std(o.hatColor ?? 0x22242a, { side:THREE.DoubleSide }), 0, -.105, -.016); m.rotation.x = -.1; }
  if (o.hat === 'boina') { put(h, new THREE.SphereGeometry(.125, 28, 14).scale(1, .3, 1.1), dark, .008, -.045, .002).rotation.z = -.1; put(h, new THREE.CylinderGeometry(.006, .006, .02, 8), dark, .008, -.005, 0); }
  if (o.glasses || o.shades) {
    const rim = std(o.shades ? 0x08090b : 0x2a211a, { roughness:o.shades ? .15 : .4, metalness:.5 });
    for (const s of [-1, 1]) { put(h, new THREE.TorusGeometry(.022, .0028, 8, 28).scale(1.15, .85, 1), rim, s * .033, -.122, .099); if (o.shades) put(h, new THREE.CircleGeometry(.022, 24).scale(1.15, .85, 1), rim, s * .033, -.122, .1); put(h, new THREE.BoxGeometry(.003, .004, .1), rim, s * .068, -.12, .05); }
    put(h, new THREE.BoxGeometry(.018, .003, .003), rim, 0, -.118, .102);
  }
  if (o.bag != null) {
    const c = at(chest, null), m = std(o.bag, { roughness:.55 }), z = .168 + (o.fat ?? 0) * .07;
    const strap = put(c, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-.14, .14, .02], [-.09, .08, z - .02], [.02, -.05, z], [.11, -.15, z - .02], [.17, -.19, .03]].map(p => new THREE.Vector3(...p))), 24, .011, 8), m);
    const pouch = put(c, new THREE.CapsuleGeometry(.047, .11, 6, 16).rotateZ(Math.PI / 2).scale(1, 1, .6), m, .025, -.065, z + .006); pouch.rotation.z = -.75;
    put(c, new THREE.BoxGeometry(.11, .005, .005), std(0x9aa0a6, { metalness:.8, roughness:.3 }), .025, -.054, z + .036).rotation.z = -.75;
  }
}

// devuelve enseguida un grupo vacío; el personaje aparece dentro cuando carga
export function avatar(o) {
  const group = new THREE.Group();
  group.userData.ready = Promise.all([load(), tex(o.body), tex(o.face), tex(o.hairTex)]).then(([gltf, body, face, hair]) => {
    const root = clone(gltf.scene); let top = 0; const meshes = [];
    root.updateMatrixWorld(true);
    root.traverse(m => {
      if (!m.isMesh) return; meshes.push(m); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
      const n = m.material.name, opac = n.includes('opac');
      m.material = new THREE.MeshStandardMaterial({ name:n, map:n.includes('body') ? body : n.includes('head') ? face : hair, roughness:n.includes('body') ? .82 : .66, alphaTest:opac ? .4 : 0, side:opac ? THREE.DoubleSide : THREE.FrontSide });
    });
    for (const m of meshes) if (m.isSkinnedMesh) { const p = V(), a = m.geometry.attributes.position; for (let i = 0; i < a.count; i++) top = Math.max(top, p.fromBufferAttribute(a, i).applyMatrix4(m.bindMatrix).y); if (o.fat) fatten(m, o.fat); }
    extras(root, o, top);
    root.scale.multiplyScalar(o.scale ?? 1); if (o.wide) { root.scale.x *= o.wide; root.scale.z *= o.wide; }
    const mixer = new THREE.AnimationMixer(root), actions = {};
    for (const c of gltf.animations) actions[c.name] = mixer.clipAction(c);
    let current = null;
    const person = {
      root, mixer, actions, get playing() { return current; },
      // cambia de animación fundiendo; once la deja quieta al final
      play(name, { fade = .22, speed = 1, once = false, restart = false, at = null } = {}) {
        const a = actions[name]; if (!a) return;
        a.timeScale = speed;
        if (current === name && !restart) return a;
        a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity); a.clampWhenFinished = once; if (at != null) a.time = at * a.getClip().duration;
        if (current && current !== name) a.crossFadeFrom(actions[current], fade, false);
        a.play(); current = name; return a;
      },
      bone: n => root.getObjectByName(n) || root.getObjectByName(n.replace(/ /g, '_')),
      reset() { mixer.stopAllAction(); current = null; }, // vuelve a la postura de reposo
    };
    group.add(root); group.userData.person = person; return person;
  });
  return group;
}

export const WHO = {
  sotero:{ body:'sotero_ropa.jpg', face:'sotero_cara.jpg', hairTex:'pelo_negro.png', fat:1.35, scale:.99 },
  abuelo:{ body:'abuelo_ropa.jpg', face:'abuelo_cara.jpg', hairTex:'pelo_cano.png', hat:'boina', hatColor:0x24262b, fat:.25, scale:.95 },
  cuentas:{ body:'cuentas_ropa.jpg', face:'cuentas_cara.jpg', hairTex:'pelo_castano.png', glasses:true, fat:.1, scale:.97, wide:.97 },
  ladrones:[
    { body:'ladron_ropa0.jpg', face:'ladron_cara0.jpg', hairTex:'ladron_pelo.png', hat:'gorro', bag:0x2b2e36, scale:.99, wide:.95 },
    { body:'ladron_ropa1.jpg', face:'ladron_cara1.jpg', hairTex:'ladron_pelo.png', hat:'capucha', bag:0x141519, scale:.96, wide:.93 },
    { body:'ladron_ropa2.jpg', face:'ladron_cara2.jpg', hairTex:'ladron_pelo.png', hat:'gorra', shades:true, bag:0x5a5e66, scale:1.05, fat:.2 },
    { body:'ladron_ropa3.jpg', face:'ladron_cara3.jpg', hairTex:'ladron_pelo.png', bag:0x2b2420, scale:1.0, wide:.94 },
  ],
};

// retoques sobre la animación, en coordenadas del mundo: apuntar un hueso hacia donde se quiera, o girarlo
const A = V(), B = V(), D = V(), R = Q(), W = Q(), P = Q();
function spin(bone, q) { bone.getWorldQuaternion(W); bone.parent.getWorldQuaternion(P); bone.quaternion.copy(P.invert().multiply(q).multiply(W)); bone.updateWorldMatrix(false, true); }
export function aim(bone, child, dir, w = 1) {
  bone.updateWorldMatrix(true, false); child.updateWorldMatrix(true, false); bone.getWorldPosition(A); child.getWorldPosition(B);
  R.setFromUnitVectors(D.subVectors(B, A).normalize(), B.copy(dir).normalize()); if (w < 1) R.slerp(Q(), 1 - w); spin(bone, R);
}
export function turn(bone, axis, angle) { bone.updateWorldMatrix(true, false); spin(bone, R.setFromAxisAngle(axis, angle)); }
