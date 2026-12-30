// La furgoneta de los ladrones: blanca, de reparto de los noventa. Carrocería sacada del perfil, con los bordes redondeados. El morro mira a +x.
import * as THREE from 'three';

export function van() {
  const g = new THREE.Group();
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, ...o });
  const white = new THREE.MeshPhysicalMaterial({ color:0xdfe1df, roughness:.32, metalness:.08, clearcoat:1, clearcoatRoughness:.12 });
  const black = std(0x17181b, { roughness:.75 }), trim = std(0x2b2d31, { roughness:.55 }), rubber = std(0x101012, { roughness:.95 }), steel = std(0xb9bec4, { roughness:.28, metalness:.85 });
  const glass = new THREE.MeshPhysicalMaterial({ color:0x16232d, roughness:.04, metalness:.6, clearcoat:1 }), lamp = std(0xf4f6ee, { roughness:.08, metalness:.4, emissive:0x55564c }), amber = std(0xd8861b, { roughness:.25 }), red = std(0x9c1d16, { roughness:.25 });
  const add = (geo, m, x = 0, y = 0, z = 0, p = g) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); k.castShadow = k.receiveShadow = true; p.add(k); return k; };
  const shape = pts => { const s = new THREE.Shape(); s.moveTo(...pts[0]); for (const p of pts.slice(1)) p.length === 2 ? s.lineTo(...p) : s.quadraticCurveTo(...p); s.closePath(); return s; };
  const slab = (s, depth, bevel, m, z = 0, p = g) => add(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled:bevel > 0, bevelThickness:bevel, bevelSize:bevel, bevelSegments:4, curveSegments:24 }).translate(0, 0, -depth / 2), m, 0, 0, z, p);
  const W = 1.72, HALF = W / 2 + .09;
  const body = shape([[-2.18, .55], [-2.2, 1.9], [-2.2, 2.16, -1.92, 2.16], [.55, 2.17], [.98, 2.15, 1.12, 1.98], [1.66, 1.36], [2.2, 1.14, 2.34, .92], [2.4, .78, 2.38, .56], [2.22, .48], [1.95, .48], [1.95, .92, 1.45, .92], [.95, .92, .95, .48], [-.85, .48], [-.85, .92, -1.35, .92], [-1.85, .92, -1.85, .48]]);
  slab(body, W, .09, white);
  // cristales, un pelo por fuera de la chapa
  for (const s of [-1, 1]) {
    slab(shape([[.4, 1.38], [.4, 1.93], [.4, 2.0, .48, 2.0], [.98, 1.99], [1.52, 1.38]]), .012, .006, glass, s * HALF);
    slab(shape([[-.02, 1.42], [-.02, 1.9], [.28, 1.9], [.28, 1.42]]), .012, .006, glass, s * HALF);
    for (const [x, w] of [[.34, .012], [-.1, .012], [1.0, .008]]) add(new THREE.BoxGeometry(w, x > .9 ? .62 : 1.45, .006), trim, x, x > .9 ? 1.02 : 1.28, s * (HALF + .006)); // juntas de las puertas
    add(new THREE.BoxGeometry(3.4, .1, .03), black, -.1, 1.0, s * (HALF + .005)).visible = true; // moldura
    add(new THREE.BoxGeometry(.14, .035, .03), black, .52, 1.22, s * (HALF + .015)); // tirador
    const arm = add(new THREE.BoxGeometry(.05, .04, .2), black, 1.45, 1.38, s * (HALF + .08)); arm.rotation.y = s * .3;
    add(new THREE.BoxGeometry(.11, .3, .17), black, 1.43, 1.47, s * (HALF + .2)); add(new THREE.BoxGeometry(.015, .25, .13), steel, 1.37, 1.47, s * (HALF + .2));
  }
  // parabrisas tumbado y luna trasera
  const front = new THREE.Group(); front.position.set(1.43, 1.68, 0); front.rotation.z = Math.atan2(.54, .62); g.add(front);
  add(new THREE.BoxGeometry(.012, .72, W - .02), glass, .055, 0, 0, front); add(new THREE.BoxGeometry(.02, .76, .03), trim, .06, 0, 0, front).visible = false;
  for (const s of [-.45, .35]) { const w = add(new THREE.BoxGeometry(.012, .03, .55), black, .072, -.3, s, front); w.rotation.x = .12; }
  add(new THREE.BoxGeometry(.012, .55, .62), glass, -2.295, 1.6, .44); add(new THREE.BoxGeometry(.012, .55, .62), glass, -2.295, 1.6, -.44); add(new THREE.BoxGeometry(.01, 1.5, .012), trim, -2.295, 1.3, 0);
  // morro: paragolpes, rejilla, faros y matrícula
  const bumper = (x, y) => add(new THREE.CapsuleGeometry(.14, W + .02, 6, 16).rotateX(Math.PI / 2).scale(.8, 1, 1), black, x, y, 0);
  bumper(2.4, .56); bumper(-2.25, .56);
  add(new THREE.BoxGeometry(.06, .2, .92), black, 2.4, .86, 0); for (let i = 0; i < 4; i++) add(new THREE.BoxGeometry(.02, .012, .84), steel, 2.435, .8 + i * .042, 0);
  for (const s of [-1, 1]) { add(new THREE.CapsuleGeometry(.085, .2, 4, 12).rotateX(Math.PI / 2).scale(.5, 1, 1), lamp, 2.395, .9, s * .66); add(new THREE.BoxGeometry(.05, .12, .1), amber, 2.33, .9, s * .86); add(new THREE.BoxGeometry(.04, .42, .14), red, -2.3, 1.05, s * .8); add(new THREE.BoxGeometry(.045, .1, .12), amber, -2.3, .82, s * .8); }
  const plate = document.createElement('canvas'); plate.width = 256; plate.height = 56; { const c = plate.getContext('2d'); c.fillStyle = '#eef0ee'; c.fillRect(0, 0, 256, 56); c.fillStyle = '#1b3f8f'; c.fillRect(0, 0, 28, 56); c.fillStyle = '#111'; c.font = '700 40px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('0000 ZZZ', 142, 30); }
  const pt = new THREE.CanvasTexture(plate); pt.colorSpace = THREE.SRGBColorSpace; const pm = std(0xffffff, { map:pt, roughness:.4 });
  for (const [x, a] of [[2.525, Math.PI / 2], [-2.375, -Math.PI / 2]]) add(new THREE.PlaneGeometry(.52, .115), pm, x, .57, 0).rotation.y = a;
  // ruedas: goma redonda, llanta con tapacubos
  const tyre = new THREE.LatheGeometry([[.23, -.11], [.34, -.115], [.385, -.085], [.4, -.03], [.4, .03], [.385, .085], [.34, .115], [.23, .11]].map(p => new THREE.Vector2(...p)), 36).rotateX(Math.PI / 2);
  for (const x of [-1.35, 1.45]) for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(x, .4, s * .82); g.add(w); add(tyre, rubber, 0, 0, 0, w);
    add(new THREE.CylinderGeometry(.245, .245, .17, 32).rotateX(Math.PI / 2), steel, 0, 0, 0, w); add(new THREE.SphereGeometry(.1, 20, 12).scale(1, 1, .45), steel, 0, 0, s * .095, w);
    for (let i = 0; i < 6; i++) add(new THREE.CircleGeometry(.038, 14), black, Math.cos(i * 1.047) * .165, Math.sin(i * 1.047) * .165, s * .0865, w).rotation.y = s > 0 ? 0 : Math.PI;
    add(new THREE.TorusGeometry(.47, .035, 8, 28, Math.PI), black, x, .42, s * (HALF - .01)); // paso de rueda
  }
  // puerta corredera y el hueco de carga, en el lado que mira al remolque
  add(new THREE.BoxGeometry(1.12, 1.3, .012), black, -.62, 1.27, HALF - .004);
  const door = new THREE.Group(); door.position.set(.1, 1.27, HALF + .02); g.add(door);
  add(new THREE.BoxGeometry(1.16, 1.34, .035), white, -.72, 0, 0, door); add(new THREE.BoxGeometry(1.16, .1, .04), black, -.72, -.27, .008, door); add(new THREE.BoxGeometry(.13, .035, .05), black, -.24, .02, .01, door);
  g.userData.door = door; return g;
}
