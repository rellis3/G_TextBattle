// Trees, rocks, grass and buildings, shared by the world and the battle arenas.
import * as THREE from 'three';
import { piece, merge, ball as fine, cone, cyl, box } from './sculpt.js';
import { uniforms } from './stage.js';

// Scenery is drawn hundreds of times over, so its shapes are kept simple.
const ball = new THREE.SphereGeometry(1, 11, 8),
  petal = new THREE.SphereGeometry(1, 6, 4),
  stalk = new THREE.CylinderGeometry(1, 1, 1, 5);
let seed = 11;
export const reseed = n => {
  seed = n;
};
export const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// Leaves and grass take on the colours of the land they grow in.
export const TINT = {
  meadow: '#f6ffb0',
  forest: '#5fc9c0',
  beach: '#ffe08a',
  volcano: '#e0559a',
  frost: '#c3b8ff',
  gloam: '#4fb3c0',
  reef: '#ff9fb8',
  city: '#d9b56a',
  sky: '#fff0b0'
};
export const matte = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });

// Leaves and grass bend in the breeze; the higher the point, the more it moves.
function breezy(strength) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    s.uniforms.time = uniforms.time;
    // Light both sides of a leaf the same way, so none turn black.
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')
    );
    s.vertexShader =
      'uniform float time;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      #ifdef USE_INSTANCING
        float sway = max(position.y, 0.) * ${strength.toFixed(3)} * (sin(time * 1.7 + instanceMatrix[3].x * .35 + instanceMatrix[3].z * .2) + .4 * sin(time * 4.1 + instanceMatrix[3].x));
        transformed.x += sway; transformed.z += sway * .4;
      #endif`
      );
  };
  return m;
}
const leaves = breezy(0.022),
  blades = breezy(0.22);

const lump = (l, c, spots) =>
  spots.forEach(([x, y, z, r], i) => l.push(piece(ball, c[i % c.length], [x, y, z], [r, r * 0.86, r])));
export const SHAPES = {
  round() {
    const l = [
      piece(cyl, '#8a5a35', [0, 0.8, 0], [0.2, 1.7, 0.2]),
      piece(cyl, '#7a4d2c', [0.2, 1.3, 0], [0.08, 0.7, 0.08], [0, 0, -0.7])
    ];
    lump(
      l,
      ['#3f9d51', '#4fb361', '#63c86f', '#46ab58'],
      [
        [0, 2.2, 0, 1.05],
        [0.65, 1.95, 0.25, 0.7],
        [-0.65, 2.05, -0.1, 0.72],
        [0.15, 2.85, 0.1, 0.75],
        [-0.2, 2.1, 0.65, 0.65],
        [0.1, 2, -0.65, 0.68]
      ]
    );
    return merge(l);
  },
  pine() {
    const l = [piece(cyl, '#6e4629', [0, 0.7, 0], [0.2, 1.4, 0.2])];
    for (let k = 0; k < 5; k++)
      l.push(
        piece(
          cone,
          ['#1f6b42', '#25794a', '#2c8752', '#35955b', '#40a366'][k],
          [0, 1.4 + k * 0.72, 0],
          [1.45 - k * 0.25, 1.35, 1.45 - k * 0.25],
          [0, k, 0]
        )
      );
    return merge(l);
  },
  snowpine() {
    const l = [piece(cyl, '#6e4629', [0, 0.7, 0], [0.2, 1.4, 0.2])];
    for (let k = 0; k < 5; k++) {
      const r = 1.4 - k * 0.24,
        y = 1.4 + k * 0.72;
      l.push(
        piece(cone, '#3b7d6a', [0, y, 0], [r, 1.3, r]),
        piece(cone, '#f5faff', [0, y + 0.23, 0], [r * 0.74, 0.96, r * 0.74])
      );
    }
    return merge(l);
  },
  palm() {
    const l = [];
    for (let k = 0; k < 7; k++)
      l.push(
        piece(
          cyl,
          k % 2 ? '#b07d4b' : '#9c6c3e',
          [Math.pow(k / 7, 2) * 0.9, 0.3 + k * 0.52, 0],
          [0.19 - k * 0.01, 0.6, 0.19 - k * 0.01],
          [0, 0, -k * 0.05]
        )
      );
    for (let i = 0; i < 8; i++) {
      const a = i * 0.785;
      for (let j = 0; j < 4; j++)
        l.push(
          piece(
            ball,
            ['#2f9e54', '#3fb665'][i % 2],
            [0.8 + Math.cos(a) * (0.35 + j * 0.42), 4 + [0.1, 0.16, 0.02, -0.3][j], Math.sin(a) * (0.35 + j * 0.42)],
            [0.36, 0.07, 0.2 - j * 0.03],
            [0, -a, -[-0.3, 0, 0.35, 0.8][j]]
          )
        );
    }
    for (let i = 0; i < 3; i++)
      l.push(piece(ball, '#7a4d2c', [0.8 + Math.cos(i * 2.1) * 0.2, 3.75, Math.sin(i * 2.1) * 0.2], 0.16));
    return merge(l);
  },
  burnt() {
    const l = [piece(cyl, '#3a2a2c', [0, 1.1, 0], [0.2, 2.3, 0.2])];
    for (let i = 0; i < 5; i++)
      l.push(
        piece(
          cyl,
          '#463236',
          [Math.cos(i * 1.3) * 0.4, 1.3 + i * 0.25, Math.sin(i * 1.3) * 0.4],
          [0.06, 1, 0.06],
          [Math.sin(i * 1.3) * 0.9, 0, -Math.cos(i * 1.3) * 0.9]
        )
      );
    return merge(l);
  },
  rock() {
    const g = new THREE.IcosahedronGeometry(1, 1),
      mk = (c, p, s) => {
        const q = piece(g, c, p, s);
        q.setIndex([...Array(q.attributes.position.count).keys()]);
        return q;
      };
    return merge([mk('#9aa3ad', [0, 0.35, 0], [0.95, 0.7, 0.8]), mk('#adb6bf', [0.75, 0.2, 0.3], [0.5, 0.42, 0.45])]);
  },
  tuft() {
    const g = new THREE.BufferGeometry(),
      p = [],
      c = [],
      n = [],
      lo = new THREE.Color('#3f9d47'),
      hi = new THREE.Color('#a6ec7c');
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05,
        r = 0.07 + (i % 3) * 0.06,
        x = Math.cos(a) * r,
        z = Math.sin(a) * r,
        w = 0.045,
        h = 0.5 + ((i * 37) % 10) * 0.045;
      p.push(x - w, 0, z, x + w, 0, z, x + Math.cos(a) * 0.16, h, z + Math.sin(a) * 0.16);
      for (const k of [lo, lo, hi]) c.push(k.r, k.g, k.b);
      n.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    return g;
  },
  flower() {
    const l = [piece(stalk, '#3f9d47', [0, 0.17, 0], [0.02, 0.34, 0.02])];
    for (let i = 0; i < 5; i++)
      l.push(
        piece(petal, '#ffffff', [Math.cos(i * 1.257) * 0.09, 0.36, Math.sin(i * 1.257) * 0.09], [0.075, 0.035, 0.075])
      );
    l.push(piece(petal, '#ffd43b', [0, 0.38, 0], 0.05));
    return merge(l);
  },
  bigshroom() {
    const l = [
      piece(cyl, '#c9d8ea', [0, 1.5, 0], [0.32, 3, 0.32]),
      piece(cyl, '#dfe9f5', [0, 0.3, 0], [0.5, 0.6, 0.5])
    ];
    for (const [y, r, c] of [
      [3.1, 1.75, '#5b4fc4'],
      [3.45, 1.3, '#7466de']
    ])
      l.push(piece(fine, c, [0, y, 0], [r, r * 0.42, r]));
    for (let i = 0; i < 8; i++)
      l.push(piece(ball, '#9dfff0', [Math.cos(i * 0.785) * 1.2, 3.45, Math.sin(i * 0.785) * 1.2], [0.2, 0.12, 0.2]));
    l.push(piece(cyl, '#8ff5e4', [0, 2.92, 0], [1.2, 0.05, 1.2]));
    return merge(l);
  },
  coral() {
    const l = [],
      cs = ['#ff6f91', '#ff8fa8', '#ffb199'];
    const branch = (x, z, h, k, c) => {
      for (let i = 0; i < 5; i++)
        l.push(
          piece(
            ball,
            c,
            [x + Math.sin(i * 0.9 + k) * 0.16 * i, 0.3 + i * h, z + Math.cos(i * 0.8 + k) * 0.14 * i],
            [0.32 - i * 0.035, 0.4, 0.32 - i * 0.035]
          )
        );
    };
    branch(0, 0, 0.55, 0, cs[0]);
    branch(0.35, 0.1, 0.42, 2, cs[1]);
    branch(-0.35, -0.1, 0.46, 4, cs[2]);
    branch(0, 0.4, 0.36, 1, cs[1]);
    l.push(piece(ball, '#8a7fd6', [0.7, 0.2, -0.4], [0.5, 0.34, 0.5]));
    return merge(l);
  },
  tower() {
    const l = [
      piece(box, '#b8876a', [0, 1.7, 0], [2, 3.4, 2]),
      piece(box, '#8a5f48', [0, 3.5, 0], [2.35, 0.3, 2.35]),
      piece(box, '#c99677', [0, 4.4, 0], [1.5, 1.7, 1.5]),
      piece(cone, '#2f8f83', [0, 6, 0], [1.4, 1.8, 1.4])
    ];
    for (const [x, z] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ]) {
      l.push(
        piece(cyl, '#fff3d0', [x * 0.77, 4.45, z * 0.77], [0.5, 0.06, 0.5], z ? [1.57, 0, 0] : [0, 0, 1.57]),
        piece(
          box,
          '#ffe08a',
          [x * 1.01 + (z ? 0.45 : 0), 1.9, z * 1.01 + (x ? 0.45 : 0)],
          z ? [0.4, 0.7, 0.05] : [0.05, 0.7, 0.4]
        ),
        piece(
          box,
          '#ffe08a',
          [x * 1.01 - (z ? 0.45 : 0), 1.9, z * 1.01 - (x ? 0.45 : 0)],
          z ? [0.4, 0.7, 0.05] : [0.05, 0.7, 0.4]
        )
      );
    }
    return merge(l);
  },
  cloudtree() {
    const l = [piece(cyl, '#d8c3f0', [0, 1, 0], [0.17, 2, 0.17])];
    lump(
      l,
      ['#ffffff', '#ffe3f1', '#e3ecff'],
      [
        [0, 2.4, 0, 1],
        [0.75, 2.2, 0.2, 0.7],
        [-0.75, 2.25, -0.1, 0.72],
        [0.1, 3, 0.1, 0.72],
        [-0.1, 2.2, 0.7, 0.6]
      ]
    );
    return merge(l);
  },
  mushroom() {
    const l = [
      piece(cyl, '#fff3dc', [0, 0.3, 0], [0.15, 0.6, 0.15]),
      piece(ball, '#9b6bff', [0, 0.62, 0], [0.48, 0.3, 0.48])
    ];
    for (let i = 0; i < 6; i++)
      l.push(
        piece(
          ball,
          '#c8fff0',
          [Math.cos(i * 1.05) * 0.3, 0.8 - (i % 2) * 0.08, Math.sin(i * 1.05) * 0.3],
          [0.08, 0.04, 0.08]
        )
      );
    return merge(l);
  },
  spots() {
    const l = [piece(ball, '#5ff5e0', [0, 0.63, 0], [0.492, 0.31, 0.492])];
    return merge(l);
  },
  crystal() {
    const l = [];
    for (let i = 0; i < 5; i++)
      l.push(
        piece(
          new THREE.OctahedronGeometry(1),
          ['#a5e4ff', '#7cc7ff', '#d5f4ff'][i % 3],
          [Math.cos(i * 1.3) * 0.3 * (i ? 1 : 0), 0.7 - i * 0.08, Math.sin(i * 1.3) * 0.3 * (i ? 1 : 0)],
          [0.24 - i * 0.02, 1.15 - i * 0.15, 0.24 - i * 0.02],
          [Math.sin(i) * 0.35, 0, Math.cos(i) * 0.35]
        )
      );
    l.forEach(g => g.index || g.setIndex([...Array(g.attributes.position.count).keys()]));
    return merge(l);
  }
};
export const shine = new THREE.MeshBasicMaterial({
  vertexColors: true,
  transparent: true,
  opacity: 0,
  toneMapped: false
});
const made = {};
// Draw many copies at once. spots: [x, y, z, scale, colour?]
// Split into tiles, so tiles behind the camera or far away aren't drawn at all.
const TILE = 34;
export function scatter(target, kind, spots, options = {}) {
  const tiles = {};
  for (const s of spots) (tiles[Math.floor(s[0] / TILE) + ',' + Math.floor(s[2] / TILE)] ||= []).push(s);
  return Object.values(tiles).map(t => plantTile(target, kind, t, options));
}
function plantTile(target, kind, spots, { shadow = true }) {
  const mat =
    kind === 'tuft'
      ? blades
      : kind === 'spots'
        ? shine
        : ['round', 'palm', 'flower', 'pine', 'snowpine'].includes(kind)
          ? leaves
          : matte;
  const mesh = new THREE.InstancedMesh((made[kind] ||= SHAPES[kind]()), mat, spots.length),
    o = new THREE.Object3D(),
    c = new THREE.Color();
  spots.forEach(([x, y, z, s, colour], i) => {
    o.position.set(x, y, z);
    o.rotation.y = rand() * 6.28;
    o.scale.setScalar(s);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    mesh.setColorAt(i, c.set(colour || '#ffffff'));
  });
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  target.add(mesh);
  return mesh;
}

export function water(w, d, deep = '#1c86d6', light = '#7fe3f5', cuts = 1) {
  const m = new THREE.ShaderMaterial({
    transparent: true,
    fog: true,
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      deep: { value: new THREE.Color(deep) },
      light: { value: new THREE.Color(light) },
      time: uniforms.time
    },
    vertexShader: `varying vec2 p; uniform float time; \n#include <fog_pars_vertex>\n void main(){ vec4 w = modelMatrix * vec4(position,1.); p = w.xz; w.y += sin(p.x * .35 + time) * .05 + cos(p.y * .3 + time * .8) * .05; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition; \n#include <fog_vertex>\n }`,
    fragmentShader: `varying vec2 p; uniform float time; uniform vec3 deep, light; \n#include <fog_pars_fragment>\n
      float wave(vec2 q){ vec2 a = q; float s = 0.; for (int i = 0; i < 3; i++) { a += vec2(sin(a.y * 1.3 + time * .7), cos(a.x * 1.1 - time * .6)) * .6; s += abs(sin(a.x) * cos(a.y)); a *= 1.35; } return s / 3.; }
      void main(){ float k = wave(p * .55); vec3 c = mix(deep, light, smoothstep(.25, .75, k)); c = mix(c, vec3(1.), smoothstep(.72, .8, k) * .8); gl_FragColor = vec4(c, .93); \n#include <colorspace_fragment>\n #include <fog_fragment>\n }`
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d, cuts, cuts), m);
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
}

export function house(p) {
  const l = [],
    f = p.d / 2,
    add = (g, c, at, s, r) => l.push(piece(g, c, at, s, r));
  add(box, '#a8937a', [0, 0.2, 0], [p.w + 0.5, 0.7, p.d + 0.5]);
  add(box, p.wall, [0, 1.95, 0], [p.w, 3.3, p.d]);
  for (const x of [-1, 1])
    for (const z of [-1, 1]) add(box, '#8a5a35', [(x * p.w) / 2, 1.95, z * f], [0.28, 3.35, 0.28]);
  add(box, '#8a5a35', [0, 3.55, 0], [p.w + 0.2, 0.2, p.d + 0.2]);
  for (const side of [-1, 1])
    for (let r = 0; r < 6; r++)
      add(
        box,
        new THREE.Color(p.roof).offsetHSL(0, 0, (r % 2) * 0.035 - 0.015),
        [0, 3.72 + r * 0.3, side * (f + 0.55 - (r * (f + 0.5)) / 6)],
        [p.w + 1, 0.2, (f + 0.5) / 6 + 0.28],
        [side * 0.45, 0, 0]
      );
  add(box, '#ffffff', [0, 5.42, 0], [p.w + 1.15, 0.2, 0.45]);
  for (let r = 0; r < 5; r++)
    for (const x of [-1, 1])
      add(box, p.wall, [x * (p.w / 2 - 0.1), 3.8 + r * 0.32, 0], [0.2, 0.34, p.d * (0.92 - r * 0.19)]);
  add(box, '#ffffff', [0, 1.35, f + 0.04], [2, 2.5, 0.14]);
  add(box, '#7a4a2b', [0, 1.25, f + 0.1], [1.55, 2.2, 0.12]);
  add(box, '#93603a', [0, 1.7, f + 0.15], [1.1, 0.8, 0.06]);
  add(fine, '#ffd43b', [0.55, 1.2, f + 0.2], 0.09);
  add(box, p.roof, [0, 2.9, f + 0.55], [2.7, 0.16, 1.2], [0.18, 0, 0]);
  for (const x of [-1.15, 1.15]) add(cyl, '#ffffff', [x, 1.45, f + 0.95], [0.08, 2.7, 0.08]);
  add(box, '#c9b48f', [0, 0.1, f + 0.95], [2.8, 0.3, 1.5]);
  for (const s of [-1, 1])
    for (const k of p.w > 8 ? [0.24, 0.4] : [0.34]) {
      const x = s * p.w * k;
      add(box, '#ffffff', [x, 2.1, f + 0.05], [1.25, 1.35, 0.12]);
      add(box, '#8fdcff', [x, 2.1, f + 0.1], [1.02, 1.12, 0.08]);
      add(box, '#ffffff', [x, 2.1, f + 0.15], [0.07, 1.12, 0.04]);
      add(box, '#ffffff', [x, 2.1, f + 0.15], [1.02, 0.07, 0.04]);
      add(box, '#8a5a35', [x, 1.32, f + 0.22], [1.3, 0.22, 0.34]);
      for (const q of [-0.4, -0.13, 0.13, 0.4])
        add(ball, ['#ff6b81', '#ffd43b'][Math.abs(q) > 0.2 ? 1 : 0], [x + q, 1.5, f + 0.24], [0.14, 0.12, 0.12]);
    }
  add(box, '#c98a6b', [p.w * 0.3, 5.2, -p.d * 0.18], [0.7, 1.6, 0.7]);
  add(box, '#e6d3c4', [p.w * 0.3, 6, -p.d * 0.18], [0.9, 0.18, 0.9]);
  const m = new THREE.Mesh(
    merge(
      l.map(g => {
        g.index || g.setIndex([...Array(g.attributes.position.count).keys()]);
        return g;
      })
    ),
    matte
  );
  m.castShadow = m.receiveShadow = true;
  m.position.set(p.x, 0, p.z);
  return m;
}
