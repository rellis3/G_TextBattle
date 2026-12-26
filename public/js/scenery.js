// Trees, rocks, grass and buildings, shared by the world and the battle arenas.
import * as THREE from 'three';
import { piece, merge, ball as fine, cone, cyl, box } from './sculpt.js';
import { uniforms } from './stage.js';

// Scenery is drawn hundreds of times over, so its shapes are kept simple.
const ball = new THREE.SphereGeometry(1, 11, 8), petal = new THREE.SphereGeometry(1, 6, 4), stalk = new THREE.CylinderGeometry(1, 1, 1, 5);
let seed = 11;
export const reseed = n => { seed = n; };
export const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
// Leaves and grass take on the colours of the land they grow in.
export const TINT = { meadow:'#f6ffb0', forest:'#5fc9c0', beach:'#ffe08a', volcano:'#e0559a', frost:'#c3b8ff', gloam:'#4fb3c0', reef:'#ff9fb8', city:'#d9b56a', sky:'#fff0b0' };
export const matte = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.85 });

// Leaves and grass bend in the breeze; the higher the point, the more it moves.
function breezy(strength) {
  const m = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.85, side:THREE.DoubleSide });
  m.onBeforeCompile = s => {
    s.uniforms.time = uniforms.time;
    // Light both sides of a leaf the same way, so none turn black.
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'));
    s.vertexShader = 'uniform float time;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float sway = max(position.y, 0.) * ${strength.toFixed(3)} * (sin(time * 1.7 + instanceMatrix[3].x * .35 + instanceMatrix[3].z * .2) + .4 * sin(time * 4.1 + instanceMatrix[3].x));
        transformed.x += sway; transformed.z += sway * .4;
      #endif`);
  };
  return m;
}
const leaves = breezy(.022), blades = breezy(.22);

const lump = (l, c, spots) => spots.forEach(([x, y, z, r], i) => l.push(piece(ball, c[i % c.length], [x,y,z], [r, r * .86, r])));
export const SHAPES = {
  round() { const l = [piece(cyl, '#8a5a35', [0,.8,0], [.2,1.7,.2]), piece(cyl, '#7a4d2c', [.2,1.3,0], [.08,.7,.08], [0,0,-.7])]; lump(l, ['#3f9d51','#4fb361','#63c86f','#46ab58'], [[0,2.2,0,1.05],[.65,1.95,.25,.7],[-.65,2.05,-.1,.72],[.15,2.85,.1,.75],[-.2,2.1,.65,.65],[.1,2,-.65,.68]]); return merge(l); },
  pine() { const l = [piece(cyl, '#6e4629', [0,.7,0], [.2,1.4,.2])]; for (let k = 0; k < 5; k++) l.push(piece(cone, ['#1f6b42','#25794a','#2c8752','#35955b','#40a366'][k], [0,1.4 + k * .72,0], [1.45 - k * .25,1.35,1.45 - k * .25], [0,k,0])); return merge(l); },
  snowpine() { const l = [piece(cyl, '#6e4629', [0,.7,0], [.2,1.4,.2])]; for (let k = 0; k < 5; k++) { const r = 1.4 - k * .24, y = 1.4 + k * .72; l.push(piece(cone, '#3b7d6a', [0,y,0], [r,1.3,r]), piece(cone, '#f5faff', [0,y + .23,0], [r * .74,.96,r * .74])); } return merge(l); },
  palm() { const l = []; for (let k = 0; k < 7; k++) l.push(piece(cyl, k % 2 ? '#b07d4b' : '#9c6c3e', [Math.pow(k / 7, 2) * .9, .3 + k * .52, 0], [.19 - k * .01,.6,.19 - k * .01], [0,0,-k * .05])); for (let i = 0; i < 8; i++) { const a = i * .785; for (let j = 0; j < 4; j++) l.push(piece(ball, ['#2f9e54','#3fb665'][i % 2], [.8 + Math.cos(a) * (.35 + j * .42), 4 + [.1,.16,.02,-.3][j], Math.sin(a) * (.35 + j * .42)], [.36,.07,.2 - j * .03], [0,-a,-[-.3,0,.35,.8][j]])); } for (let i = 0; i < 3; i++) l.push(piece(ball, '#7a4d2c', [.8 + Math.cos(i * 2.1) * .2,3.75,Math.sin(i * 2.1) * .2], .16)); return merge(l); },
  burnt() { const l = [piece(cyl, '#3a2a2c', [0,1.1,0], [.2,2.3,.2])]; for (let i = 0; i < 5; i++) l.push(piece(cyl, '#463236', [Math.cos(i * 1.3) * .4,1.3 + i * .25,Math.sin(i * 1.3) * .4], [.06,1,.06], [Math.sin(i * 1.3) * .9,0,-Math.cos(i * 1.3) * .9])); return merge(l); },
  rock() { const g = new THREE.IcosahedronGeometry(1, 1), mk = (c, p, s) => { const q = piece(g, c, p, s); q.setIndex([...Array(q.attributes.position.count).keys()]); return q; }; return merge([mk('#9aa3ad', [0,.35,0], [.95,.7,.8]), mk('#adb6bf', [.75,.2,.3], [.5,.42,.45])]); },
  tuft() { const g = new THREE.BufferGeometry(), p = [], c = [], n = [], lo = new THREE.Color('#3f9d47'), hi = new THREE.Color('#a6ec7c'); for (let i = 0; i < 6; i++) { const a = i * 1.05, r = .07 + (i % 3) * .06, x = Math.cos(a) * r, z = Math.sin(a) * r, w = .045, h = .5 + (i * 37 % 10) * .045; p.push(x - w,0,z, x + w,0,z, x + Math.cos(a) * .16,h,z + Math.sin(a) * .16); for (const k of [lo, lo, hi]) c.push(k.r,k.g,k.b); n.push(0,1,0,0,1,0,0,1,0); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; },
  flower() { const l = [piece(stalk, '#3f9d47', [0,.17,0], [.02,.34,.02])]; for (let i = 0; i < 5; i++) l.push(piece(petal, '#ffffff', [Math.cos(i * 1.257) * .09,.36,Math.sin(i * 1.257) * .09], [.075,.035,.075])); l.push(piece(petal, '#ffd43b', [0,.38,0], .05)); return merge(l); },
  bigshroom() { const l = [piece(cyl, '#c9d8ea', [0,1.5,0], [.32,3,.32]), piece(cyl, '#dfe9f5', [0,.3,0], [.5,.6,.5])]; for (const [y, r, c] of [[3.1,1.75,'#5b4fc4'],[3.45,1.3,'#7466de']]) l.push(piece(fine, c, [0,y,0], [r,r * .42,r])); for (let i = 0; i < 8; i++) l.push(piece(ball, '#9dfff0', [Math.cos(i * .785) * 1.2,3.45,Math.sin(i * .785) * 1.2], [.2,.12,.2])); l.push(piece(cyl, '#8ff5e4', [0,2.92,0], [1.2,.05,1.2])); return merge(l); },
  coral() { const l = [], cs = ['#ff6f91','#ff8fa8','#ffb199']; const branch = (x, z, h, k, c) => { for (let i = 0; i < 5; i++) l.push(piece(ball, c, [x + Math.sin(i * .9 + k) * .16 * i,.3 + i * h,z + Math.cos(i * .8 + k) * .14 * i], [.32 - i * .035,.4,.32 - i * .035])); }; branch(0, 0, .55, 0, cs[0]); branch(.35, .1, .42, 2, cs[1]); branch(-.35, -.1, .46, 4, cs[2]); branch(0, .4, .36, 1, cs[1]); l.push(piece(ball, '#8a7fd6', [.7,.2,-.4], [.5,.34,.5])); return merge(l); },
  tower() { const l = [piece(box, '#b8876a', [0,1.7,0], [2,3.4,2]), piece(box, '#8a5f48', [0,3.5,0], [2.35,.3,2.35]), piece(box, '#c99677', [0,4.4,0], [1.5,1.7,1.5]), piece(cone, '#2f8f83', [0,6,0], [1.4,1.8,1.4])]; for (const [x, z] of [[1,0],[-1,0],[0,1],[0,-1]]) { l.push(piece(cyl, '#fff3d0', [x * .77,4.45,z * .77], [.5,.06,.5], z ? [1.57,0,0] : [0,0,1.57]), piece(box, '#ffe08a', [x * 1.01 + (z ? .45 : 0),1.9,z * 1.01 + (x ? .45 : 0)], z ? [.4,.7,.05] : [.05,.7,.4]), piece(box, '#ffe08a', [x * 1.01 - (z ? .45 : 0),1.9,z * 1.01 - (x ? .45 : 0)], z ? [.4,.7,.05] : [.05,.7,.4])); } return merge(l); },
  cloudtree() { const l = [piece(cyl, '#d8c3f0', [0,1,0], [.17,2,.17])]; lump(l, ['#ffffff','#ffe3f1','#e3ecff'], [[0,2.4,0,1],[.75,2.2,.2,.7],[-.75,2.25,-.1,.72],[.1,3,.1,.72],[-.1,2.2,.7,.6]]); return merge(l); },
  mushroom() { const l = [piece(cyl, '#fff3dc', [0,.3,0], [.15,.6,.15]), piece(ball, '#9b6bff', [0,.62,0], [.48,.3,.48])]; for (let i = 0; i < 6; i++) l.push(piece(ball, '#c8fff0', [Math.cos(i * 1.05) * .3,.8 - (i % 2) * .08,Math.sin(i * 1.05) * .3], [.08,.04,.08])); return merge(l); },
  spots() { const l = [piece(ball, '#5ff5e0', [0,.63,0], [.492,.31,.492])]; return merge(l); },
  crystal() { const l = []; for (let i = 0; i < 5; i++) l.push(piece(new THREE.OctahedronGeometry(1), ['#a5e4ff','#7cc7ff','#d5f4ff'][i % 3], [Math.cos(i * 1.3) * .3 * (i ? 1 : 0),.7 - i * .08,Math.sin(i * 1.3) * .3 * (i ? 1 : 0)], [.24 - i * .02,1.15 - i * .15,.24 - i * .02], [Math.sin(i) * .35,0,Math.cos(i) * .35])); l.forEach(g => g.index || g.setIndex([...Array(g.attributes.position.count).keys()])); return merge(l); }
};
export const shine = new THREE.MeshBasicMaterial({ vertexColors:true, transparent:true, opacity:0, toneMapped:false });
const made = {};
// Draw many copies at once. spots: [x, y, z, scale, colour?]
// Split into tiles, so tiles behind the camera or far away aren't drawn at all.
const TILE = 34;
export function scatter(target, kind, spots, options = {}) {
  const tiles = {}; for (const s of spots) (tiles[Math.floor(s[0] / TILE) + ',' + Math.floor(s[2] / TILE)] ||= []).push(s);
  return Object.values(tiles).map(t => plantTile(target, kind, t, options));
}
function plantTile(target, kind, spots, { shadow = true }) {
  const mat = kind === 'tuft' ? blades : kind === 'spots' ? shine : ['round','palm','flower','pine','snowpine'].includes(kind) ? leaves : matte;
  const mesh = new THREE.InstancedMesh(made[kind] ||= SHAPES[kind](), mat, spots.length), o = new THREE.Object3D(), c = new THREE.Color();
  spots.forEach(([x, y, z, s, colour], i) => { o.position.set(x, y, z); o.rotation.y = rand() * 6.28; o.scale.setScalar(s); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); mesh.setColorAt(i, c.set(colour || '#ffffff')); });
  mesh.castShadow = shadow; mesh.receiveShadow = true; mesh.computeBoundingSphere(); target.add(mesh);
  return mesh;
}

export function water(w, d, deep = '#1c86d6', light = '#7fe3f5', cuts = 1) {
  const m = new THREE.ShaderMaterial({ transparent:true, fog:true, uniforms:{ ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), deep:{ value:new THREE.Color(deep) }, light:{ value:new THREE.Color(light) }, time:uniforms.time },
    vertexShader:`varying vec2 p; uniform float time; \n#include <fog_pars_vertex>\n void main(){ vec4 w = modelMatrix * vec4(position,1.); p = w.xz; w.y += sin(p.x * .35 + time) * .05 + cos(p.y * .3 + time * .8) * .05; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition; \n#include <fog_vertex>\n }`,
    fragmentShader:`varying vec2 p; uniform float time; uniform vec3 deep, light; \n#include <fog_pars_fragment>\n
      float wave(vec2 q){ vec2 a = q; float s = 0.; for (int i = 0; i < 3; i++) { a += vec2(sin(a.y * 1.3 + time * .7), cos(a.x * 1.1 - time * .6)) * .6; s += abs(sin(a.x) * cos(a.y)); a *= 1.35; } return s / 3.; }
      void main(){ float k = wave(p * .55); vec3 c = mix(deep, light, smoothstep(.25, .75, k)); c = mix(c, vec3(1.), smoothstep(.72, .8, k) * .8); gl_FragColor = vec4(c, .93); \n#include <colorspace_fragment>\n #include <fog_fragment>\n }` });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d, cuts, cuts), m); mesh.rotation.x = -Math.PI / 2; return mesh;
}

export function house(p) {
  const l = [], f = p.d / 2, add = (g, c, at, s, r) => l.push(piece(g, c, at, s, r));
  add(box, '#a8937a', [0,.2,0], [p.w + .5,.7,p.d + .5]); add(box, p.wall, [0,1.95,0], [p.w,3.3,p.d]);
  for (const x of [-1,1]) for (const z of [-1,1]) add(box, '#8a5a35', [x * p.w / 2,1.95,z * f], [.28,3.35,.28]);
  add(box, '#8a5a35', [0,3.55,0], [p.w + .2,.2,p.d + .2]);
  for (const side of [-1,1]) for (let r = 0; r < 6; r++) add(box, new THREE.Color(p.roof).offsetHSL(0,0,(r % 2) * .035 - .015), [0,3.72 + r * .3,side * (f + .55 - r * (f + .5) / 6)], [p.w + 1,.2,(f + .5) / 6 + .28], [side * .45,0,0]);
  add(box, '#ffffff', [0,5.42,0], [p.w + 1.15,.2,.45]);
  for (let r = 0; r < 5; r++) for (const x of [-1,1]) add(box, p.wall, [x * (p.w / 2 - .1),3.8 + r * .32,0], [.2,.34,p.d * (.92 - r * .19)]);
  add(box, '#ffffff', [0,1.35,f + .04], [2,2.5,.14]); add(box, '#7a4a2b', [0,1.25,f + .1], [1.55,2.2,.12]); add(box, '#93603a', [0,1.7,f + .15], [1.1,.8,.06]); add(fine, '#ffd43b', [.55,1.2,f + .2], .09);
  add(box, p.roof, [0,2.9,f + .55], [2.7,.16,1.2], [.18,0,0]); for (const x of [-1.15,1.15]) add(cyl, '#ffffff', [x,1.45,f + .95], [.08,2.7,.08]); add(box, '#c9b48f', [0,.1,f + .95], [2.8,.3,1.5]);
  for (const s of [-1,1]) for (const k of p.w > 8 ? [.24,.4] : [.34]) { const x = s * p.w * k; add(box, '#ffffff', [x,2.1,f + .05], [1.25,1.35,.12]); add(box, '#8fdcff', [x,2.1,f + .1], [1.02,1.12,.08]); add(box, '#ffffff', [x,2.1,f + .15], [.07,1.12,.04]); add(box, '#ffffff', [x,2.1,f + .15], [1.02,.07,.04]); add(box, '#8a5a35', [x,1.32,f + .22], [1.3,.22,.34]); for (const q of [-.4,-.13,.13,.4]) add(ball, ['#ff6b81','#ffd43b'][Math.abs(q) > .2 ? 1 : 0], [x + q,1.5,f + .24], [.14,.12,.12]); }
  add(box, '#c98a6b', [p.w * .3,5.2,-p.d * .18], [.7,1.6,.7]); add(box, '#e6d3c4', [p.w * .3,6,-p.d * .18], [.9,.18,.9]);
  const m = new THREE.Mesh(merge(l.map(g => { g.index || g.setIndex([...Array(g.attributes.position.count).keys()]); return g; })), matte); m.castShadow = m.receiveShadow = true; m.position.set(p.x, 0, p.z); return m;
}
