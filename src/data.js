// Todo el equilibrio del juego está aquí: precios, ritmos y niveles.
// Primero a mano y despacio; cada herramienta nueva empieza rindiendo poco más que la anterior ya mejorada.
export const SEASONS = 4, FARDO_MAX = 30;

// count: aceitunas por gesto · levels: lo mismo en sus niveles 2 y 3
export const TOOLS = [
  { id:'manos', name:'Manos', icon:'✋', price:0, on:'both', reach:3.2, radius:.3, count:1, interval:.38,
    desc:'Una a una. Del suelo o de las ramas.' },
  { id:'rastrillo', name:'Rastrillo', icon:'🧹', price:800, on:'ground', reach:3.4, radius:.7, count:7, levels:[10, 14], interval:.5,
    desc:'Arrastra un puñado del suelo de cada pasada.' },
  { id:'vara', name:'Vara', icon:'🥢', price:2000, on:'tree', reach:4.3, radius:.75, count:10, levels:[14, 18], interval:.55,
    desc:'Varea las ramas: las aceitunas caen al suelo.' },
  { id:'rulo', name:'Rulo recogedor', icon:'🛞', price:12000, on:'ground', reach:3.4, radius:1.3, count:13, levels:[16, 19], interval:.35,
    desc:'Rueda por el suelo y atrapa las aceitunas.' },
  { id:'vareador', name:'Vareador eléctrico', icon:'⚡', price:15000, on:'tree', reach:5, radius:.9, count:5, levels:[7, 9], interval:.12,
    desc:'Peine vibrador con pértiga. Mantén pulsado.' },
  { id:'aspiradora', name:'Aspiradora', icon:'🌪️', price:60000, on:'ground', reach:5.5, radius:1.6, count:6, levels:[8, 10], interval:.08,
    desc:'Chupa todo lo que apuntes.' },
  { id:'vibrador', name:'Vibrador de tronco', icon:'📳', price:60000, on:'trunk', reach:3.6, radius:0, count:100, levels:[140, 190], interval:1.1,
    desc:'Abraza el tronco y el olivo entero llueve.' },
];

const list = a => ({ max:a.length, cost:l => a[l] });
const toolUp = (id, prices) => { const t = TOOLS.find(t => t.id === id); return { tab:'Herramientas', id:'l_' + id, name:t.name, icon:t.icon, tool:id, desc:`Más aceitunas por pasada con ${t.name.toLowerCase()}.`, ...list(prices), show:l => `Nivel ${l + 1}: ${[t.count, ...t.levels][l]} por pasada` }; };

export const UPGRADES = [
  { tab:'Jugador', id:'qty', name:'Puñados', icon:'🤲', ...list([30, 150, 600]), desc:'A mano coges más de una.', show:l=>`${1 + l} a la vez` },
  { tab:'Jugador', id:'cap', name:'Espuerta', icon:'🧺', ...list([20, 50, 120, 300, 800, 3000, 10000, 30000, 80000]), desc:'Más aceitunas encima.', show:l=>`${capacity(l)} aceitunas` },
  { tab:'Jugador', id:'speed', name:'Manos rápidas', icon:'⏱️', ...list([60, 200, 700, 2500, 8000, 20000, 50000]), desc:'Coges y vareas más deprisa.', show:l=>`+${l*12}% de ritmo` },
  { tab:'Jugador', id:'walk', name:'Botas de campo', icon:'🥾', ...list([80, 400, 2000, 8000, 25000]), desc:'Andas más deprisa.', show:l=>`+${l*10}% velocidad` },
  { tab:'Jugador', id:'value', name:'Aceite virgen extra', icon:'🫒', ...list([500, 2000, 6000, 15000, 40000, 100000, 200000, 400000]), desc:'La cooperativa paga mejor.', show:l=>`+${l*20}% de precio` },
  { tab:'Jugador', id:'fardos', name:'Fardos', icon:'🟩', tool:'rastrillo', ...list([2500]), desc:'Lona bajo cada olivo. Pulsa E sobre ella y recoges de golpe.', show:l=>l?'Extendidos':'Sin extender' },
  toolUp('rastrillo', [1200, 3000]),
  toolUp('vara', [2500, 6000]),
  toolUp('rulo', [10000, 25000]),
  toolUp('vareador', [20000, 50000]),
  toolUp('aspiradora', [60000, 150000]),
  toolUp('vibrador', [80000, 200000]),
  { tab:'Robots', id:'rSuelo', name:'Robot de suelo', icon:'🤖', ...list([3000, 8000, 18000, 35000, 60000, 100000, 160000, 250000]), desc:'Recoge del suelo y lo lleva al remolque.', show:l=>`${l} trabajando` },
  { tab:'Robots', id:'rRamas', name:'Robot vareador', icon:'🦾', ...list([5000, 14000, 35000, 70000, 130000, 220000]), desc:'Varea olivos él solo.', show:l=>`${l} trabajando` },
  { tab:'Robots', id:'rVel', name:'Motores', icon:'⚙️', ...list([3000, 10000, 25000, 60000, 150000, 300000]), need:'rSuelo', desc:'Robots más rápidos.', show:l=>`+${l*20}% velocidad` },
  { tab:'Robots', id:'rCap', name:'Cajón del robot', icon:'📦', ...list([3000, 8000, 20000, 40000, 80000, 150000]), need:'rSuelo', desc:'El robot de suelo carga más.', show:l=>`${robotCap(l)} aceitunas` },
  { tab:'Tractor', id:'tractor', name:'Tractor', icon:'🚜', ...list([9000]), desc:'Barre el suelo al pasar y carga un remolque. E para subir y bajar.', show:l=>l?'En la puerta del almacén':'Sin tractor' },
  { tab:'Tractor', id:'trCap', name:'Remolque', icon:'🛻', ...list([3000, 8000, 20000, 50000, 120000]), need:'tractor', desc:'Cabe mucha más aceituna.', show:l=>`${trailerCap(l)} aceitunas` },
  { tab:'Tractor', id:'trWidth', name:'Barredora', icon:'🧽', ...list([8000, 25000, 60000, 150000]), need:'tractor', desc:'Barre más ancho.', show:l=>`${(2+l*.5).toFixed(1)} m` },
];

export const capacity = l => [10,18,30,50,80,130,200,320,500,800][l];
export const robotCap = l => 30 + l*30;
export const trailerCap = l => [150,300,500,800,1200,1800][l];

export const PARCELS = [
  { name:'La Era',        z0:-2,   z1:-28,  rows:2, cols:4, value:1, tandas:4 },
  { name:'El Cerrillo',   z0:-28,  z1:-56,  rows:3, cols:4, value:2, tandas:3 },
  { name:'Los Llanos',    z0:-56,  z1:-88,  rows:4, cols:4, value:3, tandas:3 },
  { name:'La Solana',     z0:-88,  z1:-126, rows:5, cols:4, value:5, tandas:3 },
  { name:'La Sierra',     z0:-126, z1:-170, rows:6, cols:4, value:8, tandas:2 },
];
export const UNLOCK_AT = 1;
