// Builds the far lands from the story: each is its own map with a gate home, people, creatures and treasure.
import * as THREE from 'three';
import { piece, merge, ball, cyl, box, cone, person, creature } from './sculpt.js';
import { lighting, particles, MOODS } from './stage.js';
import { scatter, matte, rand, reseed, water } from './scenery.js';

export const SIZE = 40,
  GATE = { x: 0, z: 34 },
  THRONE = { x: 0, z: -28 };
const indexed = l =>
  l.map(q => {
    if (!q.index) q.setIndex([...Array(q.attributes.position.count).keys()]);
    return q;
  });
const solid = l => {
  const m = new THREE.Mesh(merge(indexed(l)), matte);
  m.castShadow = m.receiveShadow = true;
  return m;
};

// A round stone gate with a swirling middle.
export function gate(colour, open) {
  const g = new THREE.Group(),
    l = [];
  for (let i = 0; i < 15; i++) {
    const a = (i / 14) * Math.PI * 1.32 - 0.5;
    l.push(
      piece(
        box,
        i % 2 ? '#8d93a8' : '#a5abc0',
        [Math.cos(a) * 2.1, 2.1 + Math.sin(a) * 2.1, 0],
        [0.72, 0.72, 0.9],
        [0, 0, a]
      )
    );
  }
  for (const x of [-1.9, 1.9]) l.push(piece(box, '#7c8298', [x, 0.5, 0], [1, 1.1, 1.2]));
  l.push(piece(cyl, '#a5abc0', [0, 0.06, 0], [2.7, 0.14, 1.7]));
  g.add(solid(l));
  const swirl = new THREE.Mesh(
    new THREE.CircleGeometry(1.8, 32),
    new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
  );
  swirl.position.y = 2.1;
  const arms = [];
  for (let i = 0; i < 26; i++) {
    const a = i * 0.7,
      r = 0.2 + i * 0.058;
    arms.push(piece(ball, '#ffffff', [Math.cos(a) * r, Math.sin(a) * r, 0], [0.12, 0.12, 0.05]));
  }
  const spin = new THREE.Mesh(merge(indexed(arms)), new THREE.MeshBasicMaterial({ vertexColors: true }));
  spin.position.set(0, 2.1, 0.04);
  g.add(swirl, spin);
  g.userData = { swirl, spin };
  openGate(g, open);
  return g;
}
export function openGate(g, open) {
  g.userData.open = open;
  g.userData.swirl.visible = g.userData.spin.visible = open;
}

export function buildArea(id, { chest, spawn, levels }) {
  const A = AREAS[id],
    s = new THREE.Scene(),
    solids = [],
    l = [],
    big = [],
    add = (g, c, p, z, r) => l.push(piece(g, c, p, z, r));
  reseed(id.length * 97 + id.charCodeAt(0));
  const light = lighting(s);
  light.set(MOODS[id]);
  light.update(1);
  const n = 90,
    g = new THREE.PlaneGeometry(130, 130, n, n);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position,
    col = new Float32Array(p.count * 3),
    c1 = new THREE.Color(A.ground[0]),
    c2 = new THREE.Color(A.ground[1]),
    path = new THREE.Color({ gloam: '#5b7f8a', reef: '#fff2cc', city: '#d8c6b2', sky: '#ffffff' }[id]),
    c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      d = Math.hypot(x, z),
      k = (Math.sin(x * 0.4) * Math.cos(z * 0.33) + 1) / 2;
    c.copy(c1).lerp(c2, k);
    const near = Math.abs(x - Math.sin(z * 0.13) * 2.4);
    if (near < 2.6) c.lerp(path, Math.min(1, 2.6 - near) * 0.85);
    if (d > SIZE - 1) p.setY(i, id === 'sky' ? -(d - SIZE + 1) * 2.4 : (d - SIZE + 1) * 0.55);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  const floor = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  floor.receiveShadow = true;
  s.add(floor);
  const free = (x, z, gap) =>
    Math.abs(x - Math.sin(z * 0.13) * 2.4) > 2.4 + gap &&
    Math.hypot(x - THRONE.x, z - THRONE.z) > 7 + gap &&
    Math.hypot(x, z - GATE.z) > 5 + gap &&
    !homes.some(h => Math.hypot(x - h.x, z - h.z) < h.r + gap) &&
    !spots.some(q => Math.hypot(x - q[0], z - q[1]) < 3 + gap) &&
    !solids.some(q => Math.hypot(x - q.x, z - q.z) < q.r + gap);
  const homes = [
      [-20, 12],
      [20, 6],
      [-22, -14],
      [19, -17]
    ].map(([x, z]) => ({ zone: id, x, z, r: 7, levels, list: A.wild, parent: s, cave: true })),
    spots = [
      [-31, -2],
      [29, 20],
      [6, 16]
    ];
  // props that make each land its own place
  const trees = [],
    small = [];
  for (let i = 0; i < 260 && trees.length < 46; i++) {
    const a = rand() * 6.3,
      d = 6 + rand() * (SIZE - 8),
      x = Math.cos(a) * d,
      z = Math.sin(a) * d;
    if (!free(x, z, 1.4)) continue;
    const k = 0.8 + rand() * 0.8;
    trees.push([x, 0, z, k]);
    solids.push({ x, z, r: id === 'city' ? 1.7 * k : 0.75 * k });
  }
  scatter(s, A.prop, trees);
  for (let i = 0; i < 700; i++) {
    const a = rand() * 6.3,
      d = Math.sqrt(rand()) * (SIZE - 2),
      x = Math.cos(a) * d,
      z = Math.sin(a) * d;
    if (Math.abs(x - Math.sin(z * 0.13) * 2.4) > 2.6)
      small.push([
        x,
        0,
        z,
        0.7 + rand() * 0.7,
        { gloam: '#5fd0c4', reef: '#ff9fb8', city: '#e2c37b', sky: '#fff3b8' }[id]
      ]);
  }
  scatter(s, 'tuft', small.slice(0, id === 'city' ? 160 : 700), { shadow: false });
  for (const h of homes)
    scatter(
      s,
      'tuft',
      Array.from({ length: 330 }, () => {
        const a = rand() * 6.3,
          d = Math.sqrt(rand()) * h.r;
        return [
          h.x + Math.cos(a) * d,
          0,
          h.z + Math.sin(a) * d,
          1.5 + rand() * 0.7,
          { gloam: '#3f9fb0', reef: '#2fae8f', city: '#c99b4a', sky: '#a9d4ff' }[id]
        ];
      }),
      { shadow: false }
    );
  // the rim
  const ring = [];
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * 6.283,
      d = SIZE + 3 + (i % 3) * 2.6,
      x = Math.cos(a) * d,
      z = Math.sin(a) * d;
    if (id === 'sky') {
      if (i % 2) add(ball, i % 4 > 1 ? '#ffffff' : '#e3f0ff', [x, -1.6 - (i % 3), z], [5, 2.6, 5]);
    } else ring.push([x, 0, z, 1.7 + (i % 3) * 0.4]);
  }
  if (ring.length) scatter(s, A.prop, ring);
  // where the stranger waits
  add(cyl, A.ground[1], [0, 0.1, THRONE.z], [6.4, 0.3, 6.4]);
  add(cyl, new THREE.Color(A.glow).multiplyScalar(0.75), [0, 0.17, THRONE.z], [5.6, 0.3, 5.6]);
  add(cyl, A.ground[0], [0, 0.23, THRONE.z], [5.2, 0.3, 5.2]);
  for (let i = 0; i < 9; i++) {
    const a = Math.PI + (i / 8) * Math.PI,
      x = Math.cos(a) * 6.6,
      z = THRONE.z + Math.sin(a) * 6.6,
      h = 3.4 + (i % 2) * 1.6;
    add(cyl, '#c9cfdf', [x, h / 2, z], [0.45, h, 0.45]);
    add(box, '#e4e8f3', [x, h + 0.15, z], [1.2, 0.35, 1.2]);
    solids.push({ x, z, r: 0.7 });
  }
  const glows = [],
    spin = [];
  for (let i = 0; i < 70; i++) {
    const a = rand() * 6.3,
      d = 6 + rand() * 33,
      x = Math.cos(a) * d,
      z = Math.sin(a) * d;
    if (free(x, z, 0.3))
      glows.push(
        piece(
          id === 'reef' ? ball : new THREE.OctahedronGeometry(1),
          A.glow,
          [x, id === 'gloam' ? 0.5 + rand() * 2 : 0.25, z],
          [0.13, 0.2, 0.13]
        )
      );
  }
  s.add(new THREE.Mesh(merge(indexed(glows)), new THREE.MeshBasicMaterial({ vertexColors: true })));
  if (id === 'city')
    for (const [x, y, z, r] of [
      [-12, 3.4, -33, 3],
      [12, 3, -33, 2.6],
      [-34, 4, 8, 4],
      [34, 4, -4, 4.2],
      [0, 5.4, -36, 2]
    ]) {
      const w = [
        piece(cyl, '#d9a441', [0, 0, 0], [r, 0.5, r], [1.57, 0, 0]),
        piece(cyl, '#8a6a3a', [0, 0, 0], [r * 0.3, 0.7, r * 0.3], [1.57, 0, 0])
      ];
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * 6.283;
        w.push(
          piece(
            box,
            '#d9a441',
            [Math.cos(a) * r * 1.08, Math.sin(a) * r * 1.08, 0],
            [r * 0.26, r * 0.26, 0.5],
            [0, 0, a]
          )
        );
      }
      const m = solid(w);
      m.position.set(x, y, z);
      s.add(m);
      spin.push([m, 3 / r]);
      solids.push({ x, z, r: r * 0.7 });
    }
  if (id === 'reef') {
    const top = water(170, 170, '#3fb6e6', '#c5f6ff', 1);
    top.position.y = 17;
    top.rotation.x = Math.PI / 2;
    top.material.side = THREE.DoubleSide;
    s.add(top);
    for (let i = 0; i < 5; i++) {
      const f = creature(i % 2 ? 'Finnip' : 'Lumawhale', i % 2 ? 0.6 : 1.3);
      f.position.set(0, 9 + i, 0);
      s.add(f);
      big.push(f);
    }
  }
  if (id === 'sky') {
    for (const [x, z] of [
      [-3.2, -33.5],
      [3.2, -33.5]
    ]) {
      add(box, '#f4f6ff', [x, 4, z], [0.9, 8, 0.9]);
      solids.push({ x, z, r: 0.8 });
    }
    add(box, '#f4f6ff', [0, 8.2, -33.5], [8.6, 0.9, 1.3]);
    add(cone, '#ffcf4d', [0, 9.6, -33.5], [3.4, 2, 1.4]);
    const bell = solid([
      piece(ball, '#ffd45e', [0, 0.1, 0], [1.55, 1.35, 1.55]),
      piece(cyl, '#ffd45e', [0, -0.7, 0], [1.65, 1.2, 1.65]),
      piece(cyl, '#e0a92e', [0, -1.35, 0], [2, 0.28, 2]),
      piece(ball, '#b9842a', [0, -1.7, 0], 0.38),
      piece(box, '#3a2c5a', [0.9, -0.3, 1.3], [0.09, 1.3, 0.09], [0, 0.5, 0.4]),
      piece(box, '#3a2c5a', [0.7, 0.4, 1.25], [0.09, 0.7, 0.09], [0, 0.5, -0.5])
    ]);
    bell.position.set(0, 6.4, -33.5);
    s.add(bell);
    spin.bell = bell;
  }
  s.add(solid(l));
  const home = gate(A.glow, true);
  home.position.set(GATE.x, 0, GATE.z);
  s.add(home);
  solids.push({ x: -2.2, z: GATE.z, r: 0.9 }, { x: 2.2, z: GATE.z, r: 0.9 });
  const local = person(A.local),
    boss = person(HUSH[id]);
  local.position.set(6, 0, 16);
  boss.position.set(0, 0.4, THRONE.z);
  s.add(local, boss);
  solids.push({ x: 6, z: 16, r: 0.5 });
  const chests = A.chests.map((q, i) => {
    const k = chest({ ...q, id: `${id}${i}` }),
      [x, z] = spots[i];
    k.body.position.set(x, 0, z);
    k.x = x;
    k.z = z;
    s.add(k.body);
    solids.push({ x, z, r: 0.7 });
    return k;
  });
  if (id === 'gloam')
    for (const [x, z] of [
      [0, 20],
      [-3, -4],
      [3, -28],
      [-20, 12],
      [20, -10]
    ]) {
      const q = new THREE.PointLight(A.glow, 50, 22, 1.4);
      q.position.set(x, 4, z);
      s.add(q);
    }
  s.userData = { area: id, solids, light, home, local, boss, chests, spin, big, dots: particles(s, 500), wild: [] };
  for (const h of homes) for (let i = 0; i < 2; i++) s.userData.wild.push(spawn(h));
  return s;
}
