// Físicas con Rapier: jugador, robots, tractor y aceitunas chocan con todo lo sólido.
import RAPIER from '../lib/rapier.js';
const STATIC = 1, ACTOR = 2, OLIVE = 4, FLOOR = 8, BAR = 16, G = (me, hits) => (me << 16) | hits;
export async function createPhysics(W) {
  await RAPIER.init();
  const world = new RAPIER.World({ x:0, y:-9.81, z:0 });
  const fixed = (desc, me = STATIC) => world.createCollider(desc.setCollisionGroups(G(me, 0xffff)).setFriction(.9).setRestitution(.15));
  for (let z = 100; z > -1900; z -= 60) fixed(RAPIER.ColliderDesc.cuboid(30, 1, 30).setTranslation(0, -1, z), FLOOR); // en trozos: una sola losa enorme hacía que el jugador se atascase
  for (const c of W.colliders) {
    c.body = fixed(RAPIER.ColliderDesc.cuboid(c.hx, c.hy, c.hz).setTranslation(c.x, c.y, c.z));
    if (c.bar) c.high = world.createCollider(RAPIER.ColliderDesc.cuboid(c.hx + (c.hx > c.hz ? .15 : 0), 20, c.hz).setTranslation(c.x, 20, c.z).setCollisionGroups(G(BAR, ACTOR))); // sin tope: no se puede saltar
    c.enable = on => { c.body.setEnabled(on); c.high?.setEnabled(on); };
  }
  for (const t of W.trunks) fixed(RAPIER.ColliderDesc.cylinder(t.h / 2, t.r).setTranslation(t.x, t.h / 2, t.z));
  const kcc = world.createCharacterController(.02); kcc.setSlideEnabled(true); kcc.enableSnapToGround(.1); kcc.enableAutostep(.18, .1, false);
  function actor(desc, x, y, z) {
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, y, z));
    const col = world.createCollider(desc.setCollisionGroups(G(ACTOR, STATIC | ACTOR | OLIVE | FLOOR | BAR)), body);
    const rest = (col.shape.halfHeight ?? 0) + (col.shape.radius && col.shape.type === RAPIER.ShapeType.Capsule ? col.shape.radius : 0) + .02; // la finca es plana: el suelo se apoya a mano, Rapier enganchaba al personaje en él
    return { body, col, off:false, get p() { return body.translation(); },
      enable(on) { col.setEnabled(on); }, teleport(x, y, z) { body.setTranslation({ x, y, z }, true); body.setNextKinematicTranslation({ x, y, z }); },
      move(dx, dy, dz) { kcc.computeColliderMovement(col, { x:dx, y:dy, z:dz }, undefined, G(ACTOR, STATIC | ACTOR | BAR)); const m = kcc.computedMovement(), t = body.translation(), low = t.y + m.y <= rest, n = { x:t.x + m.x, y:low ? rest : t.y + m.y, z:t.z + m.z }; body.setNextKinematicTranslation(n); return { ...n, ground:low || kcc.computedGrounded(), mx:m.x, mz:m.z }; } };
  }
  const yawQ = a => ({ x:0, y:Math.sin(a / 2), z:0, w:Math.cos(a / 2) });
  return { world, RAPIER, actor, yawQ,
    capsule:(h, r) => RAPIER.ColliderDesc.capsule(h, r), cylinder:(h, r) => RAPIER.ColliderDesc.cylinder(h, r), cuboid:(x, y, z) => RAPIER.ColliderDesc.cuboid(x, y, z),
    // ¿cabe esta caja aquí sin tocar nada sólido?
    fits(x, y, z, yaw, hx, hy, hz, own = []) { return !world.intersectionWithShape({ x, y, z }, yawQ(yaw), new RAPIER.Cuboid(hx, hy, hz), undefined, G(ACTOR, STATIC | ACTOR | BAR), undefined, undefined, c => !own.includes(c.handle)); },
    olive(o, vx, vy, vz) {
      const b = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(o.x, o.y, o.z).setLinvel(vx, vy, vz).setAngvel({ x:Math.random() * 8 - 4, y:0, z:Math.random() * 8 - 4 }).setLinearDamping(.25).setAngularDamping(1.6).setCcdEnabled(true));
      world.createCollider(RAPIER.ColliderDesc.ball(.055).setCollisionGroups(G(OLIVE, 0xffff)).setFriction(1).setRestitution(.22).setDensity(1), b); return b; },
    remove(b) { world.removeRigidBody(b); },
    step(dt) { world.timestep = Math.max(.004, Math.min(dt, .034)); world.step(); } };
}
