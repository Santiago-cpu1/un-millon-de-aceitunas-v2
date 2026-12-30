// Móvil: joystick a la izquierda, se mira arrastrando el resto de la pantalla y botones a la derecha.
import { ICON } from './uiicons.js';

export const TOUCH = matchMedia('(pointer: coarse)').matches || location.search.includes('movil');

export function setupTouch({ P, keys, look, hold, use, next, panel, crouch, playing }) {
  const body = document.body; body.classList.add('touch');
  document.exitPointerLock ||= () => {}; // Safari del iPhone no lo tiene
  const fit = () => { body.style.setProperty('--panel', Math.min(1, innerHeight / 500, innerWidth / 880)); body.style.setProperty('--menu', Math.min(1, innerHeight / 430)); }; // que quepan el panel y el menú
  addEventListener('resize', fit); fit();
  const el = (id, html, parent = body) => { const e = document.createElement('div'); e.id = id; e.innerHTML = html; parent.appendChild(e); return e; };
  const pad = el('t-pad', ''), stick = el('t-stick', '<i></i>', pad), knob = stick.firstChild, ui = el('t-ui', '');
  const coger = el('t-coger', ICON.coger, ui), usar = el('t-usar', ICON.usar, ui), herr = el('t-herr', ICON.cambiar, ui), mej = el('t-mej', ICON.mejoras, ui), aga = el('t-aga', ICON.agacharse, ui);
  for (const [e, n] of [[coger, 'Coger'], [usar, 'Usar'], [herr, 'Cambiar herramienta'], [mej, 'Mejoras'], [aga, 'Agacharse']]) { e.setAttribute('role', 'button'); e.setAttribute('aria-label', n); }
  el('t-girar', '<b>Gira el móvil</b><span>Se juega en horizontal</span>');
  let action = null;
  const R = 52, move = (x, y) => { P.jx = x; P.jf = -y; knob.style.transform = `translate(${x * R}px,${y * R}px)`; };
  const stop = () => { move(0, 0); keys.ShiftLeft = false; stick.classList.remove('on'); };
  // un dedo en cada cosa: cada toque recuerda qué está haciendo
  const fingers = new Map();
  const down = (e, kind) => { e.preventDefault(); try { e.target.setPointerCapture(e.pointerId); } catch {} fingers.set(e.pointerId, { kind, x:e.clientX, y:e.clientY, ox:e.clientX, oy:e.clientY }); };
  pad.addEventListener('pointerdown', e => { down(e, 'stick'); stick.style.left = e.clientX + 'px'; stick.style.top = e.clientY + 'px'; stick.classList.add('on'); });
  document.getElementById('c').addEventListener('pointerdown', e => down(e, 'look'));
  coger.addEventListener('pointerdown', e => { down(e, 'hold'); coger.classList.add('on'); hold(true); });
  const drag = e => {
    const f = fingers.get(e.pointerId); if (!f) return;
    if (f.kind === 'stick') {
      let x = (e.clientX - f.ox) / R, y = (e.clientY - f.oy) / R; const d = Math.hypot(x, y); keys.ShiftLeft = d > 1.6; // empujando más allá, corre
      if (d > 1) { x /= d; y /= d; } move(x, y);
    } else if (playing()) look((e.clientX - f.x) * .0055, (e.clientY - f.y) * .0055); // con «Coger» pulsado también se apunta
    f.x = e.clientX; f.y = e.clientY;
  };
  const up = e => { const f = fingers.get(e.pointerId); if (!f) return; fingers.delete(e.pointerId); if (f.kind === 'stick') stop(); if (f.kind === 'hold') { coger.classList.remove('on'); hold(false); } };
  addEventListener('pointermove', drag); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const tap = (e, f) => e.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); f(); });
  tap(usar, () => action && use(action)); tap(herr, next); tap(mej, panel); tap(aga, () => aga.classList.toggle('on', crouch()));
  document.querySelector('#panel .foot span').innerHTML = '<button id="t-atras" class="madera">Atrás</button>';
  document.getElementById('t-atras').onclick = panel;
  document.querySelector('#start p').innerHTML = 'Izquierda: moverte (empuja más para correr)<br>Arrastra para mirar · la mano verde recoge y varea';
  addEventListener('contextmenu', e => e.preventDefault());
  return {
    state(on, c) { // qué se ve y qué hace «Usar»
      ui.classList.toggle('off', !on); pad.classList.toggle('off', !on); if (!on) { stop(); fingers.clear(); coger.classList.remove('on'); hold(false); }
      action = c?.run ? c : null; usar.classList.toggle('show', !!action);
    },
    full() { try { document.documentElement.requestFullscreen?.()?.then(() => screen.orientation?.lock?.('landscape')?.catch(() => {}))?.catch(() => {}); } catch {} },
  };
}
