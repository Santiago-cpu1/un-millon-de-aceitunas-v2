// Música tranquila hecha al vuelo: acordes suaves y punteos sueltos de guitarra. Sin archivos ni derechos de nadie.
const BAR = 60 / 68 * 4; // un compás a 68 pulsaciones
// Do maj7 · La m7 · Fa maj7 · Sol 6, y una segunda vuelta que descansa en Mi m7 (notas MIDI)
const CHORDS = [[48, 55, 59, 64], [45, 55, 60, 64], [41, 52, 57, 60], [43, 50, 59, 64], [48, 55, 59, 64], [40, 55, 59, 62], [41, 52, 57, 64], [43, 53, 57, 62]];
const SCALE = [67, 69, 72, 74, 76, 79, 81]; // pentatónica de do: cualquier nota suena bien
const hz = n => 440 * 2 ** ((n - 69) / 12);

export function createMusic(ctx) {
  const out = ctx.createGain(), soft = ctx.createBiquadFilter(), echo = ctx.createDelay(1), back = ctx.createGain();
  soft.type = 'lowpass'; soft.frequency.value = 2200; echo.delayTime.value = BAR * 3 / 16; back.gain.value = .28;
  soft.connect(out); soft.connect(echo); echo.connect(back).connect(echo); back.connect(out); out.connect(ctx.destination);
  out.gain.value = 0;
  function note(n, at, dur, vol, type, attack) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = hz(n);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + attack); g.gain.exponentialRampToValueAtTime(.0004, at + dur);
    o.connect(g).connect(soft); o.start(at); o.stop(at + dur + .05);
  }
  let bar = 0, next = 0, last = 3, on = false, timer = null;
  function compose(t) {
    const chord = CHORDS[bar % CHORDS.length];
    note(chord[0] - 12, t, BAR * 1.1, .09, 'sine', .25); // bajo
    for (const n of chord) note(n, t, BAR * 1.25, .022, 'triangle', .9); // colchón
    for (let i = 0; i < 4; i++) note(chord[[0, 2, 1, 3][i]] + 12, t + i * BAR / 4 + BAR / 8, 1.1, .035, 'triangle', .008); // arpegio
    for (let i = 0; i < 8; i++) if (Math.random() < (i % 2 ? .12 : .26)) { last = Math.max(0, Math.min(SCALE.length - 1, last + Math.floor(Math.random() * 5) - 2)); note(SCALE[last], t + i * BAR / 8, 1.6, .05, 'sine', .006); }
    bar++;
  }
  function tick() { if (next < ctx.currentTime) next = ctx.currentTime + .1; while (next < ctx.currentTime + 1.5) { compose(next); next += BAR; } } // margen para pestañas en segundo plano
  return {
    get on() { return on; },
    set(v) {
      if (v === on) return; on = v;
      out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(v ? 1 : 0, ctx.currentTime, v ? .8 : .15);
      clearInterval(timer); if (v) { tick(); timer = setInterval(tick, 250); }
    },
  };
}
