// El jefe final: en la última finca, la última aceituna se coge a mano, llegan cuatro ladrones a por el remolque y hay que echarlos a varazos.
import * as THREE from 'three';
import { avatar, WHO } from './avatar.js';
import { ragdoll, ragdollWorld } from './ragdoll.js';
import { van } from './van.js';

const VAN = 4.7, HP = 4, LIVES = 6, ARENA = { x0:-4.5, x1:16, back:3.4, front:2.8 };

export function createBoss(api) {
  const { scene, camera, P, $ } = api;
  let phase = null, t = 0, crew = [], truck = null, lives = LIVES, fired = {}, hurt = 0, retry = 0, stealT = 0, dz = 0;
  const hud = document.createElement('div'); hud.id = 'jefe'; hud.className = 'hidden'; hud.innerHTML = '<div id="jVidas"></div><div id="jTexto"></div><div id="jRojo"></div><div id="jNegro"></div>'; document.body.appendChild(hud);
  const say = text => { const e = hud.querySelector('#jTexto'); if (e.textContent !== text) e.textContent = text; e.style.opacity = text ? 1 : 0; };
  const lifeBar = () => { hud.querySelector('#jVidas').innerHTML = phase === 'pelea' ? `<span>${'♥'.repeat(Math.max(0, lives))}<i>${'♥'.repeat(LIVES - Math.max(0, lives))}</i></span><span>Ladrones: ${crew.filter(c => c.hp > 0).length}</span>` : ''; };
  const once = (k, fn) => { if (!fired[k]) { fired[k] = 1; fn(); } };

  const olive = new THREE.Mesh(new THREE.SphereGeometry(.045, 16, 12).scale(1, 1.32, 1), new THREE.MeshStandardMaterial({ color:0x43203a, roughness:.22 })); olive.visible = false; scene.add(olive);
  function build() {
    if (truck) return;
    truck = van(); scene.add(truck);
    for (let i = 0; i < 4; i++) { const g = avatar(WHO.ladrones[i]); scene.add(g); const bar = new THREE.Sprite(new THREE.SpriteMaterial({ color:0x8bd13a, depthTest:false })); bar.position.y = 2.05; bar.visible = false; g.add(bar); crew.push({ g, bar, hp:HP, walk:0, stun:0, wind:0, cool:0, out:false, hit:0, doll:null }); }
  }
  const show = v => { if (truck) truck.visible = v; for (const c of crew) c.g.visible = v; };
  // suelo, remolque y furgoneta para las caídas
  const solids = () => ragdollWorld([...api.colliders().filter(c => Math.abs(c.z - dz) < 14 && c.y + c.hy > .05).map(c => [c.x, c.z, c.hx, c.hz, c.y + c.hy]), [truck.position.x, truck.position.z, 2.45, 1.05, 2.2]], [6.3, dz]);
  const stand = c => { const p = c.g.userData.person; if (p) { p.reset(); p.play('idle'); p.mixer.update(c.walk % 2); } c.doll = null; };
  function knock(c, fromX, fromZ, power) { // cae de espaldas, empujado desde donde le han dado
    const p = c.g.userData.person; if (!p) return; const a = c.g.position.x - fromX, b = c.g.position.z - fromZ, d = Math.hypot(a, b) || 1;
    c.doll = ragdoll(p, { x:a / d * power, y:power * .55, z:b / d * power });
  }
  function face(c, x, z) { c.g.rotation.y = Math.atan2(x - c.g.position.x, z - c.g.position.z); }
  function go(c, x, z, dt, speed, stop = .08) {
    const p = c.g.position, dx = x - p.x, dy = z - p.z, d = Math.hypot(dx, dy); if (d <= stop) return true;
    const s = Math.min(d, speed * dt); p.x += dx / d * s; p.z += dy / d * s; face(c, x, z); c.walk += s * 5; return false;
  }
  function solid(p, r) { // nadie atraviesa ni el remolque ni la furgoneta
    for (const [cx, cz, hx, hz] of [[6.3, dz, 2.3, 1.15], [truck.position.x, truck.position.z, 2.45, 1.05]]) {
      const a = p.x - cx, b = p.z - cz, ox = hx + r - Math.abs(a), oz = hz + r - Math.abs(b);
      if (ox > 0 && oz > 0) { if (ox < oz) p.x += Math.sign(a || 1) * ox; else p.z += Math.sign(b || 1) * oz; }
    }
  }
  function placePlayer() { P.teleport(12.6, dz + .4); P.yaw = Math.PI / 2; P.pitch = -.1; P.pos.set(12.6, 1.62, dz + .4); }
  function startFight() {
    phase = 'pelea'; t = 0; lives = LIVES; retry = 0; fired = {}; api.equip('vara'); placePlayer(); api.fighting(true);
    solids(); crew.forEach((c, i) => { stand(c); c.hit = 0; c.hp = HP; c.out = false; c.wind = 0; c.stun = 0; c.cool = 1.2 + i * .7; c.g.visible = true; c.bar.visible = true; c.bar.scale.set(.34, .032, 1); c.g.rotation.set(0, 0, 0); c.g.position.set([8.6, 9.2, 3.4, 2.6][i], 0, dz + [-2.2, 2, -2.4, 1.6][i]); });
    lifeBar(); api.beep(330, .2);
  }

  return {
    get phase() { return phase; },
    get cine() { return phase === 'cine' || phase === 'final'; },
    get fight() { return phase === 'pelea'; },
    get frozen() { return !!phase; }, // nada de máquinas
    blocks: () => api.isLast() && !api.beaten(), // la finca no está limpia hasta ganar
    spare() { if (!api.isLast() || api.beaten()) return Infinity; if (phase === 'ultima' && api.tool() === 'manos') return 1; return Math.max(0, api.left() - 1); },
    swing() { // un varazo: alcanza a los que tengas delante
      if (phase !== 'pelea') return;
      const v = camera.getWorldDirection(new THREE.Vector3()); v.y = 0; v.normalize(); let n = 0;
      for (const c of crew) {
        if (c.hp <= 0 || n >= 2) continue; const a = c.g.position.x - P.pos.x, b = c.g.position.z - P.pos.z, d = Math.hypot(a, b) || 1;
        if (d > 2.7 || (a * v.x + b * v.z) / d < .55) continue;
        n++; c.hp--; c.stun = .55; c.wind = 0; c.cool = Math.max(c.cool, .6); c.g.position.x += a / d * .55; c.g.position.z += b / d * .55; c.bar.scale.set(.34 * c.hp / HP, .032, 1); api.beep(150 + Math.random() * 60, .09, 'square', .12);
        if (c.hp <= 0) { c.bar.visible = false; knock(c, P.pos.x, P.pos.z, 2.6); api.beep(523, .15); }
        else c.g.userData.person?.play(c.hp % 2 ? 'hit' : 'hithead', { once:true, restart:true, speed:.75, fade:.06 });
      }
      if (!n) api.beep(90, .05, 'sine', .05); lifeBar();
    },
    update(dt) {
      if (!api.isLast() || api.beaten() || api.over()) { if (phase) { phase = null; show(false); hud.className = 'hidden'; document.body.classList.remove('cine', 'pelea'); } return; }
      const left = api.left(); dz = api.dumpZ();
      if (left <= 40) build(), phase || show(false); // cargan antes de que hagan falta
      if (!phase) { if (left === 1) { phase = 'ultima'; t = 0; api.lastOne(); } else if (left <= 0) phase = 'ultima'; else return; }
      t += dt; hud.className = ''; hurt = Math.max(0, hurt - dt * 1.8); hud.querySelector('#jRojo').style.opacity = hurt;
      document.body.classList.toggle('cine', phase === 'cine' || phase === 'final'); document.body.classList.toggle('pelea', phase === 'pelea');
      const black = hud.querySelector('#jNegro');
      if (phase === 'ultima') {
        say(t < 6 ? 'La última aceituna. Las máquinas se paran: cógela tú, a mano.' : '');
        if (left <= 0) { phase = 'cine'; t = 0; fired = {}; show(false); }
      } else if (phase === 'cine') {
        black.style.opacity = t < .8 ? t / .8 : Math.max(0, 1 - (t - 1.1) / .7);
        if (t >= .85) once('sitio', () => { build(); placePlayer(); show(true); truck.position.set(-17, 0, dz - VAN); truck.userData.door.position.x = .1; for (const c of crew) { c.g.visible = false; c.bar.visible = false; } api.equip('manos'); });
        if (t < 1) return;
        const k = Math.min(1, (t - 2.6) / 2.2), e = k > 0 ? 1 - (1 - k) ** 3 : 0; truck.position.x = -17 + e * 19.4;
        const pan = Math.min(1, Math.max(0, (t - 2.2) / 1.2)) * (1 - Math.min(1, Math.max(0, (t - 9) / 1.6))); P.yaw = Math.PI / 2 - .34 * pan * pan * (3 - 2 * pan);
        say(t < 2.6 ? 'Al remolque con la última…' : t < 5 ? '¿Y esa furgoneta?' : t < 8 ? '' : t < 10.5 ? '¡Eh! ¡Que son mis aceitunas!' : 'Échalos a varazos');
        if (t > 2.6) once('pito', () => { api.beep(415, .35, 'square', .09); setTimeout(() => api.beep(415, .5, 'square', .09), 450); });
        truck.userData.door.position.x = .1 - Math.min(1, Math.max(0, (t - 5.1) / .5)) * 1.05;
        crew.forEach((c, i) => {
          const out = t - 5.6 - i * .45; if (out < 0) return;
          if (!c.g.visible) { c.g.visible = true; c.g.position.set(truck.position.x - .3 + i * .15, 0, dz - VAN + 1.4); api.beep(200 + i * 40, .08); }
          const [x, z] = [[4.6, dz - 1.5], [6.2, dz - 1.5], [8.2, dz - 1.4], [3.4, dz - .6]][i];
          if (go(c, x, z, dt, 2.6)) face(c, 6.3, dz);
        });
        if (t > 7.6 && (stealT += dt) > .09) { stealT = 0; const c = crew[Math.floor(Math.random() * 4)]; api.fly(new THREE.Vector3(5 + Math.random() * 2.4, 1.55, dz), new THREE.Vector3(c.g.position.x, 1.2, c.g.position.z), .35, .5); if (Math.random() < .3) api.beep(700, .04); }
        if (t > 13) { say(''); startFight(); }
      } else if (phase === 'pelea') {
        if (retry > 0) { black.style.opacity = Math.min(1, (2.2 - retry) * 2); if ((retry -= dt) <= 0) { startFight(); black.style.opacity = 0; } return; }
        black.style.opacity = 0; say(t < 3.5 ? (api.touch ? 'Muévete y pulsa la mano para dar varazos' : 'Clic para dar varazos. Que no te rodeen') : '');
        let attacking = crew.filter(c => c.wind > 0).length;
        for (const c of crew) {
          const p = c.g.position, d = Math.hypot(P.pos.x - p.x, P.pos.z - p.z);
          if (c.hp <= 0) continue; // en el suelo: lo mueven las físicas
          c.cool -= dt;
          if (c.stun > 0) c.stun -= dt;
          else if (c.wind > 0) { // echa el cuerpo atrás antes de pegar: da tiempo a apartarse o a adelantarse
            c.wind -= dt; face(c, P.pos.x, P.pos.z);
            if (c.wind <= 0) { c.cool = 2; c.hit = .4; if (d < 1.55) { lives--; hurt = .75; api.beep(70, .2, 'sawtooth', .16); lifeBar(); if (lives <= 0) { retry = 2.2; say('Te han podido… ¡Otra vez!'); } } }
          } else {
            face(c, P.pos.x, P.pos.z);
            if (d > 1.15) { const side = (crew.indexOf(c) % 2 ? 1 : -1) * Math.min(1.2, d * .25), a = P.pos.x - p.x, b = P.pos.z - p.z; go(c, P.pos.x - b / d * side, P.pos.z + a / d * side, dt, 1.75); face(c, P.pos.x, P.pos.z); }
            else if (c.cool <= 0 && attacking < 2) { c.wind = .75; attacking++; api.beep(260, .07); const punch = crew.indexOf(c) % 2 ? 'cross' : 'jab'; c.g.userData.person?.play(punch, { once:true, restart:true, speed:.55, fade:.1 }); }
          }
          for (const o of crew) if (o !== c && o.hp > 0) { const a = p.x - o.g.position.x, b = p.z - o.g.position.z, q = Math.hypot(a, b); if (q < .7 && q > .001) { p.x += a / q * (.7 - q) * .5; p.z += b / q * (.7 - q) * .5; } }
          solid(p, .28); p.x = Math.max(ARENA.x0, Math.min(ARENA.x1, p.x)); p.z = Math.max(dz - ARENA.back, Math.min(dz + ARENA.front, p.z));
        }
        if (crew.every(c => c.hp <= 0 && (!c.doll || c.doll.t > 1.8))) { phase = 'final'; t = 0; fired = {}; api.fighting(false); lifeBar(); }
      } else { // final: andas hasta el remolque con la última aceituna en la mano y la dejas caer
        for (const c of crew) c.bar.visible = false;
        black.style.opacity = t < .6 ? t / .6 : t < 1.4 ? 1 - (t - .6) / .8 : Math.max(0, Math.min(1, (t - 8.2) / 1.2));
        once('inicio', () => { olive.visible = false; });
        const walk = Math.min(1, Math.max(0, (t - 1.6) / 3.8)), e = walk * walk * (3 - 2 * walk);
        if (t >= .6) {
          once('sitio', () => { solids(); [[10.6, -1.9, -.6], [11.4, 1.7, 2.4], [8.4, 2.1, 1.9], [9.4, -2.5, -1.2]].forEach(([x, z, a], i) => { const c = crew[i]; c.g.position.set(x, 0, dz + z); c.g.rotation.set(0, a, 0); stand(c); knock(c, x + Math.sin(a), dz + z + Math.cos(a), 1.4); }); olive.visible = true; });
          const x = 13.6 - e * 5.1, lean = Math.max(0, Math.min(1, (t - 5.6) / 1)); // 13,6 → junto al remolque
          camera.position.set(x, 1.66 + Math.sin(e * 16) * .03 * (1 - e) + lean * .25, dz + .15); P.pos.copy(camera.position);
          P.yaw = Math.PI / 2; P.pitch = -.2 - lean * .42; camera.rotation.set(P.pitch, P.yaw, 0);
          const drop = Math.max(0, t - 6.6); // la aceituna va delante de los ojos y cae al montón
          const hold = new THREE.Vector3(.07, -.14, -.5).applyEuler(camera.rotation).add(camera.position);
          if (drop <= 0) olive.position.copy(hold); else { olive.position.x += (6.9 - olive.position.x) * Math.min(1, dt * 4); olive.position.y = Math.max(1.42, hold.y - 2.8 * drop * drop); olive.position.z += (dz - olive.position.z) * Math.min(1, dt * 4); olive.rotation.x += dt * 9; }
          if (drop > .45) once('toc', () => { api.beep(880, .15); setTimeout(() => api.beep(1320, .3), 120); });
        }
        say(t < 1.5 ? '' : t < 5 ? 'La última…' : t < 6.6 ? '' : t < 8.4 ? 'Veinte fincas. Hecho.' : '');
        if (t > 9.6) { phase = null; olive.visible = false; hud.className = 'hidden'; document.body.classList.remove('cine', 'pelea'); api.win(); return; }
      }
      for (const c of crew) {
        const p = c.g.userData.person; if (!p || c.doll || !c.g.visible) continue;
        const moved = c.walk - (c.last ?? c.walk); c.last = c.walk; if (c.hit > 0) c.hit -= dt;
        const busy = c.wind > 0 || c.hit > 0 || c.stun > .15;
        if (!busy) {
          const v = moved / 5 / Math.max(dt, .001); // metros por segundo
          if (v > 2.2) p.play('jog', { speed:v / 3 }); else if (v > .2) p.play('walk', { speed:v / 1.35 });
          else if (phase === 'pelea') p.play('guard', { once:true, at:p.playing === 'jab' || p.playing === 'cross' ? .9 : null });
          else if (phase === 'cine' && t > 7.6) p.play('grab', { speed:1.5 });
          else p.play('idle');
        } else if ((p.playing === 'jab' || p.playing === 'cross') && c.wind <= 0) p.actions[p.playing].timeScale = 1.4;
        p.mixer.update(dt);
      }
    },
    clamp(x, z) { return [Math.max(ARENA.x0, Math.min(ARENA.x1, x)), Math.max(dz - ARENA.back, Math.min(dz + ARENA.front, z))]; },
    dbg: () => ({ crew, lives, t }),
  };
}
