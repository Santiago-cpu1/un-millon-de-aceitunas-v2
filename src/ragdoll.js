// Caída con físicas: once piezas unidas por articulaciones, en su propio mundo, que arrastran los huesos del personaje.
import * as THREE from 'three';
import RAPIER from '../lib/rapier.js';

// hueso, hueso donde acaba la pieza, hueso del que cuelga, radio, peso
const PARTS = [['Pelvis', 'Spine1', null, .13, 12], ['Spine1', 'Neck', 'Pelvis', .14, 18], ['Head', null, 'Spine1', .1, 5],
  ...['L', 'R'].flatMap(s => [[`${s} UpperArm`, `${s} Forearm`, 'Spine1', .05, 3], [`${s} Forearm`, `${s} Hand`, `${s} UpperArm`, .042, 2], [`${s} Thigh`, `${s} Calf`, 'Pelvis', .075, 8], [`${s} Calf`, `${s} Foot`, `${s} Thigh`, .055, 5]])];
let world = null; const dolls = new Set();

export function ragdollWorld(boxes, floor = [0, 0]) { // suelo (alrededor de floor) y lo que no se puede atravesar: [x, z, medio ancho, medio fondo, alto]
  if (world) world.free(); world = new RAPIER.World({ x:0, y:-9.81, z:0 }); dolls.clear();
  world.createCollider(RAPIER.ColliderDesc.cuboid(60, .5, 60).setTranslation(floor[0], -.5, floor[1]).setFriction(.9));
  for (const [x, z, hx, hz, h] of boxes) world.createCollider(RAPIER.ColliderDesc.cuboid(hx, h / 2, hz).setTranslation(x, h / 2, z));
}

export function ragdoll(person, push) { // push: velocidad del golpe
  const root = person.root; root.updateWorldMatrix(true, true);
  const V = () => new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), bodies = {}, parts = [];
  for (const [name, end, from, r, mass] of PARTS) {
    const bone = person.bone('Bip01 ' + name); if (!bone) continue;
    const a = bone.getWorldPosition(V()), b = end ? person.bone('Bip01 ' + end).getWorldPosition(V()) : a.clone().add(new THREE.Vector3(0, .16, 0));
    const mid = a.clone().add(b).multiplyScalar(.5), dir = b.clone().sub(a), len = dir.length(), q = new THREE.Quaternion().setFromUnitVectors(up, dir.normalize());
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(mid.x, mid.y, mid.z).setRotation(q).setLinearDamping(.25).setAngularDamping(2.6).setCcdEnabled(true));
    // todas las piezas en el mismo grupo: chocan con el mundo, no entre ellas
    world.createCollider(RAPIER.ColliderDesc.capsule(Math.max(.01, len / 2 - r * .6), r).setMass(mass).setFriction(.8).setCollisionGroups(0x00020001), body);
    body.setLinvel({ x:push.x * (name.includes('Spine') || name === 'Head' ? 1.25 : .7), y:push.y, z:push.z * (name.includes('Spine') || name === 'Head' ? 1.25 : .7) }, true);
    bodies[name] = body;
    if (from && bodies[from]) {
      const p = bodies[from], inv = o => { const t = o.translation(), r = o.rotation(); return a.clone().sub(t).applyQuaternion(new THREE.Quaternion(r.x, r.y, r.z, r.w).invert()); };
      world.createImpulseJoint(RAPIER.JointData.spherical(inv(p), inv(body)), p, body, true);
    }
    const bq = bone.getWorldQuaternion(new THREE.Quaternion());
    parts.push({ bone, body, rel:q.clone().invert().multiply(bq), local:a.clone().sub(mid).applyQuaternion(q.clone().invert()), hips:name === 'Pelvis' });
  }
  const doll = { person, parts, t:0 }; dolls.add(doll); return doll;
}

export function ragdollStep(dt) {
  if (!world || !dolls.size) return;
  const moving = [...dolls].filter(d => d.t < 5); if (!moving.length) return;
  world.timestep = Math.min(dt, 1 / 40) / 2; world.step(); world.step();
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), pq = new THREE.Quaternion();
  for (const d of moving) {
    d.t += dt;
    for (const { bone, body, rel, local, hips } of d.parts) { // en orden: primero el padre
      const r = body.rotation(), t = body.translation(); q.set(r.x, r.y, r.z, r.w);
      bone.parent.updateWorldMatrix(true, false);
      if (hips) { p.copy(local).applyQuaternion(q).add(t); bone.position.copy(bone.parent.worldToLocal(p)); }
      bone.quaternion.copy(bone.parent.getWorldQuaternion(pq).invert().multiply(q.multiply(rel)));
    }
  }
}
