import * as THREE from 'three';
import { PARCELS, TOOLS, rowZ } from './data.js';
import { sprig, noise } from './textures.js';
import { tex, paint, textured, METAL, DARK, WOOD, rbox, rod, lathe, tube, rockGeo, oliveTree, leafMaterial, toolModel, crate, wind, mergeStatic, wheel } from './models.js';
import { buildSecrets } from './secrets.js';
import { addHut, buildEggs, HUT, CROW, CROSS } from './eggs.js';
import { buildBag } from './break.js';
import { buildRoom } from './room.js';

function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rnd = mulberry(7);
export const rand = (a, b) => a + rnd() * (b - a);
const X0 = -18, X1 = 18, Z0 = PARCELS.at(-1).z1, Z1 = 20, LONG = (Z1 - Z0) / 190; // cuántas veces es más larga que la finca de antes
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function heightAt(x, z) { // llano dentro de la finca, lomas alrededor
  const d = Math.hypot(Math.max(X0 - x, 0, x - X1), Math.max(Z0 - z, 0, z - Z1)); if (d < 2) return 0;
  return smooth(2, 95, d) * (7 + 20 * noise(x / 400 + .5, z / 400 + .5, 9, 9, 4)) + smooth(2, 14, d) * noise(x / 400 + .5, z / 400 + .5, 40, 40, 6) * .9;
}

// letrero de videojuego: tabla de madera recortada, letras con reborde y sombra, y cinta de color para el precio o el aviso
const signTex = new Map();
export function sign(lines, w = 1.2, accent = '#c8452c') {
  const key = lines.join('|') + accent; let t = signTex.get(key);
  if (!t) {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 448; const g = cv.getContext('2d'); g.scale(2, 2);
    const box = (x, y, bw, bh, r, fill) => { g.beginPath(); g.roundRect(x, y, bw, bh, r); g.fillStyle = fill; g.fill(); };
    const grad = (y0, y1, a, b) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
    box(4, 8, 504, 212, 34, '#2b1505'); box(12, 14, 488, 196, 28, grad(14, 210, '#c98a45', '#8a5224'));
    g.save(); g.beginPath(); g.roundRect(12, 14, 488, 196, 28); g.clip();
    for (let k = 1; k < 4; k++) { g.fillStyle = '#3b1e0899'; g.fillRect(12, 14 + k * 49, 488, 3); g.fillStyle = '#ffd99a44'; g.fillRect(12, 17 + k * 49, 488, 2); }
    g.strokeStyle = '#5a300f55'; g.lineWidth = 2; for (let k = 0; k < 46; k++) { const x = (k * 137) % 470 + 14, y = 22 + (k * 53) % 180; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 24, y + (k % 3 - 1) * 5, x + 30 + k % 40, y); g.stroke(); }
    g.restore();
    g.strokeStyle = '#ffd27a88'; g.lineWidth = 4; g.beginPath(); g.roundRect(20, 22, 472, 180, 22); g.stroke();
    for (const [x, y] of [[36, 38], [476, 38], [36, 186], [476, 186]]) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fillStyle = '#2b1505'; g.fill(); g.beginPath(); g.arc(x - 2, y - 2, 6, 0, 7); g.fillStyle = '#f4c95d'; g.fill(); }
    const word = (text, y, size, max, top, bottom) => { g.font = `700 ${size}px Fredoka, Trebuchet MS`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      g.lineWidth = size * .24; g.strokeStyle = '#2b1505'; g.strokeText(text, 256, y + 6, max); g.strokeText(text, 256, y, max); g.fillStyle = grad(y - size / 2, y + size / 2, top, bottom); g.fillText(text, 256, y, max); };
    if (lines[1]) {
      word(lines[0], 66, 66, 410, '#fffdf2', '#ffe2a0');
      const rib = accent === '#5e8f1f' ? '#e5701a' : accent;
      for (const d of [-1, 1]) { g.beginPath(); g.moveTo(256 + d * 150, 122); g.lineTo(256 + d * 222, 122); g.lineTo(256 + d * 198, 155); g.lineTo(256 + d * 222, 188); g.lineTo(256 + d * 150, 188); g.closePath(); g.fillStyle = rib; g.fill(); g.lineWidth = 6; g.strokeStyle = '#2b1505'; g.stroke(); g.fillStyle = '#0005'; g.fill(); }
      box(76, 108, 360, 90, 20, '#2b1505'); box(82, 112, 348, 80, 16, rib); box(90, 117, 332, 30, 12, '#ffffff40');
      word(lines[1], 154, 58, 320, '#ffffff', '#ffeeb8');
    } else word(lines[0], 114, 92, 420, '#fffdf2', '#ffd66e');
    t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; signTex.set(key, t);
  }
  return new THREE.Mesh(new THREE.PlaneGeometry(w, w * .4375), new THREE.MeshStandardMaterial({ map:t, transparent:true, alphaTest:.05, roughness:.7, emissive:0xffffff, emissiveMap:t, emissiveIntensity:.22, side:THREE.DoubleSide }));
}

const SKY = `uniform float uT; varying vec3 vD; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} float f5(vec2 p){float a=.5,t=0.;for(int i=0;i<5;i++){t+=a*n(p);p=p*2.03+7.1;a*=.5;}return t;}
void main(){ vec3 d=normalize(vD); float y=max(d.y,0.); vec3 c=mix(vec3(.55,.83,.97),vec3(.07,.36,.82),pow(smoothstep(0.,.75,y),.7)); vec2 p=d.xz/(y+.28)*1.35+vec2(uT*.004,0.); float q=f5(p),m=smoothstep(.5,.62,q)*smoothstep(.02,.16,y); float lit=smoothstep(-.06,.12,f5(p)-f5(p+vec2(.13,-.1))+.03); c=mix(c,mix(vec3(.74,.84,.94),vec3(1.),lit),m*.95); float s=max(dot(d,normalize(vec3(.45,.75,.35))),0.); c+=vec3(1.,.9,.6)*(pow(s,900.)*3.+pow(s,14.)*.14); gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`;

export function buildWorld(scene, renderer) {
  const colliders = [], trunks = []; // para las físicas: cajas {x,y,z,hx,hy,hz} y cilindros
  const solid = (x, y, z, hx, hy, hz, bar = false) => { const c = { x, y, z, hx, hy, hz, bar }; colliders.push(c); return c; };
  const d = new THREE.Object3D(), C = new THREE.Color(), tick = [];
  // en tramos de 90 m, para que lo lejano no se dibuje
  const chunked = (geo, mat, list, shadow) => { const by = new Map(); for (const o of list) { const k = Math.floor(o.p[2] / 90); if (!by.has(k)) by.set(k, []); by.get(k).push(o); } for (const l of by.values()) inst(geo, mat, l, shadow); };
  const inst = (geo, mat, list, shadow = true) => { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(...(o.r || [0, 0, 0])); d.scale.set(...(o.s || [1, 1, 1])); d.updateMatrix(); m.setMatrixAt(i, d.matrix); if (o.c) m.setColorAt(i, C.setHex(o.c)); }); m.castShadow = shadow; m.receiveShadow = true; scene.add(m); return m; };

  // ---------- cielo y luz ----------
  const skyMat = new THREE.ShaderMaterial({ side:THREE.BackSide, depthWrite:false, fog:false, toneMapped:false, uniforms:{ uT:{ value:0 } }, vertexShader:'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader:SKY });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(260, 32, 20), skyMat);
  const envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(sky.geometry, skyMat)); const gnd = new THREE.Mesh(new THREE.CircleGeometry(250, 24), new THREE.MeshBasicMaterial({ color:0x6b7a35 })); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -8; envScene.add(gnd);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(envScene, .02, 1, 400).texture; scene.environmentIntensity = .75;
  // el cielo se hornea una vez en un cubo: gratis en cada imagen, y gira despacio para que se muevan las nubes
  { const rt = new THREE.WebGLCubeRenderTarget(1024, { generateMipmaps:false, type:THREE.HalfFloatType }), cc = new THREE.CubeCamera(1, 400, rt), ss = new THREE.Scene(); ss.add(sky); const ac = renderer.autoClear; renderer.autoClear = true; cc.update(renderer, ss); renderer.autoClear = ac; scene.background = rt.texture; }
  scene.fog = new THREE.Fog(0xb4dcf0, 70, 250); scene.add(new THREE.HemisphereLight(0xcfe9ff, 0x86793a, .75));
  const sun = new THREE.DirectionalLight(0xffeccb, 3.1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left:-27, right:27, top:27, bottom:-27, near:1, far:110 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .035; sun.shadow.radius = 2.5; scene.add(sun, sun.target);

  // ---------- olivos: posiciones ----------
  const trees = [];
  PARCELS.forEach((p, pi) => { for (let r = 0; r < p.rows; r++) for (let c = 0; c < p.cols; c++) trees.push({ x:(c - (p.cols - 1) / 2) * (p.cols === 4 ? 7.5 : 6.6) + rand(-.5, .5), z:rowZ(pi, r + .5) + rand(-.5, .5), parcel:pi, rot:rand(0, 6.28), v:Math.floor(rnd() * 4) }); });

  // ---------- máscara hierba/tierra ----------
  const MW = 768, AX = 120, OZ = 68 - Z0 > 134 ? 68 - Z0 : 134, AZ = OZ + 66, MH = Math.round(AZ * 6.4), mc = document.createElement('canvas'); mc.width = MW; mc.height = MH; const mg = mc.getContext('2d', { willReadFrequently:true });
  mg.fillStyle = '#fff'; mg.fillRect(0, 0, MW, MH); const px = x => (x + 60) / AX * MW, pz = z => (z + OZ) / AZ * MH;
  const blot = (x, z, r, a = 1) => { const R = r / AX * MW, gr = mg.createRadialGradient(px(x), pz(z), R * .45, px(x), pz(z), R); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); mg.fillStyle = gr; mg.beginPath(); mg.arc(px(x), pz(z), R, 0, 7); mg.fill(); };
  for (const t of trees) { blot(t.x, t.z, 4.3); for (let i = 0; i < 9; i++) { const a = rand(0, 6.28); blot(t.x + Math.cos(a) * 2.6, t.z + Math.sin(a) * 2.6, rand(1, 2.1)); } }
  for (let z = 8; z > Z0 + 2; z -= .8) blot(Math.sin(z * .13) * 1.4 * smooth(0, 6, Math.min(...PARCELS.map(p => Math.abs(z - p.z1)))), z, rand(1.5, 2.2), .8);
  for (const p of PARCELS) for (const z of [p.dumpZ, p.midZ]) if (z !== null) blot(5.6, z, 3.6);
  for (let i = 0; i < 60; i++) blot(rand(-13, 14), rand(2, 13.5), rand(1.6, 3.6), .75);
  mg.fillStyle = '#000'; mg.fillRect(px(-17.4), pz(.6), px(-12.4) - px(-17.4), pz(14.2) - pz(.6)); for (let z = 1; z < 14; z += 1.2) blot(-12.4, z, 1.9); blot(6, 17, 6); blot(-.6, 17.4, 3.6); blot(12.4, 9, 4.5); blot(6.3, 3, 3.6); blot(HUT.x, HUT.z + 1.3, 2.4); blot(HUT.x, HUT.z, 2); blot(-2.2, 14.9, 1.7); blot(CROW.x, CROW.z, 1.9); blot(CROSS.x, CROSS.z, 2);
  const mdata = mg.getImageData(0, 0, MW, MH).data; const grassAt = (x, z) => { const i = Math.floor(px(x)), j = Math.floor(pz(z)); return i < 0 || j < 0 || i >= MW || j >= MH ? 1 : mdata[(j * MW + i) * 4] / 255; };
  const mask = new THREE.CanvasTexture(mc); mask.flipY = false; mask.anisotropy = 4;

  // ---------- terreno ----------
  const tg = new THREE.PlaneGeometry(420, Z1 - Z0 + 330, 140, Math.round((Z1 - Z0 + 330) / 3)); tg.rotateX(-Math.PI / 2); tg.translate(0, 0, (Z0 + Z1) / 2);
  for (let i = 0, p = tg.attributes.position; i < p.count; i++) p.setY(i, heightAt(p.getX(i), p.getZ(i))); tg.computeVertexNormals();
  const dt = tex('dirt'); for (let i = 0, p = tg.attributes.position, u = tg.attributes.uv; i < p.count; i++) u.setXY(i, p.getX(i) / 4.5, p.getZ(i) / 4.5);
  const gm = new THREE.MeshStandardMaterial({ ...dt, roughness:.95, normalScale:new THREE.Vector2(.9, .9) });
  gm.onBeforeCompile = s => { s.uniforms.uMask = { value:mask };
    s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;');
    s.fragmentShader = `varying vec3 vW; uniform sampler2D uMask; float hh(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);} float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}\n` + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      vec2 muv=vec2((vW.x+60.)/120.,(vW.z+${OZ.toFixed(1)})/${AZ.toFixed(1)}); float inb=step(0.,muv.x)*step(muv.x,1.)*step(0.,muv.y)*step(muv.y,1.); float gk=mix(1.,texture2D(uMask,muv).r,inb);
      float a1=nn(vW.xz*.22),a2=nn(vW.xz*1.3),a3=nn(vW.xz*vec2(9.,7.)); gk=smoothstep(.36,.62,gk+(a2-.5)*.22+(a3-.5)*.2);
      vec3 gr=mix(vec3(.13,.27,.022),vec3(.36,.5,.06),a1*.55+a2*.3+a3*.15); diffuseColor.rgb*=mix(.82,1.2,a1); diffuseColor.rgb=mix(diffuseColor.rgb,gr,gk);`); };
  const terrain = new THREE.Mesh(tg, gm); terrain.receiveShadow = true; scene.add(terrain);

  // ---------- hierba que acompaña al jugador, con viento ----------
  const bp = [], bn = [], bi = []; for (let b = 0; b < 6; b++) { const a = b * 2.4, ox = Math.cos(a) * .07 * (b % 3), oz = Math.sin(a) * .07 * (b % 3), lean = .05 + (b % 4) * .035, w = .014, H = .62 + (b * 37 % 10) / 26; const base = bp.length / 3; for (let k = 0; k < 4; k++) { const t = k / 3, l = lean * t * t * 2, ww = w * (1 - t * .92); for (const s of [-1, 1]) { bp.push(ox + Math.cos(a) * l - Math.sin(a) * ww * s, t * H, oz + Math.sin(a) * l + Math.cos(a) * ww * s); bn.push(0, 1, 0); } if (k < 3) { const q = base + k * 2; bi.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } }
  const NG = 13000, R = 17, gg = new THREE.InstancedBufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); gg.setAttribute('normal', new THREE.Float32BufferAttribute(bn, 3)); gg.setIndex(bi); const off = new Float32Array(NG * 4); for (let i = 0; i < NG; i++) off.set([rnd() * R * 2, rnd() * R * 2, rnd() * 6.28, rnd()], i * 4); gg.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 4)); gg.instanceCount = NG;
  const cam = { value:new THREE.Vector3() }, grassM = new THREE.MeshLambertMaterial({ color:0xffffff, side:THREE.DoubleSide });
  grassM.onBeforeCompile = s => { s.uniforms.uCam = cam; s.uniforms.uMask = { value:mask }; s.uniforms.uWind = wind;
    s.vertexShader = `attribute vec4 aOff; uniform vec3 uCam; uniform float uWind; uniform sampler2D uMask; varying vec3 vG;\n` + s.vertexShader.replace('#include <begin_vertex>', `
      vec2 q=mod(aOff.xy-uCam.xz,${(R * 2).toFixed(1)})-${R.toFixed(1)}; vec2 w=q+uCam.xz; float gk=textureLod(uMask,vec2((w.x+60.)/120.,(w.y+${OZ.toFixed(1)})/${AZ.toFixed(1)}),0.).r; float edge=max(step(${X1.toFixed(1)}-1.6,abs(w.x)),0.);
      float sc=smoothstep(.5,.85,gk+(aOff.w-.5)*.3)*(1.-smoothstep(${(R * .7).toFixed(1)},${R.toFixed(1)},length(q)))*(.34+aOff.w*.3+edge*.35); sc*=step(abs(w.x),${(X1 + 1.8).toFixed(1)})*step(${(Z0 - 1.5).toFixed(1)},w.y)*step(w.y,${(Z1 + 1.5).toFixed(1)}); float ca=cos(aOff.z),sa=sin(aOff.z);
      vec3 transformed=vec3(position.x*ca-position.z*sa,position.y,position.x*sa+position.z*ca)*vec3(1.1,1.,1.1)*sc; float hh=position.y; transformed.xz+=vec2(sin(uWind*1.8+w.x*.6+w.y*.4),cos(uWind*1.4+w.y*.7))*.09*hh*hh*sc; transformed+=vec3(w.x,-.01,w.y);
      vG=mix(vec3(.1,.22,.018),mix(vec3(.36,.56,.06),vec3(.62,.7,.14),aOff.w*aOff.w),hh);`);
    s.fragmentShader = 'varying vec3 vG;\n' + s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.rgb=vG;').replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*.3;\n#include <opaque_fragment>').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;'); };
  const grass = new THREE.Mesh(gg, grassM); grass.frustumCulled = false; grass.receiveShadow = true; scene.add(grass);

  // ---------- olivos ----------
  const barkM = textured('bark', 0xffffff, .92), leafTex = sprig(), leafM = leafMaterial(leafTex);
  const variants = Array.from({ length:4 }, () => oliveTree(rand)), far = oliveTree(rand, 20, 1.55);
  for (const t of trees) {
    const v = variants[t.v], g = new THREE.Group(); g.position.set(t.x, 0, t.z); g.rotation.y = t.rot; scene.add(g); t.group = g;
    for (const [geo, m] of [[v.trunk, barkM], [v.leaf, leafM]]) { const k = new THREE.Mesh(geo, m); k.castShadow = k.receiveShadow = true; k.matrixAutoUpdate = false; g.add(k); }
    g.updateMatrix(); g.matrixAutoUpdate = false; t.leafs = g.children[1]; t.lodGeo = [v.leaf, far.leaf];
    const c = Math.cos(t.rot), s = Math.sin(t.rot); t.tips = v.tips.map(p => [t.x + p[0] * c + p[2] * s, p[1], t.z - p[0] * s + p[2] * c]); trunks.push({ x:t.x, z:t.z, r:.48, h:1.5 });
  }
  // paños: tela verde con trama, borde irregular y pliegues. Cuatro formas que se comparten entre todos los olivos
  buildWorld.net ??= netCloth();
  const nets = [0, 1, 2, 3].map(netShape);
  for (const t of trees) { const net = new THREE.Mesh(nets[t.v], buildWorld.net); net.position.set(t.x, 0, t.z); net.rotation.y = t.rot; net.visible = false; net.receiveShadow = true; scene.add(net); t.net = net; }
  // olivos del vecino, en hileras por las lomas
  const rows = []; for (let i = 0; i < 1500 * LONG && rows.length < 300 * LONG; i++) { const x = Math.round(rand(-110, 110) / 7.5) * 7.5, z = Math.round(rand(Z0 - 62, 85) / 7.5) * 7.5; if (x > X0 - 4 && x < X1 + 4 && z > Z0 - 5 && z < Z1 + 8) continue; if (rows.some(r => r.x === x && r.z === z)) continue; rows.push({ x, z, p:[x + rand(-.7, .7), heightAt(x, z) - .1, z + rand(-.7, .7)], r:[0, rand(0, 6), 0], s:[1, 1, 1].map(() => rand(.95, 1.4)) }); }
  const farLeaf = leafMaterial(leafTex, 0xf0f5dc); chunked(far.leaf, farLeaf, rows, false); chunked(new THREE.CylinderGeometry(.25, .45, 2, 7).translate(0, .9, 0), barkM, rows, false);

  // ---------- piedra, rocas, peñas ----------
  const rockM = textured('stone', 0xffffff, .92), rocks = [1, 2, 3].map(s => rockGeo(s * 3.7, 2, .16)), gates = [];
  const dry = (x0, x1, z) => { const L = [[], [], []]; for (let c = 0; c < 4; c++) for (let x = x0 + (c % 2) * .22; x < x1;) { const w = rand(.36, .62); if (x + w * .5 > x1 + .1) break; L[Math.floor(rnd() * 3)].push({ p:[x + w / 2, .14 + c * .25, z + rand(-.04, .04)], r:[rand(-.15, .15), rand(-.3, .3) + (rnd() < .5 ? 3.14 : 0), rand(-.12, .12)], s:[w * .62, .17, .33], c:[0xffffff, 0xe6dcc8, 0xd3cbbb, 0xf3e6cd][Math.floor(rnd() * 4)] }); x += w * .93; } L.forEach((l, i) => l.length && inst(rocks[i], rockM, l)); solid((x0 + x1) / 2, .55, z, (x1 - x0) / 2, .55, .3, true); };
  dry(X0, X1, Z1 + .4); dry(X0, X1, Z0 - .4);
  // vallas de madera a los lados
  const posts = [], rails = []; for (const x of [X0 - .2, X1 + .2]) { for (let z = Z0; z <= Z1; z += 2.4) { posts.push({ p:[x, .55, z], r:[rand(-.05, .05), rand(-.2, .2), rand(-.05, .05)], s:[rand(.9, 1.15), rand(.95, 1.1), 1] }); for (const y of [.42, .86]) if (z + 2.4 <= Z1 + .1) rails.push({ p:[x + rand(-.02, .02), y + rand(-.03, .03), z + 1.2], r:[rand(-.025, .025), rand(-.02, .02), rand(-.1, .1)] }); } solid(x, .6, (Z0 + Z1) / 2, .12, .6, (Z1 - Z0) / 2 + .8, true); }
  const tmp = new THREE.Group(), pg = rbox(tmp, .17, 1.25, .17, WOOD(), 0, 0, 0, .045).geometry, rg = rbox(tmp, .06, .17, 2.56, WOOD(), 0, 0, 0, .028).geometry; { const u = rg.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i) * .3, u.getX(i) * 1.5); } chunked(pg, WOOD(), posts, true); chunked(rg, WOOD(), rails, true);
  PARCELS.forEach((p, i) => { if (i === PARCELS.length - 1) return; dry(X0, -2.5, p.z1); dry(2.5, X1, p.z1); const leafs = []; for (const s of [-1, 1]) { rbox(scene, .24, 1.6, .24, WOOD(), s * 2.42, .8, p.z1, .05); const h = new THREE.Group(); h.position.set(s * 2.28, 0, p.z1); scene.add(h); for (const y of [.3, .65, 1]) rbox(h, 2.2, .15, .05, WOOD(), -s * 1.13, y, 0, .02); for (const x of [.1, 1.13, 2.16]) rbox(h, .11, 1.05, .07, WOOD(), -s * x, .66, .03, .02); const dg = rbox(h, 2.25, .1, .04, WOOD(), -s * 1.13, .65, -.04, .02); dg.rotation.z = s * .33; h.userData.s = s; leafs.push(h); }
    const chain = new THREE.Group(); chain.position.set(0, .8, p.z1 + .09); scene.add(chain); for (let k = -4; k <= 4; k++) { const l = new THREE.Mesh(new THREE.TorusGeometry(.045, .012, 8, 14), METAL()); l.position.set(k * .07, -.05 * Math.cos(k * .35), 0); l.rotation.y = k % 2 ? 1.3 : 0; chain.add(l); } rbox(chain, .15, .13, .06, paint(0xd9a520, .3, .6), 0, -.14, .03, .025); const sh = new THREE.Mesh(new THREE.TorusGeometry(.045, .012, 8, 14, Math.PI), METAL()); sh.position.set(0, -.08, .03); chain.add(sh);
    const s = sign([PARCELS[i + 1].name, `paga x${PARCELS[i + 1].value}`], 1.3, '#5e8f1f'); s.position.set(3.6, 1.55, p.z1 + .35); scene.add(s); rbox(scene, .08, 1.5, .08, WOOD(), 3.6, .6, p.z1 + .42, .02); gates.push({ leafs, chain, col:solid(0, .6, p.z1, 2.5, .6, .12, true), open:0 }); });
  const loose = [[], [], []]; for (let i = 0; i < 760 * LONG; i++) { const x = rand(X0 + .6, X1 - .6), z = rand(Z0 + 1, Z1 - 1), s = rand(.025, .1); loose[i % 3].push({ p:[x, s * .25, z], r:[rand(0, 6), rand(0, 6), 0], s:[s, s * .7, s * 1.2], c:[0xffffff, 0xe8d6ba, 0xcdbb9f][i % 3] }); } const peb = [1, 2, 3].map(s => rockGeo(s * 3.7, 1, .16)); loose.forEach((l, i) => chunked(peb[i], rockM, l, false));
  for (let z = -200; z > Z0 - 20; z -= 85) for (const s of [-1, 1]) { const x = s * rand(52, 66), r = rand(13, 22), h = rand(12, 20), zz = z + rand(-30, 30); inst(rockGeo(rand(1, 40), 4, .15, .05), textured('stone', 0xd8cfba, .95), [{ p:[x, heightAt(x, zz) + h * .3, zz], r:[0, rand(0, 6), 0], s:[r, h, r * .8] }], false); }
  const cliff = rockGeo(11, 5, .14, .05), cl2 = rockGeo(23, 5, .16, .06), cm = textured('stone', 0xd8cfba, .95).clone(); cm.map = cm.map.clone(); cm.map.repeat.set(4, 3); cm.normalMap = cm.normalMap.clone(); cm.normalMap.repeat.set(4, 3);
  inst(cliff, cm, [[-52, -70, 17, 15], [-60, -30, 15, 20], [52, Z0 - 8, 24, 19], [-44, Z0 - 26, 22, 16]].map(([x, z, r, h], i) => ({ p:[x, heightAt(x, z) + h * .3, z], r:[0, i * 1.7, 0], s:[r, h, r * .8] })), false); inst(cl2, cm, [[58, -62, 15, 17], [62, -15, 13, 12], [5, Z0 - 40, 26, 22]].map(([x, z, r, h], i) => ({ p:[x, heightAt(x, z) + h * .3, z], r:[0, i * 2.3, 0], s:[r, h, r] })), false);

  // ---------- matas y flores ----------
  const bushTex = sprig(256, ['#3f7d1e', '#5fa329', '#79bb35', '#8fca47', '#4c8f22']), bush = oliveTree(rand, 16, .85).leaf; bush.translate(0, -2.4, 0); bush.scale(.42, .42, .42); const bl = []; for (let i = 0; i < 90 * LONG; i++) { const e = i % 5 === 0; const x = (rnd() < .5 ? -1 : 1) * (e ? rand(16.4, 17.2) : rand(19.2, 24)), z = rand(Z0, e ? -2 : Z1); bl.push({ p:[x, heightAt(x, z) + .25, z], r:[0, rand(0, 6), 0], s:[1, 1, 1].map(() => rand(.7, 1.5)) }); } chunked(bush, leafMaterial(bushTex, 0xffffff), bl, true);
  const petal = new THREE.BufferGeometry(), pp = [], pc = [], pn = []; for (let i = 0; i < 6; i++) { const a = i * 1.047, b = a + .45, m = a - .45; for (const [x, y, z, k] of [[0, 0, 0, .75], [Math.cos(m) * .04, .012, Math.sin(m) * .04, 1], [Math.cos(b) * .04, .012, Math.sin(b) * .04, 1]]) { pp.push(x, y, z); pn.push(0, 1, 0); pc.push(k, k, k * (k < 1 ? .4 : 1)); } } petal.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); petal.setAttribute('normal', new THREE.Float32BufferAttribute(pn, 3)); petal.setAttribute('color', new THREE.Float32BufferAttribute(pc, 3));
  const fl = []; for (let i = 0; i < 2500 * LONG && fl.length < 900 * LONG; i++) { const x = rand(X0, X1), z = rand(Z0, Z1 - 7); if (grassAt(x, z) > .85 && noise(x / 60 + .5, ((z / 120 + .9) % 1 + 1) % 1, 12, 24, 3) > .52) fl.push({ p:[x, rand(.2, .34), z], r:[rand(-.4, .4), rand(0, 6), rand(-.4, .4)], s:[1, 1, 1].map(() => rand(.7, 1.25)), c:[0xffffff, 0xffd94a, 0xe8412f, 0xffffff, 0xc58ae0][i % 5] }); } chunked(petal, new THREE.MeshStandardMaterial({ vertexColors:true, side:THREE.DoubleSide, roughness:.8 }), fl, false);

  // ---------- remolque donde se echa la aceituna ----------
  const dump = new THREE.Vector3(6, 0, 3), RM = new THREE.Group(); RM.position.copy(dump); scene.add(RM); const grn = paint(0x2f6f46, .42, .2), HX = 1.65, HZ = .98;
  rbox(RM, 3.3, .12, 1.96, DARK(), 0, .66, 0, .03); for (const z of [-.4, .4]) rbox(RM, 3.5, .14, .12, METAL(), 0, .55, z, .03);
  for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) { rbox(RM, 3.26, .2, .05, grn, 0, .83 + i * .215, s * HZ, .02); rbox(RM, .05, .2, 1.94, grn, s * HX, .83 + i * .215, 0, .02); } for (const x of [-1.6, -.55, .55, 1.6]) rbox(RM, .08, .76, .09, METAL(), x, 1.04, s * (HZ + .01), .02); rbox(RM, 3.4, .06, .1, METAL(), 0, 1.45, s * HZ, .02); rbox(RM, .1, .06, 2.0, METAL(), s * HX, 1.45, 0, .02); }
  for (const x of [-.5, .5]) for (const s of [-1, 1]) { const w = wheel(RM, .4, .26, -s, .4, 0); w.position.set(x * .92, .4, s * .92); w.rotation.y = Math.PI / 2; }
  for (const s of [-1, 1]) { const b = rbox(RM, 1.15, .1, .1, METAL(), 2.15, .5, s * .22, .03); b.rotation.y = s * .36; } rod(RM, .035, .035, .5, METAL(), 2.62, .27, 0); rod(RM, .11, .11, .03, METAL(), 2.62, .02, 0); const ring = new THREE.Mesh(new THREE.TorusGeometry(.08, .025, 10, 20), METAL()); ring.rotation.x = Math.PI / 2; ring.position.set(2.75, .5, 0); RM.add(ring);
  const from = colliders.length;
  const rs = sign(['REMOLQUE', 'echa aquí'], 1.15, '#5e8f1f'); rs.position.set(0, 1.06, HZ + .06); RM.add(rs);
  solid(dump.x, .36, dump.z, 1.7, .36, 1.05); for (const s of [-1, 1]) { solid(dump.x, 1.08, dump.z + s * HZ, 1.7, .38, .06); solid(dump.x + s * HX, 1.08, dump.z, .06, .38, 1.0); } solid(dump.x + 2.25, .4, dump.z, .5, .4, .2);
  // la cajita de la llave, al lado del remolque: se abre al limpiar la finca
  const box = new THREE.Group(), lid = new THREE.Group(), KX = 3.25; box.position.set(KX, 0, dump.z); scene.add(box);
  rbox(box, .62, .1, .62, textured('stone', 0xcfc4ae, .95), 0, .05, 0, .02); rbox(box, .12, .55, .12, WOOD(), 0, .35, 0, .03);
  rbox(box, .62, .3, .42, WOOD(), 0, .76, 0, .03); rbox(box, .54, .02, .34, paint(0x140d08, .9), 0, .915, 0, .005); for (const x of [-.22, .22]) rbox(box, .06, .31, .44, METAL(), x, .76, 0, .01);
  lid.position.set(0, .92, -.21); box.add(lid); rbox(lid, .64, .08, .44, WOOD(), 0, .04, .21, .03); for (const x of [-.22, .22]) rbox(lid, .06, .095, .46, METAL(), x, .04, .21, .01); rbox(lid, .1, .12, .03, paint(0xd9a520, .3, .8), 0, .01, .44, .008);
  const bk = sign(['LLAVE'], .5, '#5e8f1f'); bk.position.set(0, .76, .225); box.add(bk);
  solid(KX, .5, dump.z, .32, .5, .23);
  const boxSolid = colliders.at(-1), dumpSolids = colliders.slice(from, -1), DZ = dump.z;
  // el remolque se funde en pocas piezas antes de copiarlo, para que 20 no pesen
  RM.position.set(0, 0, 0); mergeStatic(RM, new Set()); RM.position.copy(dump);
  // un remolque en cada finca, con sus paredes sólidas
  const remolques = PARCELS.map((p, i) => { if (!i) return RM; const m = RM.clone(); m.position.z = p.dumpZ; scene.add(m); for (const c of dumpSolids) solid(c.x, c.y, c.z + p.dumpZ - DZ, c.hx, c.hy, c.hz); return m; });
  // todos los remolques, cada uno con su finca; en las grandes, el segundo va en la calle de en medio
  const dumps = remolques.map((m, i) => ({ m, p:i }));
  PARCELS.forEach((p, i) => { if (p.midZ === null) return; const m = RM.clone(); m.position.z = p.midZ; scene.add(m); for (const c of dumpSolids) solid(c.x, c.y, c.z + p.midZ - DZ, c.hx, c.hy, c.hz); dumps.push({ m, p:i }); });
  const moveDump = i => { const z = PARCELS[i].dumpZ; dump.z = z; box.position.z = z; boxSolid.z = z; boxSolid.body?.setTranslation({ x:boxSolid.x, y:boxSolid.y, z }); };

  // charcos de El Llano: el barro
  { const pm = new THREE.MeshBasicMaterial({ color:0x3b2a18, transparent:true, opacity:.5, depthWrite:false }); for (let i = 0; i < 90; i++) { const x = rand(X0 + 2, X1 - 2), z = rand(PARCELS[7].z1 + 1, PARCELS[4].z0 - 1); if (Math.hypot(x - 6, z - 3) < 4) continue; const m = new THREE.Mesh(new THREE.CircleGeometry(rand(.4, 1.1), 20), pm); m.rotation.x = -Math.PI / 2; m.position.set(x, heightAt(x, z) + .03, z); m.scale.y = rand(.6, 1); scene.add(m); } }

  // ---------- cortijo ----------
  const wallM = textured('plaster', 0xffffff, .9), blue = paint(0x2573a8, .45), clay = paint(0xb9593a, .8);
  const tiles = (cx, y, cz, w, dep, rise, sides, ry = 0) => { const g = new THREE.CylinderGeometry(.13, .15, .5, 9, 1, true, 0, Math.PI); g.rotateY(-Math.PI / 2); g.rotateX(Math.PI / 2); const L = [], run = sides === 2 ? dep / 2 : dep, slope = Math.atan2(rise, run), n = Math.ceil(run / Math.cos(slope) / .42); const cols = Math.round(w / .27);
    const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness:.85, side:THREE.DoubleSide }), n * cols * sides); let k = 0; const root = new THREE.Group(); root.position.set(cx, y, cz); root.rotation.y = ry; scene.add(root); for (let sd = 0; sd < sides; sd++) for (let i = 0; i < n; i++) for (let c = 0; c < cols; c++) { const t = (i + .5) / n, z = run * (1 - t) * (sd ? -1 : 1); d.position.set((c + .5) / cols * w - w / 2, rise * t + .06, sides === 2 ? z : z - run / 2); d.rotation.set(sd ? -slope : slope, 0, 0); d.scale.set(1, 1, 1); d.updateMatrix(); m.setMatrixAt(k, d.matrix); m.setColorAt(k++, C.setHex([0xc86840, 0xb5552f, 0xd98256, 0xa94c2c, 0xcf7448][Math.floor(rnd() * 5)])); } m.castShadow = m.receiveShadow = true; root.add(m);
    for (let sd = 0; sd < sides; sd++) { const u = rbox(root, w, .06, run / Math.cos(slope), clay, 0, rise / 2, sides === 2 ? run / 2 * (sd ? -1 : 1) : 0, .02); u.rotation.x = sd ? -slope : slope; } };
  const house = (x, z, w, dp, h) => { rbox(scene, w, h, dp, wallM, x, h / 2, z, .07); rbox(scene, w + .06, .55, dp + .06, textured('plaster', 0xe0b04a, .9), x, .27, z, .03); tiles(x, h - .02, z, w + .5, dp + .7, 1.05, 2); const tri = new THREE.Shape(); tri.moveTo(-dp / 2, 0); tri.lineTo(dp / 2, 0); tri.lineTo(0, .95); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.ShapeGeometry(tri), wallM); m.rotation.y = s * Math.PI / 2; m.position.set(x + s * (w / 2 - .02), h, z); scene.add(m); } solid(x, h / 2, z, w / 2, h / 2, dp / 2); };
  tiles(6, 2.98, 17, 8.9, 4.7, 1.05, 2); buildRoom(scene, solid, wallM); house(-.6, 17.4, 4.4, 3.2, 2.3); const FZ = 14.97; 
  for (const x of [3.4, 8.6]) { rbox(scene, 1, 1.15, .08, paint(0xf3e8cf, .8), x, 1.75, FZ, .03); rbox(scene, .8, .95, .1, paint(0x28465a, .12, .3), x, 1.75, FZ, .02); rbox(scene, .05, .95, .12, blue, x, 1.75, FZ, .01); rbox(scene, .8, .05, .12, blue, x, 1.75, FZ, .01); for (const s of [-1, 1]) { rbox(scene, .4, 1.05, .05, blue, x + s * .68, 1.75, FZ - .04, .02); for (let i = 0; i < 7; i++) rbox(scene, .32, .03, .03, paint(0x1f6291, .5), x + s * .68, 1.35 + i * .13, FZ - .075, .01); } rbox(scene, 1.1, .07, .28, paint(0xd8cbb0, .9), x, 1.13, FZ - .1, .02); }
  const ger = sprig(256, ['#3f7d1e', '#5fa329', '#d6336c', '#e8437f', '#4c8f22']), gerM = leafMaterial(ger); for (const x of [3.1, 3.7, 8.3, 8.9, 4.9, 7.1]) { const low = x > 4 && x < 8, y = low ? 0 : 1.17; lathe(scene, [[0, 0], [.09, 0], [.13, .19], [.145, .19], [.145, .23], [.11, .23]], clay, x, y, FZ - .28, 20); const b = new THREE.Mesh(bush, gerM); b.scale.setScalar(.36); b.position.set(x, y + .32, FZ - .28); b.castShadow = true; scene.add(b); }

  // ---------- almacén ----------
  const plank = textured('wood', 0xffffff, .85), pw = (w, h, dp, x, y, z) => { const m = rbox(scene, w, h, dp, plank, x, y, z, .02), u = m.geometry.attributes.uv, L = Math.max(w, dp); for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * L * .8, u.getY(i) * h * .45); return m; };
  pw(.14, 3.6, 13.6, -17.35, 1.8, 7.4); solid(-17.35, 1.8, 7.4, .1, 1.8, 6.8); for (const z of [.6, 14.2]) { pw(4.6, 3.2, .14, -15.1, 1.6, z); solid(-15.1, 1.6, z, 2.3, 1.6, .1); }
  for (const z of [.6, 5.1, 9.7, 14.2]) { rbox(scene, .24, 3.1, .24, WOOD(), -12.8, 1.55, z, .05); if (z > 1 && z < 14) solid(-12.8, 1.5, z, .13, 1.5, .13); } rbox(scene, .22, .24, 14.4, WOOD(), -12.8, 3.15, 7.4, .05); for (const z of [2.8, 7.4, 12]) rbox(scene, 4.7, .18, .18, WOOD(), -15.1, 3.2, z, .04); tiles(-15.1, 3.22, 7.4, 14.6, 5.6, .8, 1, Math.PI / 2);
  const sg = sign(['ALMACÉN'], 2.6); sg.position.set(-12.62, 2.8, 7.4); sg.rotation.y = Math.PI / 2; scene.add(sg); rbox(scene, .1, .12, 13, WOOD(), -17.22, 2.15, 7.4, .03);
  const stands = TOOLS.filter(t => t.price).map((t, i) => { const z = 1.9 + i * 1.84, m = toolModel(t.id); m.scale.setScalar(1.05); m.position.set(-17.08, .42, z); m.rotation.y = Math.PI / 2; scene.add(m); const tag = sign([t.name, `${t.price.toLocaleString('es-ES')} €`], 1.15); tag.position.set(-17.12, 2.62, z); tag.rotation.y = Math.PI / 2; scene.add(tag); const rug = rbox(scene, .1, .08, .1, METAL(), -17.2, 1.9, z, .02); return { id:t.id, pos:new THREE.Vector3(-17, 1.45, z), model:m, tag }; });
  crate(scene, .8, .5, .6, -13.6, .28, 13.4); crate(scene, .8, .5, .6, -14.5, .28, 13.45); crate(scene, .8, .5, .6, -14, .8, 13.4); solid(-14.05, .55, 13.4, .9, .55, .35);
  const lamp = lathe(scene, [[0, .12], [.05, .12], [.16, 0], [.15, 0]], DARK(), -15, 2.85, 7.4, 20); lamp.castShadow = false; const pl = new THREE.PointLight(0xffc37a, 9, 9, 1.6); pl.position.set(-14.9, 2.6, 7.4); scene.add(pl);

  addHut(scene, inst, rockM, rocks, rand, solid); trunks.push({ x:CROW.x, z:CROW.z, r:.2, h:1.9 });
  // rótulo de la Cooperativa, en azulejo
  { const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 176; const g = cv.getContext('2d'); g.fillStyle = '#e0b04a'; g.fillRect(0, 0, 1024, 176); g.fillStyle = '#fbf6ea'; g.fillRect(12, 12, 1000, 152); g.strokeStyle = '#1d6fa8'; g.lineWidth = 8; g.strokeRect(26, 26, 972, 124); g.fillStyle = '#1d5f96'; g.font = '700 108px Fredoka, Trebuchet MS'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('COOPERATIVA', 512, 94, 920); g.strokeStyle = '#0002'; g.lineWidth = 2; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(i * 171, 0); g.lineTo(i * 171, 176); g.stroke(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(3.3, .567), new THREE.MeshStandardMaterial({ map:t, roughness:.3 })); m.rotation.y = Math.PI; m.position.set(6, 2.64, 14.93); scene.add(m);
    const p = sign(['Tragaperras', 'pasa'], .78, '#c9341f'); p.rotation.y = Math.PI; p.position.set(4.95, 1.35, 14.92); scene.add(p); }
  buildBag(scene, solid);
  mergeStatic(scene, new Set([terrain, ...dumps.map(d => d.m), box, grass, sun, sun.target, ...trees.flatMap(t => [t.group, t.net]), ...stands.flatMap(s => [s.model, s.tag]), ...gates.flatMap(g => [...g.leafs, g.chain])]));
  const eggs = buildEggs(scene, { solid, clay, bush, gerM }), secrets = buildSecrets(scene, solid);
  return { moveDump, remolques, dumps, box, lid, setGrass(n) { gg.instanceCount = n; }, colliders, trunks, trees, gates, stands, dump, sun, eggs, secrets,
    update(dt, p) { wind.value += dt; scene.backgroundRotation.y += dt * .0025; cam.value.copy(p); const s = 2, x = Math.round(p.x / s) * s, z = Math.round(p.z / s) * s; sun.position.set(x + 22, 40, z + 17); sun.target.position.set(x, 0, z); sun.target.updateMatrixWorld();
      for (const g of gates) { const cerca = Math.abs(g.col.z - p.z) < 75; for (const l of g.leafs) l.visible = cerca; g.a = (g.a || 0) + ((g.open ? 1.75 : 0) - (g.a || 0)) * Math.min(1, dt * 2.5); g.chain.visible = cerca && !g.open; for (const l of g.leafs) l.rotation.y = -l.userData.s * g.a; } } };
}

function netShape(k) {
  const RINGS = 22, SEG = 112, pos = [], uv = [], col = [], idx = [], a = k * 1.9;
  for (let r = 0; r <= RINGS; r++) for (let j = 0; j <= SEG; j++) {
    const th = j / SEG * Math.PI * 2, u = r / RINGS;
    const edge = 3.02 + .2 * Math.sin(3 * th + a) + .13 * Math.sin(5 * th + a * 2.3) + .06 * Math.sin(13 * th + a * 3.1); // contorno nada recto
    const d = u * edge, x = Math.cos(th) * d, z = Math.sin(th) * d;
    const ridge = Math.pow(Math.max(0, Math.sin(th * 11 + d * 1.7 + a + Math.sin(d * 2.6) * .8)), 4) * Math.min(1, d / 1.2); // arrugas que salen del tronco
    const bump = Math.sin(x * 4.3 + a) * Math.sin(z * 3.7 + a * 2) + .5 * Math.sin((x + z) * 7.1 + a);
    const hem = u > .9 ? (u - .9) * 10 : 0; // el borde queda recogido y levantado
    const y = Math.max(.012, .022 + ridge * .032 + bump * .009 + hem * (.035 + .025 * Math.sin(17 * th + a)));
    pos.push(x, y, z); uv.push(x / 1.1, z / 1.1);
    const shade = Math.min(1.35, Math.max(.6, .9 + ridge * .42 + bump * .11 - hem * .12 + (r === RINGS ? -.18 : 0)));
    col.push(shade, shade, shade);
    if (r < RINGS && j < SEG) { const p = r * (SEG + 1) + j, q = p + SEG + 1; idx.push(p, p + 1, q, p + 1, q + 1, q); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}

function netCloth() {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  g.fillStyle = '#2f8a4c'; g.fillRect(0, 0, N, N);
  // manchas suaves de tela usada, repetidas en los bordes para que no se note la junta
  for (let i = 0; i < 40; i++) { const x = rnd() * N, y = rnd() * N, r = 14 + rnd() * 34, tone = rnd() < .5 ? '12,48,26' : '110,170,110';
    for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); gr.addColorStop(0, `rgba(${tone},.22)`); gr.addColorStop(1, `rgba(${tone},0)`); g.fillStyle = gr; g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); } }
  // trama: hilos en las dos direcciones, ninguno igual a otro
  for (let i = 0; i < N; i += 8) for (let j = 0; j < N; j += 8) {
    const over = ((i + j) / 8) % 2, w = 5 + rnd() * 2, x = i + rnd() * 1.5, y = j + rnd() * 1.5;
    g.fillStyle = `rgba(${rnd() < .5 ? '150,205,140' : '105,175,115'},${.18 + rnd() * .22})`; over ? g.fillRect(x, y + 2, w, 3) : g.fillRect(x + 2, y, 3, w);
    g.fillStyle = `rgba(8,40,22,${.3 + rnd() * .3})`; g.fillRect(x + 5, y + 5, 2.5, 2.5);
  }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 4;
  const bump = new THREE.CanvasTexture(c); bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map, bumpMap:bump, bumpScale:1.4, vertexColors:true, roughness:.86, side:THREE.DoubleSide });
}
