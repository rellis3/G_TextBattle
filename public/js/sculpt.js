// Original creatures and people, sculpted from smooth shapes in code. All face +z with feet at y = 0.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';

const BALL = new THREE.SphereGeometry(1, 28, 20), CONE = new THREE.ConeGeometry(1, 1, 22), CYL = new THREE.CylinderGeometry(1, 1, 1, 22), BOX = new THREE.BoxGeometry(1, 1, 1);
const TUBE = new THREE.TorusGeometry(1, .22, 10, 26);
const solid = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.62 });
const bright = new THREE.MeshBasicMaterial({ vertexColors:true, toneMapped:false });
export const box = BOX, ball = BALL, cone = CONE, cyl = CYL;

export function piece(geo, colour, pos, size, rot = [0,0,0]) {
  const g = geo.clone(), s = typeof size === 'number' ? [size,size,size] : size, c = new THREE.Color(colour);
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot, 'YZX')), new THREE.Vector3(...s)));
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
    return { ball:put(BALL), cone:put(CONE), cyl:put(CYL), box:put(BOX), ring:put(TUBE), glow:(c, p, s, r, geo = BALL) => { brightList.push(piece(geo, c, p, s, r)); } };
  }
  build() {
    const group = new THREE.Group(), joints = {}, mats = [solid.clone(), bright.clone()];
    for (const [name, p] of Object.entries(this.parts)) {
      const j = joints[name] = new THREE.Group();
      j.position.set(...p.pivot);
      [p.solidList, p.brightList].forEach((list, i) => { if (list.length) { const m = new THREE.Mesh(merge(list), mats[i]); m.castShadow = !i; m.receiveShadow = !i; j.add(m); } });
      (joints[p.parent] || group).add(j);
    }
    return { group, joints, mats };
  }
}

function face(h, y, z, gap, size, iris = '#3b5bdb', brow) {
  for (const x of [-1, 1]) {
    h.ball('#ffffff', [x * gap, y, z], [size, size * 1.2, size * .55], [0, x * .18, 0]);
    h.ball(iris, [x * gap * .96, y - .01, z + size * .28], [size * .7, size * .9, size * .4], [0, x * .18, 0]);
    h.ball('#141830', [x * gap * .95, y - .01, z + size * .42], [size * .45, size * .62, size * .34]);
    h.glow('#ffffff', [x * gap * .95 + size * .2, y + size * .36, z + size * .72], size * .2);
    if (brow) h.box(brow, [x * gap, y + size * 1.25, z + size * .1], [size * 1.7, size * .4, size * .5], [0, 0, -x * -.35]);
  }
}
const smile = (h, y, z, w = .09) => h.ring('#4a1f2e', [0, y, z], [w, w * .45, .05]);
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

const DEFAULTS = { stage:2 };
// A creature by name. Anything without its own design uses the design for its type.
export function creature(name, size = 1) {
  const p = { ...DEFAULTS, ...POKEMON[name] }, s = new Sculpt();
  (DESIGNS[p.type] || DESIGNS.Water)(s, p.stage);
  const holder = new THREE.Group(), { group, joints, mats } = s.build();
  group.scale.setScalar([.95, 1.15, 1.4][p.stage - 1]); holder.scale.setScalar(size); holder.add(group);
  const base = Object.fromEntries(Object.entries(joints).map(([k, j]) => [k, j.position.clone()]));
  holder.userData = { name, type:p.type, stage:p.stage, group, joints, base, mats, seed:Math.random() * 9, floats:p.type === 'Ghost' || p.type === 'Psychic', height:[1.7, 2.3, 3][p.stage - 1] * size };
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
  for (let i = 0; i < 6; i++) if (j['ribbon' + i]) { j['ribbon' + i].rotation.x = Math.sin(k * 1.9 + i) * .22; j['ribbon' + i].rotation.z = Math.cos(k * 1.6 + i * 2) * .18; }
  group.rotation.x = speed * .06;
}
export function tint(c, colour, amount) {
  const m = c.userData.mats[0]; m.emissive.set(colour); m.emissiveIntensity = amount;
}

export function person({ coat = '#1fb6a6', hair = '#2b2f55', skin = '#d29a73', trousers = '#2c355e', hat, bag } = {}) {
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
  const { group, joints, mats } = s.build(), holder = new THREE.Group(); holder.add(group);
  const base = Object.fromEntries(Object.entries(joints).map(([k, j]) => [k, j.position.clone()]));
  holder.userData = { group, joints, base, mats, seed:Math.random() * 9, height:2.3 };
  return holder;
}
