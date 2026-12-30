// Original creatures and people, sculpted from smooth shapes in code. All face +z with feet at y = 0.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';

const BALL = new THREE.SphereGeometry(1, 20, 14),
  CONE = new THREE.ConeGeometry(1, 1, 16),
  CYL = new THREE.CylinderGeometry(1, 1, 1, 18),
  BOX = new THREE.BoxGeometry(1, 1, 1);
const TUBE = new THREE.TorusGeometry(1, 0.22, 10, 26);
// Cartoon shading: three clean bands of light, plus a soft glow around the edge of every shape.
const bands = new THREE.DataTexture(
  new Uint8Array([118, 118, 118, 255, 196, 196, 196, 255, 255, 255, 255, 255, 255, 255, 255, 255]),
  4,
  1
);
bands.magFilter = bands.minFilter = THREE.NearestFilter;
bands.needsUpdate = true;
const solid = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: bands });
const edgeLight = s => {
  s.fragmentShader = s.fragmentShader.replace(
    '#include <opaque_fragment>',
    `float edge = 1. - max(dot(normalize(vViewPosition), normal), 0.); outgoingLight += diffuseColor.rgb * smoothstep(.62, .9, edge) * .42 + vec3(1.) * smoothstep(.8, 1., edge) * .1;
#include <opaque_fragment>`
  );
};
solid.onBeforeCompile = edgeLight;
const rim = new THREE.MeshBasicMaterial({ color: '#1b1a38', side: THREE.BackSide }),
  goldRim = new THREE.MeshBasicMaterial({ color: '#f5b301', side: THREE.BackSide, toneMapped: false });
rim.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace(
    '#include <begin_vertex>',
    'vec3 transformed = position + normalize(normal) * .017;'
  );
};
goldRim.onBeforeCompile = rim.onBeforeCompile;
const bright = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
export const box = BOX,
  ball = BALL,
  cone = CONE,
  cyl = CYL;

export function piece(geo, colour, pos, size, rot = [0, 0, 0]) {
  const g = geo.clone(),
    s = typeof size === 'number' ? [size, size, size] : size,
    c = new THREE.Color(colour);
  g.applyMatrix4(
    new THREE.Matrix4().compose(
      new THREE.Vector3(...pos),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot, 'YZX')),
      new THREE.Vector3(...s)
    )
  );
  if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); // so any two shapes can be merged
  const n = g.attributes.position.count,
    a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
export const merge = list => mergeGeometries(list);

// A part is a joint that can move by itself. Shapes are placed relative to the joint.
class Sculpt {
  constructor() {
    this.parts = {};
  }
  part(name, pivot = [0, 0, 0], parent) {
    const solidList = [],
      brightList = [];
    this.parts[name] = { pivot, parent, solidList, brightList };
    const put = geo => (c, p, s, r) => {
      solidList.push(piece(geo, c, p, s, r));
    };
    return {
      ball: put(BALL),
      cone: put(CONE),
      cyl: put(CYL),
      box: put(BOX),
      ring: put(TUBE),
      grin: put(GRIN),
      glow: (c, p, s, r, geo = BALL) => {
        brightList.push(piece(geo, c, p, s, r));
      }
    };
  }
  // edge draws a thin dark rim around every shape, for a cartoon look close up.
  build(edge) {
    const group = new THREE.Group(),
      joints = {},
      mats = [solid.clone(), bright.clone()];
    mats[0].onBeforeCompile = edgeLight;
    for (const [name, p] of Object.entries(this.parts)) {
      const j = (joints[name] = new THREE.Group());
      j.position.set(...p.pivot);
      [p.solidList, p.brightList].forEach((list, i) => {
        if (list.length) {
          const m = new THREE.Mesh(merge(list), mats[i]);
          m.castShadow = !i;
          m.receiveShadow = !i;
          j.add(m);
          if (edge && !i) j.add(new THREE.Mesh(m.geometry, edge === 'gold' ? goldRim : rim));
        }
      });
      (joints[p.parent] || group).add(j);
    }
    return { group, joints, mats };
  }
}

function face(h, y, z, gap, size, iris = '#3b5bdb', brow) {
  for (const x of [-1, 1]) {
    h.ball('#ffffff', [x * gap, y, z], [size, size * 1.2, size * 0.55], [0, x * 0.18, 0]);
    h.ball(iris, [x * gap * 0.96, y - 0.01, z + size * 0.28], [size * 0.7, size * 0.9, size * 0.4], [0, x * 0.18, 0]);
    h.ball(
      new THREE.Color(iris).offsetHSL(0.02, 0.05, 0.2),
      [x * gap * 0.96, y - size * 0.38, z + size * 0.36],
      [size * 0.5, size * 0.46, size * 0.36],
      [0, x * 0.18, 0]
    );
    h.ball('#141830', [x * gap * 0.95, y + size * 0.06, z + size * 0.42], [size * 0.43, size * 0.58, size * 0.34]);
    h.glow('#ffffff', [x * gap * 0.95 + size * 0.2, y + size * 0.4, z + size * 0.7], size * 0.25);
    h.glow('#ffffff', [x * gap * 0.95 - size * 0.2, y - size * 0.34, z + size * 0.7], size * 0.11);
    h.ball(
      '#141830',
      [x * gap, y + size * 0.98, z + size * 0.1],
      [size * 1.02, size * 0.22, size * 0.52],
      [0, x * 0.18, x * -0.12]
    );
    if (brow)
      h.box(brow, [x * gap, y + size * 1.25, z + size * 0.1], [size * 1.7, size * 0.4, size * 0.5], [0, 0, -x * -0.35]);
  }
}
const GRIN = new THREE.TorusGeometry(1, 0.2, 8, 18, Math.PI).rotateZ(Math.PI);
const smile = (h, y, z, w = 0.09) => h.grin('#4a1f2e', [0, y + 0.015, z], [w, w * 0.6, 0.06]);
const cheeks = (h, c, y, z, gap) => {
  for (const x of [-gap, gap]) h.ball(c, [x, y, z], [0.08, 0.055, 0.04]);
};

// stage 1 is round and cute, 2 is taller and armed, 3 is a golden, glowing legend.
const DESIGNS = {
  Grass(s, st) {
    const big = st > 1,
      coat = ['#74cf6b', '#3f9f62', '#e9d27a'][st - 1],
      dark = ['#4aa455', '#25704a', '#b98b2f'][st - 1],
      leaf = st === 3 ? '#9be86a' : '#2f9e44',
      tall = big ? 0.3 : 0;
    const b = s.part('body', [0, 0.8 + tall, 0]);
    b.ball(coat, [0, 0, -0.05], [0.4, 0.39, 0.56]);
    b.ball('#f4ffd6', [0, -0.09, 0.08], [0.32, 0.31, 0.45]);
    for (const x of [-0.12, 0.12, 0]) b.ball(dark, [x, 0.33, -0.25 + x], [0.07, 0.05, 0.09]);
    if (big)
      for (let i = 0; i < 7; i++)
        b.ball(leaf, [Math.cos(i * 0.9) * 0.3, 0.1, 0.36 + Math.sin(i * 0.9) * 0.12], [0.17, 0.07, 0.2], [0.5, i, 0]);
    const h = s.part('head', [0, 0.3, 0.4], 'body');
    h.cyl(coat, [0, 0.1, -0.02], [0.15, 0.42, 0.16], [0.35, 0, 0]);
    h.ball(coat, [0, 0.48, 0.12], [0.34, 0.32, 0.33]);
    h.ball('#f4ffd6', [0, 0.36, 0.36], [0.17, 0.13, 0.15]);
    h.ball('#3a2a20', [0, 0.43, 0.5], [0.06, 0.045, 0.04]);
    face(h, 0.53, 0.38, 0.16, 0.095, '#2b8a3e');
    cheeks(h, '#ffa8a8', 0.38, 0.4, 0.25);
    for (const x of [-1, 1]) {
      h.ball(dark, [x * 0.42, 0.6, 0.02], [0.24, 0.07, 0.12], [0, 0, x * 0.35]);
      h.ball('#ffc9de', [x * 0.42, 0.61, 0.06], [0.16, 0.05, 0.07], [0, 0, x * 0.35]);
      if (big) {
        for (let i = 0; i < 4 + (st > 2 ? 2 : 0); i++) {
          h.cyl('#7a5230', [x * (0.16 + i * 0.09), 0.84 + i * 0.15, -0.02], [0.035, 0.2, 0.035], [0, 0, -x * 0.5]);
          h.ball(leaf, [x * (0.28 + i * 0.11), 0.9 + i * 0.17, 0.02], [0.13, 0.05, 0.08], [0, 0, x * 0.7]);
        }
        if (st > 2) h.glow('#fff3a0', [x * 0.75, 1.75, 0], 0.08);
      }
    }
    if (!big)
      for (let i = 0; i < 5; i++)
        h.ball('#ff8fb8', [Math.cos(i * 1.257) * 0.1, 0.86, 0.08 + Math.sin(i * 1.257) * 0.1], [0.075, 0.04, 0.075]);
    h.ball('#ffe066', [0, big ? 0.8 : 0.88, big ? 0.3 : 0.08], 0.06);
    const t = s.part('tail', [0, 0.12, -0.55], 'body');
    t.ball(leaf, [0, 0.12, -0.1], [0.2, 0.32, 0.09], [-0.6, 0, 0]);
    t.ball('#b7f36b', [0, 0.15, -0.05], [0.09, 0.2, 0.07], [-0.6, 0, 0]);
    legs(s, coat, '#6b4a2b', 0.22, 0.34, 0.75 + tall, 0.1);
  },
  Fire(s, st) {
    const big = st > 1,
      coat = ['#ff8a45', '#c9402b', '#fff0c4'][st - 1],
      dark = ['#7a2e18', '#3b1a22', '#c98a1c'][st - 1],
      tall = big ? 0.22 : 0;
    const b = s.part('body', [0, 0.68 + tall, 0]);
    b.ball(coat, [0, 0, -0.08], [0.46 + tall * 0.3, 0.42 + tall * 0.3, 0.6]);
    b.ball('#ffd9b0', [0, -0.1, 0.12], [0.36, 0.32, 0.42]);
    const h = s.part('head', [0, 0.38 + tall * 0.4, 0.46], 'body');
    for (let r = 0; r < (big ? 3 : 2); r++)
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * Math.PI * 2 + r * 0.3,
          d = 0.36 + r * 0.05;
        h.glow(
          ['#ffe066', '#ff9d2e', '#ff5a1f'][r],
          [Math.cos(a) * d, 0.1 + Math.sin(a) * d, -0.02 - r * 0.14],
          [0.13 + r * 0.02, 0.46 + r * 0.12, 0.1],
          [0, 0, a - Math.PI / 2],
          CONE
        );
      }
    h.ball(coat, [0, 0.08, 0.08], [0.37, 0.35, 0.35]);
    h.ball('#ffe3c2', [0, -0.04, 0.36], [0.18, 0.14, 0.14]);
    h.ball('#3a1a14', [0, 0.03, 0.49], [0.06, 0.04, 0.04]);
    smile(h, -0.09, 0.47);
    face(h, 0.16, 0.36, 0.16, 0.1, '#e8590c', big && dark);
    for (const x of [-1, 1])
      for (let i = 0; i < (big ? 8 : 4); i++) {
        const a = i * 0.48;
        h.ball(
          st === 3 ? '#ffd43b' : i > 5 ? '#ffb45c' : dark,
          [
            x * (0.32 + Math.sin(a) * 0.2),
            0.32 + (1 - Math.cos(a)) * -0.16 + 0.1,
            -0.02 - Math.sin(a * 0.7) * 0.2 + i * 0.03
          ],
          0.12 - i * 0.01
        );
      }
    const t = s.part('tail', [0, 0.1, -0.62], 'body');
    t.glow('#ff8a1f', [0, 0.2, -0.1], [0.16, 0.6 + tall, 0.16], [-0.6, 0, 0], CONE);
    t.glow('#ffe066', [0, 0.14, -0.05], [0.09, 0.4, 0.1], [-0.6, 0, 0], CONE);
    legs(s, coat, dark, 0.27, 0.33, 0.6 + tall, 0.14);
  },
  Water(s, st) {
    const big = st > 1,
      coat = ['#3fabf2', '#1b6fc4', '#9fe8ff'][st - 1],
      fin = ['#8ff0ff', '#54e0d0', '#ffffff'][st - 1],
      tall = big ? 0.25 : 0;
    const b = s.part('body', [0, 0.56 + tall * 0.6, 0]);
    b.ball(coat, [0, 0, 0], [0.5, 0.5 + tall, 0.52]);
    b.ball('#e3f8ff', [0, -0.04, 0.16], [0.38, 0.4 + tall, 0.4]);
    if (big)
      for (let i = 0; i < 4; i++) b.cone(fin, [0, 0.5 - i * 0.24, -0.42 - i * 0.05], [0.05, 0.34, 0.2], [-1.0, 0, 0]);
    const h = s.part('head', [0, 0.5 + tall, 0.08], 'body');
    h.ball(coat, [0, 0.18, 0.06], [0.45, 0.41, 0.41]);
    h.ball('#e3f8ff', [0, 0.05, 0.33], [0.24, 0.17, 0.18]);
    h.ball('#14324f', [0, 0.15, 0.5], [0.07, 0.05, 0.04]);
    smile(h, 0.02, 0.49, 0.08);
    face(h, 0.25, 0.39, 0.18, 0.115, '#1971c2');
    cheeks(h, '#ffb3c7', 0.06, 0.42, 0.29);
    h.cone(fin, [0, 0.68, -0.04], [0.06, 0.5 + tall, 0.28], [-0.35, 0, 0]);
    for (const x of [-1, 1]) {
      h.cone(fin, [x * 0.5, 0.24, -0.05], [0.2, 0.42 + tall, 0.05], [0, 0, -x * 1.2]);
      for (const k of [-0.06, 0.06])
        h.cyl('#14324f', [x * 0.32, 0.06 + k, 0.42], [0.008, 0.26, 0.008], [0, 0, 1.57 + k * 3 * x]);
    }
    for (const x of [-1, 1]) {
      const a = s.part(x < 0 ? 'armL' : 'armR', [x * 0.45, 0.12, 0.12], 'body');
      a.ball(coat, [x * 0.08, -0.16, 0.06], [0.12, 0.27, 0.14], [0, 0, x * 0.45]);
      if (big) a.cone(fin, [x * 0.22, -0.2, -0.02], [0.12, 0.3, 0.04], [0, 0, -x * 1.9]);
    }
    for (const x of [-1, 1]) {
      const f = s.part(x < 0 ? 'legL' : 'legR', [x * 0.26, 0.2, 0.06]);
      f.ball(coat, [0, -0.1, 0.12], [0.19, 0.11, 0.29]);
    }
    const t = s.part('tail', [0, -0.22, -0.4], 'body');
    t.ball(coat, [0, -0.02, -0.25], [0.2, 0.16, 0.42]);
    t.ball(fin, [0, 0.08, -0.72], [0.38 + tall, 0.07, 0.25], [0.4, 0, 0]);
    if (st > 2)
      for (let i = 0; i < 8; i++)
        b.glow('#d0fbff', [Math.cos(i * 0.785) * 0.56, 0.36, Math.sin(i * 0.785) * 0.56], 0.06);
  },
  Electric(s, st) {
    const big = st > 1,
      shell = ['#ffd62e', '#ffb700', '#fff3a0'][st - 1],
      skin = '#3a3f66',
      tall = big ? 0.15 : 0;
    const b = s.part('body', [0, 0.56 + tall, 0]);
    b.ball(skin, [0, 0, 0], [0.47, 0.36, 0.58]);
    for (const x of [-1, 1]) {
      const w = s.part(x < 0 ? 'wingL' : 'wingR', [x * 0.05, 0.18, 0.12], 'body');
      w.ball(shell, [x * 0.2, 0.03, -0.22], [0.33, 0.28, 0.55], [0, x * 0.2, 0]);
      w.ball('#3a3f66', [x * 0.3, 0.2, -0.3], [0.11, 0.1, 0.14]);
      w.box('#fff7c2', [x * 0.2, 0.29, -0.05], [0.09, 0.04, 0.24], [0, x * 0.6, 0]);
    }
    const h = s.part('head', [0, 0.16, 0.5], 'body');
    h.ball('#4d5590', [0, 0.1, 0.04], [0.39, 0.36, 0.33]);
    face(h, 0.15, 0.29, 0.17, 0.12, '#f08c00', big && shell);
    smile(h, -0.05, 0.35, 0.08);
    cheeks(h, '#ffe066', -0.01, 0.32, 0.27);
    for (const x of [-1, 1]) {
      h.cyl('#22264a', [x * 0.24, 0.52, 0.02], [0.03, 0.5, 0.03], [0, 0, -x * 0.5]);
      h.glow('#fff17a', [x * 0.38, 0.78, 0.02], 0.11);
      if (big) h.cone(shell, [x * 0.2, 0.12, 0.5], [0.09, 0.5, 0.09], [1.35, 0, x * 0.25]);
    }
    if (big) {
      h.cone(shell, [0, 0.5, 0.24], [0.12, 0.6, 0.12], [0.6, 0, 0]);
      for (let i = 0; i < 3; i++) b.glow('#fff17a', [0, 0.42, -0.05 - i * 0.2], [0.05, 0.12, 0.05], [0, 0, 0], CONE);
    }
    for (const x of [-1, 1]) {
      const f = s.part(x < 0 ? 'legL' : 'legR', [x * 0.36, 0.38 + tall, 0]);
      for (const z of [-0.3, 0, 0.3]) {
        f.cyl('#22264a', [x * 0.1, -0.16 - tall / 2, z], [0.055, 0.42 + tall, 0.055], [0, 0, x * 0.5]);
        f.ball('#22264a', [x * 0.2, -0.33 - tall, z + 0.03], [0.1, 0.06, 0.12]);
      }
    }
  },
  Ghost(s, st) {
    const big = st > 1,
      coat = ['#7b55c7', '#43328f', '#d8c9ff'][st - 1],
      light = ['#9dffd8', '#ffb95c', '#fff'][st - 1];
    const b = s.part('body', [0, 1.05, 0]);
    b.ball(coat, [0, 0, 0], [0.55, 0.56, 0.5]);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.283;
      b.cone(coat, [Math.cos(a) * 0.3, -0.55, Math.sin(a) * 0.28], [0.17, 0.5 + (i % 2) * 0.22, 0.17], [Math.PI, 0, 0]);
    }
    face(b, 0.1, 0.43, 0.19, 0.15, big ? '#e8590c' : '#0ca678');
    b.ball('#2b2352', [0, -0.17, 0.46], [0.13, 0.1, 0.06]);
    b.ball('#ff8fa3', [0, -0.21, 0.5], [0.07, 0.05, 0.04]);
    cheeks(b, '#ffb3e6', -0.08, 0.47, 0.32);
    const h = s.part('head', [0, 0.5, 0], 'body');
    h.cyl('#2b2352', [0, 0.05, 0], [0.4, 0.07, 0.4]);
    h.glow(light, [0, 0.2, 0], [0.24, 0.2, 0.24]);
    for (let i = 0; i < 6; i++)
      h.cyl('#2b2352', [Math.cos(i * 1.047) * 0.27, 0.2, Math.sin(i * 1.047) * 0.27], [0.025, 0.32, 0.025]);
    h.cone('#2b2352', [0, 0.5, 0], [0.38, 0.32, 0.38]);
    h.ring('#2b2352', [0, 0.74, 0], 0.1);
    for (const x of [-1, 1]) {
      const a = s.part(x < 0 ? 'armL' : 'armR', [x * 0.55, -0.1, 0.08], 'body');
      a.ball(coat, [x * 0.12, -0.05, 0.06], [0.17, 0.12, 0.12], [0, 0, x * 0.5]);
      if (big) {
        a.cyl('#2b2352', [x * 0.28, -0.12, 0.1], [0.015, 0.24, 0.015]);
        a.glow(light, [x * 0.28, -0.32, 0.1], [0.12, 0.15, 0.12]);
        a.cone('#2b2352', [x * 0.28, -0.18, 0.1], [0.13, 0.1, 0.13]);
      }
    }
    const t = s.part('tail', [0, -0.55, -0.1], 'body');
    t.cone(coat, [0, -0.12, -0.12], [0.24, 0.55, 0.22], [Math.PI + 0.5, 0, 0]);
  },
  Dark(s, st) {
    const big = st > 1,
      coat = ['#4a5386', '#262b4d', '#8f9be0'][st - 1],
      wing = ['#30375f', '#171a33', '#5b67b8'][st - 1],
      tall = big ? 0.16 : 0;
    const b = s.part('body', [0, 0.76 + tall, 0]);
    b.ball(coat, [0, 0, 0], [0.52, 0.62 + tall, 0.46]);
    b.ball('#aab3e6', [0, -0.12, 0.18], [0.38, 0.44 + tall, 0.33]);
    for (let r = 0; r < 3; r++)
      for (let i = -2 + (r % 2) * 0.5; i <= 2 - (r % 2) * 0.5; i++)
        b.ball('#7f8ac8', [i * 0.12, 0.08 - r * 0.17, 0.47 - Math.abs(i) * 0.035 - r * 0.01], [0.05, 0.035, 0.03]);
    const h = s.part('head', [0, 0.42 + tall, 0.04], 'body');
    h.ball(coat, [0, 0.1, 0], [0.47, 0.38, 0.42]);
    for (const x of [-1, 1]) h.ball('#dfe4ff', [x * 0.19, 0.12, 0.29], [0.22, 0.23, 0.14]);
    face(h, 0.13, 0.38, 0.19, 0.15, '#f59f00', big && wing);
    h.cone('#ffb72e', [0, 0.0, 0.47], [0.075, 0.2, 0.08], [2.1, 0, 0]);
    h.ring('#ffe36e', [0, 0.37, 0.27], [0.09, 0.09, 0.05], [-0.5, 0, 0]);
    for (const x of [-1, 1]) h.cone(wing, [x * 0.33, 0.45, 0], [0.12, 0.42 + tall * 1.5, 0.1], [0, 0, -x * 0.45]);
    for (const x of [-1, 1]) {
      const w = s.part(x < 0 ? 'wingL' : 'wingR', [x * 0.46, 0.22, -0.02], 'body');
      for (let i = 0; i < 3 + big * 2; i++)
        w.ball(
          i % 2 ? coat : wing,
          [x * (0.06 + i * 0.055), -0.3 - i * 0.02 + big * i * 0.05, -0.04 - i * 0.07],
          [0.1, 0.42 + tall, 0.17],
          [0, 0, x * (0.15 + i * 0.16)]
        );
      const f = s.part(x < 0 ? 'legL' : 'legR', [x * 0.2, 0.2, 0.1]);
      f.cyl('#ffb72e', [0, -0.04, 0], [0.05, 0.24, 0.05]);
      for (const k of [-0.08, 0, 0.08]) f.ball('#ffb72e', [k, -0.15, 0.08], [0.045, 0.045, 0.12]);
    }
    const t = s.part('tail', [0, -0.45, -0.36], 'body');
    for (const x of [-0.12, 0, 0.12]) t.ball(wing, [x, -0.05, -0.16], [0.09, 0.05, 0.3], [-0.35, x * 2, 0]);
  },
  Psychic(s, st) {
    const big = st > 1,
      coat = ['#f27bb8', '#9b6bff', '#bff4ff'][st - 1],
      frill = ['#ffc4e1', '#ffd6f5', '#ffffff'][st - 1],
      tips = ['#ff8fcf', '#6ee7ff', '#7cc7ff'];
    const b = s.part('body', [0, 1.25, 0]);
    b.ball(coat, [0, 0, 0], [0.58, 0.48, 0.56]);
    for (let i = 0; i < 12; i++)
      b.ball(frill, [Math.cos(i * 0.5236) * 0.5, -0.22, Math.sin(i * 0.5236) * 0.48], [0.17, 0.12, 0.17]);
    face(b, 0.02, 0.49, 0.2, 0.13, '#ae3ec9');
    smile(b, -0.15, 0.55, 0.07);
    cheeks(b, '#ff6fae', -0.09, 0.53, 0.32);
    b.glow('#7ff6ff', [0, 0.47, 0.12], [0.11, 0.16, 0.11]);
    if (big)
      for (const x of [-1, 1])
        for (let i = 0; i < 3; i++)
          b.ball(frill, [x * (0.38 + i * 0.13), 0.36 + i * 0.14, -0.08], [0.2, 0.07, 0.1], [0, 0, x * (0.9 - i * 0.2)]);
    if (st > 2)
      for (let i = 0; i < 7; i++)
        b.glow(
          '#ffffff',
          [Math.cos(i * 0.9) * 0.5, 0.62, Math.sin(i * 0.9) * 0.5],
          [0.06, 0.26, 0.06],
          [0, 0, 0],
          CONE
        );
    for (let k = 0; k < 6; k++) {
      const a = k * 1.047,
        t = s.part('ribbon' + k, [Math.cos(a) * 0.32, -0.28, Math.sin(a) * 0.3], 'body');
      for (let i = 0; i < 4 + big * 2; i++)
        (i > 2 + big * 2 ? t.glow : t.ball)(
          i % 2 ? frill : tips[k % 3],
          [Math.sin(i * 0.9 + k) * 0.06, -0.08 - i * 0.14, Math.cos(i * 0.8 + k) * 0.05],
          [0.085 - i * 0.008, 0.1, 0.07 - i * 0.006]
        );
    }
  },
  Steel(s, st) {
    const big = st > 1,
      plate = ['#a9bccf', '#6f8299', '#ffe9a8'][st - 1],
      dark = '#4d5f78',
      gem = '#ff6b4a',
      tall = big ? 0.18 : 0;
    const b = s.part('body', [0, 0.58 + tall, 0]);
    b.ball(plate, [0, 0, 0], [0.7, 0.33 + tall * 0.6, 0.52]);
    b.ball('#dce7f2', [0, 0.17 + tall * 0.5, -0.05], [0.52, 0.25, 0.4]);
    b.ring(dark, [0, 0.02, 0], [0.68, 0.52, 0.16], [1.57, 0, 0]);
    for (const x of [-0.45, 0, 0.45])
      b.cone(gem, [x, 0.42 + tall - Math.abs(x) * 0.3, -0.12], [0.1, 0.3 + tall, 0.1], [-0.2, 0, -x]);
    for (const x of [-0.5, -0.25, 0.25, 0.5]) b.ball(dark, [x, 0.06, 0.5 - Math.abs(x) * 0.3], 0.045);
    if (big)
      for (const x of [-1, 1]) {
        b.box(plate, [x * 0.34, 0.52, -0.1], [0.2, 0.36, 0.2]);
        for (const k of [-0.06, 0.06]) b.box(plate, [x * 0.34 + k * 1.1, 0.76, -0.1], [0.07, 0.12, 0.2]);
      }
    const h = s.part('head', [0, 0.2 + tall, 0.34], 'body');
    for (const x of [-1, 1]) h.cyl(dark, [x * 0.2, 0.1, 0], [0.05, 0.3, 0.05]);
    face(h, 0.32, 0.02, 0.2, 0.135, '#e03131');
    smile(h, -0.13, 0.2, 0.1);
    for (const x of [-1, 1]) {
      const k = 1 + big * 0.35,
        a = s.part(x < 0 ? 'armL' : 'armR', [x * 0.66, 0.02, 0.28], 'body');
      a.cyl(dark, [x * 0.1, 0.02, 0.1], [0.08, 0.3, 0.08], [1.1, 0, -x * 0.7]);
      a.ball(plate, [x * 0.24, 0.12, 0.32], [0.25 * k, 0.21 * k, 0.27 * k]);
      a.cone('#dce7f2', [x * 0.16, 0.2, 0.62 * k], [0.1 * k, 0.36 * k, 0.09 * k], [1.57, 0, 0]);
      a.cone('#dce7f2', [x * 0.36, 0.08, 0.6 * k], [0.09 * k, 0.32 * k, 0.08 * k], [1.57, 0, x * 0.2]);
      a.ball(gem, [x * 0.24, 0.3 * k, 0.3], 0.06);
      const f = s.part(x < 0 ? 'legL' : 'legR', [x * 0.5, 0.42 + tall, -0.05]);
      for (const z of [-0.28, 0, 0.24]) {
        f.cyl(dark, [x * 0.13, -0.16 - tall / 2, z], [0.075, 0.46 + tall, 0.075], [0, 0, x * 0.7]);
        f.cone(plate, [x * 0.28, -0.34 - tall, z], [0.08, 0.18, 0.08], [Math.PI, 0, 0]);
      }
    }
  },
  Dragon(s, st) {
    const big = st > 1,
      coat = ['#7d6cf0', '#2f6fe0', '#bfeaff'][st - 1],
      other = ['#6a5ae0', '#2558c4', '#8fd0f5'][st - 1],
      fin = ['#5ee0d0', '#ffd43b', '#ffffff'][st - 1],
      belly = '#e6e0ff',
      n = big ? 13 : 9;
    const b = s.part('body', [0, 0.3, 0]);
    for (let i = 0; i < n; i++) {
      const y = Math.max(0, 5 + big - i) * 0.2,
        r = 0.35 - i * (big ? 0.018 : 0.026),
        x = Math.sin(i * 0.85) * 0.3,
        z = 0.15 - i * 0.17;
      b.ball(i % 2 ? other : coat, [x, y, z], r);
      if (i < 6) b.ball(belly, [x, y - 0.02, z + r * 0.45], r * 0.72);
      if (big || i % 2 === 0) b.cone(fin, [x, y + r * 0.95, z - 0.08], [0.06, 0.24, 0.12], [-0.6, 0, 0]);
    }
    const h = s.part('head', [0, 1.12 + big * 0.22, 0.22], 'body');
    h.ball(coat, [0, 0.16, 0.04], [0.4, 0.36, 0.4]);
    h.ball(belly, [0, 0.04, 0.34], [0.25, 0.17, 0.24]);
    for (const x of [-0.09, 0.09]) h.ball('#3b2f80', [x, 0.12, 0.55], 0.022);
    smile(h, 0, 0.55, 0.1);
    face(h, 0.25, 0.34, 0.18, 0.11, big ? '#e8590c' : '#0b7285', big && other);
    for (const x of [-1, 1]) {
      h.cone('#ffe36e', [x * 0.24, 0.56, -0.1], [0.075, 0.46 + big * 0.25, 0.075], [-0.5, 0, -x * 0.35]);
      h.ball(fin, [x * 0.42, 0.18, -0.12], [0.2, 0.05, 0.13], [0, 0, x * 0.5]);
      if (big) h.cyl(fin, [x * 0.34, 0.0, 0.52], [0.014, 0.6, 0.014], [0, 0, x * 1.1]);
      const w = s.part(x < 0 ? 'wingL' : 'wingR', [x * 0.26, 0.72, -0.02], 'body'),
        k = 1 + big * 0.7;
      for (let i = 0; i < 3; i++)
        w.ball(
          i === 1 ? '#ffffff' : fin,
          [x * (0.24 + i * 0.12) * k, (0.12 + i * 0.1) * k, -0.04 - i * 0.06],
          [0.3 * k, 0.035, 0.13 * k],
          [0, x * 0.3, x * (0.35 + i * 0.3)]
        );
    }
    if (st > 2)
      for (let i = 0; i < 6; i++)
        h.glow(
          '#dff8ff',
          [Math.cos(i * 1.047) * 0.36, 0.66, Math.sin(i * 1.047) * 0.3 - 0.05],
          [0.05, 0.26, 0.05],
          [0, 0, 0],
          CONE
        );
  }
};
function legs(s, coat, hoof, x, z, len, w) {
  for (const [name, a, c] of [
    ['legL', -x, z],
    ['legR', x, z],
    ['legR2', -x, -z],
    ['legL2', x, -z]
  ]) {
    const f = s.part(name, [a, len, c]);
    f.cyl(coat, [0, -len * 0.45, 0], [w, len * 0.9, w]);
    f.ball(hoof, [0, -len + 0.08, 0.04], [w * 1.3, 0.09, w * 1.5]);
  }
}

// The champion's own team: one body each, shared with nobody.
const HERO_DESIGNS = {
  // Storm-grey lynx kitten with moth wings and feathery antennae.
  Voltflit(s) {
    const fur = '#7c88a8',
      dark = '#4e5878',
      cream = '#f3ebdd',
      glow = '#5cf2e3',
      coral = '#ff8c6b';
    const b = s.part('body', [0, 0.78, 0]);
    b.ball(fur, [0, 0, -0.06], [0.36, 0.36, 0.52]);
    b.ball(cream, [0, -0.08, 0.14], [0.29, 0.29, 0.36]);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.283;
      b.ball(cream, [Math.cos(a) * 0.24, 0.2 + Math.sin(a) * 0.1, 0.36 + Math.sin(a) * -0.08], [0.15, 0.17, 0.15]);
    }
    for (const z of [-0.12, -0.3, -0.46]) b.ball(dark, [0, 0.3 - Math.abs(z) * 0.12, z], [0.2, 0.08, 0.05]);
    const h = s.part('head', [0, 0.34, 0.42], 'body');
    h.ball(fur, [0, 0.2, 0.04], [0.42, 0.36, 0.36]);
    for (const x of [-1, 1]) {
      h.cone(cream, [x * 0.42, 0.04, 0.02], [0.13, 0.36, 0.12], [0, 0, x * 2.1]);
      h.cone(fur, [x * 0.27, 0.58, -0.02], [0.15, 0.44, 0.1], [0, 0, -x * 0.28]);
      h.cone(coral, [x * 0.27, 0.55, 0.045], [0.09, 0.3, 0.06], [0, 0, -x * 0.28]);
      h.ball(cream, [x * 0.1, 0.08, 0.34], [0.13, 0.1, 0.1]);
      for (let i = 0; i < 6; i++) {
        const u = i / 5;
        h.cyl(dark, [x * (0.1 + u * 0.2), 0.62 + u * 0.42, 0.18 + u * 0.12], [0.02, 0.14, 0.02], [0.3, 0, -x * 0.45]);
        if (i)
          h.glow(
            glow,
            [x * (0.1 + u * 0.2), 0.62 + u * 0.42, 0.18 + u * 0.12],
            [0.035 + 0.1 * Math.sin(u * 2.6), 0.02, 0.03],
            [0, 0, x * 0.5]
          );
      }
    }
    h.ball('#2b2d5b', [0, 0.14, 0.43], [0.05, 0.035, 0.03]);
    face(h, 0.26, 0.32, 0.18, 0.115, '#7a3ff2');
    smile(h, 0.05, 0.42, 0.06);
    for (const x of [-1, 1]) {
      const w = s.part(x < 0 ? 'wingL' : 'wingR', [x * 0.16, 0.26, -0.08], 'body');
      w.ball(dark, [x * 0.62, 0.38, -0.12], [0.62, 0.42, 0.035], [0, x * 0.35, x * 0.5]);
      w.ball('#aab6d6', [x * 0.6, 0.36, -0.09], [0.52, 0.33, 0.035], [0, x * 0.35, x * 0.5]);
      w.ball(dark, [x * 0.46, -0.12, -0.14], [0.42, 0.32, 0.035], [0, x * 0.35, -x * 0.5]);
      w.ball('#aab6d6', [x * 0.45, -0.11, -0.11], [0.34, 0.25, 0.035], [0, x * 0.35, -x * 0.5]);
      w.ball('#8f9cc0', [x * 0.62, 0.38, -0.15], [0.5, 0.32, 0.035], [0, x * 0.35, x * 0.5]);
      w.ball('#8f9cc0', [x * 0.46, -0.12, -0.17], [0.33, 0.24, 0.035], [0, x * 0.35, -x * 0.5]);
      w.glow(glow, [x * 0.8, 0.48, -0.215], [0.15, 0.14, 0.03], [0, x * 0.35, 0]);
      w.ball('#7a3ff2', [x * 0.8, 0.48, -0.24], [0.075, 0.075, 0.03], [0, x * 0.35, 0]);
      w.glow(glow, [x * 0.78, 0.48, -0.115], [0.16, 0.15, 0.03], [0, x * 0.35, 0]);
      w.ball('#7a3ff2', [x * 0.79, 0.48, -0.09], [0.08, 0.08, 0.03], [0, x * 0.35, 0]);
      w.glow(glow, [x * 0.52, -0.13, -0.1], [0.09, 0.08, 0.03], [0, x * 0.35, 0]);
    }
    const t = s.part('tail', [0, 0.08, -0.54], 'body');
    for (let i = 0; i < 5; i++)
      t.ball(i % 2 ? dark : fur, [0, 0.06 + i * 0.13, -0.06 - i * 0.06], [0.1 + i * 0.012, 0.11, 0.1 + i * 0.012]);
    t.glow(glow, [0, 0.74, -0.34], [0.16, 0.2, 0.16]);
    legs(s, fur, cream, 0.19, 0.3, 0.6, 0.095);
  },
  // Long sea-ferret with a spiral shell collar and drifting glass fins.
  Brinkit(s) {
    const coat = '#3fb3c4',
      deep = '#23789a',
      foam = '#dff7ef',
      glass = '#7fe8cf',
      shell = '#ffc9a3';
    const b = s.part('body', [0, 0.53, 0]);
    for (let i = 0; i < 6; i++) {
      b.ball(
        i % 2 ? '#38a5b8' : coat,
        [0, 0.08 + Math.sin(i * 0.75) * 0.1, 0.42 - i * 0.22],
        [0.33 - Math.abs(i - 2.5) * 0.014, 0.33, 0.27]
      );
      b.ball(foam, [0, -0.06 + Math.sin(i * 0.75) * 0.1, 0.42 - i * 0.22], [0.24, 0.24, 0.24]);
    }
    for (let i = 0; i < 4; i++) b.ball(deep, [0, 0.41 + Math.sin(i * 0.75) * 0.08, 0.2 - i * 0.24], [0.1, 0.05, 0.09]);
    const h = s.part('head', [0, 0.44, 0.52], 'body');
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * 6.283;
      h.cone(
        i % 2 ? shell : '#ff9f7a',
        [Math.cos(a) * 0.36, -0.14 + Math.sin(a) * 0.1, Math.sin(a) * 0.3],
        [0.14, 0.3, 0.08],
        [Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2]
      );
    }
    h.ball(coat, [0, 0.2, 0.06], [0.36, 0.33, 0.37]);
    h.ball(foam, [0, 0.09, 0.36], [0.2, 0.14, 0.17]);
    h.ball('#16374a', [0, 0.18, 0.52], [0.06, 0.045, 0.04]);
    smile(h, 0.05, 0.5, 0.07);
    face(h, 0.29, 0.32, 0.16, 0.1, '#0c8599');
    for (const x of [-1, 1]) {
      h.ball(coat, [x * 0.33, 0.4, -0.06], [0.08, 0.09, 0.05]);
      h.ball(shell, [x * 0.33, 0.4, -0.02], [0.045, 0.055, 0.04]);
      for (const q of [-0.05, 0.03])
        h.cyl(deep, [x * 0.3, 0.08 + q, 0.42], [0.009, 0.3, 0.009], [0, 0.3 * x, 1.57 + q * 4 * x]);
      h.ball(deep, [x * 0.17, 0.44, 0.28], [0.07, 0.03, 0.04], [0, 0, x * 0.3]);
      const f = s.part(x < 0 ? 'wingL' : 'wingR', [x * 0.27, 0.18, -0.1], 'body');
      for (let i = 0; i < 3; i++)
        f.ball(
          i % 2 ? '#b9f7e6' : glass,
          [x * (0.22 + i * 0.13), 0.12 + i * 0.13, -0.12 - i * 0.13],
          [0.24 - i * 0.03, 0.03, 0.14],
          [0, x * 0.7, x * 0.7]
        );
      f.glow('#e6fffa', [x * 0.56, 0.5, -0.45], 0.045);
    }
    const t = s.part('tail', [0, 0.02, -0.78], 'body');
    for (let i = 0; i < 4; i++)
      t.ball(
        i % 2 ? '#38a5b8' : coat,
        [0, 0.05 + i * i * 0.035, -0.1 - i * 0.16],
        [0.19 - i * 0.025, 0.18 - i * 0.025, 0.17]
      );
    for (const x of [-1, 1]) t.ball(glass, [x * 0.2, 0.5, -0.76], [0.32, 0.04, 0.17], [0.5, x * -0.7, x * 0.35]);
    legs(s, coat, deep, 0.22, 0.38, 0.34, 0.1);
  },
  // A patchwork quilt draped over nobody, held together by thread and dreams.
  Quiltergeist(s) {
    const cloth = ['#f2a65a', '#5b7fd1', '#e56b8a', '#f5e2b8', '#5aa88f', '#8f6bc4'];
    const b = s.part('body', [0, 1.12, 0]);
    b.ball('#3b2d57', [0, -0.05, 0], [0.55, 0.55, 0.49]);
    for (let r = 0; r < 5; r++) {
      const n = 9,
        phi = 0.28 + r * 0.36,
        y = Math.cos(phi) * 0.6,
        rad = Math.sin(phi) * 0.6;
      for (let i = 0; i < n; i++) {
        const a = ((i + (r % 2) * 0.5) / n) * 6.283;
        if (r === 0 && i % 2) continue;
        b.box(
          cloth[(i * 2 + r * 3) % 6],
          [Math.sin(a) * rad, y, Math.cos(a) * rad * 0.92],
          [0.4 * Math.sin(phi) + 0.07, 0.25, 0.05],
          [phi - 1.57, a, 0]
        );
      }
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.283,
        d = 0.5 + (i % 3) * 0.1;
      b.box(
        cloth[(i * 5 + 1) % 6],
        [Math.sin(a) * 0.56, -0.42 - d / 2 + 0.12, Math.cos(a) * 0.52],
        [0.29, d, 0.045],
        [-0.2, a, 0]
      );
    }
    for (const x of [-1, 1]) {
      b.ball('#fff7e6', [x * 0.2, 0.12, 0.5], [0.17, 0.19, 0.09]);
      b.ball(x < 0 ? '#2f9e8f' : '#3d3266', [x * 0.2, 0.12, 0.56], [0.12, 0.12, 0.06]);
      if (x > 0) {
        for (const [p, q] of [
          [-0.035, -0.035],
          [0.035, -0.035],
          [-0.035, 0.035],
          [0.035, 0.035]
        ])
          b.ball('#fff7e6', [x * 0.2 + p, 0.12 + q, 0.615], 0.017);
      } else {
        b.ball('#141830', [x * 0.2, 0.12, 0.6], [0.06, 0.07, 0.035]);
        b.glow('#ffffff', [x * 0.2 + 0.035, 0.17, 0.63], 0.022);
      }
    }
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * 0.06;
      b.box('#3d2352', [x, -0.12 + x * x * 2.2, 0.6], [0.055, 0.022, 0.03]);
      b.box('#3d2352', [x, -0.12 + x * x * 2.2, 0.605], [0.014, 0.085, 0.03]);
    }
    const h = s.part('head', [0, 0.55, -0.02], 'body');
    h.cone(cloth[1], [0, 0.16, 0], [0.24, 0.44, 0.22], [-0.2, 0, 0.25]);
    h.cone(cloth[2], [-0.12, 0.4, -0.05], [0.12, 0.34, 0.12], [-0.4, 0, 1.2]);
    h.glow('#ffe9a0', [-0.3, 0.45, -0.12], 0.085);
    for (const x of [-1, 1]) {
      const a = s.part(x < 0 ? 'armL' : 'armR', [x * 0.55, -0.04, 0.08], 'body');
      a.box(cloth[x < 0 ? 0 : 4], [x * 0.14, -0.03, 0.05], [0.34, 0.24, 0.06], [0, 0, -x * 0.35]);
      a.box(cloth[x < 0 ? 5 : 2], [x * 0.34, -0.15, 0.09], [0.2, 0.22, 0.06], [0, 0, -x * 0.7]);
    }
    const t = s.part('tail', [0, -0.5, -0.3], 'body');
    for (let i = 0; i < 4; i++)
      t.box(
        cloth[(i * 2 + 1) % 6],
        [Math.sin(i) * 0.05, -0.08 - i * 0.06, -0.12 - i * 0.19],
        [0.34 - i * 0.06, 0.05, 0.22],
        [0.35, 0, 0]
      );
    t.glow('#c7a6ff', [0, -0.32, -0.86], 0.06);
  },
  // Six-legged lava drake: black plates, glowing cracks, hammer tail.
  Cragmaw(s) {
    const rock = '#574468',
      plate = '#7a5f8c',
      hot = '#ff7a1f',
      heart = '#ffc53d',
      horn = '#e8d5bd';
    const b = s.part('body', [0, 0.74, 0]);
    b.ball(rock, [0, 0, 0.12], [0.52, 0.42, 0.5]);
    b.ball(rock, [0, -0.02, -0.42], [0.44, 0.37, 0.46]);
    b.glow(hot, [0, -0.05, -0.13], [0.485, 0.36, 0.3]);
    b.ball('#6b4658', [0, -0.2, 0.1], [0.4, 0.28, 0.6]);
    for (let i = 0; i < 5; i++) {
      const z = 0.38 - i * 0.25;
      b.ball(plate, [0, 0.31 - Math.abs(i - 1.4) * 0.035, z], [0.35 - i * 0.025, 0.15, 0.14], [0.2, 0, 0]);
      b.cone(
        i % 2 ? hot : horn,
        [0, 0.54 - Math.abs(i - 1.4) * 0.045, z - 0.03],
        [0.09, 0.3 - i * 0.025, 0.11],
        [-0.45, 0, 0]
      );
      for (const x of [-1, 1])
        b.glow(hot, [x * (0.37 - i * 0.015), 0.14, z + 0.12], [0.035, 0.17, 0.02], [0, 0, x * 0.8]);
    }
    const h = s.part('head', [0, 0.2, 0.6], 'body');
    h.ball(rock, [0, 0.17, 0.06], [0.4, 0.32, 0.38]);
    h.ball(plate, [0, 0.07, 0.42], [0.31, 0.18, 0.27]);
    h.ball('#6b4658', [0, -0.08, 0.36], [0.28, 0.11, 0.27]);
    h.glow(hot, [0, -0.005, 0.42], [0.29, 0.025, 0.26]);
    for (const x of [-1, 1]) {
      h.glow(heart, [x * 0.11, 0.17, 0.65], [0.035, 0.025, 0.03]);
      for (const z of [0.3, 0.44, 0.56])
        h.cone(horn, [x * (0.26 - (z - 0.3) * 0.35), 0.0, z], [0.035, 0.11, 0.035], [Math.PI, 0, 0]);
      h.cone(horn, [x * 0.33, 0.4, -0.1], [0.1, 0.5, 0.1], [-0.75, 0, -x * 0.75]);
      h.cone(plate, [x * 0.43, 0.14, -0.04], [0.09, 0.34, 0.09], [-0.6, 0, -x * 1.3]);
    }
    face(h, 0.3, 0.31, 0.2, 0.1, '#ff922b', plate);
    h.cone(hot, [0, 0.5, 0.2], [0.075, 0.26, 0.075], [0.35, 0, 0]);
    for (const [n, z] of [
      ['', 0.36],
      ['2', -0.62]
    ])
      for (const x of [-1, 1]) {
        const f = s.part('leg' + (x < 0 !== (n === '2') ? 'L' : 'R') + n, [x * 0.38, 0.62, z]);
        f.ball(rock, [x * 0.06, -0.1, 0], [0.17, 0.25, 0.19]);
        f.cyl(plate, [x * 0.08, -0.36, 0.02], [0.13, 0.36, 0.14]);
        f.ball(rock, [x * 0.08, -0.54, 0.08], [0.17, 0.09, 0.22]);
        for (const k of [-0.09, 0, 0.09]) f.cone(horn, [x * 0.08 + k, -0.56, 0.29], [0.035, 0.13, 0.035], [1.57, 0, 0]);
      }
    for (const x of [-1, 1]) {
      const f = s.part(x < 0 ? 'armL' : 'armR', [x * 0.42, -0.12, -0.13], 'body');
      f.ball(rock, [x * 0.07, -0.1, 0], [0.15, 0.23, 0.16]);
      f.cyl(plate, [x * 0.1, -0.34, 0.02], [0.11, 0.34, 0.12]);
      f.ball(rock, [x * 0.1, -0.53, 0.06], [0.15, 0.08, 0.2]);
    }
    const t = s.part('tail', [0, 0.04, -0.82], 'body');
    for (let i = 0; i < 4; i++) {
      t.ball(
        i % 2 ? plate : rock,
        [0, 0.02 + i * i * 0.04, -0.08 - i * 0.19],
        [0.23 - i * 0.03, 0.2 - i * 0.025, 0.18]
      );
      if (i) t.glow(hot, [0, 0.02 + i * i * 0.04, 0.01 - i * 0.19], [0.2 - i * 0.03, 0.18 - i * 0.02, 0.03]);
    }
    t.box(plate, [0, 0.56, -0.86], [0.72, 0.32, 0.32], [0.4, 0, 0]);
    for (const x of [-1, 1]) {
      t.box(rock, [x * 0.38, 0.56, -0.86], [0.1, 0.4, 0.4], [0.4, 0, 0]);
      t.glow(heart, [x * 0.435, 0.56, -0.86], [0.02, 0.12, 0.12], [0.4, 0, 0]);
    }
  },
  // A manta-shaped sky creature with antlers and a comet tail.
  Galewing(s) {
    const top = '#3b66b5',
      mid = '#64a3ea',
      pale = '#f3f0ff',
      gold = '#ffd166',
      rose = '#ff8fa3';
    const b = s.part('body', [0, 1.35, 0]);
    b.ball(top, [0, 0.06, -0.1], [0.44, 0.27, 0.72]);
    b.ball(pale, [0, -0.06, -0.02], [0.38, 0.23, 0.64]);
    for (let i = 0; i < 5; i++)
      b.ball(gold, [0, 0.33 - Math.abs(i - 2) * 0.02, 0.3 - i * 0.2], [0.07 - i * 0.006, 0.035, 0.07]);
    for (const x of [-1, 1])
      for (let i = 0; i < 3; i++)
        b.box(mid, [x * 0.2, -0.2, 0.24 - i * 0.11], [0.16, 0.02, 0.035], [0, x * 0.4, x * 0.35]);
    const h = s.part('head', [0, 0.04, 0.56], 'body');
    h.ball(top, [0, 0.1, 0.02], [0.4, 0.3, 0.34]);
    h.ball(pale, [0, -0.02, 0.13], [0.35, 0.21, 0.3]);
    face(h, 0.15, 0.27, 0.23, 0.11, '#e8590c');
    smile(h, -0.03, 0.43, 0.1);
    cheeks(h, rose, 0.0, 0.37, 0.28);
    for (const x of [-1, 1]) {
      h.cyl(gold, [x * 0.2, 0.5, -0.06], [0.035, 0.42, 0.035], [-0.3, 0, -x * 0.4]);
      h.cyl(gold, [x * 0.37, 0.72, -0.13], [0.028, 0.3, 0.028], [-0.2, 0, -x * 0.95]);
      h.cyl(gold, [x * 0.28, 0.82, -0.14], [0.028, 0.3, 0.028], [-0.3, 0, x * 0.05]);
      h.cyl(gold, [x * 0.17, 0.55, 0.07], [0.025, 0.22, 0.025], [0.7, 0, -x * 0.1]);
      for (const [p, q, z] of [
        [0.49, 0.8, -0.16],
        [0.27, 0.97, -0.18],
        [0.16, 0.63, 0.14]
      ])
        h.ball('#fff0b8', [x * p, q, z], 0.045);
      h.ball(mid, [x * 0.27, -0.06, 0.36], [0.06, 0.05, 0.22], [0, -x * 0.3, 0]);
      const w = s.part(x < 0 ? 'wingL' : 'wingR', [x * 0.3, 0.06, -0.05], 'body');
      for (let i = 0; i < 6; i++) {
        const u = i / 5;
        w.ball(
          top,
          [x * (0.14 + u * 1.05), 0.03 + u * u * 0.32, 0.03 - u * 0.32],
          [0.27 - u * 0.08, 0.085 - u * 0.045, 0.52 - u * 0.33],
          [0, x * u * 0.5, x * u * 0.5]
        );
        w.ball(
          i % 2 ? mid : '#71a8e2',
          [x * (0.14 + u * 1.05), 0.075 + u * u * 0.32, 0.03 - u * 0.32],
          [0.2 - u * 0.06, 0.075 - u * 0.04, 0.38 - u * 0.24],
          [0, x * u * 0.5, x * u * 0.5]
        );
      }
      w.glow('#c9f2ff', [x * 1.24, 0.36, -0.32], 0.055);
      for (const [p, z] of [
        [0.42, 0.16],
        [0.7, 0.02]
      ])
        w.ball(gold, [x * p, 0.16 + p * 0.06, z - 0.1], [0.055, 0.035, 0.055]);
    }
    const t = s.part('tail', [0, 0, -0.74], 'body');
    for (let i = 0; i < 8; i++)
      t.ball(
        i % 2 ? mid : top,
        [0, 0.02 + Math.sin(i * 0.7) * 0.05, -0.06 - i * 0.15],
        [0.12 - i * 0.01, 0.09 - i * 0.007, 0.12]
      );
    t.ball(rose, [0, 0.13, -1.22], [0.05, 0.22, 0.2], [-0.5, 0, 0]);
    t.glow(gold, [0, 0.05, -1.3], 0.07);
  },
  // Brass clockwork armadillo with a wind-up key.
  Cogadillo(s) {
    const brass = '#d9a441',
      bright = '#f4cf7a',
      steel = '#8296a8',
      dark = '#3d4a5c',
      teal = '#3fc1b0',
      cream = '#fff1d6';
    const gear = (p, at, r, c, turn, n = 10) => {
      p.cyl(c, at, [r, 0.07, r], turn);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 6.283,
          v = new THREE.Vector3(Math.cos(a) * r * 1.08, 0, Math.sin(a) * r * 1.08).applyEuler(
            new THREE.Euler(...turn, 'YZX')
          );
        p.ball(c, [at[0] + v.x, at[1] + v.y, at[2] + v.z], r * 0.17);
      }
      p.cyl(dark, at, [r * 0.3, 0.09, r * 0.3], turn);
    };
    const b = s.part('body', [0, 0.66, 0]);
    b.ball(dark, [0, -0.02, -0.02], [0.46, 0.38, 0.62]);
    b.ball(cream, [0, -0.14, 0.1], [0.38, 0.28, 0.52]);
    for (let i = 0; i < 6; i++) {
      const a = -0.95 + i * 0.4,
        k = Math.cos(a);
      b.ball(
        i % 2 ? steel : '#9fb2c3',
        [0, 0.02 + k * 0.1, 0.0 - Math.sin(a) * 0.56],
        [0.54 * (0.55 + k * 0.45), 0.47 * (0.6 + k * 0.4), 0.17]
      );
      b.ball(
        brass,
        [0, 0.03 + k * 0.1, 0.09 - Math.sin(a) * 0.56],
        [0.545 * (0.55 + k * 0.45), 0.475 * (0.6 + k * 0.4), 0.045]
      );
      for (const x of [-0.6, 0, 0.6])
        b.ball(
          bright,
          [
            Math.sin(x) * 0.53 * (0.55 + k * 0.45),
            0.03 + k * 0.1 + Math.cos(x) * 0.475 * (0.6 + k * 0.4),
            0.09 - Math.sin(a) * 0.56
          ],
          0.032
        );
    }
    for (const x of [-1, 1]) {
      gear(b, [x * 0.53, 0.05, -0.03], 0.22, brass, [0, 0, 1.57]);
      b.glow(teal, [x * 0.585, 0.05, -0.03], [0.03, 0.05, 0.05]);
    }
    const h = s.part('head', [0, 0.1, 0.6], 'body');
    h.ball(steel, [0, 0.12, 0], [0.33, 0.31, 0.32]);
    h.ball(cream, [0, 0.04, 0.22], [0.23, 0.18, 0.27]);
    h.ball(cream, [0, 0.0, 0.46], [0.12, 0.1, 0.13]);
    h.ball(dark, [0, 0.05, 0.57], [0.055, 0.045, 0.04]);
    smile(h, -0.06, 0.53, 0.05);
    face(h, 0.19, 0.24, 0.16, 0.105, '#0ca678');
    h.ball(brass, [0, 0.33, 0.1], [0.24, 0.12, 0.2]);
    h.ball(bright, [0, 0.4, 0.2], [0.06, 0.045, 0.05]);
    for (const x of [-1, 1]) {
      h.cone(steel, [x * 0.24, 0.46, -0.08], [0.1, 0.34, 0.06], [-0.3, 0, -x * 0.35]);
      h.cone('#ffb59e', [x * 0.24, 0.45, -0.045], [0.06, 0.24, 0.045], [-0.3, 0, -x * 0.35]);
    }
    // the key turns by itself, so it is the "tail" joint's neighbour on the back
    const key = s.part('key', [0, 0.56, -0.14], 'body');
    key.cyl(dark, [0, 0.08, 0], [0.045, 0.24, 0.045]);
    for (const x of [-1, 1]) key.ring(brass, [x * 0.15, 0.29, 0], [0.13, 0.13, 0.2]);
    key.ball(bright, [0, 0.24, 0], 0.07);
    const t = s.part('tail', [0, -0.02, -0.62], 'body');
    for (let i = 0; i < 5; i++) {
      t.ball(
        i % 2 ? brass : steel,
        [0, -0.01 + i * i * 0.02, -0.06 - i * 0.13],
        [0.15 - i * 0.018, 0.14 - i * 0.017, 0.1]
      );
    }
    gear(t, [0, 0.32, -0.72], 0.13, bright, [1.2, 0, 0], 8);
    for (const [n, x, z] of [
      ['legL', -0.27, 0.3],
      ['legR', 0.27, 0.3],
      ['legR2', -0.27, -0.34],
      ['legL2', 0.27, -0.34]
    ]) {
      const f = s.part(n, [x, 0.42, z]);
      f.ball(brass, [0, -0.04, 0], 0.13);
      f.cyl(dark, [0, -0.19, 0], [0.075, 0.24, 0.075]);
      f.ball(steel, [0, -0.34, 0.05], [0.14, 0.08, 0.19]);
      for (const k of [-0.07, 0, 0.07]) f.ball(cream, [k, -0.36, 0.21], [0.03, 0.03, 0.06]);
    }
  }
};

// Rare visitors, and the Hushling from the story.
Object.assign(HERO_DESIGNS, {
  // A dragon made of paper lanterns on a string.
  Candlewyrm(s) {
    const paper = '#e9e4f2',
      rib = '#6d7187',
      gold = '#e0a92e',
      light = '#ffd77a',
      red = '#d6455d';
    const b = s.part('body', [0, 0.9, 0]);
    for (let i = 0; i < 6; i++) {
      const x = Math.sin(i * 0.95) * 0.34,
        y = 0.18 - i * 0.05 + Math.cos(i * 0.9) * 0.16,
        z = 0.32 - i * 0.36,
        r = 0.36 - i * 0.035;
      b.ball(i % 2 ? '#d9cfee' : paper, [x, y, z], [r, r * 1.02, r * 0.86]);
      for (const k of [-0.5, 0, 0.5])
        b.ring(
          rib,
          [x, y + k * r, z],
          [r * Math.sqrt(1.03 - k * k), r * 0.88 * Math.sqrt(1.03 - k * k), 0.06],
          [1.57, 0, 0]
        );
      b.cyl(gold, [x, y + r, z], [r * 0.4, 0.07, r * 0.4]);
      b.cyl(gold, [x, y - r, z], [r * 0.4, 0.07, r * 0.4]);
      b.cone(red, [x, y - r - 0.16, z], [0.06, 0.26, 0.06], [Math.PI, 0, 0]);
      b.glow(light, [x + r * 0.55, y, z + r * 0.62], [0.05, 0.09, 0.05]);
      b.glow(light, [x - r * 0.55, y, z + r * 0.62], [0.05, 0.09, 0.05]);
    }
    const h = s.part('head', [0, 0.52, 0.5], 'body');
    h.ball(paper, [0, 0.16, 0.02], [0.45, 0.4, 0.42]);
    for (const k of [-0.45, 0.45]) h.ring(rib, [0, 0.16 + k * 0.4, 0.02], [0.41, 0.38, 0.06], [1.57, 0, 0]);
    h.ball('#d9cfee', [0, 0.02, 0.36], [0.25, 0.17, 0.2]);
    for (const x of [-1, 1]) {
      h.ball(rib, [x * 0.09, 0.08, 0.53], [0.03, 0.025, 0.02]);
      h.cone(gold, [x * 0.26, 0.62, -0.08], [0.08, 0.46, 0.08], [-0.5, 0, -x * 0.35]);
      h.cyl(gold, [x * 0.4, -0.02, 0.5], [0.014, 0.6, 0.014], [0, 0, x * 1.15]);
      h.glow(light, [x * 0.66, -0.13, 0.5], 0.055);
      h.cone(red, [x * 0.46, 0.2, -0.12], [0.14, 0.38, 0.05], [0, 0, -x * 1.3]);
    }
    h.cyl(gold, [0, 0.57, 0.02], [0.2, 0.07, 0.2]);
    h.glow('#ff9d3c', [0, 0.72, 0.02], [0.08, 0.26, 0.08], [0, 0, 0], CONE);
    face(h, 0.25, 0.35, 0.19, 0.115, '#d9480f');
    smile(h, -0.03, 0.54, 0.09);
    const t = s.part('tail', [Math.sin(5.7) * 0.34, -0.1, -1.75], 'body');
    for (const x of [-1, 0, 1]) t.cone(red, [x * 0.1, 0.02, -0.18], [0.07, 0.42, 0.04], [-1.5, 0, x * 0.5]);
  },
  Hushling(s) {
    const dark = '#2c2850',
      mid = '#453f7a',
      glow = '#bfe9ff',
      moon = '#fff2c0';
    const b = s.part('body', [0, 1.15, 0]);
    b.ball(dark, [0, 0.2, 0], [0.62, 0.58, 0.56]);
    for (let i = 0; i < 12; i++) {
      const a = i * 0.5236;
      b.ball(i % 2 ? mid : dark, [Math.cos(a) * 0.5, -0.28, Math.sin(a) * 0.46], [0.26, 0.34, 0.26]);
    }
    b.ring(mid, [0, -0.5, 0], [0.62, 0.58, 0.5], [1.57, 0, 0]);
    for (const x of [-1, 1]) {
      b.ball(moon, [x * 0.22, 0.18, 0.46], [0.17, 0.2, 0.1]);
      b.ball('#1a1738', [x * 0.22, 0.16, 0.53], [0.09, 0.12, 0.06]);
      b.glow('#ffffff', [x * 0.22 + 0.035, 0.22, 0.585], 0.03);
      b.ball('#ff9fc4', [x * 0.4, -0.0, 0.42], [0.08, 0.05, 0.05]);
    }
    smile(b, -0.02, 0.57, 0.07);
    for (const [x, y] of [
      [0.1, 0.62],
      [0.2, 0.5],
      [0.12, 0.42]
    ])
      b.glow(glow, [x, y, 0.36 + (0.62 - y) * 0.7], [0.025, 0.09, 0.02], [0, 0, x * 6]);
    const h = s.part('head', [0, 0.74, 0], 'body');
    h.ring(mid, [0, 0.14, 0], [0.15, 0.15, 0.6]);
    h.ball(dark, [0, 0.0, 0], [0.2, 0.1, 0.2]);
    for (const x of [-1, 1]) h.ball(mid, [x * 0.36, -0.02, -0.02], [0.1, 0.26, 0.08], [0, 0, -x * 0.8]);
    for (let k = 0; k < 6; k++) {
      const a = k * 1.047,
        t = s.part('ribbon' + k, [Math.cos(a) * 0.34, -0.5, Math.sin(a) * 0.32], 'body');
      for (let i = 0; i < 4; i++)
        t.ball(i % 2 ? mid : dark, [Math.sin(i + k) * 0.05, -0.08 - i * 0.13, 0], 0.12 - i * 0.022);
      t.glow(glow, [0, -0.6, 0], 0.035);
    }
    for (const x of [-1, 1]) {
      const w = s.part(x < 0 ? 'wingL' : 'wingR', [x * 0.52, 0.12, -0.1], 'body');
      for (let i = 0; i < 3; i++)
        w.ball(
          i % 2 ? dark : mid,
          [x * (0.16 + i * 0.15), 0.06 + i * 0.08, -0.03],
          [0.2, 0.13 - i * 0.02, 0.05],
          [0, 0, x * (0.3 + i * 0.2)]
        );
    }
  },
  Cometail(s) {
    const fur = '#4b3f9e',
      pale = '#efe6ff',
      star = '#ffe27a',
      glow = '#b9a0ff';
    const b = s.part('body', [0, 0.72, 0]);
    b.ball(fur, [0, 0, -0.04], [0.34, 0.33, 0.52]);
    b.ball(pale, [0, -0.09, 0.16], [0.26, 0.25, 0.34]);
    for (const [x, y, z] of [
      [0.2, 0.24, 0.1],
      [-0.22, 0.2, -0.1],
      [0.1, 0.31, -0.24],
      [-0.08, 0.32, 0.02],
      [0.26, 0.1, -0.3]
    ])
      b.glow(star, [x, y, z], 0.035);
    const h = s.part('head', [0, 0.3, 0.42], 'body');
    h.ball(fur, [0, 0.2, 0.04], [0.4, 0.34, 0.35]);
    h.ball(pale, [0, 0.07, 0.3], [0.2, 0.13, 0.2]);
    h.ball('#221a4a', [0, 0.12, 0.49], [0.05, 0.04, 0.03]);
    smile(h, 0.01, 0.46, 0.06);
    face(h, 0.26, 0.31, 0.17, 0.105, '#e8590c');
    h.glow(star, [0, 0.47, 0.27], [0.09, 0.13, 0.04], [0, 0, 0], new THREE.OctahedronGeometry(1));
    for (const x of [-1, 1]) {
      h.cone(fur, [x * 0.3, 0.62, -0.04], [0.17, 0.62, 0.1], [0, 0, -x * 0.4]);
      h.cone(glow, [x * 0.3, 0.58, 0.03], [0.1, 0.42, 0.05], [0, 0, -x * 0.4]);
      h.cone(pale, [x * 0.4, 0.08, 0.04], [0.12, 0.32, 0.1], [0, 0, x * 2]);
    }
    const t = s.part('tail', [0, 0.08, -0.5], 'body');
    for (let i = 0; i < 9; i++)
      for (const x of i > 3 ? [-1, 0, 1] : [0])
        (i > 6 ? t.glow : t.ball)(
          i > 6 ? star : i % 2 ? glow : '#7a68d8',
          [x * (i - 3) * 0.09, 0.06 + i * 0.11, -0.1 - i * 0.14],
          0.2 - Math.abs(i - 4) * 0.022
        );
    legs(s, fur, pale, 0.18, 0.3, 0.56, 0.085);
  },
  Lumawhale(s) {
    const top = '#2a4b9b',
      belly = '#dff4ff',
      lamp = '#ffe89a',
      spot = '#6fe0ff';
    const b = s.part('body', [0, 0.95, 0]);
    b.ball(top, [0, 0.05, -0.05], [0.72, 0.6, 0.86]);
    b.ball(belly, [0, -0.14, 0.1], [0.62, 0.45, 0.76]);
    for (let i = 0; i < 5; i++) b.ring('#a9cfe8', [0, -0.36, 0.52 - i * 0.2], [0.4 - i * 0.03, 0.05, 0.05]);
    for (let i = 0; i < 7; i++)
      for (const x of [-1, 1])
        b.glow(spot, [x * (0.66 - Math.abs(i - 3) * 0.05), 0.16, 0.4 - i * 0.2], [0.03, 0.055, 0.055]);
    face(b, 0.1, 0.66, 0.36, 0.13, '#0b7285');
    smile(b, -0.12, 0.83, 0.16);
    cheeks(b, '#ff9fb5', -0.06, 0.72, 0.5);
    b.ball('#1a2f66', [0, 0.62, -0.1], [0.12, 0.05, 0.12]);
    const h = s.part('head', [0, 0.5, 0.55], 'body');
    for (let i = 0; i < 6; i++) h.ball(top, [0, 0.08 + i * 0.1, 0.02 + i * i * 0.018], 0.055);
    h.glow(lamp, [0, 0.66, 0.6], 0.16);
    h.ring(top, [0, 0.56, 0.56], [0.09, 0.09, 0.09]);
    for (const x of [-1, 1]) {
      const w = s.part(x < 0 ? 'armL' : 'armR', [x * 0.62, -0.18, 0.12], 'body');
      for (let i = 0; i < 4; i++)
        w.ball(
          i % 2 ? '#3a62bb' : top,
          [x * (0.12 + i * 0.15), -0.05 - i * 0.07, -i * 0.07],
          [0.2, 0.07, 0.25 - i * 0.035],
          [0, x * 0.3, -x * 0.4]
        );
    }
    const t = s.part('tail', [0, 0.05, -0.82], 'body');
    for (let i = 0; i < 4; i++)
      t.ball(top, [0, 0.02 + i * 0.07, -0.06 - i * 0.16], [0.34 - i * 0.065, 0.3 - i * 0.06, 0.17]);
    for (const x of [-1, 1]) {
      t.ball(top, [x * 0.3, 0.36, -0.72], [0.36, 0.06, 0.2], [0.3, -x * 0.5, x * 0.2]);
      t.glow(spot, [x * 0.56, 0.42, -0.78], 0.05);
    }
  },
  Octember(s) {
    const skin = '#d8452c',
      dark = '#7a1f2b',
      hot = '#ffb347',
      coal = '#3a2430';
    const b = s.part('body', [0, 1.05, 0]);
    b.ball(skin, [0, 0.24, -0.08], [0.56, 0.6, 0.54]);
    b.ball(skin, [0, -0.12, 0.08], [0.5, 0.36, 0.46]);
    for (const [x, y, z, r] of [
      [0.3, 0.6, 0.1, 0.1],
      [-0.34, 0.5, 0.06, 0.08],
      [0.06, 0.78, -0.1, 0.11],
      [-0.14, 0.68, 0.2, 0.07],
      [0.42, 0.3, 0.14, 0.07]
    ])
      b.glow(hot, [x, y, z], [r, r * 0.7, r * 0.8]);
    face(b, 0.02, 0.42, 0.21, 0.15, '#f59f00', dark);
    smile(b, -0.2, 0.52, 0.11);
    cheeks(b, hot, -0.13, 0.47, 0.34);
    const h = s.part('head', [0, 0.84, -0.08], 'body');
    for (let i = 0; i < 6; i++)
      h.glow(
        i % 2 ? '#ffe066' : '#ff7a1f',
        [Math.sin(i * 1.05) * 0.15, 0.1, Math.cos(i * 1.05) * 0.15],
        [0.1, 0.42 + (i % 2) * 0.16, 0.1],
        [Math.cos(i * 1.05) * 0.3, 0, -Math.sin(i * 1.05) * 0.3],
        CONE
      );
    for (let k = 0; k < 6; k++) {
      const a = k * 1.047 + 0.52,
        t = s.part('ribbon' + k, [Math.cos(a) * 0.34, -0.28, Math.sin(a) * 0.32], 'body');
      for (let i = 0; i < 6; i++) {
        const r = i * 0.13;
        t.ball(
          i % 2 ? dark : skin,
          [Math.cos(a) * r, -0.08 - Math.sin(i * 0.55) * 0.5 + (i > 3 ? (i - 3) * 0.13 : 0), Math.sin(a) * r],
          0.15 - i * 0.014
        );
      }
    }
    for (const x of [-1, 1]) {
      const a = s.part(x < 0 ? 'armL' : 'armR', [x * 0.5, 0.02, 0.14], 'body');
      for (let i = 0; i < 5; i++)
        a.ball(i % 2 ? dark : skin, [x * (0.08 + i * 0.1), i * i * 0.035, 0.04 + i * 0.03], 0.12 - i * 0.01);
      a.ball(coal, [x * 0.54, 0.76, 0.16], 0.16);
      a.glow(hot, [x * 0.54, 0.76, 0.27], [0.1, 0.1, 0.07]);
    }
  },
  Jackalfrost(s) {
    const fur = '#e8f0ff',
      shade = '#a9bbe8',
      ice = '#8fdcff',
      navy = '#2c3566';
    const b = s.part('body', [0, 0.7, 0]);
    b.ball(fur, [0, 0.02, -0.14], [0.4, 0.42, 0.5]);
    b.ball(fur, [0, 0.08, 0.2], [0.32, 0.36, 0.32]);
    for (let i = 0; i < 8; i++)
      b.cone(
        i % 2 ? fur : shade,
        [Math.sin(i * 0.785) * 0.26, 0.24, 0.3 + Math.cos(i * 0.785) * 0.14],
        [0.13, 0.36, 0.11],
        [2.6 * Math.cos(i * 0.785) * 0.3 + 3.1, 0, Math.sin(i * 0.785) * 0.7]
      );
    const h = s.part('head', [0, 0.42, 0.32], 'body');
    h.ball(fur, [0, 0.18, 0.06], [0.36, 0.34, 0.35]);
    h.ball('#ffffff', [0, 0.05, 0.32], [0.18, 0.13, 0.14]);
    h.ball(navy, [0, 0.13, 0.45], [0.05, 0.035, 0.03]);
    smile(h, 0.01, 0.43, 0.055);
    face(h, 0.24, 0.32, 0.17, 0.11, '#4263eb', navy);
    for (const x of [-1, 1]) {
      h.ball(fur, [x * 0.2, 0.72, -0.1], [0.1, 0.42, 0.07], [-0.25, 0, -x * 0.22]);
      h.ball('#ffb7cf', [x * 0.2, 0.72, -0.04], [0.055, 0.32, 0.04], [-0.25, 0, -x * 0.22]);
      h.ball(navy, [x * 0.28, 1.05, -0.2], [0.07, 0.12, 0.06], [-0.25, 0, -x * 0.22]);
      for (const [p, q, r, l] of [
        [0.34, 0.62, -0.7, 0.5],
        [0.54, 0.86, -0.2, 0.36],
        [0.58, 0.7, -1.4, 0.3]
      ])
        h.cone(ice, [x * p, q, 0.04], [0.045, l, 0.045], [0, 0, x * r]);
    }
    const t = s.part('tail', [0, 0.1, -0.6], 'body');
    t.ball('#ffffff', [0, 0.05, -0.05], 0.19);
    for (let i = 0; i < 4; i++)
      t.cone(ice, [Math.sin(i * 1.57) * 0.12, 0.08 + Math.cos(i * 1.57) * 0.12, -0.2], [0.05, 0.3, 0.05], [-1.6, 0, 0]);
    for (const [n, x, z, big] of [
      ['legL', -0.2, 0.26, 0],
      ['legR', 0.2, 0.26, 0],
      ['legR2', -0.27, -0.34, 1],
      ['legL2', 0.27, -0.34, 1]
    ]) {
      const f = s.part(n, [x, 0.5, z]);
      f.ball(big ? shade : fur, [0, big ? -0.08 : -0.16, 0], big ? [0.17, 0.25, 0.24] : [0.095, 0.26, 0.1]);
      f.ball(navy, [0, -0.42, 0.09], [0.1, 0.075, big ? 0.26 : 0.15]);
    }
  },
  Mumblemoss(s) {
    const rock = '#8d8a80',
      dark = '#66645e',
      moss = '#7cc44a',
      deep = '#4b9440',
      cap = '#e0574f';
    const b = s.part('body', [0, 0.95, 0]);
    b.ball(rock, [0, 0, 0], [0.74, 0.68, 0.6]);
    b.ball(dark, [-0.3, -0.3, 0.12], [0.4, 0.34, 0.42]);
    b.ball(dark, [0.36, -0.18, 0.02], [0.36, 0.36, 0.46]);
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4,
        r = Math.sqrt(i / 16) * 0.6;
      b.ball(
        i % 2 ? moss : deep,
        [Math.cos(a) * r, 0.62 - r * r * 0.75, Math.sin(a) * r * 0.8 - 0.04],
        [0.25, 0.14, 0.23]
      );
    }
    face(b, 0.08, 0.5, 0.24, 0.13, '#5c940d', deep);
    smile(b, -0.16, 0.59, 0.14);
    b.ball(moss, [0, -0.3, 0.54], [0.24, 0.17, 0.1]);
    b.ball(deep, [0.02, -0.44, 0.5], [0.14, 0.13, 0.09]);
    const h = s.part('head', [0, 0.62, -0.04], 'body');
    for (const [x, z, k] of [
      [-0.26, 0.04, 1],
      [0.18, -0.12, 0.72],
      [0.02, 0.2, 0.5]
    ]) {
      h.cyl('#fff1d6', [x, 0.16 * k, z], [0.08 * k, 0.38 * k, 0.08 * k]);
      h.ball(cap, [x, 0.38 * k, z], [0.27 * k, 0.17 * k, 0.27 * k]);
      for (let i = 0; i < 4; i++)
        h.ball('#fff6e6', [x + Math.cos(i * 1.57) * 0.15 * k, 0.47 * k, z + Math.sin(i * 1.57) * 0.15 * k], 0.045 * k);
    }
    for (const x of [-1, 1]) {
      const a = s.part(x < 0 ? 'armL' : 'armR', [x * 0.72, 0.06, 0.06], 'body');
      a.ball(dark, [x * 0.07, -0.12, 0.02], [0.17, 0.24, 0.18]);
      a.ball(rock, [x * 0.13, -0.46, 0.08], [0.25, 0.25, 0.25]);
      a.ball(moss, [x * 0.15, -0.28, 0.06], [0.2, 0.08, 0.19]);
      const f = s.part(x < 0 ? 'legL' : 'legR', [x * 0.32, 0.42, 0]);
      f.ball(dark, [0, -0.12, 0], [0.22, 0.22, 0.22]);
      f.ball(rock, [0, -0.31, 0.08], [0.26, 0.12, 0.31]);
    }
  }
});

// A creature made in the creature maker, built from the parts that were picked.
function custom(s, k) {
  const { c1, c2, c3 } = k,
    up = k.legs === 'none' ? 0.42 : k.legs === 'two' ? 0.3 : 0.22,
    long = k.body === 'long',
    tall = k.body === 'tall',
    snake = k.body === 'snake',
    y = (tall ? 0.85 : 0.68) + up;
  const b = s.part('body', [0, y, 0]),
    size = {
      round: [0.52, 0.5, 0.52],
      long: [0.4, 0.38, 0.68],
      tall: [0.44, 0.64, 0.42],
      snake: [0.36, 0.36, 0.36],
      rock: [0.62, 0.5, 0.52]
    }[k.body];
  b.ball(c1, [0, 0, 0], size);
  b.ball(c2, [0, -size[1] * 0.14, size[2] * 0.22], [size[0] * 0.8, size[1] * 0.82, size[2] * 0.84]);
  if (snake)
    for (let i = 1; i < 8; i++) {
      b.ball(i % 2 ? c2 : c1, [Math.sin(i * 0.9) * 0.26, -i * 0.05, -i * 0.2], 0.36 - i * 0.03);
    }
  if (k.body === 'rock')
    for (const [x, q, z] of [
      [-0.4, 0.25, 0],
      [0.42, 0.1, -0.1],
      [0.1, 0.38, -0.2]
    ])
      b.ball(c3, [x, q, z], [0.24, 0.2, 0.24]);
  const top = (x, z) => size[1] * Math.sqrt(Math.max(0, 1 - (x / size[0]) ** 2 - (z / size[2]) ** 2)) * 0.97;
  if (k.marks === 'spots')
    for (const [x, z] of [
      [0.18, -0.1],
      [-0.2, -0.2],
      [0.02, -0.32],
      [0.26, 0.12],
      [-0.28, 0.06]
    ])
      b.ball(c3, [x, top(x, z), z], [0.09, 0.05, 0.09]);
  if (k.marks === 'stripes')
    for (let i = 0; i < 4; i++) {
      const z = 0.12 - i * 0.15;
      b.ball(c3, [0, top(0, z) - 0.02, z], [size[0] * 0.62, 0.06, 0.045]);
    }
  if (k.marks === 'glow')
    for (let i = 0; i < 4; i++)
      for (const x of [-1, 1]) {
        const z = 0.24 - i * 0.15;
        b.glow(c3, [x * size[0] * 0.9 * Math.sqrt(Math.max(0.1, 1 - (z / size[2]) ** 2)), 0.06, z], 0.055);
      }
  const h = s.part('head', [0, size[1] * (long ? 0.55 : 0.8), long || snake ? size[2] * 0.8 : 0.08], 'body');
  h.ball(c1, [0, 0.24, 0.04], [0.45, 0.4, 0.4]);
  h.ball(c2, [0, 0.11, 0.3], [0.23, 0.16, 0.18]);
  h.ball('#2a2140', [0, 0.19, 0.47], [0.05, 0.04, 0.035]);
  const eye = { round: [0.125, null], fierce: [0.11, c3], sleepy: [0.12, null] }[k.eyes];
  face(h, 0.3, 0.36, 0.19, eye[0], c3, eye[1]);
  if (k.eyes === 'sleepy') for (const x of [-1, 1]) h.ball(c1, [x * 0.19, 0.4, 0.39], [0.14, 0.09, 0.1]);
  smile(h, 0.06, 0.46, 0.08);
  cheeks(h, '#ffa3b1', 0.13, 0.42, 0.3);
  for (const x of [-1, 1]) {
    if (k.ears === 'cat') {
      h.cone(c1, [x * 0.28, 0.66, 0], [0.16, 0.4, 0.1], [0, 0, -x * 0.3]);
      h.cone(c3, [x * 0.28, 0.62, 0.06], [0.09, 0.26, 0.05], [0, 0, -x * 0.3]);
    }
    if (k.ears === 'bunny') {
      h.ball(c1, [x * 0.19, 0.92, -0.04], [0.11, 0.42, 0.08], [0, 0, -x * 0.18]);
      h.ball(c3, [x * 0.19, 0.92, 0.03], [0.06, 0.3, 0.04], [0, 0, -x * 0.18]);
    }
    if (k.ears === 'horns')
      for (let i = 0; i < 5; i++)
        h.ball(c3, [x * (0.26 + i * 0.06), 0.56 + i * 0.09, -0.02 - i * 0.02 + (i > 2 ? 0.06 : 0)], 0.1 - i * 0.014);
    if (k.ears === 'antlers') {
      h.cyl(c3, [x * 0.26, 0.74, -0.04], [0.035, 0.4, 0.035], [0, 0, -x * 0.4]);
      h.cyl(c3, [x * 0.44, 0.9, -0.04], [0.03, 0.26, 0.03], [0, 0, -x * 1.1]);
      h.cyl(c3, [x * 0.3, 1, -0.04], [0.028, 0.24, 0.028], [0, 0, x * 0.1]);
    }
    if (k.ears === 'fins') {
      h.cone(c3, [x * 0.5, 0.32, -0.05], [0.22, 0.42, 0.05], [0, 0, -x * 1.2]);
    }
    if (k.ears === 'antennae') {
      h.cyl('#2a2140', [x * 0.2, 0.78, 0], [0.02, 0.42, 0.02], [0, 0, -x * 0.4]);
      h.glow(c3, [x * 0.29, 1, 0], 0.09);
    }
    if (k.wings !== 'none') {
      const w = s.part(x < 0 ? 'wingL' : 'wingR', [x * size[0] * 0.75, size[1] * 0.45, -0.12], 'body');
      if (k.wings === 'feather')
        for (let i = 0; i < 5; i++)
          w.ball(
            i % 2 ? c2 : c3,
            [x * (0.16 + i * 0.16), 0.12 + i * 0.07 - (i > 3 ? 0.06 : 0), -0.05 - i * 0.03],
            [0.2, 0.3 - i * 0.03, 0.06],
            [0, 0, -x * (1.1 - i * 0.12)]
          );
      if (k.wings === 'butterfly') {
        w.ball(c3, [x * 0.46, 0.32, -0.05], [0.44, 0.34, 0.035], [0, x * 0.3, x * 0.5]);
        w.ball(c2, [x * 0.46, 0.33, -0.02], [0.28, 0.2, 0.035], [0, x * 0.3, x * 0.5]);
        w.ball(c3, [x * 0.34, -0.08, -0.07], [0.28, 0.24, 0.035], [0, x * 0.3, -x * 0.5]);
      }
      if (k.wings === 'dragon') {
        for (let i = 0; i < 3; i++) {
          w.cone(
            c3,
            [x * (0.3 + i * 0.16), 0.16 + i * 0.06, -0.04 - i * 0.02],
            [0.2, 0.72 - i * 0.08, 0.035],
            [0, 0, -x * (1 + i * 0.22)]
          );
        }
        w.cyl(c1, [x * 0.32, 0.32, -0.03], [0.04, 0.72, 0.04], [0, 0, -x * 1.05]);
      }
    }
    if (k.legs === 'two') {
      const f = s.part(x < 0 ? 'legL' : 'legR', [x * 0.22, up + 0.22, 0]);
      f.ball(c1, [0, -0.2, 0], [0.15, 0.27, 0.17]);
      f.ball(c3, [0, -up - 0.12, 0.1], [0.17, 0.09, 0.25]);
      const a = s.part(x < 0 ? 'armL' : 'armR', [x * size[0] * 0.88, 0.12, 0.1], 'body');
      a.ball(c1, [x * 0.08, -0.15, 0.06], [0.1, 0.23, 0.11], [0, 0, x * 0.4]);
      a.ball(c3, [x * 0.15, -0.33, 0.09], 0.085);
    }
  }
  if (k.legs === 'four') legs(s, c1, c3, size[0] * 0.58, size[2] * 0.55, up + 0.36, 0.12);
  if (k.legs === 'none')
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257;
      b.cone(
        i % 2 ? c1 : c2,
        [Math.cos(a) * size[0] * 0.5, -size[1] * 0.95, Math.sin(a) * size[2] * 0.5],
        [0.13, 0.4, 0.13],
        [Math.PI, 0, 0]
      );
    }
  const t = s.part('tail', [0, snake ? -0.38 : -0.02, snake ? -1.5 : -size[2] * 0.92], 'body');
  if (k.tail === 'fluffy')
    for (let i = 0; i < 5; i++)
      t.ball(i > 3 ? c3 : c1, [0, 0.06 + i * 0.12, -0.1 - i * 0.09], 0.14 + Math.sin(i * 0.8) * 0.09);
  if (k.tail === 'fish') {
    t.ball(c1, [0, 0.05, -0.16], [0.13, 0.12, 0.25]);
    for (const x of [-1, 1]) t.ball(c3, [x * 0.16, 0.18, -0.42], [0.26, 0.05, 0.15], [0.5, -x * 0.6, x * 0.5]);
  }
  if (k.tail === 'spikes')
    for (let i = 0; i < 5; i++) {
      t.ball(c1, [0, 0.02 + i * 0.03, -0.08 - i * 0.14], 0.15 - i * 0.022);
      t.cone(c3, [0, 0.18 + i * 0.02, -0.08 - i * 0.14], [0.05, 0.2, 0.05], [-0.4, 0, 0]);
    }
  if (k.tail === 'flame') {
    t.glow(c3, [0, 0.24, -0.16], [0.16, 0.6, 0.16], [-0.6, 0, 0], CONE);
    t.glow('#fff3b0', [0, 0.17, -0.12], [0.09, 0.36, 0.1], [-0.6, 0, 0], CONE);
  }
  if (k.tail === 'bolt')
    for (let i = 0; i < 4; i++)
      t.box(
        c3,
        [i % 2 ? 0.07 : -0.07, 0.05 + i * 0.17, -0.08 - i * 0.09],
        [0.24 + i * 0.06, 0.12, 0.07],
        [0, 0, i % 2 ? 0.75 : -0.75]
      );
  if (k.extra === 'mane')
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * 6.283;
      h.cone(c3, [Math.cos(a) * 0.42, 0.22 + Math.sin(a) * 0.4, -0.1], [0.14, 0.36, 0.1], [0, 0, a - 1.57]);
    }
  if (k.extra === 'gem') h.glow(c3, [0, 0.55, 0.33], [0.08, 0.12, 0.06], [0, 0, 0], new THREE.OctahedronGeometry(1));
  if (k.extra === 'crown')
    for (let i = 0; i < 7; i++)
      h.cone('#ffc832', [Math.sin(i * 0.9) * 0.24, 0.68, Math.cos(i * 0.9) * 0.22], [0.08, 0.24, 0.08]);
  if (k.extra === 'shell') {
    b.ball(c3, [0, size[1] * 0.3, -0.1], [size[0] * 1.02, size[1] * 0.92, size[2] * 0.84]);
    for (const [x, z] of [
      [0, -0.1],
      [0.22, -0.2],
      [-0.22, -0.2],
      [0, -0.36]
    ])
      b.ball(c2, [x, size[1] * (1.18 - (x * x + z * z) * 1.6), z], [0.12, 0.06, 0.12]);
  }
  if (k.extra === 'flower') {
    for (let i = 0; i < 6; i++)
      h.ball(c3, [0.24 + Math.cos(i * 1.047) * 0.11, 0.6, 0.14 + Math.sin(i * 1.047) * 0.11], [0.09, 0.04, 0.09]);
    h.ball('#ffe066', [0.24, 0.63, 0.14], 0.06);
  }
}

const DEFAULTS = { stage: 2 };
// A creature by name. Anything without its own design uses the design for its type.
// Mastery stars circle a creature; from three it is outlined in gold, and at five it wears a halo.
const starShape = (() => {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2,
      d = i % 2 ? 0.45 : 1;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d);
  }
  return new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false })
    .translate(0, 0, -0.15)
    .scale(0.12, 0.12, 0.12);
})();
const starGold = new THREE.MeshBasicMaterial({ color: '#ffd43b', toneMapped: false });
function starRing(stars, height) {
  const orbit = new THREE.Group();
  for (let i = 0; i < stars; i++) {
    const m = new THREE.Mesh(starShape.clone(), starGold),
      a = (i / stars) * Math.PI * 2;
    m.position.set(Math.cos(a) * 1.05, height * 0.55, Math.sin(a) * 1.05);
    m.rotation.y = Math.PI / 2 - a;
    orbit.add(m);
  }
  return orbit;
}
export function creature(name, size = 1, edge = false, stars = 0) {
  const p = { ...DEFAULTS, ...KINDS[name] },
    s = new Sculpt();
  if (p.look) custom(s, p.look);
  else (HERO_DESIGNS[p.design || name] || DESIGNS[p.type] || DESIGNS.Water)(s, p.stage);
  const holder = new THREE.Group(),
    { group, joints, mats } = s.build(edge && stars >= 3 ? 'gold' : edge);
  group.scale.setScalar([0.95, 1.15, 1.4][p.stage - 1]);
  holder.scale.setScalar(size);
  holder.add(group);
  const base = Object.fromEntries(Object.entries(joints).map(([k, j]) => [k, j.position.clone()]));
  holder.userData = {
    name,
    type: p.type,
    stage: p.stage,
    group,
    joints,
    base,
    mats,
    seed: Math.random() * 9,
    floats: p.look ? p.look.legs === 'none' : p.type === 'Ghost' || p.type === 'Psychic' || p.style === 'dive',
    soars: p.style === 'dive',
    orbit: null,
    height: [1.7, 2.3, 3][p.stage - 1] * size
  };
  if (stars) {
    holder.add((holder.userData.orbit = starRing(stars, [1.7, 2.3, 3][p.stage - 1])));
    if (stars >= 5) {
      // the halo belongs to the head, so it follows every nod
      holder.updateMatrixWorld(true);
      const head = joints.head || joints.body,
        box = new THREE.Box3().setFromObject(head),
        scale = size * group.scale.y,
        at = head.getWorldPosition(new THREE.Vector3()),
        halo = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 8, 28), starGold);
      halo.rotation.x = Math.PI / 2;
      halo.position.y = (box.max.y - at.y) / scale + 0.14;
      head.add(halo);
    }
  }
  return holder;
}
// speed: 0 standing, 1 walking or running
export function pose(c, t, speed = 0) {
  const { joints: j, base, floats, seed, group } = c.userData,
    k = t + seed,
    swing = Math.sin(k * 11) * 0.7 * speed;
  if (c.userData.orbit) {
    c.userData.orbit.rotation.y = k * 0.9;
    c.userData.orbit.position.y = Math.sin(k * 1.7) * 0.08;
  }
  j.body.position.y =
    base.body.y +
    (floats ? Math.sin(k * 1.8) * 0.1 : Math.sin(k * 2.6) * 0.018 + Math.abs(Math.sin(k * 11)) * 0.09 * speed);
  j.body.scale.set(1, 1 + Math.sin(k * 2.6) * 0.016, 1);
  if (j.head) {
    j.head.rotation.z = Math.sin(k * 0.9) * 0.05;
    j.head.rotation.y = Math.sin(k * 0.55) * 0.18 * (1 - speed);
    j.head.rotation.x = Math.sin(k * 2.6) * 0.03;
  }
  if (j.tail) {
    j.tail.rotation.y = Math.sin(k * (3 + speed * 5)) * 0.3;
  }
  for (const [n, d] of [
    ['legL', 1],
    ['legR', -1],
    ['legL2', 1],
    ['legR2', -1]
  ])
    if (j[n]) j[n].rotation.x = swing * d;
  if (j.armL) {
    j.armL.rotation.x = Math.sin(k * 2.2) * 0.12 + swing;
    j.armR.rotation.x = -Math.sin(k * 2.2) * 0.12 - swing;
  }
  if (j.wingL) {
    const w = Math.sin(k * (speed ? 14 : 2.4)) * (speed ? 0.35 : 0.08) + 0.05;
    j.wingL.rotation.z = -w;
    j.wingR.rotation.z = w;
  }
  if (c.userData.soars) {
    const w = Math.sin(k * (speed ? 5 : 2)) * 0.22;
    j.wingL.rotation.z = -w;
    j.wingR.rotation.z = w;
  }
  if (j.key) j.key.rotation.y = k * 1.6;
  for (let i = 0; i < 6; i++)
    if (j['ribbon' + i]) {
      j['ribbon' + i].rotation.x = Math.sin(k * 1.9 + i) * 0.22;
      j['ribbon' + i].rotation.z = Math.cos(k * 1.6 + i * 2) * 0.18;
    }
  group.rotation.x = speed * 0.06;
}
export function tint(c, colour, amount) {
  const m = c.userData.mats[0];
  m.emissive.set(colour);
  m.emissiveIntensity = amount;
}

export function person(
  { coat = '#1fb6a6', hair = '#2b2f55', skin = '#d29a73', trousers = '#2c355e', hat, bag, mask } = {},
  edge = false
) {
  const s = new Sculpt(),
    b = s.part('body', [0, 0.98, 0]);
  b.ball(coat, [0, 0.04, 0], [0.33, 0.4, 0.25]);
  b.cyl(coat, [0, -0.2, 0], [0.31, 0.24, 0.24]);
  b.cyl('#ffffff', [0, 0.34, 0], [0.17, 0.09, 0.16]);
  b.cyl('#ffffff', [0, -0.03, 0.235], [0.025, 0.5, 0.02]);
  b.cyl(trousers, [0, -0.33, 0], [0.29, 0.12, 0.22]);
  if (bag) {
    b.box(bag, [0, 0.03, -0.32], [0.44, 0.5, 0.24]);
    b.box('#fff3bf', [0, -0.06, -0.45], [0.26, 0.18, 0.05]);
    for (const x of [-0.2, 0.2]) b.box(bag, [x, 0.12, 0.2], [0.08, 0.5, 0.08], [0.2, 0, 0]);
  }
  const h = s.part('head', [0, 0.42, 0], 'body');
  h.ball(skin, [0, 0.32, 0], [0.4, 0.39, 0.37]);
  for (const x of [-1, 1]) {
    h.ball(skin, [x * 0.39, 0.29, 0], [0.07, 0.1, 0.07]);
    h.ball('#ffffff', [x * 0.15, 0.32, 0.335], [0.085, 0.105, 0.05]);
    h.ball('#2a2140', [x * 0.145, 0.315, 0.365], [0.055, 0.08, 0.04]);
    h.glow('#ffffff', [x * 0.145 + 0.02, 0.35, 0.402], 0.018);
    h.box(hair, [x * 0.15, 0.46, 0.35], [0.13, 0.03, 0.04], [0, 0, -x * 0.1]);
  }
  h.ball(skin, [0, 0.25, 0.38], 0.035);
  smile(h, 0.16, 0.35, 0.06);
  cheeks(h, '#e8836b', 0.2, 0.31, 0.23);
  h.ball(hair, [0, 0.42, -0.07], [0.44, 0.37, 0.41]);
  for (let i = 0; i < 5; i++) h.ball(hair, [-0.26 + i * 0.13, 0.55, 0.25], [0.11, 0.13, 0.1], [0.5, 0, (i - 2) * 0.25]);
  for (const x of [-1, 1]) h.ball(hair, [x * 0.36, 0.28, -0.06], [0.1, 0.24, 0.2]);
  if (mask) {
    h.ball('#c9cedb', [0, 0.3, 0.06], [0.37, 0.36, 0.36]);
    for (const x of [-1, 1]) {
      h.ball('#23263a', [x * 0.14, 0.33, 0.375], [0.08, 0.05, 0.05], [0, 0, x * 0.3]);
      h.glow('#ffd77a', [x * 0.14, 0.33, 0.415], [0.035, 0.028, 0.02]);
    }
    h.cone('#8d93a5', [0, 0.12, 0.38], [0.05, 0.16, 0.04], [Math.PI, 0, 0]);
  }
  if (hat) {
    h.ball(hat, [0, 0.56, -0.03], [0.45, 0.29, 0.43]);
    h.ball(hat, [0, 0.54, 0.36], [0.3, 0.045, 0.26], [0.12, 0, 0]);
    h.ball('#ffffff', [0, 0.65, 0.32], [0.13, 0.12, 0.06]);
    h.ball('#ffffff', [0, 0.85, -0.03], 0.05);
  }
  for (const [x, a, l] of [
    [-1, 'armL', 'legL'],
    [1, 'armR', 'legR']
  ]) {
    const arm = s.part(a, [x * 0.32, 0.2, 0], 'body');
    arm.ball(coat, [x * 0.05, -0.13, 0], [0.115, 0.22, 0.125], [0, 0, x * 0.22]);
    arm.cyl(skin, [x * 0.1, -0.32, 0], [0.07, 0.2, 0.07], [0, 0, x * 0.15]);
    arm.ball(skin, [x * 0.12, -0.44, 0.01], 0.09);
    const leg = s.part(l, [x * 0.15, 0.64, 0]);
    leg.cyl(trousers, [0, -0.24, 0], [0.125, 0.52, 0.13]);
    leg.ball('#f4f4fa', [0, -0.55, 0.07], [0.14, 0.1, 0.22]);
    leg.box('#e8504f', [0, -0.6, 0.07], [0.2, 0.035, 0.34]);
  }
  const { group, joints, mats } = s.build(edge),
    holder = new THREE.Group();
  holder.add(group);
  const base = Object.fromEntries(Object.entries(joints).map(([k, j]) => [k, j.position.clone()]));
  holder.userData = { group, joints, base, mats, seed: Math.random() * 9, height: 2.3 };
  return holder;
}
