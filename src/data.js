// Todo el equilibrio del juego está aquí: precios, ritmos y niveles.
// Primero a mano y despacio; cada herramienta nueva empieza rindiendo poco más que la anterior ya mejorada.
export const FARDO_MAX = 30;

// count: aceitunas por gesto · levels: lo mismo en sus niveles 2 y 3
export const TOOLS = [
  { id:'manos', name:'Manos', icon:'✋', price:0, on:'both', reach:3.2, radius:.3, count:1, interval:.38,
    desc:'Una a una. Del suelo o de las ramas.' },
  { id:'rastrillo', name:'Rastrillo', icon:'🧹', price:640, on:'ground', reach:3.4, radius:.7, count:7, levels:[10, 14], interval:.5,
    desc:'Arrastra un puñado del suelo de cada pasada.' },
  { id:'vara', name:'Vara', icon:'🥢', price:1000, on:'tree', reach:4.3, radius:.75, count:10, levels:[14, 18], interval:.55,
    desc:'Varea las ramas: las aceitunas caen al suelo.' },
  { id:'rulo', name:'Rulo recogedor', icon:'🛞', price:14000, on:'ground', reach:3.4, radius:1.3, count:13, levels:[16, 19], interval:.35,
    desc:'Rueda por el suelo y atrapa las aceitunas.' },
  { id:'vareador', name:'Vareador eléctrico', icon:'⚡', price:18000, on:'tree', reach:5, radius:.9, count:5, levels:[7, 9], interval:.12,
    desc:'Peine vibrador con pértiga. Mantén pulsado.' },
  { id:'aspiradora', name:'Aspiradora', icon:'🌪️', price:72000, on:'ground', reach:5.5, radius:1.6, count:6, levels:[8, 10], interval:.08,
    desc:'Chupa todo lo que apuntes.' },
  { id:'vibrador', name:'Vibrador de tronco', icon:'📳', price:72000, on:'trunk', reach:3.6, radius:0, count:100, levels:[140, 190], interval:1.1,
    desc:'Abraza el tronco y el olivo entero llueve.' },
];

const list = a => ({ max:a.length, cost:l => a[l] });
const toolUp = (id, prices) => { const t = TOOLS.find(t => t.id === id); return { tab:'Herramientas', id:'l_' + id, name:t.name, icon:t.icon, tool:id, desc:`Más aceitunas por pasada con ${t.name.toLowerCase()}.`, ...list(prices), show:l => `Nivel ${l + 1}: ${[t.count, ...t.levels][l]} por pasada` }; };

// las herramientas también se compran desde el panel: el almacén queda lejos en las últimas fincas
const toolBuy = id => { const t = TOOLS.find(t => t.id === id); return { tab:'Herramientas', id:'get_' + id, name:t.name, icon:t.icon, buys:id, desc:t.desc, max:1, cost:() => t.price, show:l => l ? 'Comprada' : 'Sin comprar' }; };

export const UPGRADES = [
  ...['rastrillo', 'vara', 'rulo', 'vareador', 'aspiradora', 'vibrador'].map(toolBuy),
  { tab:'Jugador', id:'qty', name:'Puñados', icon:'🤲', ...list([24, 100, 360]), desc:'A mano coges más de una.', show:l=>`${1 + l} a la vez` },
  { tab:'Jugador', id:'cap', name:'Espuerta', icon:'🧺', ...list([16, 40, 96, 240, 400, 1600, 6000, 20000, 50000]), desc:'Más aceitunas encima.', show:l=>`${capacity(l)} aceitunas` },
  { tab:'Jugador', id:'speed', name:'Manos rápidas', icon:'⏱️', ...list([48, 120, 400, 3000, 10000, 24000, 60000]), desc:'Coges y vareas más deprisa.', show:l=>`+${l*12}% de ritmo` },
  { tab:'Jugador', id:'walk', name:'Botas de campo', icon:'🥾', ...list([64, 240, 2400, 10000, 30000]), desc:'Andas más deprisa.', show:l=>`+${l*10}% velocidad` },
  { tab:'Jugador', id:'value', name:'Aceite virgen extra', icon:'🫒', ...list([320, 2400, 7200, 18000, 48000, 120000, 240000, 480000]), desc:'La cooperativa paga mejor.', show:l=>`+${l*20}% de precio` },
  { tab:'Jugador', id:'fardos', name:'Fardos', icon:'🟩', tool:'rastrillo', ...list([2000]), desc:'Lona bajo cada olivo. Los pones tú, finca a finca. Pulsa E sobre ella y recoges de golpe.', show:l=>l?'Comprados':'Sin comprar' },
  toolUp('rastrillo', [720, 3600]),
  toolUp('vara', [3000, 7200]),
  toolUp('rulo', [12000, 30000]),
  toolUp('vareador', [24000, 60000]),
  toolUp('aspiradora', [72000, 180000]),
  toolUp('vibrador', [96000, 240000]),
  { tab:'Robots', id:'rSuelo', name:'Robot de suelo', icon:'🤖', ...list([3600, 10000, 22000, 42000, 72000, 120000, 200000, 300000]), desc:'Recoge del suelo y lo lleva al remolque.', show:l=>`${l} trabajando` },
  { tab:'Robots', id:'rRamas', name:'Robot vareador', icon:'🦾', ...list([8000, 24000, 60000, 140000, 300000, 600000]), desc:'Varea olivos él solo. Al acabar se aparta a una esquina.', show:l=>`${l} trabajando` },
  { tab:'Robots', id:'rVel', name:'Motores', icon:'⚙️', ...list([3600, 12000, 30000, 72000, 180000, 360000]), need:'rSuelo', desc:'Robots más rápidos.', show:l=>`+${l*20}% velocidad` },
  { tab:'Robots', id:'rCap', name:'Cajón del robot', icon:'📦', ...list([3600, 10000, 24000, 48000, 100000, 180000]), need:'rSuelo', desc:'El robot de suelo carga más.', show:l=>`${robotCap(l)} aceitunas` },
  { tab:'Tractor', id:'tractor', name:'Tractor', icon:'🚜', ...list([50000]), desc:'Barre el suelo al pasar y le caben 2.000 aceitunas. E para subir y bajar. Si se atasca, dale con la vara.', show:l=>l?'En la puerta del almacén':'Sin tractor' },
  { tab:'Tractor', id:'trCap', name:'Remolque', icon:'🛻', ...list([30000, 60000, 120000, 220000, 400000]), need:'tractor', desc:'Cabe mucha más aceituna.', show:l=>`${trailerCap(l)} aceitunas` },
  { tab:'Tractor', id:'trWidth', name:'Barredora', icon:'🧽', ...list([10000, 30000, 72000, 180000]), need:'tractor', desc:'Barre más ancho.', show:l=>`${(2+l*.5).toFixed(1)} m` },
];

export const capacity = l => [10,18,30,50,80,130,200,320,500,800][l];
export const robotCap = l => 30 + l*30;
export const trailerCap = l => [2000,3500,6000,10000,16000,25000][l];

// 20 fincas seguidas, cada una se limpia una sola vez y es más grande y mejor pagada que la anterior
const NAMES = ['La Era','El Llano','La Membrilleja','Cuarto Alto','La Puebla','Las 700','El Cerro','Chalé de Masi','El Cerrillo','Cufraca','El de Abajo','La Dehesa','El Pozo','La Cañada','La Hoya','El Ventorro','La Vega','El Majuelo','La Abuela','Las 3000'];
const ROWS = [1,2,3,4,5,6,7,8,9,10,11,12,13,13,14,14,14,14,15,15];
const VALUE = [1,2,2,3,3,4,4,5,6,7,8,9,10,11,12,13,14,15,16,18];
// desde la finca 10 hay una calle a media finca con un segundo remolque, para que el paseo no se haga eterno
const CALLE = 8;
let top = -2;
export const PARCELS = NAMES.map((name, i) => { const rows = ROWS[i], cols = i < 4 ? 4 : 5, head = i ? 7 : 0, lane = i >= 9 ? Math.round(rows * .6) + 1 : 0, z0 = top, z1 = top -= Math.max(26, Math.round(rows * 6.8 + 6)) + head + (lane ? CALLE : 0); // head: franja de entrada para el remolque
  const step = (z0 - head - z1 - (lane ? CALLE : 0)) / rows;
  return { name, z0, z1, head, rows, cols, lane, step, value:VALUE[i], dumpZ:i ? z0 - 3.4 : 3, midZ:lane ? z0 - head - lane * step - CALLE / 2 : null }; });
// la z que queda k filas adentro de una finca, contando con la calle
export const rowZ = (i, k) => { const p = PARCELS[i]; return p.z0 - p.head - k * p.step - (p.lane && k > p.lane ? CALLE : 0); };
export const UNLOCK_AT = 1;
