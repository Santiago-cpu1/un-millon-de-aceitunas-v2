// Rumbita tranquila hecha al vuelo: guitarra de cuerda pulsada, bajo, palmas y cajón suaves. Sin archivos ni derechos de nadie.
const BEAT = 60 / 96, STEP = BEAT / 2, BAR = BEAT * 4; // corcheas a 96 pulsaciones
// acordes (notas MIDI) y melodía por compás: 8 corcheas, 0 = callar
const CH = { C:[48, 55, 60, 64, 67], G:[43, 55, 59, 62, 67], Am:[45, 57, 60, 64, 69], Em:[40, 55, 59, 64, 67], F:[41, 57, 60, 65, 69], Dm:[50, 57, 62, 65, 69], E7:[40, 56, 59, 62, 68] };
const A = [['C', [76, 0, 79, 76, 0, 74, 72, 0]], ['G', [74, 0, 0, 71, 74, 0, 79, 0]], ['Am', [72, 0, 76, 72, 0, 71, 69, 0]], ['Em', [71, 0, 0, 0, 67, 69, 71, 0]],
  ['F', [69, 0, 72, 77, 0, 76, 74, 0]], ['C', [76, 0, 72, 0, 67, 0, 72, 0]], ['Dm', [74, 0, 77, 0, 76, 74, 72, 0]], ['G', [74, 0, 0, 0, 67, 71, 74, 0]]];
const B = [['Am', [81, 0, 0, 79, 76, 0, 0, 0]], ['Dm', [77, 0, 0, 76, 74, 0, 0, 0]], ['G', [79, 0, 77, 0, 74, 0, 71, 0]], ['C', [72, 76, 79, 0, 0, 0, 0, 0]],
  ['F', [81, 0, 79, 77, 0, 76, 77, 0]], ['Dm', [74, 0, 77, 0, 81, 0, 77, 0]], ['E7', [80, 0, 76, 0, 71, 0, 74, 76]], ['Am', [76, 0, 0, 72, 69, 0, 0, 0]]];
// forma: rasgueo solo, tema, tema, estribillo, respiro con arpegios, estribillo
const SONG = [['intro', A.slice(0, 4)], ['tema', A], ['tema', A], ['coro', B], ['arpa', A], ['coro', B]].flatMap(([kind, bars]) => bars.map(([c, mel]) => ({ kind, chord:CH[c], mel })));
const hz = n => 440 * 2 ** ((n - 69) / 12);

export function createMusic(ctx) {
  const out = ctx.createGain(), room = ctx.createDelay(1), back = ctx.createGain(), dull = ctx.createBiquadFilter();
  out.gain.value = 0; out.connect(ctx.destination);
  room.delayTime.value = BEAT * .75; back.gain.value = .22; dull.type = 'lowpass'; dull.frequency.value = 1800; room.connect(dull).connect(back).connect(room); back.connect(out);
  // cuerda pulsada (Karplus-Strong), calculada una vez por nota
  const strings = new Map();
  function string(n) {
    if (strings.has(n)) return strings.get(n);
    const sr = ctx.sampleRate, period = Math.round(sr / hz(n)), len = Math.floor(sr * 1.4), buf = ctx.createBuffer(1, len, sr), d = buf.getChannelData(0);
    for (let i = 0; i < period; i++) d[i] = (Math.random() * 2 - 1) * .6 + (i < period / 2 ? .4 : -.4);
    for (let i = 1; i < period; i++) d[i] = (d[i] + d[i - 1]) / 2; // ataque suave, como con la yema
    for (let i = period; i < len; i++) d[i] = (d[i - period] + d[i - period + 1]) * .4975;
    for (let i = 0; i < 2000; i++) d[len - 1 - i] *= i / 2000;
    strings.set(n, buf); return buf;
  }
  const noise = ctx.createBuffer(1, ctx.sampleRate / 4, ctx.sampleRate); { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  function pluck(n, at, vol, echo = false, hold = 1.3) {
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = string(n); g.gain.setValueAtTime(vol, at); g.gain.setTargetAtTime(0, at + hold, .12);
    s.connect(g).connect(out); if (echo) g.connect(room); s.start(at); s.stop(at + hold + .6);
  }
  function tone(from, to, at, dur, vol) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + .09);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + .01); g.gain.exponentialRampToValueAtTime(.001, at + dur); o.connect(g).connect(out); o.start(at); o.stop(at + dur + .02);
  }
  function hiss(freq, q, at, dur, vol) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.001, at + dur); s.connect(f).connect(g).connect(out); s.start(at); s.stop(at + dur + .02);
  }
  let bar = 0, next = 0, on = false, timer = null;
  function compose(t) {
    const { kind, chord, mel } = SONG[bar % SONG.length], at = i => t + i * STEP + (i % 2 ? STEP * .09 : 0); // con un poco de vaivén
    const strum = (i, up, vol) => (up ? chord.slice(1).reverse() : chord.slice(1)).forEach((n, k) => pluck(n, at(i) + k * .014, vol, false, up ? .18 : .42));
    if (kind === 'arpa') [0, 1, 2, 3, 4, 3, 2, 1].forEach((k, i) => pluck(chord[k], at(i), .17, true));
    else for (const [i, up, v] of [[0, false, .12], [2, false, .07], [3, true, .09], [5, true, .07], [6, false, .1], [7, true, .06]]) strum(i, up, v);
    for (const [i, n] of [[0, chord[0]], [3, chord[0] + 7], [6, chord[0]]]) tone(hz(n - 12) * 1.02, hz(n - 12), at(i), .5, .17); // bajo
    if (kind !== 'intro') {
      if (kind !== 'arpa') mel.forEach((n, i) => n && pluck(n, at(i), kind === 'coro' ? .3 : .24, true, .9));
      for (const i of [0, 4]) tone(130, 52, at(i), .22, .2); // cajón
      for (const i of [2, 6]) hiss(1500, 1.2, at(i), .09, kind === 'coro' ? .14 : .08); // palmas
      for (let i = 0; i < 8; i++) hiss(7500, 1.5, at(i), .05, i % 2 ? .045 : .025);
    }
    bar++;
  }
  function tick() { if (next < ctx.currentTime) next = ctx.currentTime + .1; while (next < ctx.currentTime + 1.5) { compose(next); next += BAR; } } // margen para pestañas en segundo plano
  return {
    get on() { return on; },
    set(v) {
      if (v === on) return; on = v;
      out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(v ? .6 : 0, ctx.currentTime, v ? .5 : .15);
      clearInterval(timer); if (v) { tick(); timer = setInterval(tick, 250); }
    },
  };
}
