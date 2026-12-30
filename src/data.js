// Todo el equilibrio del juego está aquí: precios, ritmos y niveles.
// Ajustado para que una partida perfecta dure unas 3 horas (4 campañas).
// Los precios de abajo son la base: caro() los sube para que el dinero no sobre.
// lo barato se queda barato (arranque rápido) y el recargo crece con el precio (luego cuesta más)
const K = 6;
// todo precio sale redondo: 10.000 y no 10.200, 3.000 y no 3.370
const redondo = n => { const e = 10 ** Math.floor(Math.log10(n)); return Math.round(e * [1,1.2,1.5,2,2.5,3,4,5,6,7,8,9,10].reduce((a, b) => Math.abs(b*e - n) < Math.abs(a*e - n) ? b : a)); };
const caro = c => redondo(c * (1 + (K - 1) * Math.min(1, Math.max(0, c - 60) / 600)) * (1 + Math.min(3, Math.max(0, c - 100) / 900)));
export const SEASONS = 4, FARDO_MAX = 30;

export const TOOLS = [
  { id:'manos', name:'Manos', icon:'✋', price:0, on:'both', reach:3.2, radius:.3, count:1, interval:.38,
    desc:'Una a una. Del suelo o de las ramas bajas.' },
  { id:'rastrillo', name:'Rastrillo', icon:'🧹', price:60, on:'ground', reach:3.4, radius:.85, count:4, interval:.5,
    desc:'Arrastra un puñado del suelo de cada pasada.' },
  { id:'vara', name:'Vara', icon:'🥢', price:150, on:'tree', reach:4.3, radius:.75, count:5, interval:.55,
    desc:'Varea las ramas: las aceitunas caen al suelo.' },
  { id:'vareador', name:'Vareador eléctrico', icon:'⚡', price:900, on:'tree', reach:5, radius:.9, count:3, interval:.12,
    desc:'Peine vibrador con pértiga. Mantén pulsado.' },
  { id:'rulo', name:'Rulo recogedor', icon:'🛞', price:500, on:'ground', reach:3.4, radius:1.3, count:10, interval:.35,
    desc:'Rueda por el suelo y atrapa las aceitunas.' },
  { id:'aspiradora', name:'Aspiradora', icon:'🌪️', price:1800, on:'ground', reach:5.5, radius:1.6, count:7, interval:.08,
    desc:'Chupa todo lo que apuntes.' },
  { id:'vibrador', name:'Vibrador de tronco', icon:'📳', price:1700, on:'trunk', reach:3.6, radius:0, count:60, interval:1.1,
    desc:'Abraza el tronco y el olivo entero llueve.' },
];

for (const t of TOOLS) if (t.price) t.price = caro(t.price);

const steps = (base, mult, max) => ({ max, cost: l => caro(Math.round(base * mult ** l)) });
export const UPGRADES = [
  { tab:'Jugador', id:'cap', name:'Espuerta', icon:'🧺', ...steps(20,1.9,9), desc:'Más aceitunas encima.', show:l=>`${capacity(l)} aceitunas` },
  { tab:'Jugador', id:'speed', name:'Manos rápidas', icon:'⏱️', ...steps(30,2,7), desc:'Coges y vareas más deprisa.', show:l=>`+${l*12}% de ritmo` },
  { tab:'Jugador', id:'qty', name:'Puñados', icon:'🤲', ...steps(45,2.2,6), desc:'Más aceitunas por gesto.', show:l=>`+${l*25}% por gesto` },
  { tab:'Jugador', id:'walk', name:'Botas de campo', icon:'🥾', ...steps(40,2.2,5), desc:'Andas más deprisa.', show:l=>`+${l*10}% velocidad` },
  { tab:'Jugador', id:'value', name:'Aceite virgen extra', icon:'🫒', ...steps(120,1.83,8), desc:'La cooperativa paga mejor.', show:l=>`+${l*20}% de precio` },
  { tab:'Jugador', id:'fardos', name:'Fardos', icon:'🟩', max:1, cost:()=>caro(250), desc:'Lona bajo cada olivo. Pulsa E sobre ella y recoges de golpe.', show:l=>l?'Extendidos':'Sin extender' },
  { tab:'Robots', id:'rSuelo', name:'Robot de suelo', icon:'🤖', ...steps(400,2.15,4), desc:'Recoge del suelo y lo lleva al remolque.', show:l=>`${l} trabajando` },
  { tab:'Robots', id:'rRamas', name:'Robot vareador', icon:'🦾', ...steps(700,2.3,3), desc:'Varea olivos él solo.', show:l=>`${l} trabajando` },
  { tab:'Robots', id:'rVel', name:'Motores', icon:'⚙️', ...steps(300,1.7,6), need:'rSuelo', desc:'Robots más rápidos.', show:l=>`+${l*20}% velocidad` },
  { tab:'Robots', id:'rCap', name:'Cajón del robot', icon:'📦', ...steps(300,1.5,6), need:'rSuelo', desc:'El robot de suelo carga más.', show:l=>`${robotCap(l)} aceitunas` },
  { tab:'Tractor', id:'tractor', name:'Tractor', icon:'🚜', max:1, cost:()=>caro(1200), desc:'Barre el suelo al pasar y carga un remolque. E para subir y bajar.', show:l=>l?'En la puerta del almacén':'Sin tractor' },
  { tab:'Tractor', id:'trCap', name:'Remolque', icon:'🛻', ...steps(60,1.8,5), need:'tractor', desc:'Cabe mucha más aceituna.', show:l=>`${trailerCap(l)} aceitunas` },
  { tab:'Tractor', id:'trWidth', name:'Barredora', icon:'🧽', ...steps(250,2,4), need:'tractor', desc:'Barre más ancho.', show:l=>`${(2+l*.5).toFixed(1)} m` },
];

export const capacity = l => [10,18,30,50,80,130,200,320,500,800][l];
export const robotCap = l => 20 + l*20;
export const trailerCap = l => [150,300,500,800,1200,1800][l];

export const PARCELS = [
  { name:'La Era',        z0:-2,  z1:-28, rows:2, cols:4, value:1, tandas:5 },
  { name:'El Cerrillo',   z0:-28, z1:-56, rows:3, cols:4, value:2, tandas:4 },
  { name:'Los Llanos',    z0:-56, z1:-88, rows:4, cols:4, value:4, tandas:4 },
];
export const UNLOCK_AT = 1;
