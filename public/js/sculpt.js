// Original creatures and people, sculpted from smooth shapes in code. All face +z with feet at y = 0.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';

const BALL = new THREE.SphereGeometry(1, 20, 14), CONE = new THREE.ConeGeometry(1, 1, 16), CYL = new THREE.CylinderGeometry(1, 1, 1, 18), BOX = new THREE.BoxGeometry(1, 1, 1);
const TUBE = new THREE.TorusGeometry(1, .22, 10, 26);
// Cartoon shading: three clean bands of light, plus a soft glow around the edge of every shape.
const bands = new THREE.DataTexture(new Uint8Array([118,118,118,255, 196,196,196,255, 255,255,255,255, 255,255,255,255]), 4, 1); bands.magFilter = bands.minFilter = THREE.NearestFilter; bands.needsUpdate = true;
const solid = new THREE.MeshToonMaterial({ vertexColors:true, gradientMap:bands });
const edgeLight = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float edge = 1. - max(dot(normalize(vViewPosition), normal), 0.); outgoingLight += diffuseColor.rgb * smoothstep(.62, .9, edge) * .42 + vec3(1.) * smoothstep(.8, 1., edge) * .1;
#include <opaque_fragment>`); };
solid.onBeforeCompile = edgeLight;
const rim = new THREE.MeshBasicMaterial({ color:'#1b1a38', side:THREE.BackSide });
rim.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * .017;'); };
const bright = new THREE.MeshBasicMaterial({ vertexColors:true, toneMapped:false });
export const box = BOX, ball = BALL, cone = CONE, cyl = CYL;

export function piece(geo, colour, pos, size, rot = [0,0,0]) {
  const g = geo.clone(), s = typeof size === 'number' ? [size,size,size] : size, c = new THREE.Color(colour);
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot, 'YZX')), new THREE.Vector3(...s)));
  if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); // so any two shapes can be merged
  const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
export const merge = list => mergeGeometries(list);

// A part is a joint that can move by itself. Shapes are placed relative to the joint.
class Sculpt {
  constructor() { this.parts = {}; }
  part(name, pivot = [0,0,0], parent) {
    const solidList = [], brightList = [];
    this.parts[name] = { pivot, parent, solidList, brightList };
    const put = geo => (c, p, s, r) => { solidList.push(piece(geo, c, p, s, r)); };
    return { ball:put(BALL), cone:put(CONE), cyl:put(CYL), box:put(BOX), ring:put(TUBE), grin:put(GRIN), glow:(c, p, s, r, geo = BALL) => { brightList.push(piece(geo, c, p, s, r)); } };
  }
  // edge draws a thin dark rim around every shape, for a cartoon look close up.
  build(edge) {
    const group = new THREE.Group(), joints = {}, mats = [solid.clone(), bright.clone()]; mats[0].onBeforeCompile = edgeLight;
    for (const [name, p] of Object.entries(this.parts)) {
      const j = joints[name] = new THREE.Group();
      j.position.set(...p.pivot);
      [p.solidList, p.brightList].forEach((list, i) => { if (list.length) { const m = new THREE.Mesh(merge(list), mats[i]); m.castShadow = !i; m.receiveShadow = !i; j.add(m); if (edge && !i) j.add(new THREE.Mesh(m.geometry, rim)); } });
      (joints[p.parent] || group).add(j);
    }
    return { group, joints, mats };
  }
}

function face(h, y, z, gap, size, iris = '#3b5bdb', brow) {
  for (const x of [-1, 1]) {
    h.ball('#ffffff', [x * gap, y, z], [size, size * 1.2, size * .55], [0, x * .18, 0]);
    h.ball(iris, [x * gap * .96, y - .01, z + size * .28], [size * .7, size * .9, size * .4], [0, x * .18, 0]);
    h.ball(new THREE.Color(iris).offsetHSL(.02, .05, .2), [x * gap * .96, y - size * .38, z + size * .36], [size * .5, size * .46, size * .36], [0, x * .18, 0]);
    h.ball('#141830', [x * gap * .95, y + size * .06, z + size * .42], [size * .43, size * .58, size * .34]);
    h.glow('#ffffff', [x * gap * .95 + size * .2, y + size * .4, z + size * .7], size * .25); h.glow('#ffffff', [x * gap * .95 - size * .2, y - size * .34, z + size * .7], size * .11);
    h.ball('#141830', [x * gap, y + size * .98, z + size * .1], [size * 1.02, size * .22, size * .52], [0, x * .18, x * -.12]);
    if (brow) h.box(brow, [x * gap, y + size * 1.25, z + size * .1], [size * 1.7, size * .4, size * .5], [0, 0, -x * -.35]);
  }
}
const GRIN = new THREE.TorusGeometry(1, .2, 8, 18, Math.PI).rotateZ(Math.PI);
const smile = (h, y, z, w = .09) => h.grin('#4a1f2e', [0, y + .015, z], [w, w * .6, .06]);
const cheeks = (h, c, y, z, gap) => { for (const x of [-gap, gap]) h.ball(c, [x, y, z], [.08, .055, .04]); };

// stage 1 is round and cute, 2 is taller and armed, 3 is a golden, glowing legend.
const DESIGNS = {
  Grass(s, st) {
    const big = st > 1, coat = ['#74cf6b','#3f9f62','#e9d27a'][st - 1], dark = ['#4aa455','#25704a','#b98b2f'][st - 1], leaf = st === 3 ? '#9be86a' : '#2f9e44', tall = big ? .3 : 0;
    const b = s.part('body', [0, .8 + tall, 0]); b.ball(coat, [0,0,-.05], [.4,.39,.56]); b.ball('#f4ffd6', [0,-.09,.08], [.32,.31,.45]);
    for (const x of [-.12,.12,0]) b.ball(dark, [x, .33, -.25 + x], [.07,.05,.09]);
    if (big) for (let i = 0; i < 7; i++) b.ball(leaf, [Math.cos(i * .9) * .3, .1, .36 + Math.sin(i * .9) * .12], [.17,.07,.2], [.5, i, 0]);
    const h = s.part('head', [0, .3, .4], 'body'); h.cyl(coat, [0,.1,-.02], [.15,.42,.16], [.35,0,0]); h.ball(coat, [0,.48,.12], [.34,.32,.33]); h.ball('#f4ffd6', [0,.36,.36], [.17,.13,.15]); h.ball('#3a2a20', [0,.43,.5], [.06,.045,.04]);
    face(h, .53, .38, .16, .095, '#2b8a3e'); cheeks(h, '#ffa8a8', .38, .4, .25);
    for (const x of [-1,1]) {
      h.ball(dark, [x * .42,.6,.02], [.24,.07,.12], [0,0,x * .35]); h.ball('#ffc9de', [x * .42,.61,.06], [.16,.05,.07], [0,0,x * .35]);
      if (big) { for (let i = 0; i < 4 + (st > 2 ? 2 : 0); i++) { h.cyl('#7a5230', [x * (.16 + i * .09), .84 + i * .15, -.02], [.035,.2,.035], [0,0,-x * .5]); h.ball(leaf, [x * (.28 + i * .11), .9 + i * .17, .02], [.13,.05,.08], [0,0,x * .7]); } if (st > 2) h.glow('#fff3a0', [x * .75,1.75,0], .08); }
    }
    if (!big) for (let i = 0; i < 5; i++) h.ball('#ff8fb8', [Math.cos(i * 1.257) * .1, .86, .08 + Math.sin(i * 1.257) * .1], [.075,.04,.075]);
    h.ball('#ffe066', [0,big ? .8 : .88,big ? .3 : .08], .06);
    const t = s.part('tail', [0,.12,-.55], 'body'); t.ball(leaf, [0,.12,-.1], [.2,.32,.09], [-.6,0,0]); t.ball('#b7f36b', [0,.15,-.05], [.09,.2,.07], [-.6,0,0]);
    legs(s, coat, '#6b4a2b', .22, .34, .75 + tall, .1);
  },
  Fire(s, st) {
    const big = st > 1, coat = ['#ff8a45','#c9402b','#fff0c4'][st - 1], dark = ['#7a2e18','#3b1a22','#c98a1c'][st - 1], tall = big ? .22 : 0;
    const b = s.part('body', [0, .68 + tall, 0]); b.ball(coat, [0,0,-.08], [.46 + tall * .3,.42 + tall * .3,.6]); b.ball('#ffd9b0', [0,-.1,.12], [.36,.32,.42]);
    const h = s.part('head', [0, .38 + tall * .4, .46], 'body');
    for (let r = 0; r < (big ? 3 : 2); r++) for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2 + r * .3, d = .36 + r * .05; h.glow(['#ffe066','#ff9d2e','#ff5a1f'][r], [Math.cos(a) * d, .1 + Math.sin(a) * d, -.02 - r * .14], [.13 + r * .02,.46 + r * .12,.1], [0,0,a - Math.PI / 2], CONE); }
    h.ball(coat, [0,.08,.08], [.37,.35,.35]); h.ball('#ffe3c2', [0,-.04,.36], [.18,.14,.14]); h.ball('#3a1a14', [0,.03,.49], [.06,.04,.04]); smile(h, -.09, .47);
    face(h, .16, .36, .16, .1, '#e8590c', big && dark);
    for (const x of [-1,1]) for (let i = 0; i < (big ? 8 : 4); i++) { const a = i * .48; h.ball(st === 3 ? '#ffd43b' : i > 5 ? '#ffb45c' : dark, [x * (.32 + Math.sin(a) * .2), .32 + (1 - Math.cos(a)) * -.16 + .1, -.02 - Math.sin(a * .7) * .2 + i * .03], .12 - i * .01); }
    const t = s.part('tail', [0,.1,-.62], 'body'); t.glow('#ff8a1f', [0,.2,-.1], [.16,.6 + tall,.16], [-.6,0,0], CONE); t.glow('#ffe066', [0,.14,-.05], [.09,.4,.1], [-.6,0,0], CONE);
    legs(s, coat, dark, .27, .33, .6 + tall, .14);
  },
  Water(s, st) {
    const big = st > 1, coat = ['#3fabf2','#1b6fc4','#9fe8ff'][st - 1], fin = ['#8ff0ff','#54e0d0','#ffffff'][st - 1], tall = big ? .25 : 0;
    const b = s.part('body', [0, .56 + tall * .6, 0]); b.ball(coat, [0,0,0], [.5,.5 + tall,.52]); b.ball('#e3f8ff', [0,-.04,.16], [.38,.4 + tall,.4]);
    if (big) for (let i = 0; i < 4; i++) b.cone(fin, [0,.5 - i * .24,-.42 - i * .05], [.05,.34,.2], [-1.0,0,0]);
    const h = s.part('head', [0, .5 + tall, .08], 'body'); h.ball(coat, [0,.18,.06], [.45,.41,.41]); h.ball('#e3f8ff', [0,.05,.33], [.24,.17,.18]); h.ball('#14324f', [0,.15,.5], [.07,.05,.04]); smile(h, .02, .49, .08);
    face(h, .25, .39, .18, .115, '#1971c2'); cheeks(h, '#ffb3c7', .06, .42, .29);
    h.cone(fin, [0,.68,-.04], [.06,.5 + tall,.28], [-.35,0,0]); for (const x of [-1,1]) { h.cone(fin, [x * .5,.24,-.05], [.2,.42 + tall,.05], [0,0,-x * 1.2]); for (const k of [-.06,.06]) h.cyl('#14324f', [x * .32,.06 + k,.42], [.008,.26,.008], [0,0,1.57 + k * 3 * x]); }
    for (const x of [-1,1]) { const a = s.part(x < 0 ? 'armL' : 'armR', [x * .45,.12,.12], 'body'); a.ball(coat, [x * .08,-.16,.06], [.12,.27,.14], [0,0,x * .45]); if (big) a.cone(fin, [x * .22,-.2,-.02], [.12,.3,.04], [0,0,-x * 1.9]); }
    for (const x of [-1,1]) { const f = s.part(x < 0 ? 'legL' : 'legR', [x * .26,.2,.06]); f.ball(coat, [0,-.1,.12], [.19,.11,.29]); }
    const t = s.part('tail', [0,-.22,-.4], 'body'); t.ball(coat, [0,-.02,-.25], [.2,.16,.42]); t.ball(fin, [0,.08,-.72], [.38 + tall,.07,.25], [.4,0,0]);
    if (st > 2) for (let i = 0; i < 8; i++) b.glow('#d0fbff', [Math.cos(i * .785) * .56,.36,Math.sin(i * .785) * .56], .06);
  },
  Electric(s, st) {
    const big = st > 1, shell = ['#ffd62e','#ffb700','#fff3a0'][st - 1], skin = '#3a3f66', tall = big ? .15 : 0;
    const b = s.part('body', [0, .56 + tall, 0]); b.ball(skin, [0,0,0], [.47,.36,.58]);
    for (const x of [-1,1]) { const w = s.part(x < 0 ? 'wingL' : 'wingR', [x * .05,.18,.12], 'body'); w.ball(shell, [x * .2,.03,-.22], [.33,.28,.55], [0,x * .2,0]); w.ball('#3a3f66', [x * .3,.2,-.3], [.11,.1,.14]); w.box('#fff7c2', [x * .2,.29,-.05], [.09,.04,.24], [0,x * .6,0]); }
    const h = s.part('head', [0, .16, .5], 'body'); h.ball('#4d5590', [0,.1,.04], [.39,.36,.33]); face(h, .15, .29, .17, .12, '#f08c00', big && shell); smile(h, -.05, .35, .08); cheeks(h, '#ffe066', -.01, .32, .27);
    for (const x of [-1,1]) { h.cyl('#22264a', [x * .24,.52,.02], [.03,.5,.03], [0,0,-x * .5]); h.glow('#fff17a', [x * .38,.78,.02], .11); if (big) h.cone(shell, [x * .2,.12,.5], [.09,.5,.09], [1.35,0,x * .25]); }
    if (big) { h.cone(shell, [0,.5,.24], [.12,.6,.12], [.6,0,0]); for (let i = 0; i < 3; i++) b.glow('#fff17a', [0,.42,-.05 - i * .2], [.05,.12,.05], [0,0,0], CONE); }
    for (const x of [-1,1]) { const f = s.part(x < 0 ? 'legL' : 'legR', [x * .36,.38 + tall,0]); for (const z of [-.3,0,.3]) { f.cyl('#22264a', [x * .1,-.16 - tall / 2,z], [.055,.42 + tall,.055], [0,0,x * .5]); f.ball('#22264a', [x * .2,-.33 - tall,z + .03], [.1,.06,.12]); } }
  },
  Ghost(s, st) {
    const big = st > 1, coat = ['#7b55c7','#43328f','#d8c9ff'][st - 1], light = ['#9dffd8','#ffb95c','#fff'][st - 1];
    const b = s.part('body', [0, 1.05, 0]); b.ball(coat, [0,0,0], [.55,.56,.5]); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; b.cone(coat, [Math.cos(a) * .3,-.55,Math.sin(a) * .28], [.17,.5 + (i % 2) * .22,.17], [Math.PI,0,0]); }
    face(b, .1, .43, .19, .15, big ? '#e8590c' : '#0ca678'); b.ball('#2b2352', [0,-.17,.46], [.13,.1,.06]); b.ball('#ff8fa3', [0,-.21,.5], [.07,.05,.04]); cheeks(b, '#ffb3e6', -.08, .47, .32);
    const h = s.part('head', [0,.5,0], 'body'); h.cyl('#2b2352', [0,.05,0], [.4,.07,.4]); h.glow(light, [0,.2,0], [.24,.2,.24]); for (let i = 0; i < 6; i++) h.cyl('#2b2352', [Math.cos(i * 1.047) * .27,.2,Math.sin(i * 1.047) * .27], [.025,.32,.025]); h.cone('#2b2352', [0,.5,0], [.38,.32,.38]); h.ring('#2b2352', [0,.74,0], .1);
    for (const x of [-1,1]) { const a = s.part(x < 0 ? 'armL' : 'armR', [x * .55,-.1,.08], 'body'); a.ball(coat, [x * .12,-.05,.06], [.17,.12,.12], [0,0,x * .5]); if (big) { a.cyl('#2b2352', [x * .28,-.12,.1], [.015,.24,.015]); a.glow(light, [x * .28,-.32,.1], [.12,.15,.12]); a.cone('#2b2352', [x * .28,-.18,.1], [.13,.1,.13]); } }
    const t = s.part('tail', [0,-.55,-.1], 'body'); t.cone(coat, [0,-.12,-.12], [.24,.55,.22], [Math.PI + .5,0,0]);
  },
  Dark(s, st) {
    const big = st > 1, coat = ['#4a5386','#262b4d','#8f9be0'][st - 1], wing = ['#30375f','#171a33','#5b67b8'][st - 1], tall = big ? .16 : 0;
    const b = s.part('body', [0, .76 + tall, 0]); b.ball(coat, [0,0,0], [.52,.62 + tall,.46]); b.ball('#aab3e6', [0,-.12,.18], [.38,.44 + tall,.33]);
    for (let r = 0; r < 3; r++) for (let i = -2 + (r % 2) * .5; i <= 2 - (r % 2) * .5; i++) b.ball('#7f8ac8', [i * .12,.08 - r * .17,.47 - Math.abs(i) * .035 - r * .01], [.05,.035,.03]);
    const h = s.part('head', [0,.42 + tall,.04], 'body'); h.ball(coat, [0,.1,0], [.47,.38,.42]);
    for (const x of [-1,1]) h.ball('#dfe4ff', [x * .19,.12,.29], [.22,.23,.14]); face(h, .13, .38, .19, .15, '#f59f00', big && wing); h.cone('#ffb72e', [0,.0,.47], [.075,.2,.08], [2.1,0,0]);
    h.ring('#ffe36e', [0,.37,.27], [.09,.09,.05], [-.5,0,0]); for (const x of [-1,1]) h.cone(wing, [x * .33,.45,0], [.12,.42 + tall * 1.5,.1], [0,0,-x * .45]);
    for (const x of [-1,1]) { const w = s.part(x < 0 ? 'wingL' : 'wingR', [x * .46,.22,-.02], 'body'); for (let i = 0; i < 3 + big * 2; i++) w.ball(i % 2 ? coat : wing, [x * (.06 + i * .055),-.3 - i * .02 + big * i * .05,-.04 - i * .07], [.1,.42 + tall,.17], [0,0,x * (.15 + i * .16)]); const f = s.part(x < 0 ? 'legL' : 'legR', [x * .2,.2,.1]); f.cyl('#ffb72e', [0,-.04,0], [.05,.24,.05]); for (const k of [-.08,0,.08]) f.ball('#ffb72e', [k,-.15,.08], [.045,.045,.12]); }
    const t = s.part('tail', [0,-.45,-.36], 'body'); for (const x of [-.12,0,.12]) t.ball(wing, [x,-.05,-.16], [.09,.05,.3], [-.35,x * 2,0]);
  },
  Psychic(s, st) {
    const big = st > 1, coat = ['#f27bb8','#9b6bff','#bff4ff'][st - 1], frill = ['#ffc4e1','#ffd6f5','#ffffff'][st - 1], tips = ['#ff8fcf','#6ee7ff','#7cc7ff'];
    const b = s.part('body', [0, 1.25, 0]); b.ball(coat, [0,0,0], [.58,.48,.56]); for (let i = 0; i < 12; i++) b.ball(frill, [Math.cos(i * .5236) * .5,-.22,Math.sin(i * .5236) * .48], [.17,.12,.17]);
    face(b, .02, .49, .2, .13, '#ae3ec9'); smile(b, -.15, .55, .07); cheeks(b, '#ff6fae', -.09, .53, .32); b.glow('#7ff6ff', [0,.47,.12], [.11,.16,.11]);
    if (big) for (const x of [-1,1]) for (let i = 0; i < 3; i++) b.ball(frill, [x * (.38 + i * .13),.36 + i * .14,-.08], [.2,.07,.1], [0,0,x * (.9 - i * .2)]);
    if (st > 2) for (let i = 0; i < 7; i++) b.glow('#ffffff', [Math.cos(i * .9) * .5,.62,Math.sin(i * .9) * .5], [.06,.26,.06], [0,0,0], CONE);
    for (let k = 0; k < 6; k++) { const a = k * 1.047, t = s.part('ribbon' + k, [Math.cos(a) * .32,-.28,Math.sin(a) * .3], 'body'); for (let i = 0; i < 4 + big * 2; i++) (i > 2 + big * 2 ? t.glow : t.ball)(i % 2 ? frill : tips[k % 3], [Math.sin(i * .9 + k) * .06,-.08 - i * .14,Math.cos(i * .8 + k) * .05], [.085 - i * .008,.1,.07 - i * .006]); }
  },
  Steel(s, st) {
    const big = st > 1, plate = ['#a9bccf','#6f8299','#ffe9a8'][st - 1], dark = '#4d5f78', gem = '#ff6b4a', tall = big ? .18 : 0;
    const b = s.part('body', [0, .58 + tall, 0]); b.ball(plate, [0,0,0], [.7,.33 + tall * .6,.52]); b.ball('#dce7f2', [0,.17 + tall * .5,-.05], [.52,.25,.4]); b.ring(dark, [0,.02,0], [.68,.52,.16], [1.57,0,0]);
    for (const x of [-.45,0,.45]) b.cone(gem, [x,.42 + tall - Math.abs(x) * .3,-.12], [.1,.3 + tall,.1], [-.2,0,-x]); for (const x of [-.5,-.25,.25,.5]) b.ball(dark, [x,.06,.5 - Math.abs(x) * .3], .045);
    if (big) for (const x of [-1,1]) { b.box(plate, [x * .34,.52,-.1], [.2,.36,.2]); for (const k of [-.06,.06]) b.box(plate, [x * .34 + k * 1.1,.76,-.1], [.07,.12,.2]); }
    const h = s.part('head', [0,.2 + tall,.34], 'body'); for (const x of [-1,1]) h.cyl(dark, [x * .2,.1,0], [.05,.3,.05]); face(h, .32, .02, .2, .135, '#e03131'); smile(h, -.13, .2, .1);
    for (const x of [-1,1]) { const k = 1 + big * .35, a = s.part(x < 0 ? 'armL' : 'armR', [x * .66,.02,.28], 'body'); a.cyl(dark, [x * .1,.02,.1], [.08,.3,.08], [1.1,0,-x * .7]); a.ball(plate, [x * .24,.12,.32], [.25 * k,.21 * k,.27 * k]); a.cone('#dce7f2', [x * .16,.2,.62 * k], [.1 * k,.36 * k,.09 * k], [1.57,0,0]); a.cone('#dce7f2', [x * .36,.08,.6 * k], [.09 * k,.32 * k,.08 * k], [1.57,0,x * .2]); a.ball(gem, [x * .24,.3 * k,.3], .06);
      const f = s.part(x < 0 ? 'legL' : 'legR', [x * .5,.42 + tall,-.05]); for (const z of [-.28,0,.24]) { f.cyl(dark, [x * .13,-.16 - tall / 2,z], [.075,.46 + tall,.075], [0,0,x * .7]); f.cone(plate, [x * .28,-.34 - tall,z], [.08,.18,.08], [Math.PI,0,0]); } }
  },
  Dragon(s, st) {
    const big = st > 1, coat = ['#7d6cf0','#2f6fe0','#bfeaff'][st - 1], other = ['#6a5ae0','#2558c4','#8fd0f5'][st - 1], fin = ['#5ee0d0','#ffd43b','#ffffff'][st - 1], belly = '#e6e0ff', n = big ? 13 : 9;
    const b = s.part('body', [0, .3, 0]); for (let i = 0; i < n; i++) { const y = Math.max(0, 5 + big - i) * .2, r = .35 - i * (big ? .018 : .026), x = Math.sin(i * .85) * .3, z = .15 - i * .17; b.ball(i % 2 ? other : coat, [x,y,z], r); if (i < 6) b.ball(belly, [x,y - .02,z + r * .45], r * .72); if (big || i % 2 === 0) b.cone(fin, [x,y + r * .95,z - .08], [.06,.24,.12], [-.6,0,0]); }
    const h = s.part('head', [0,1.12 + big * .22,.22], 'body'); h.ball(coat, [0,.16,.04], [.4,.36,.4]); h.ball(belly, [0,.04,.34], [.25,.17,.24]); for (const x of [-.09,.09]) h.ball('#3b2f80', [x,.12,.55], .022); smile(h, 0, .55, .1);
    face(h, .25, .34, .18, .11, big ? '#e8590c' : '#0b7285', big && other);
    for (const x of [-1,1]) { h.cone('#ffe36e', [x * .24,.56,-.1], [.075,.46 + big * .25,.075], [-.5,0,-x * .35]); h.ball(fin, [x * .42,.18,-.12], [.2,.05,.13], [0,0,x * .5]); if (big) h.cyl(fin, [x * .34,.0,.52], [.014,.6,.014], [0,0,x * 1.1]);
      const w = s.part(x < 0 ? 'wingL' : 'wingR', [x * .26,.72,-.02], 'body'), k = 1 + big * .7; for (let i = 0; i < 3; i++) w.ball(i === 1 ? '#ffffff' : fin, [x * (.24 + i * .12) * k,(.12 + i * .1) * k,-.04 - i * .06], [.3 * k,.035,.13 * k], [0,x * .3,x * (.35 + i * .3)]); }
    if (st > 2) for (let i = 0; i < 6; i++) h.glow('#dff8ff', [Math.cos(i * 1.047) * .36,.66,Math.sin(i * 1.047) * .3 - .05], [.05,.26,.05], [0,0,0], CONE);
  }
};
function legs(s, coat, hoof, x, z, len, w) {
  for (const [name, a, c] of [['legL',-x,z],['legR',x,z],['legR2',-x,-z],['legL2',x,-z]]) { const f = s.part(name, [a, len, c]); f.cyl(coat, [0,-len * .45,0], [w,len * .9,w]); f.ball(hoof, [0,-len + .08,.04], [w * 1.3,.09,w * 1.5]); }
}

// The champion's own team: one body each, shared with nobody.
const HERO_DESIGNS = {
  // Storm-grey lynx kitten with moth wings and feathery antennae.
  Voltflit(s) {
    const fur = '#7c88a8', dark = '#4e5878', cream = '#f3ebdd', glow = '#5cf2e3', coral = '#ff8c6b';
    const b = s.part('body', [0,.78,0]); b.ball(fur, [0,0,-.06], [.36,.36,.52]); b.ball(cream, [0,-.08,.14], [.29,.29,.36]); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; b.ball(cream, [Math.cos(a) * .24,.2 + Math.sin(a) * .1,.36 + Math.sin(a) * -.08], [.15,.17,.15]); } for (const z of [-.12,-.3,-.46]) b.ball(dark, [0,.3 - Math.abs(z) * .12,z], [.2,.08,.05]);
    const h = s.part('head', [0,.34,.42], 'body'); h.ball(fur, [0,.2,.04], [.42,.36,.36]); for (const x of [-1,1]) { h.cone(cream, [x * .42,.04,.02], [.13,.36,.12], [0,0,x * 2.1]); h.cone(fur, [x * .27,.58,-.02], [.15,.44,.1], [0,0,-x * .28]); h.cone(coral, [x * .27,.55,.045], [.09,.3,.06], [0,0,-x * .28]); h.ball(cream, [x * .1,.08,.34], [.13,.1,.1]); for (let i = 0; i < 6; i++) { const u = i / 5; h.cyl(dark, [x * (.1 + u * .2),.62 + u * .42,.18 + u * .12], [.02,.14,.02], [.3,0,-x * .45]); if (i) h.glow(glow, [x * (.1 + u * .2),.62 + u * .42,.18 + u * .12], [.035 + .1 * Math.sin(u * 2.6),.02,.03], [0,0,x * .5]); } }
    h.ball('#2b2d5b', [0,.14,.43], [.05,.035,.03]); face(h, .26, .32, .18, .115, '#7a3ff2'); smile(h, .05, .42, .06);
    for (const x of [-1,1]) { const w = s.part(x < 0 ? 'wingL' : 'wingR', [x * .16,.26,-.08], 'body'); w.ball(dark, [x * .62,.38,-.12], [.62,.42,.035], [0,x * .35,x * .5]); w.ball('#aab6d6', [x * .6,.36,-.09], [.52,.33,.035], [0,x * .35,x * .5]); w.ball(dark, [x * .46,-.12,-.14], [.42,.32,.035], [0,x * .35,-x * .5]); w.ball('#aab6d6', [x * .45,-.11,-.11], [.34,.25,.035], [0,x * .35,-x * .5]); w.ball('#8f9cc0', [x * .62,.38,-.15], [.5,.32,.035], [0,x * .35,x * .5]); w.ball('#8f9cc0', [x * .46,-.12,-.17], [.33,.24,.035], [0,x * .35,-x * .5]); w.glow(glow, [x * .8,.48,-.215], [.15,.14,.03], [0,x * .35,0]); w.ball('#7a3ff2', [x * .8,.48,-.24], [.075,.075,.03], [0,x * .35,0]); w.glow(glow, [x * .78,.48,-.115], [.16,.15,.03], [0,x * .35,0]); w.ball('#7a3ff2', [x * .79,.48,-.09], [.08,.08,.03], [0,x * .35,0]); w.glow(glow, [x * .52,-.13,-.1], [.09,.08,.03], [0,x * .35,0]); }
    const t = s.part('tail', [0,.08,-.54], 'body'); for (let i = 0; i < 5; i++) t.ball(i % 2 ? dark : fur, [0,.06 + i * .13,-.06 - i * .06], [.1 + i * .012,.11,.1 + i * .012]); t.glow(glow, [0,.74,-.34], [.16,.2,.16]);
    legs(s, fur, cream, .19, .3, .6, .095);
  },
  // Long sea-ferret with a spiral shell collar and drifting glass fins.
  Brinkit(s) {
    const coat = '#3fb3c4', deep = '#23789a', foam = '#dff7ef', glass = '#7fe8cf', shell = '#ffc9a3';
    const b = s.part('body', [0,.53,0]); for (let i = 0; i < 6; i++) { b.ball(i % 2 ? '#38a5b8' : coat, [0,.08 + Math.sin(i * .75) * .1,.42 - i * .22], [.33 - Math.abs(i - 2.5) * .014,.33,.27]); b.ball(foam, [0,-.06 + Math.sin(i * .75) * .1,.42 - i * .22], [.24,.24,.24]); } for (let i = 0; i < 4; i++) b.ball(deep, [0,.41 + Math.sin(i * .75) * .08,.2 - i * .24], [.1,.05,.09]);
    const h = s.part('head', [0,.44,.52], 'body'); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; h.cone(i % 2 ? shell : '#ff9f7a', [Math.cos(a) * .36,-.14 + Math.sin(a) * .1,Math.sin(a) * .3], [.14,.3,.08], [Math.sin(a) * 1.2,0,-Math.cos(a) * 1.2]); } h.ball(coat, [0,.2,.06], [.36,.33,.37]); h.ball(foam, [0,.09,.36], [.2,.14,.17]); h.ball('#16374a', [0,.18,.52], [.06,.045,.04]); smile(h, .05, .5, .07); face(h, .29, .32, .16, .1, '#0c8599');
    for (const x of [-1,1]) { h.ball(coat, [x * .33,.4,-.06], [.08,.09,.05]); h.ball(shell, [x * .33,.4,-.02], [.045,.055,.04]); for (const q of [-.05,.03]) h.cyl(deep, [x * .3,.08 + q,.42], [.009,.3,.009], [0,.3 * x,1.57 + q * 4 * x]); h.ball(deep, [x * .17,.44,.28], [.07,.03,.04], [0,0,x * .3]); const f = s.part(x < 0 ? 'wingL' : 'wingR', [x * .27,.18,-.1], 'body'); for (let i = 0; i < 3; i++) f.ball(i % 2 ? '#b9f7e6' : glass, [x * (.22 + i * .13),.12 + i * .13,-.12 - i * .13], [.24 - i * .03,.03,.14], [0,x * .7,x * .7]); f.glow('#e6fffa', [x * .56,.5,-.45], .045); }
    const t = s.part('tail', [0,.02,-.78], 'body'); for (let i = 0; i < 4; i++) t.ball(i % 2 ? '#38a5b8' : coat, [0,.05 + i * i * .035,-.1 - i * .16], [.19 - i * .025,.18 - i * .025,.17]); for (const x of [-1,1]) t.ball(glass, [x * .2,.5,-.76], [.32,.04,.17], [.5,x * -.7,x * .35]);
    legs(s, coat, deep, .22, .38, .34, .1);
  },
  // A patchwork quilt draped over nobody, held together by thread and dreams.
  Quiltergeist(s) {
    const cloth = ['#f2a65a','#5b7fd1','#e56b8a','#f5e2b8','#5aa88f','#8f6bc4'];
    const b = s.part('body', [0,1.12,0]); b.ball('#3b2d57', [0,-.05,0], [.55,.55,.49]);
    for (let r = 0; r < 5; r++) { const n = 9, phi = .28 + r * .36, y = Math.cos(phi) * .6, rad = Math.sin(phi) * .6; for (let i = 0; i < n; i++) { const a = (i + (r % 2) * .5) / n * 6.283; if (r === 0 && i % 2) continue; b.box(cloth[(i * 2 + r * 3) % 6], [Math.sin(a) * rad,y,Math.cos(a) * rad * .92], [.4 * Math.sin(phi) + .07,.25,.05], [phi - 1.57,a,0]); } }
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, d = .5 + (i % 3) * .1; b.box(cloth[(i * 5 + 1) % 6], [Math.sin(a) * .56,-.42 - d / 2 + .12,Math.cos(a) * .52], [.29,d,.045], [-.2,a,0]); }
    for (const x of [-1,1]) { b.ball('#fff7e6', [x * .2,.12,.5], [.17,.19,.09]); b.ball(x < 0 ? '#2f9e8f' : '#3d3266', [x * .2,.12,.56], [.12,.12,.06]); if (x > 0) { for (const [p, q] of [[-.035,-.035],[.035,-.035],[-.035,.035],[.035,.035]]) b.ball('#fff7e6', [x * .2 + p,.12 + q,.615], .017); } else { b.ball('#141830', [x * .2,.12,.6], [.06,.07,.035]); b.glow('#ffffff', [x * .2 + .035,.17,.63], .022); } }
    for (let i = 0; i < 7; i++) { const x = (i - 3) * .06; b.box('#3d2352', [x,-.12 + x * x * 2.2,.6], [.055,.022,.03]); b.box('#3d2352', [x,-.12 + x * x * 2.2,.605], [.014,.085,.03]); }
    const h = s.part('head', [0,.55,-.02], 'body'); h.cone(cloth[1], [0,.16,0], [.24,.44,.22], [-.2,0,.25]); h.cone(cloth[2], [-.12,.4,-.05], [.12,.34,.12], [-.4,0,1.2]); h.glow('#ffe9a0', [-.3,.45,-.12], .085);
    for (const x of [-1,1]) { const a = s.part(x < 0 ? 'armL' : 'armR', [x * .55,-.04,.08], 'body'); a.box(cloth[x < 0 ? 0 : 4], [x * .14,-.03,.05], [.34,.24,.06], [0,0,-x * .35]); a.box(cloth[x < 0 ? 5 : 2], [x * .34,-.15,.09], [.2,.22,.06], [0,0,-x * .7]); }
    const t = s.part('tail', [0,-.5,-.3], 'body'); for (let i = 0; i < 4; i++) t.box(cloth[(i * 2 + 1) % 6], [Math.sin(i) * .05,-.08 - i * .06,-.12 - i * .19], [.34 - i * .06,.05,.22], [.35,0,0]); t.glow('#c7a6ff', [0,-.32,-.86], .06);
  },
  // Six-legged lava drake: black plates, glowing cracks, hammer tail.
  Cragmaw(s) {
    const rock = '#574468', plate = '#7a5f8c', hot = '#ff7a1f', heart = '#ffc53d', horn = '#e8d5bd';
    const b = s.part('body', [0,.74,0]); b.ball(rock, [0,0,.12], [.52,.42,.5]); b.ball(rock, [0,-.02,-.42], [.44,.37,.46]); b.glow(hot, [0,-.05,-.13], [.485,.36,.3]); b.ball('#6b4658', [0,-.2,.1], [.4,.28,.6]);
    for (let i = 0; i < 5; i++) { const z = .38 - i * .25; b.ball(plate, [0,.31 - Math.abs(i - 1.4) * .035,z], [.35 - i * .025,.15,.14], [.2,0,0]); b.cone(i % 2 ? hot : horn, [0,.54 - Math.abs(i - 1.4) * .045,z - .03], [.09,.3 - i * .025,.11], [-.45,0,0]); for (const x of [-1,1]) b.glow(hot, [x * (.37 - i * .015),.14,z + .12], [.035,.17,.02], [0,0,x * .8]); }
    const h = s.part('head', [0,.2,.6], 'body'); h.ball(rock, [0,.17,.06], [.4,.32,.38]); h.ball(plate, [0,.07,.42], [.31,.18,.27]); h.ball('#6b4658', [0,-.08,.36], [.28,.11,.27]); h.glow(hot, [0,-.005,.42], [.29,.025,.26]); for (const x of [-1,1]) { h.glow(heart, [x * .11,.17,.65], [.035,.025,.03]); for (const z of [.3,.44,.56]) h.cone(horn, [x * (.26 - (z - .3) * .35),.0,z], [.035,.11,.035], [Math.PI,0,0]); h.cone(horn, [x * .33,.4,-.1], [.1,.5,.1], [-.75,0,-x * .75]); h.cone(plate, [x * .43,.14,-.04], [.09,.34,.09], [-.6,0,-x * 1.3]); }
    face(h, .3, .31, .2, .1, '#ff922b', plate); h.cone(hot, [0,.5,.2], [.075,.26,.075], [.35,0,0]);
    for (const [n, z] of [['',.36],['2',-.62]]) for (const x of [-1,1]) { const f = s.part('leg' + ((x < 0) !== (n === '2') ? 'L' : 'R') + n, [x * .38,.62,z]); f.ball(rock, [x * .06,-.1,0], [.17,.25,.19]); f.cyl(plate, [x * .08,-.36,.02], [.13,.36,.14]); f.ball(rock, [x * .08,-.54,.08], [.17,.09,.22]); for (const k of [-.09,0,.09]) f.cone(horn, [x * .08 + k,-.56,.29], [.035,.13,.035], [1.57,0,0]); }
    for (const x of [-1,1]) { const f = s.part(x < 0 ? 'armL' : 'armR', [x * .42,-.12,-.13], 'body'); f.ball(rock, [x * .07,-.1,0], [.15,.23,.16]); f.cyl(plate, [x * .1,-.34,.02], [.11,.34,.12]); f.ball(rock, [x * .1,-.53,.06], [.15,.08,.2]); }
    const t = s.part('tail', [0,.04,-.82], 'body'); for (let i = 0; i < 4; i++) { t.ball(i % 2 ? plate : rock, [0,.02 + i * i * .04,-.08 - i * .19], [.23 - i * .03,.2 - i * .025,.18]); if (i) t.glow(hot, [0,.02 + i * i * .04,.01 - i * .19], [.2 - i * .03,.18 - i * .02,.03]); } t.box(plate, [0,.56,-.86], [.72,.32,.32], [.4,0,0]); for (const x of [-1,1]) { t.box(rock, [x * .38,.56,-.86], [.1,.4,.4], [.4,0,0]); t.glow(heart, [x * .435,.56,-.86], [.02,.12,.12], [.4,0,0]); }
  },
  // A manta-shaped sky creature with antlers and a comet tail.
  Galewing(s) {
    const top = '#3b66b5', mid = '#64a3ea', pale = '#f3f0ff', gold = '#ffd166', rose = '#ff8fa3';
    const b = s.part('body', [0,1.35,0]); b.ball(top, [0,.06,-.1], [.44,.27,.72]); b.ball(pale, [0,-.06,-.02], [.38,.23,.64]); for (let i = 0; i < 5; i++) b.ball(gold, [0,.33 - Math.abs(i - 2) * .02,.3 - i * .2], [.07 - i * .006,.035,.07]); for (const x of [-1,1]) for (let i = 0; i < 3; i++) b.box(mid, [x * .2,-.2,.24 - i * .11], [.16,.02,.035], [0,x * .4,x * .35]);
    const h = s.part('head', [0,.04,.56], 'body'); h.ball(top, [0,.1,.02], [.4,.3,.34]); h.ball(pale, [0,-.02,.13], [.35,.21,.3]); face(h, .15, .27, .23, .11, '#e8590c'); smile(h, -.03, .43, .1); cheeks(h, rose, .0, .37, .28);
    for (const x of [-1,1]) { h.cyl(gold, [x * .2,.5,-.06], [.035,.42,.035], [-.3,0,-x * .4]); h.cyl(gold, [x * .37,.72,-.13], [.028,.3,.028], [-.2,0,-x * .95]); h.cyl(gold, [x * .28,.82,-.14], [.028,.3,.028], [-.3,0,x * .05]); h.cyl(gold, [x * .17,.55,.07], [.025,.22,.025], [.7,0,-x * .1]); for (const [p, q, z] of [[.49,.8,-.16],[.27,.97,-.18],[.16,.63,.14]]) h.ball('#fff0b8', [x * p,q,z], .045); h.ball(mid, [x * .27,-.06,.36], [.06,.05,.22], [0,-x * .3,0]);
      const w = s.part(x < 0 ? 'wingL' : 'wingR', [x * .3,.06,-.05], 'body'); for (let i = 0; i < 6; i++) { const u = i / 5; w.ball(top, [x * (.14 + u * 1.05),.03 + u * u * .32,.03 - u * .32], [.27 - u * .08,.085 - u * .045,.52 - u * .33], [0,x * u * .5,x * u * .5]); w.ball(i % 2 ? mid : '#71a8e2', [x * (.14 + u * 1.05),.075 + u * u * .32,.03 - u * .32], [.2 - u * .06,.075 - u * .04,.38 - u * .24], [0,x * u * .5,x * u * .5]); } w.glow('#c9f2ff', [x * 1.24,.36,-.32], .055); for (const [p, z] of [[.42,.16],[.7,.02]]) w.ball(gold, [x * p,.16 + p * .06,z - .1], [.055,.035,.055]); }
    const t = s.part('tail', [0,0,-.74], 'body'); for (let i = 0; i < 8; i++) t.ball(i % 2 ? mid : top, [0,.02 + Math.sin(i * .7) * .05,-.06 - i * .15], [.12 - i * .01,.09 - i * .007,.12]); t.ball(rose, [0,.13,-1.22], [.05,.22,.2], [-.5,0,0]); t.glow(gold, [0,.05,-1.3], .07);
  },
  // Brass clockwork armadillo with a wind-up key.
  Cogadillo(s) {
    const brass = '#d9a441', bright = '#f4cf7a', steel = '#8296a8', dark = '#3d4a5c', teal = '#3fc1b0', cream = '#fff1d6';
    const gear = (p, at, r, c, turn, n = 10) => { p.cyl(c, at, [r,.07,r], turn); for (let i = 0; i < n; i++) { const a = i / n * 6.283, v = new THREE.Vector3(Math.cos(a) * r * 1.08, 0, Math.sin(a) * r * 1.08).applyEuler(new THREE.Euler(...turn, 'YZX')); p.ball(c, [at[0] + v.x, at[1] + v.y, at[2] + v.z], r * .17); } p.cyl(dark, at, [r * .3,.09,r * .3], turn); };
    const b = s.part('body', [0,.66,0]); b.ball(dark, [0,-.02,-.02], [.46,.38,.62]); b.ball(cream, [0,-.14,.1], [.38,.28,.52]);
    for (let i = 0; i < 6; i++) { const a = -.95 + i * .4, k = Math.cos(a); b.ball(i % 2 ? steel : '#9fb2c3', [0,.02 + k * .1,.0 - Math.sin(a) * .56], [.54 * (.55 + k * .45),.47 * (.6 + k * .4),.17]); b.ball(brass, [0,.03 + k * .1,.09 - Math.sin(a) * .56], [.545 * (.55 + k * .45),.475 * (.6 + k * .4),.045]); for (const x of [-.6,0,.6]) b.ball(bright, [Math.sin(x) * .53 * (.55 + k * .45),.03 + k * .1 + Math.cos(x) * .475 * (.6 + k * .4),.09 - Math.sin(a) * .56], .032); }
    for (const x of [-1,1]) { gear(b, [x * .53,.05,-.03], .22, brass, [0,0,1.57]); b.glow(teal, [x * .585,.05,-.03], [.03,.05,.05]); }
    const h = s.part('head', [0,.1,.6], 'body'); h.ball(steel, [0,.12,0], [.33,.31,.32]); h.ball(cream, [0,.04,.22], [.23,.18,.27]); h.ball(cream, [0,.0,.46], [.12,.1,.13]); h.ball(dark, [0,.05,.57], [.055,.045,.04]); smile(h, -.06, .53, .05); face(h, .19, .24, .16, .105, '#0ca678'); h.ball(brass, [0,.33,.1], [.24,.12,.2]); h.ball(bright, [0,.4,.2], [.06,.045,.05]);
    for (const x of [-1,1]) { h.cone(steel, [x * .24,.46,-.08], [.1,.34,.06], [-.3,0,-x * .35]); h.cone('#ffb59e', [x * .24,.45,-.045], [.06,.24,.045], [-.3,0,-x * .35]); }
    // the key turns by itself, so it is the "tail" joint's neighbour on the back
    const key = s.part('key', [0,.56,-.14], 'body'); key.cyl(dark, [0,.08,0], [.045,.24,.045]); for (const x of [-1,1]) key.ring(brass, [x * .15,.29,0], [.13,.13,.2]); key.ball(bright, [0,.24,0], .07);
    const t = s.part('tail', [0,-.02,-.62], 'body'); for (let i = 0; i < 5; i++) { t.ball(i % 2 ? brass : steel, [0,-.01 + i * i * .02,-.06 - i * .13], [.15 - i * .018,.14 - i * .017,.1]); } gear(t, [0,.32,-.72], .13, bright, [1.2,0,0], 8);
    for (const [n, x, z] of [['legL',-.27,.3],['legR',.27,.3],['legR2',-.27,-.34],['legL2',.27,-.34]]) { const f = s.part(n, [x,.42,z]); f.ball(brass, [0,-.04,0], .13); f.cyl(dark, [0,-.19,0], [.075,.24,.075]); f.ball(steel, [0,-.34,.05], [.14,.08,.19]); for (const k of [-.07,0,.07]) f.ball(cream, [k,-.36,.21], [.03,.03,.06]); }
  }
};

// Rare visitors, and the Hushling from the story.
Object.assign(HERO_DESIGNS, {
  Hushling(s) {
    const dark = '#2c2850', mid = '#453f7a', glow = '#bfe9ff', moon = '#fff2c0';
    const b = s.part('body', [0,1.15,0]); b.ball(dark, [0,.2,0], [.62,.58,.56]); for (let i = 0; i < 12; i++) { const a = i * .5236; b.ball(i % 2 ? mid : dark, [Math.cos(a) * .5,-.28,Math.sin(a) * .46], [.26,.34,.26]); } b.ring(mid, [0,-.5,0], [.62,.58,.5], [1.57,0,0]);
    for (const x of [-1,1]) { b.ball(moon, [x * .22,.18,.46], [.17,.2,.1]); b.ball('#1a1738', [x * .22,.16,.53], [.09,.12,.06]); b.glow('#ffffff', [x * .22 + .035,.22,.585], .03); b.ball('#ff9fc4', [x * .4,-.0,.42], [.08,.05,.05]); } smile(b, -.02, .57, .07); for (const [x, y] of [[.1,.62],[.2,.5],[.12,.42]]) b.glow(glow, [x,y,.36 + (.62 - y) * .7], [.025,.09,.02], [0,0,x * 6]);
    const h = s.part('head', [0,.74,0], 'body'); h.ring(mid, [0,.14,0], [.15,.15,.6]); h.ball(dark, [0,.0,0], [.2,.1,.2]); for (const x of [-1,1]) h.ball(mid, [x * .36,-.02,-.02], [.1,.26,.08], [0,0,-x * .8]);
    for (let k = 0; k < 6; k++) { const a = k * 1.047, t = s.part('ribbon' + k, [Math.cos(a) * .34,-.5,Math.sin(a) * .32], 'body'); for (let i = 0; i < 4; i++) t.ball(i % 2 ? mid : dark, [Math.sin(i + k) * .05,-.08 - i * .13,0], .12 - i * .022); t.glow(glow, [0,-.6,0], .035); }
    for (const x of [-1,1]) { const w = s.part(x < 0 ? 'wingL' : 'wingR', [x * .52,.12,-.1], 'body'); for (let i = 0; i < 3; i++) w.ball(i % 2 ? dark : mid, [x * (.16 + i * .15),.06 + i * .08,-.03], [.2,.13 - i * .02,.05], [0,0,x * (.3 + i * .2)]); }
  },
  Cometail(s) {
    const fur = '#4b3f9e', pale = '#efe6ff', star = '#ffe27a', glow = '#b9a0ff';
    const b = s.part('body', [0,.72,0]); b.ball(fur, [0,0,-.04], [.34,.33,.52]); b.ball(pale, [0,-.09,.16], [.26,.25,.34]); for (const [x, y, z] of [[.2,.24,.1],[-.22,.2,-.1],[.1,.31,-.24],[-.08,.32,.02],[.26,.1,-.3]]) b.glow(star, [x,y,z], .035);
    const h = s.part('head', [0,.3,.42], 'body'); h.ball(fur, [0,.2,.04], [.4,.34,.35]); h.ball(pale, [0,.07,.3], [.2,.13,.2]); h.ball('#221a4a', [0,.12,.49], [.05,.04,.03]); smile(h, .01, .46, .06); face(h, .26, .31, .17, .105, '#e8590c'); h.glow(star, [0,.47,.27], [.09,.13,.04], [0,0,0], new THREE.OctahedronGeometry(1));
    for (const x of [-1,1]) { h.cone(fur, [x * .3,.62,-.04], [.17,.62,.1], [0,0,-x * .4]); h.cone(glow, [x * .3,.58,.03], [.1,.42,.05], [0,0,-x * .4]); h.cone(pale, [x * .4,.08,.04], [.12,.32,.1], [0,0,x * 2]); }
    const t = s.part('tail', [0,.08,-.5], 'body'); for (let i = 0; i < 9; i++) for (const x of i > 3 ? [-1,0,1] : [0]) (i > 6 ? t.glow : t.ball)(i > 6 ? star : i % 2 ? glow : '#7a68d8', [x * (i - 3) * .09,.06 + i * .11,-.1 - i * .14], .2 - Math.abs(i - 4) * .022);
    legs(s, fur, pale, .18, .3, .56, .085);
  },
  Lumawhale(s) {
    const top = '#2a4b9b', belly = '#dff4ff', lamp = '#ffe89a', spot = '#6fe0ff';
    const b = s.part('body', [0,.95,0]); b.ball(top, [0,.05,-.05], [.72,.6,.86]); b.ball(belly, [0,-.14,.1], [.62,.45,.76]); for (let i = 0; i < 5; i++) b.ring('#a9cfe8', [0,-.36,.52 - i * .2], [.4 - i * .03,.05,.05]); for (let i = 0; i < 7; i++) for (const x of [-1,1]) b.glow(spot, [x * (.66 - Math.abs(i - 3) * .05),.16,.4 - i * .2], [.03,.055,.055]);
    face(b, .1, .66, .36, .13, '#0b7285'); smile(b, -.12, .83, .16); cheeks(b, '#ff9fb5', -.06, .72, .5); b.ball('#1a2f66', [0,.62,-.1], [.12,.05,.12]);
    const h = s.part('head', [0,.5,.55], 'body'); for (let i = 0; i < 6; i++) h.ball(top, [0,.08 + i * .1,.02 + i * i * .018], .055); h.glow(lamp, [0,.66,.6], .16); h.ring(top, [0,.56,.56], [.09,.09,.09]);
    for (const x of [-1,1]) { const w = s.part(x < 0 ? 'armL' : 'armR', [x * .62,-.18,.12], 'body'); for (let i = 0; i < 4; i++) w.ball(i % 2 ? '#3a62bb' : top, [x * (.12 + i * .15),-.05 - i * .07,-i * .07], [.2,.07,.25 - i * .035], [0,x * .3,-x * .4]); }
    const t = s.part('tail', [0,.05,-.82], 'body'); for (let i = 0; i < 4; i++) t.ball(top, [0,.02 + i * .07,-.06 - i * .16], [.34 - i * .065,.3 - i * .06,.17]); for (const x of [-1,1]) { t.ball(top, [x * .3,.36,-.72], [.36,.06,.2], [.3,-x * .5,x * .2]); t.glow(spot, [x * .56,.42,-.78], .05); }
  },
  Octember(s) {
    const skin = '#d8452c', dark = '#7a1f2b', hot = '#ffb347', coal = '#3a2430';
    const b = s.part('body', [0,1.05,0]); b.ball(skin, [0,.24,-.08], [.56,.6,.54]); b.ball(skin, [0,-.12,.08], [.5,.36,.46]); for (const [x, y, z, r] of [[.3,.6,.1,.1],[-.34,.5,.06,.08],[.06,.78,-.1,.11],[-.14,.68,.2,.07],[.42,.3,.14,.07]]) b.glow(hot, [x,y,z], [r,r * .7,r * .8]); face(b, .02, .42, .21, .15, '#f59f00', dark); smile(b, -.2, .52, .11); cheeks(b, hot, -.13, .47, .34);
    const h = s.part('head', [0,.84,-.08], 'body'); for (let i = 0; i < 6; i++) h.glow(i % 2 ? '#ffe066' : '#ff7a1f', [Math.sin(i * 1.05) * .15,.1,Math.cos(i * 1.05) * .15], [.1,.42 + i % 2 * .16,.1], [Math.cos(i * 1.05) * .3,0,-Math.sin(i * 1.05) * .3], CONE);
    for (let k = 0; k < 6; k++) { const a = k * 1.047 + .52, t = s.part('ribbon' + k, [Math.cos(a) * .34,-.28,Math.sin(a) * .32], 'body'); for (let i = 0; i < 6; i++) { const r = i * .13; t.ball(i % 2 ? dark : skin, [Math.cos(a) * r,-.08 - Math.sin(i * .55) * .5 + (i > 3 ? (i - 3) * .13 : 0),Math.sin(a) * r], .15 - i * .014); } }
    for (const x of [-1,1]) { const a = s.part(x < 0 ? 'armL' : 'armR', [x * .5,.02,.14], 'body'); for (let i = 0; i < 5; i++) a.ball(i % 2 ? dark : skin, [x * (.08 + i * .1),i * i * .035,.04 + i * .03], .12 - i * .01); a.ball(coal, [x * .54,.76,.16], .16); a.glow(hot, [x * .54,.76,.27], [.1,.1,.07]); }
  },
  Jackalfrost(s) {
    const fur = '#e8f0ff', shade = '#a9bbe8', ice = '#8fdcff', navy = '#2c3566';
    const b = s.part('body', [0,.7,0]); b.ball(fur, [0,.02,-.14], [.4,.42,.5]); b.ball(fur, [0,.08,.2], [.32,.36,.32]); for (let i = 0; i < 8; i++) b.cone(i % 2 ? fur : shade, [Math.sin(i * .785) * .26,.24,.3 + Math.cos(i * .785) * .14], [.13,.36,.11], [2.6 * Math.cos(i * .785) * .3 + 3.1,0,Math.sin(i * .785) * .7]);
    const h = s.part('head', [0,.42,.32], 'body'); h.ball(fur, [0,.18,.06], [.36,.34,.35]); h.ball('#ffffff', [0,.05,.32], [.18,.13,.14]); h.ball(navy, [0,.13,.45], [.05,.035,.03]); smile(h, .01, .43, .055); face(h, .24, .32, .17, .11, '#4263eb', navy);
    for (const x of [-1,1]) { h.ball(fur, [x * .2,.72,-.1], [.1,.42,.07], [-.25,0,-x * .22]); h.ball('#ffb7cf', [x * .2,.72,-.04], [.055,.32,.04], [-.25,0,-x * .22]); h.ball(navy, [x * .28,1.05,-.2], [.07,.12,.06], [-.25,0,-x * .22]); for (const [p, q, r, l] of [[.34,.62,-.7,.5],[.54,.86,-.2,.36],[.58,.7,-1.4,.3]]) h.cone(ice, [x * p,q,.04], [.045,l,.045], [0,0,x * r]); }
    const t = s.part('tail', [0,.1,-.6], 'body'); t.ball('#ffffff', [0,.05,-.05], .19); for (let i = 0; i < 4; i++) t.cone(ice, [Math.sin(i * 1.57) * .12,.08 + Math.cos(i * 1.57) * .12,-.2], [.05,.3,.05], [-1.6,0,0]);
    for (const [n, x, z, big] of [['legL',-.2,.26,0],['legR',.2,.26,0],['legR2',-.27,-.34,1],['legL2',.27,-.34,1]]) { const f = s.part(n, [x,.5,z]); f.ball(big ? shade : fur, [0,big ? -.08 : -.16,0], big ? [.17,.25,.24] : [.095,.26,.1]); f.ball(navy, [0,-.42,.09], [.1,.075,big ? .26 : .15]); }
  },
  Mumblemoss(s) {
    const rock = '#8d8a80', dark = '#66645e', moss = '#7cc44a', deep = '#4b9440', cap = '#e0574f';
    const b = s.part('body', [0,.95,0]); b.ball(rock, [0,0,0], [.74,.68,.6]); b.ball(dark, [-.3,-.3,.12], [.4,.34,.42]); b.ball(dark, [.36,-.18,.02], [.36,.36,.46]); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = Math.sqrt(i / 16) * .6; b.ball(i % 2 ? moss : deep, [Math.cos(a) * r,.62 - r * r * .75,Math.sin(a) * r * .8 - .04], [.25,.14,.23]); }
    face(b, .08, .5, .24, .13, '#5c940d', deep); smile(b, -.16, .59, .14); b.ball(moss, [0,-.3,.54], [.24,.17,.1]); b.ball(deep, [.02,-.44,.5], [.14,.13,.09]);
    const h = s.part('head', [0,.62,-.04], 'body'); for (const [x, z, k] of [[-.26,.04,1],[.18,-.12,.72],[.02,.2,.5]]) { h.cyl('#fff1d6', [x,.16 * k,z], [.08 * k,.38 * k,.08 * k]); h.ball(cap, [x,.38 * k,z], [.27 * k,.17 * k,.27 * k]); for (let i = 0; i < 4; i++) h.ball('#fff6e6', [x + Math.cos(i * 1.57) * .15 * k,.47 * k,z + Math.sin(i * 1.57) * .15 * k], .045 * k); }
    for (const x of [-1,1]) { const a = s.part(x < 0 ? 'armL' : 'armR', [x * .72,.06,.06], 'body'); a.ball(dark, [x * .07,-.12,.02], [.17,.24,.18]); a.ball(rock, [x * .13,-.46,.08], [.25,.25,.25]); a.ball(moss, [x * .15,-.28,.06], [.2,.08,.19]); const f = s.part(x < 0 ? 'legL' : 'legR', [x * .32,.42,0]); f.ball(dark, [0,-.12,0], [.22,.22,.22]); f.ball(rock, [0,-.31,.08], [.26,.12,.31]); }
  }
});

// A creature made in the creature maker, built from the parts that were picked.
function custom(s, k) {
  const { c1, c2, c3 } = k, up = k.legs === 'none' ? .42 : k.legs === 'two' ? .3 : .22, long = k.body === 'long', tall = k.body === 'tall', snake = k.body === 'snake', y = (tall ? .85 : .68) + up;
  const b = s.part('body', [0,y,0]), size = { round:[.52,.5,.52], long:[.4,.38,.68], tall:[.44,.64,.42], snake:[.36,.36,.36], rock:[.62,.5,.52] }[k.body];
  b.ball(c1, [0,0,0], size); b.ball(c2, [0,-size[1] * .14,size[2] * .22], [size[0] * .8,size[1] * .82,size[2] * .84]);
  if (snake) for (let i = 1; i < 8; i++) { b.ball(i % 2 ? c2 : c1, [Math.sin(i * .9) * .26,-i * .05,-i * .2], .36 - i * .03); } if (k.body === 'rock') for (const [x, q, z] of [[-.4,.25,0],[.42,.1,-.1],[.1,.38,-.2]]) b.ball(c3, [x,q,z], [.24,.2,.24]);
  const top = (x, z) => size[1] * Math.sqrt(Math.max(0, 1 - (x / size[0]) ** 2 - (z / size[2]) ** 2)) * .97;
  if (k.marks === 'spots') for (const [x, z] of [[.18,-.1],[-.2,-.2],[.02,-.32],[.26,.12],[-.28,.06]]) b.ball(c3, [x,top(x, z),z], [.09,.05,.09]); if (k.marks === 'stripes') for (let i = 0; i < 4; i++) { const z = .12 - i * .15; b.ball(c3, [0,top(0, z) - .02,z], [size[0] * .62,.06,.045]); } if (k.marks === 'glow') for (let i = 0; i < 4; i++) for (const x of [-1,1]) { const z = .24 - i * .15; b.glow(c3, [x * size[0] * .9 * Math.sqrt(Math.max(.1, 1 - (z / size[2]) ** 2)),.06,z], .055); }
  const h = s.part('head', [0,size[1] * (long ? .55 : .8),long || snake ? size[2] * .8 : .08], 'body'); h.ball(c1, [0,.24,.04], [.45,.4,.4]); h.ball(c2, [0,.11,.3], [.23,.16,.18]); h.ball('#2a2140', [0,.19,.47], [.05,.04,.035]);
  const eye = { round:[.125,null], fierce:[.11,c3], sleepy:[.12,null] }[k.eyes]; face(h, .3, .36, .19, eye[0], c3, eye[1]); if (k.eyes === 'sleepy') for (const x of [-1,1]) h.ball(c1, [x * .19,.4,.39], [.14,.09,.1]); smile(h, .06, .46, .08); cheeks(h, '#ffa3b1', .13, .42, .3);
  for (const x of [-1,1]) {
    if (k.ears === 'cat') { h.cone(c1, [x * .28,.66,0], [.16,.4,.1], [0,0,-x * .3]); h.cone(c3, [x * .28,.62,.06], [.09,.26,.05], [0,0,-x * .3]); } if (k.ears === 'bunny') { h.ball(c1, [x * .19,.92,-.04], [.11,.42,.08], [0,0,-x * .18]); h.ball(c3, [x * .19,.92,.03], [.06,.3,.04], [0,0,-x * .18]); }
    if (k.ears === 'horns') for (let i = 0; i < 5; i++) h.ball(c3, [x * (.26 + i * .06),.56 + i * .09,-.02 - i * .02 + (i > 2 ? .06 : 0)], .1 - i * .014); if (k.ears === 'antlers') { h.cyl(c3, [x * .26,.74,-.04], [.035,.4,.035], [0,0,-x * .4]); h.cyl(c3, [x * .44,.9,-.04], [.03,.26,.03], [0,0,-x * 1.1]); h.cyl(c3, [x * .3,1,-.04], [.028,.24,.028], [0,0,x * .1]); }
    if (k.ears === 'fins') { h.cone(c3, [x * .5,.32,-.05], [.22,.42,.05], [0,0,-x * 1.2]); } if (k.ears === 'antennae') { h.cyl('#2a2140', [x * .2,.78,0], [.02,.42,.02], [0,0,-x * .4]); h.glow(c3, [x * .29,1,0], .09); }
    if (k.wings !== 'none') { const w = s.part(x < 0 ? 'wingL' : 'wingR', [x * size[0] * .75,size[1] * .45,-.12], 'body'); if (k.wings === 'feather') for (let i = 0; i < 5; i++) w.ball(i % 2 ? c2 : c3, [x * (.16 + i * .16),.12 + i * .07 - (i > 3 ? .06 : 0),-.05 - i * .03], [.2,.3 - i * .03,.06], [0,0,-x * (1.1 - i * .12)]); if (k.wings === 'butterfly') { w.ball(c3, [x * .46,.32,-.05], [.44,.34,.035], [0,x * .3,x * .5]); w.ball(c2, [x * .46,.33,-.02], [.28,.2,.035], [0,x * .3,x * .5]); w.ball(c3, [x * .34,-.08,-.07], [.28,.24,.035], [0,x * .3,-x * .5]); } if (k.wings === 'dragon') { for (let i = 0; i < 3; i++) { w.cone(c3, [x * (.3 + i * .16),.16 + i * .06,-.04 - i * .02], [.2,.72 - i * .08,.035], [0,0,-x * (1 + i * .22)]); } w.cyl(c1, [x * .32,.32,-.03], [.04,.72,.04], [0,0,-x * 1.05]); } }
    if (k.legs === 'two') { const f = s.part(x < 0 ? 'legL' : 'legR', [x * .22,up + .22,0]); f.ball(c1, [0,-.2,0], [.15,.27,.17]); f.ball(c3, [0,-up - .12,.1], [.17,.09,.25]); const a = s.part(x < 0 ? 'armL' : 'armR', [x * size[0] * .88,.12,.1], 'body'); a.ball(c1, [x * .08,-.15,.06], [.1,.23,.11], [0,0,x * .4]); a.ball(c3, [x * .15,-.33,.09], .085); }
  }
  if (k.legs === 'four') legs(s, c1, c3, size[0] * .58, size[2] * .55, up + .36, .12); if (k.legs === 'none') for (let i = 0; i < 5; i++) { const a = i * 1.257; b.cone(i % 2 ? c1 : c2, [Math.cos(a) * size[0] * .5,-size[1] * .95,Math.sin(a) * size[2] * .5], [.13,.4,.13], [Math.PI,0,0]); }
  const t = s.part('tail', [0,snake ? -.38 : -.02,snake ? -1.5 : -size[2] * .92], 'body');
  if (k.tail === 'fluffy') for (let i = 0; i < 5; i++) t.ball(i > 3 ? c3 : c1, [0,.06 + i * .12,-.1 - i * .09], .14 + Math.sin(i * .8) * .09); if (k.tail === 'fish') { t.ball(c1, [0,.05,-.16], [.13,.12,.25]); for (const x of [-1,1]) t.ball(c3, [x * .16,.18,-.42], [.26,.05,.15], [.5,-x * .6,x * .5]); }
  if (k.tail === 'spikes') for (let i = 0; i < 5; i++) { t.ball(c1, [0,.02 + i * .03,-.08 - i * .14], .15 - i * .022); t.cone(c3, [0,.18 + i * .02,-.08 - i * .14], [.05,.2,.05], [-.4,0,0]); } if (k.tail === 'flame') { t.glow(c3, [0,.24,-.16], [.16,.6,.16], [-.6,0,0], CONE); t.glow('#fff3b0', [0,.17,-.12], [.09,.36,.1], [-.6,0,0], CONE); } if (k.tail === 'bolt') for (let i = 0; i < 4; i++) t.box(c3, [(i % 2 ? .07 : -.07),.05 + i * .17,-.08 - i * .09], [.24 + i * .06,.12,.07], [0,0,i % 2 ? .75 : -.75]);
  if (k.extra === 'mane') for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; h.cone(c3, [Math.cos(a) * .42,.22 + Math.sin(a) * .4,-.1], [.14,.36,.1], [0,0,a - 1.57]); } if (k.extra === 'gem') h.glow(c3, [0,.55,.33], [.08,.12,.06], [0,0,0], new THREE.OctahedronGeometry(1)); if (k.extra === 'crown') for (let i = 0; i < 7; i++) h.cone('#ffc832', [Math.sin(i * .9) * .24,.68,Math.cos(i * .9) * .22], [.08,.24,.08]);
  if (k.extra === 'shell') { b.ball(c3, [0,size[1] * .3,-.1], [size[0] * 1.02,size[1] * .92,size[2] * .84]); for (const [x, z] of [[0,-.1],[.22,-.2],[-.22,-.2],[0,-.36]]) b.ball(c2, [x,size[1] * (1.18 - (x * x + z * z) * 1.6),z], [.12,.06,.12]); } if (k.extra === 'flower') { for (let i = 0; i < 6; i++) h.ball(c3, [.24 + Math.cos(i * 1.047) * .11,.6,.14 + Math.sin(i * 1.047) * .11], [.09,.04,.09]); h.ball('#ffe066', [.24,.63,.14], .06); }
}

const DEFAULTS = { stage:2 };
// A creature by name. Anything without its own design uses the design for its type.
export function creature(name, size = 1, edge = false) {
  const p = { ...DEFAULTS, ...POKEMON[name] }, s = new Sculpt();
  if (p.look) custom(s, p.look); else (HERO_DESIGNS[p.design || name] || DESIGNS[p.type] || DESIGNS.Water)(s, p.stage);
  const holder = new THREE.Group(), { group, joints, mats } = s.build(edge);
  group.scale.setScalar([.95, 1.15, 1.4][p.stage - 1]); holder.scale.setScalar(size); holder.add(group);
  const base = Object.fromEntries(Object.entries(joints).map(([k, j]) => [k, j.position.clone()]));
  holder.userData = { name, type:p.type, stage:p.stage, group, joints, base, mats, seed:Math.random() * 9, floats:p.look ? p.look.legs === 'none' : p.type === 'Ghost' || p.type === 'Psychic' || p.style === 'dive', soars:p.style === 'dive', height:[1.7, 2.3, 3][p.stage - 1] * size };
  return holder;
}
// speed: 0 standing, 1 walking or running
export function pose(c, t, speed = 0) {
  const { joints:j, base, floats, seed, group } = c.userData, k = t + seed, swing = Math.sin(k * 11) * .7 * speed;
  j.body.position.y = base.body.y + (floats ? Math.sin(k * 1.8) * .1 : Math.sin(k * 2.6) * .018 + Math.abs(Math.sin(k * 11)) * .09 * speed);
  j.body.scale.set(1, 1 + Math.sin(k * 2.6) * .016, 1);
  if (j.head) { j.head.rotation.z = Math.sin(k * .9) * .05; j.head.rotation.y = Math.sin(k * .55) * .18 * (1 - speed); j.head.rotation.x = Math.sin(k * 2.6) * .03; }
  if (j.tail) { j.tail.rotation.y = Math.sin(k * (3 + speed * 5)) * .3; }
  for (const [n, d] of [['legL',1],['legR',-1],['legL2',1],['legR2',-1]]) if (j[n]) j[n].rotation.x = swing * d;
  if (j.armL) { j.armL.rotation.x = Math.sin(k * 2.2) * .12 + swing; j.armR.rotation.x = -Math.sin(k * 2.2) * .12 - swing; }
  if (j.wingL) { const w = Math.sin(k * (speed ? 14 : 2.4)) * (speed ? .35 : .08) + .05; j.wingL.rotation.z = -w; j.wingR.rotation.z = w; }
  if (c.userData.soars) { const w = Math.sin(k * (speed ? 5 : 2)) * .22; j.wingL.rotation.z = -w; j.wingR.rotation.z = w; }
  if (j.key) j.key.rotation.y = k * 1.6;
  for (let i = 0; i < 6; i++) if (j['ribbon' + i]) { j['ribbon' + i].rotation.x = Math.sin(k * 1.9 + i) * .22; j['ribbon' + i].rotation.z = Math.cos(k * 1.6 + i * 2) * .18; }
  group.rotation.x = speed * .06;
}
export function tint(c, colour, amount) {
  const m = c.userData.mats[0]; m.emissive.set(colour); m.emissiveIntensity = amount;
}

export function person({ coat = '#1fb6a6', hair = '#2b2f55', skin = '#d29a73', trousers = '#2c355e', hat, bag } = {}, edge = false) {
  const s = new Sculpt(), b = s.part('body', [0,.98,0]);
  b.ball(coat, [0,.04,0], [.33,.4,.25]); b.cyl(coat, [0,-.2,0], [.31,.24,.24]); b.cyl('#ffffff', [0,.34,0], [.17,.09,.16]); b.cyl('#ffffff', [0,-.03,.235], [.025,.5,.02]); b.cyl(trousers, [0,-.33,0], [.29,.12,.22]);
  if (bag) { b.box(bag, [0,.03,-.32], [.44,.5,.24]); b.box('#fff3bf', [0,-.06,-.45], [.26,.18,.05]); for (const x of [-.2,.2]) b.box(bag, [x,.12,.2], [.08,.5,.08], [.2,0,0]); }
  const h = s.part('head', [0,.42,0], 'body'); h.ball(skin, [0,.32,0], [.4,.39,.37]); for (const x of [-1,1]) { h.ball(skin, [x * .39,.29,0], [.07,.1,.07]); h.ball('#ffffff', [x * .15,.32,.335], [.085,.105,.05]); h.ball('#2a2140', [x * .145,.315,.365], [.055,.08,.04]); h.glow('#ffffff', [x * .145 + .02,.35,.402], .018); h.box(hair, [x * .15,.46,.35], [.13,.03,.04], [0,0,-x * .1]); }
  h.ball(skin, [0,.25,.38], .035); smile(h, .16, .35, .06); cheeks(h, '#e8836b', .2, .31, .23);
  h.ball(hair, [0,.42,-.07], [.44,.37,.41]); for (let i = 0; i < 5; i++) h.ball(hair, [-.26 + i * .13,.55,.25], [.11,.13,.1], [.5,0,(i - 2) * .25]); for (const x of [-1,1]) h.ball(hair, [x * .36,.28,-.06], [.1,.24,.2]);
  if (hat) { h.ball(hat, [0,.56,-.03], [.45,.29,.43]); h.ball(hat, [0,.54,.36], [.3,.045,.26], [.12,0,0]); h.ball('#ffffff', [0,.65,.32], [.13,.12,.06]); h.ball('#ffffff', [0,.85,-.03], .05); }
  for (const [x, a, l] of [[-1,'armL','legL'],[1,'armR','legR']]) {
    const arm = s.part(a, [x * .32,.2,0], 'body'); arm.ball(coat, [x * .05,-.13,0], [.115,.22,.125], [0,0,x * .22]); arm.cyl(skin, [x * .1,-.32,0], [.07,.2,.07], [0,0,x * .15]); arm.ball(skin, [x * .12,-.44,.01], .09);
    const leg = s.part(l, [x * .15,.64,0]); leg.cyl(trousers, [0,-.24,0], [.125,.52,.13]); leg.ball('#f4f4fa', [0,-.55,.07], [.14,.1,.22]); leg.box('#e8504f', [0,-.6,.07], [.2,.035,.34]);
  }
  const { group, joints, mats } = s.build(edge), holder = new THREE.Group(); holder.add(group);
  const base = Object.fromEntries(Object.entries(joints).map(([k, j]) => [k, j.position.clone()]));
  holder.userData = { group, joints, base, mats, seed:Math.random() * 9, height:2.3 };
  return holder;
}
