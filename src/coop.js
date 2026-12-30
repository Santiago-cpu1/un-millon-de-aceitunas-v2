// Cooperativa: tragaperras de bar con palanca. Solo usa el dinero del juego, nunca dinero real.
const S = (vb, body) => `<svg viewBox="0 0 ${vb} ${vb}" stroke="none">${body}</svg>`;
const ART = {
  oliva:S(64, '<path d="M30 20C34 10 44 6 54 7" fill="none" stroke="#6b4a22" stroke-width="3.500"/><path d="M36 13C42 2 54 2 61 6 55 15 45 18 36 13z" fill="#5f9a22"/><path d="M36 13C45 10 53 8 61 6" fill="none" stroke="#3f7015" stroke-width="1.500"/><ellipse cx="22" cy="38" rx="15" ry="19" transform="rotate(18 22 38)" fill="#7fa324"/><ellipse cx="17" cy="31" rx="4" ry="7" transform="rotate(22 17 31)" fill="#cfe37c"/><ellipse cx="43" cy="42" rx="13" ry="17" transform="rotate(-14 43 42)" fill="#4a2146"/><ellipse cx="39" cy="35" rx="3.500" ry="6" transform="rotate(-10 39 35)" fill="#a071a0"/>'),
  limon:S(64, '<path d="M6 37C5 20 22 10 38 13c5-1 8-5 13-4 1 5-1 8 1 12 8 15-2 32-19 34C19 57 7 50 6 37z" fill="#f7cf1d"/><path d="M12 42c3 8 12 12 22 10 9-2 16-8 18-17 1 14-8 21-19 22-11 0-19-5-21-15z" fill="#dda20c"/><ellipse cx="22" cy="26" rx="9" ry="4.500" transform="rotate(-32 22 26)" fill="#fff3a3"/><path d="M47 11C46 3 53 1 61 3c0 8-7 12-14 8z" fill="#5f9a22"/>'),
  cereza:S(64, '<path d="M19 40C21 25 31 12 48 7M45 42C45 28 46 16 48 7" fill="none" stroke="#4d7a1c" stroke-width="3.500" stroke-linecap="round"/><path d="M47 8C36 2 26 5 21 12c9 5 20 4 26-4z" fill="#69a82a"/><circle cx="18" cy="46" r="14" fill="#d3202c"/><circle cx="45" cy="47" r="14" fill="#b3131f"/><ellipse cx="13" cy="40" rx="4.500" ry="3" transform="rotate(-35 13 40)" fill="#ff9d9d"/><ellipse cx="40" cy="41" rx="4.500" ry="3" transform="rotate(-35 40 41)" fill="#ff8a8a"/>'),
  campana:S(64, '<circle cx="32" cy="8" r="5" fill="none" stroke="#b87410" stroke-width="3.500"/><path d="M32 11c13 0 17 10 18 22 1 8 3 11 7 15H7c4-4 6-7 7-15 1-12 5-22 18-22z" fill="#f5b52a"/><path d="M40 13c8 4 10 12 10 20 1 8 3 11 7 15H43c2-12 1-24-3-35z" fill="#cf8412"/><path d="M22 19c-3 5-4 11-4 18" fill="none" stroke="#fff1b0" stroke-width="4" stroke-linecap="round"/><rect x="5" y="46" width="54" height="7" rx="3.500" fill="#b87410"/><circle cx="32" cy="57" r="5.500" fill="#7d4a0a"/>'),
  siete:S(64, '<path d="M10 8h45v11C43 31 36 43 35 58H19c1-15 8-27 18-36H22v6H10z" fill="#7d0f12" transform="translate(2 2)"/><path d="M10 8h45v11C43 31 36 43 35 58H19c1-15 8-27 18-36H22v6H10z" fill="#e4252b" stroke="#ffd257" stroke-width="2.500"/><path d="M15 13h34" stroke="#ff9a8f" stroke-width="3" stroke-linecap="round"/>'),
  oro:S(64, '<path d="M32 13C34 6 42 3 50 4" fill="none" stroke="#8a5a10" stroke-width="3.500"/><path d="M37 9c6-8 15-8 21-5-4 8-13 11-21 5z" fill="#e8b52c"/><ellipse cx="31" cy="37" rx="18" ry="24" fill="#f6b91f"/><path d="M42 20c9 12 7 30-6 40 14-1 20-18 13-31-2-4-4-7-7-9z" fill="#c67f0a"/><ellipse cx="24" cy="27" rx="5" ry="9" transform="rotate(18 24 27)" fill="#fff6c4"/>'),
};
// peso (sobre 100) y premio por tres iguales. Devuelve de media en torno al 92 % de lo apostado.
export const SYM = [{ id:'oliva', name:'Aceitunas', w:50, pay:4 }, { id:'limon', name:'Limones', w:25, pay:10 }, { id:'cereza', name:'Cerezas', w:15, pay:40 }, { id:'campana', name:'Campanas', w:7, pay:300 }, { id:'siete', name:'¡Tres sietes!', w:3, pay:1000 }];
const ORO = { id:'oro', name:'Aceitunas de oro' }, BETS = [10, 50, 250, 1000, 5000], CELL = 132;
export const GOLD_ODDS = .4;
export const roll = (r = Math.random) => { let x = r() * 100; return SYM.find(s => (x -= s.w) < 0) || SYM[0]; };
export const payout = (a, b, c, bet) => a === b && b === c ? bet * a.pay : 0;
const face = s => `<div class="sym">${ART[s.id]}</div>`, die = (x, y, r, dots) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-15" y="-15" width="30" height="30" rx="7" fill="#a80f1c"/><rect x="-15" y="-15" width="27" height="27" rx="7" fill="#e3283a"/>${dots.map(([a, b]) => `<circle cx="${a}" cy="${b}" r="3" fill="#fff"/>`).join('')}</g>`;
const bulbs = n => `<div class="bulbs">${Array.from({ length:n }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div>`;

export function createCoop({ root, money, change, refresh, gold, setGold, onKeep, beep, onClose }) {
  let mode = null, busy = false, bet = 10, last = [SYM[0], SYM[2], SYM[4]], shown = 0, armed = false, p = 0, anim = 0, drag = null;
  const $ = q => root.querySelector(q), fmt = n => Math.floor(n).toLocaleString('es-ES');
  const say = (t, cls = '') => { const m = $('.lcd'); if (m) { m.textContent = t; m.className = 'lcd ' + cls; } };
  const fit = () => { const m = root.firstElementChild; if (m) m.style.transform = `scale(${Math.min(1.15, innerHeight / 760, innerWidth / 720)})`; };
  addEventListener('resize', fit);

  function build() {
    root.innerHTML = `<div class="slot"><div class="roof">${bulbs(17)}</div>
      <svg class="dice" viewBox="0 0 90 120" stroke="none"><path d="M40 0C38 20 28 34 26 52M42 0c4 18 18 30 22 44" fill="none" stroke="#2a1512" stroke-width="2.500"/>${die(26, 66, -14, [[-7, -7], [0, 0], [6, 6]])}${die(64, 60, 16, [[-7, -7], [6, -7], [-7, 6], [6, 6]])}</svg>
      <div class="top"><div class="marq"><small>COOPERATIVA</small><b class="cash"></b></div></div>
      <div class="mid"><div class="screen"><div class="reels">${last.map(s => `<div class="reel"><div class="strip">${face(s)}</div></div>`).join('')}</div></div>
        <div class="lever" role="button" aria-label="Palanca"><div class="rail"></div><div class="stick"></div><div class="knob"></div></div></div>
      <div class="lcd"></div>
      <div class="ctl"><button data-less aria-label="Bajar apuesta">−</button><div class="bet"><small>APUESTA</small><b></b></div><button data-more aria-label="Subir apuesta">+</button><button class="oroBtn" data-oro></button><div class="coinslot"><i></i></div></div>
      ${bulbs(17)}<div class="pays">${SYM.map(s => `<span>${ART[s.id]}<b>x${fmt(s.pay)}</b></span>`).join('')}</div>
      <div class="exitrow"><button data-sell></button><button data-exit>Salir</button></div></div>`;
    $('.lever').addEventListener('pointerdown', e => { if (busy) return; drag = { y:e.clientY, moved:0 }; cancelAnimationFrame(anim); try { e.currentTarget.setPointerCapture(e.pointerId); } catch {} });
    $('.lever').addEventListener('pointermove', e => { if (!drag) return; const s = root.firstElementChild.getBoundingClientRect().width / 660, d = (e.clientY - drag.y) / s; drag.moved = Math.max(drag.moved, Math.abs(d)); lever(Math.max(0, Math.min(1, d / 150))); });
    const up = () => { if (!drag) return; const m = drag.moved; drag = null; if (m < 6) pull(); else if (p > .55) { spring(); spin(); } else spring(); };
    $('.lever').addEventListener('pointerup', up); $('.lever').addEventListener('pointercancel', () => { drag = null; spring(); });
    lever(0); fit();
  }
  function lever(v) { p = v; const y = 22 + v * 166, mid = 108, k = $('.knob'), s = $('.stick'); if (!k) return; k.style.transform = `translate(-50%,${y - 26}px) scale(${1 + .22 * Math.sin(v * Math.PI)})`; s.style.top = Math.min(y, mid) + 'px'; s.style.height = Math.abs(mid - y) + 'px'; }
  function tween(to, ms, ease, then) { const a = p, t0 = performance.now(); cancelAnimationFrame(anim); const f = now => { const k = Math.min(1, Math.max(0, (now - t0) / ms)); lever(a + (to - a) * ease(k)); if (k < 1) anim = requestAnimationFrame(f); else then?.(); }; anim = requestAnimationFrame(f); }
  const spring = () => tween(0, 620, k => 1 - Math.pow(1 - k, 3) * Math.cos(k * 9));
  function pull() { if (busy) return; if (!spin()) return tween(.18, 90, k => k, spring); tween(1, 210, k => k * k, () => setTimeout(spring, 90)); }

  function update() {
    if (mode !== 'slot' || !$('.cash')) return; const g = gold();
    if (!armed && bet > shown) bet = BETS.filter(b => b <= shown).pop() || BETS[0];
    $('.cash').textContent = fmt(shown) + ' €'; $('.bet b').textContent = armed ? 'ORO' : fmt(bet) + ' €'; $('.slot').classList.toggle('golden', armed);
    const i = BETS.indexOf(bet); $('[data-less]').disabled = busy || armed || i === 0; $('[data-more]').disabled = busy || armed || !(BETS[i + 1] <= shown);
    const o = $('[data-oro]'); o.style.display = g ? '' : 'none'; o.disabled = busy; o.innerHTML = armed ? 'Quitarla' : `${ART.oro} Meter la de oro`;
    const v = $('[data-sell]'); v.style.display = g ? '' : 'none'; v.disabled = busy; v.textContent = `Vender la de oro: ${fmt(g)} €`; $('[data-exit]').disabled = busy;
  }
  const idle = () => say(armed ? `Aceituna de oro: ${Math.round(GOLD_ODDS * 100)} % de ganar ${fmt(gold() * 3)} €` : shown < BETS[0] ? 'Sin blanca. Vuelve con 10 €' : 'Tira de la palanca');

  function spin() {
    if (busy || mode !== 'slot') return false; const oro = armed && gold() > 0;
    if (!oro && bet > money()) { say('No te llega', 'bad'); beep(120, .2, 'square'); return false; }
    busy = true; let res, win; const stake = oro ? gold() : bet;
    if (oro) { const ok = Math.random() < GOLD_ODDS; win = ok ? stake * 3 : 0; if (ok) res = [ORO, ORO, ORO]; else res = [ORO, ORO, SYM[Math.floor(Math.random() * SYM.length)]]; setGold(0); change(win); }
    else { res = [roll(), roll(), roll()]; win = payout(...res, stake); change(win - stake); shown -= stake; } // se cobra ya, aunque cierres la ventana a mitad de tirada
    root.querySelector('.slot').classList.remove('win'); say('…'); update(); beep(180, .12, 'square', .06);
    const pool = oro ? [...SYM, ORO, ORO] : SYM, ends = [1000, 1550, 2150];
    [...root.querySelectorAll('.strip')].forEach((el, i) => {
      const n = 18 + i * 9; el.style.transition = 'none'; el.style.transform = 'none'; el.innerHTML = face(last[i]) + Array.from({ length:n - 1 }, () => face(pool[Math.floor(Math.random() * pool.length)])).join('') + face(res[i]);
      el.getBoundingClientRect(); el.style.transition = `transform ${ends[i]}ms cubic-bezier(.3,.3,.35,1.04)`; el.style.transform = `translateY(-${n * CELL}px)`;
      setTimeout(() => { el.style.transition = 'none'; el.innerHTML = face(res[i]); el.style.transform = 'none'; beep(240 + i * 80, .09, 'square', .07); }, ends[i] + 20);
    });
    const tick = setInterval(() => beep(620 + Math.random() * 80, .02, 'square', .018), 75);
    setTimeout(() => {
      clearInterval(tick); last = res; busy = false; armed = false; shown = money(); refresh(); update();
      if (win) { say(`${res[0].name}: +${fmt(win)} €`, 'good'); $('.slot').classList.add('win'); rain(win >= stake * 40 ? 60 : 26); [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => beep(f, .18), i * 95)); }
      else { say(oro ? 'Se la ha tragado la máquina' : 'Nada. Otra vez será', 'bad'); beep(140, .25, 'sawtooth', .05); }
    }, 2250); return true;
  }
  function rain(n) { const s = $('.slot'); for (let i = 0; i < n; i++) { const c = document.createElement('i'); c.className = 'coin drop'; c.style.cssText = `left:${8 + Math.random() * 84}%;animation-delay:${Math.random() * .7}s;--x:${Math.random() * 120 - 60}px`; c.onanimationend = () => c.remove(); s.append(c); } }
  function step(d) { if (busy || armed) return; const b = BETS[BETS.indexOf(bet) + d]; if (b && (d < 0 || b <= shown)) { bet = b; beep(d > 0 ? 520 : 400, .05); update(); idle(); } }
  function sellGold() { const g = gold(); if (!g || busy) return; setGold(0); armed = false; change(g); shown = money(); refresh(); [880, 1320].forEach((f, i) => setTimeout(() => beep(f, .15), i * 90)); return g; }

  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled || busy) return; const d = b.dataset; b.blur();
    if ('less' in d) step(-1); else if ('more' in d) step(1); else if ('oro' in d) { armed = !armed; beep(armed ? 990 : 500, .12); update(); idle(); }
    else if ('sell' in d) { const g = sellGold(); if (mode === 'oro') close(); else { update(); say(`Vendida por ${fmt(g)} €`, 'good'); } }
    else if ('keep' in d) onKeep(); else if ('exit' in d) close();
  });
  addEventListener('keydown', e => {
    if (!mode) return; if (e.code === 'Escape') close();
    if (mode === 'slot' && !e.repeat) { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); pull(); } if (e.code === 'ArrowUp' || e.code === 'ArrowRight') step(1); if (e.code === 'ArrowDown' || e.code === 'ArrowLeft') step(-1); }
  });
  function open(m) { mode = m; root.classList.remove('hidden'); }
  function close() { if (busy || !mode) return false; mode = null; armed = false; drag = null; cancelAnimationFrame(anim); root.classList.add('hidden'); root.innerHTML = ''; onClose(); return true; }
  return {
    slot(withGold = false) { open('slot'); armed = !!withGold && gold() > 0; shown = money(); build(); update(); idle(); },
    found() { open('oro'); const g = gold(); root.innerHTML = `<div class="box goldcard"><div class="goldpic">${ART.oro}</div><h2>¡Aceituna de oro!</h2><p>Véndela ahora o métela en la tragaperras: <b>${Math.round(GOLD_ODDS * 100)} %</b> de cobrar el triple. Si fallas, la pierdes.</p><div class="two"><button class="go" data-sell>Venderla<small>${fmt(g)} €</small></button><button class="go alt" data-keep>Ir a la Cooperativa<small>por ${fmt(g * 3)} €</small></button></div></div>`; fit(); },
    close, pull, step, get isOpen() { return !!mode; }, get busy() { return busy; }, get mode() { return mode; } };
}
