// The open world: a town in the middle and four wild lands around it.
import * as THREE from 'three';
import { creature, person, pose, piece, merge, ball, cyl, box, cone as cone_ } from './sculpt.js';
import { show, detail, camera, canvas, lighting, particles, toScreen, MOODS, calm, clock } from './stage.js';
import { buildArea, gate, openGate, SIZE, GATE, THRONE } from './areas.js';
import { scatter, water, house, rand, reseed, matte, TINT, shine } from './scenery.js';

export const PLACES = [
  {
    id: 'hall',
    name: 'Champion Hall',
    x: 0,
    z: -17,
    w: 9,
    d: 6,
    wall: '#fff3d6',
    roof: '#e2a11b',
    who: {
      name: 'Curator Bram',
      role: 'records',
      coat: '#b5651d',
      hair: '#dddddd',
      say: 'Welcome, Champion. Your victories are recorded here.'
    }
  },
  {
    id: 'school',
    name: 'Quill’s School',
    x: -18,
    z: -5,
    w: 8,
    d: 5,
    wall: '#d9f3ff',
    roof: '#2f8fd8',
    who: {
      name: 'Professor Quill',
      role: 'team',
      coat: '#f4f4fa',
      hair: '#5b3a29',
      say: 'Let’s look at your team. Choose wisely!'
    }
  },
  {
    id: 'lab',
    name: 'Ivy’s Lab',
    x: 18,
    z: -4,
    w: 8,
    d: 5,
    wall: '#f1f1fb',
    roof: '#7a63d9',
    who: {
      name: 'Researcher Ivy',
      role: 'collection',
      coat: '#e8fff6',
      hair: '#1f6f54',
      say: 'Every creature you catch is listed in your collection.'
    }
  },
  {
    id: 'museum',
    name: 'Noor’s Museum',
    x: -15,
    z: 14,
    w: 7,
    d: 5,
    wall: '#ffe6dc',
    roof: '#c8553d',
    who: {
      name: 'Guide Noor',
      role: 'story',
      coat: '#c8553d',
      hair: '#24202b',
      say: 'Every great story deserves a museum. Shall we read yours?'
    }
  },
  {
    id: 'shop',
    name: 'Pennywhistle’s Shop',
    x: -12,
    z: -15,
    w: 7,
    d: 5,
    wall: '#e4f7e2',
    roof: '#2f9e6e',
    who: {
      name: 'Mrs Pennywhistle',
      role: 'shop',
      coat: '#2f9e6e',
      hair: '#b8b8c8',
      say: 'Orbs, potions, cakes and gadgets! What takes your fancy?'
    }
  },
  {
    id: 'stadium',
    name: 'Grand Stadium',
    x: 16,
    z: 15,
    w: 10,
    d: 6,
    wall: '#e6e9ff',
    roof: '#d8405f',
    who: {
      name: 'Referee Mo',
      role: 'league',
      coat: '#24304f',
      hair: '#111111',
      hat: '#d8405f',
      say: 'Rematches, the story battle and the Grand Cup are held here.'
    }
  }
];
const PEOPLE = [
  { id: 'friend1', role: 'friend', x: -6, z: -3, coat: '#ff7a45', hair: '#4a2a1a' },
  { id: 'friend2', role: 'friend', x: 8, z: 6, coat: '#4d7cfe', hair: '#f0c24b' },
  { id: 'friend3', role: 'friend', x: -9, z: 8, coat: '#38b26d', hair: '#2a2a3a' },
  { id: 'rival', role: 'rival', x: 5, z: -7, coat: '#8e44ad', hair: '#e8e8f5' },
  { id: 'nurse', name: 'Nurse Pippa', role: 'nurse', x: -4, z: -11, coat: '#ff9ec4', hair: '#8a3b52', hat: '#ffffff' },
  { id: 't1', name: 'Trainer Marlo', role: 'trainer', x: -4, z: 19, coat: '#d8405f', hair: '#3a2418', hat: '#24304f' },
  { id: 't2', name: 'Trainer Tess', role: 'trainer', x: 13, z: -15, coat: '#f2b705', hair: '#7a1f4f' },
  { id: 't3', name: 'Scout Wren', role: 'trainer', x: -42, z: -9, coat: '#5c940d', hair: '#c2410c' },
  { id: 't4', name: 'Surfer Kai', role: 'trainer', x: 41, z: 10, coat: '#22b8cf', hair: '#ffe066' },
  { id: 't5', name: 'Miner Dot', role: 'trainer', x: -9, z: 45, coat: '#fd7e14', hair: '#212529', hat: '#ffd43b' },
  { id: 't6', name: 'Skier Lumi', role: 'trainer', x: 9, z: -43, coat: '#4263eb', hair: '#f8f9fa', hat: '#ff8787' },
  { id: 'forest', role: 'guardian', x: -60, z: 0, coat: '#2b8a3e', hair: '#a3e635' },
  { id: 'beach', role: 'guardian', x: 52, z: -6, coat: '#0c8599', hair: '#ff8787', hat: '#ffffff' },
  { id: 'volcano', role: 'guardian', x: 0, z: 62, coat: '#c92a2a', hair: '#343a40' },
  { id: 'frost', role: 'guardian', x: 0, z: -62, coat: '#748ffc', hair: '#e7f5ff', hat: '#ffffff' }
];
const PONDS = [
  { x: 9, z: 19, r: 3.6 },
  { x: -22, z: -17, r: 3.4 }
];
const PATCHES = [
  // where wild creatures live
  { zone: 'meadow', x: -25, z: 5, r: 6 },
  { zone: 'meadow', x: 25, z: 5, r: 5.5 },
  { zone: 'meadow', x: -6, z: 27, r: 5 },
  { zone: 'meadow', x: 13, z: -26, r: 5 },
  { zone: 'forest', x: -47, z: 7, r: 7 },
  { zone: 'forest', x: -51, z: -13, r: 7 },
  { zone: 'beach', x: 43, z: -14, r: 6 },
  { zone: 'beach', x: 45, z: 19, r: 6 },
  { zone: 'volcano', x: 13, z: 50, r: 7 },
  { zone: 'volcano', x: -14, z: 55, r: 7 },
  { zone: 'frost', x: 14, z: -52, r: 7 },
  { zone: 'frost', x: -13, z: -50, r: 7 }
];
const LEGENDS = [
  { zone: 'forest', x: -60, z: 18 },
  { zone: 'beach', x: 50, z: -25 },
  { zone: 'volcano', x: 21, z: 62 },
  { zone: 'frost', x: -22, z: -62 }
];
const LAVA = [
  { x: 9, z: 41, r: 2.1 },
  { x: -8, z: 52, r: 2.4 },
  { x: 22, z: 53, r: 2.8 },
  { x: -23, z: 49, r: 2.2 },
  { x: -5, z: 66, r: 1.8 }
];
const BOARD = { x: -5.4, z: 8.6 };
const LIMIT = 70,
  SEA = 57,
  LAKE = { x: -28, z: 58, r: 6.2, rock: 1.9 },
  ISLES = [
    { x: 80, z: -14, r: 8 },
    { x: 87, z: 24, r: 7 }
  ],
  TIDE = -0.75;
const inBounds = (x, z) => Math.hypot(x, z) < LIMIT || (x > 45 && x < 103 && Math.abs(z) < x * 0.6);

const smooth = (a, b, v) => {
  const k = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const wobble = (x, z) =>
  Math.sin(x * 0.13 + z * 0.07) * Math.cos(z * 0.11 - x * 0.05) + 0.5 * Math.sin(x * 0.31 + 2) * Math.cos(z * 0.27);
export function zoneAt(x, z) {
  if (Math.hypot(x, z) < 34) return 'meadow';
  return Math.abs(x) > Math.abs(z) ? (x < 0 ? 'forest' : 'beach') : z < 0 ? 'frost' : 'volcano';
}
function height(x, z) {
  const d = Math.hypot(x, z),
    out = smooth(28, 44, d);
  let y = wobble(x, z) * out * 1.1;
  const edge = smooth(66, 88, d),
    shore = x > 0 && Math.abs(x) > Math.abs(z) * 0.75 ? smooth(0.75, 1.1, Math.abs(x) / (Math.abs(z) + 0.01)) : 0;
  y += edge * (1 - shore) * (15 + 7 * Math.sin(x * 0.13) * Math.cos(z * 0.16));
  y = y * (1 - shore * smooth(38, 50, x)) - shore * smooth(50, 66, x) * 4.5;
  for (const p of ISLES) {
    const k = 1 - smooth(p.r * 0.55, p.r * 1.35, Math.hypot(x - p.x, z - p.z));
    y = y * (1 - k) + 0.9 * k;
  }
  {
    const k = 1 - smooth(LAKE.r + 0.4, LAKE.r + 3, Math.hypot(x - LAKE.x, z - LAKE.z));
    y = y * (1 - k) + 0.1 * k;
  }
  for (const p of PONDS) y -= (1 - smooth(p.r - 1.2, p.r + 0.6, Math.hypot(x - p.x, z - p.z))) * 1.1;
  return y;
}

const scene = new THREE.Scene();
const me = { x: 0, z: 3, face: 0, speed: 0, yaw: 0 },
  buddy = { x: 1.4, z: 5, face: 0, speed: 0 };
let light,
  dots,
  hero,
  pal,
  palName = '',
  wild = [],
  legends = [],
  people = [],
  solids = [],
  hooks,
  inside = null,
  rooms = {},
  target = null,
  cooldown = 2,
  zone = '',
  back = null,
  moving = false,
  ready = false,
  lava,
  glowing,
  plaza,
  lantern,
  chests = [],
  petals = [],
  lost,
  plots = [],
  visit = null,
  nextVisit = 75,
  beam,
  gates = {},
  riding = false,
  lift = 0,
  still = 0,
  heartWait = 0,
  warned = 0;
const keys = new Set(),
  pad = { x: 0, z: 0 },
  eye = new THREE.Vector3(0, 9, 16),
  look = new THREE.Vector3(0, 1, 0);
const $ = id => document.getElementById(id);

const COLOURS = {
  meadow: ['#8fcb45', '#b2dd5c'],
  forest: ['#23806f', '#37a088'],
  beach: ['#ffd9a8', '#ffe8c6'],
  volcano: ['#35243f', '#553a63'],
  frost: ['#edf0ff', '#d3d9fb']
};
function terrain() {
  const n = 220,
    size = 220,
    g = new THREE.PlaneGeometry(size, size, n, n);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position,
    col = new Float32Array(p.count * 3),
    c = new THREE.Color(),
    q = new THREE.Color(),
    path = new THREE.Color('#e9d19a');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      y = height(x, z),
      jig = wobble(x * 2.3, z * 2.3) * 2.5;
    p.setY(i, y);
    const zn = zoneAt(x + jig, z + jig * 0.7),
      k = (wobble(x * 3.1, z * 2.7) + 1) / 2;
    c.set(COLOURS.meadow[0]).lerp(q.set(COLOURS.meadow[1]), k);
    const d = Math.hypot(x, z),
      o = smooth(31, 40, d + jig);
    if (zn !== 'meadow') c.lerp(q.set(COLOURS[zn][0]).lerp(new THREE.Color(COLOURS[zn][1]), k), o);
    if (y > 5)
      c.lerp(
        q.set(zn === 'frost' ? '#ffffff' : zn === 'volcano' ? '#241630' : zn === 'forest' ? '#2f6f74' : '#8b9a86'),
        smooth(5, 11, y)
      );
    let near = Math.min(Math.hypot(x, z) - 5, 99); // plaza, then a path to every door and guardian
    for (const w of ROADS) {
      const t = Math.max(0, Math.min(1, (x * w[0] + z * w[1]) / (w[0] ** 2 + w[1] ** 2)));
      near = Math.min(near, Math.hypot(x - w[0] * t, z - w[1] * t) - 1.35 + wobble(x * 4, z * 4) * 0.16);
    }
    c.lerp(path, (1 - smooth(-0.3, 0.7, near)) * (zn === 'frost' ? 0.55 : 0.92));
    for (const w of PONDS) c.lerp(path, 1 - smooth(w.r, w.r + 1.1, Math.hypot(x - w.x, z - w.z)));
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  m.receiveShadow = true;
  return m;
}
const ROADS = [...PLACES.map(p => [p.x, p.z + p.d / 2 + 1]), [-58, 0], [51, -5], [0, 60], [0, -60]];
const roadGap = (x, z) =>
  Math.min(
    ...ROADS.map(w => {
      const t = Math.max(0, Math.min(1, (x * w[0] + z * w[1]) / (w[0] ** 2 + w[1] ** 2)));
      return Math.hypot(x - w[0] * t, z - w[1] * t);
    })
  );
const nearBuilding = (x, z, gap) =>
  PLACES.some(p => Math.abs(x - p.x) < p.w / 2 + gap && Math.abs(z - p.z) < p.d / 2 + gap);
const inPond = (x, z, gap) => PONDS.some(p => Math.hypot(x - p.x, z - p.z) < p.r + gap);

function plant() {
  reseed(11);
  const spots = {
    round: [],
    pine: [],
    palm: [],
    burnt: [],
    snowpine: [],
    rock: [],
    tuft: [],
    flower: [],
    mushroom: [],
    crystal: []
  };
  const open = (x, z, gap) =>
    !nearBuilding(x, z, gap) &&
    !inPond(x, z, gap) &&
    Math.hypot(x - LAKE.x, z - LAKE.z) > LAKE.r + 1 + gap &&
    !Object.values(CAVES).some(c => Math.hypot(x - c.x, z - c.z) < 5 + gap) &&
    !Object.values(VISITS).some(v => Math.hypot(x - v.x, z - v.z) < 4 + gap) &&
    !Object.values(AREAS).some(a => Math.hypot(x - a.gate[0], z - a.gate[1]) < 4.5 + gap) &&
    !CHESTS.some(c => !c.in && Math.hypot(x - c.x, z - c.z) < 1.2 + gap) &&
    !LAVA.some(p => Math.hypot(x - p.x, z - p.z) < p.r + gap) &&
    roadGap(x, z) > gap &&
    !PEOPLE.some(p => Math.hypot(x - p.x, z - p.z) < gap + 1) &&
    !LEGENDS.some(p => Math.hypot(x - p.x, z - p.z) < 5);
  for (let i = 0; i < 1500; i++) {
    const x = rand() * 190 - 95,
      z = rand() * 190 - 95,
      d = Math.hypot(x, z),
      zn = zoneAt(x, z),
      y = height(x, z);
    if (
      d < 12 ||
      d > 100 ||
      y < -0.35 ||
      !open(x, z, 2.2) ||
      PATCHES.some(p => Math.hypot(x - p.x, z - p.z) < p.r + 0.8)
    )
      continue;
    const thick = { meadow: 0.3, forest: 0.95, beach: 0.22, volcano: 0.3, frost: 0.5 }[zn];
    if (rand() > (d > 68 ? 1 : thick)) continue;
    if (
      Object.values(spots)
        .slice(0, 5)
        .some(l => l.some(s => Math.hypot(s[0] - x, s[2] - z) < 2.6))
    )
      continue;
    const s = 0.85 + rand() * 0.7,
      r = rand();
    const kind =
      zn === 'forest'
        ? r < 0.6
          ? 'pine'
          : 'round'
        : zn === 'beach'
          ? x > SEA
            ? null
            : 'palm'
          : zn === 'volcano'
            ? r < 0.5
              ? 'burnt'
              : 'rock'
            : zn === 'frost'
              ? r < 0.8
                ? 'snowpine'
                : 'rock'
              : r < 0.85
                ? 'round'
                : 'pine';
    if (!kind) continue;
    spots[kind].push([x, y - 0.1, z, s, { volcano: '#8a6aa0', forest: '#8fe0d0' }[zn]]);
    if (d < 74) solids.push({ x, z, r: kind === 'rock' ? s : 0.5 * s });
  }
  for (const p of PATCHES)
    for (let i = 0; i < p.r * p.r * 9; i++) {
      const a = rand() * 6.3,
        d = Math.sqrt(rand()) * p.r,
        x = p.x + Math.cos(a) * d,
        z = p.z + Math.sin(a) * d;
      spots.tuft.push([x, height(x, z), z, 1.5 + rand() * 0.7, TINT[p.zone]]);
    }
  for (let i = 0; i < 5200; i++) {
    const x = rand() * 140 - 70,
      z = rand() * 140 - 70,
      zn = zoneAt(x, z);
    if ((zn === 'meadow' || zn === 'forest') && open(x, z, 0.9))
      spots.tuft.push([x, height(x, z) - 0.03, z, 0.55 + rand() * 0.5, TINT[zn]]);
  }
  for (let i = 0; i < 700; i++) {
    const x = rand() * 90 - 45,
      z = rand() * 90 - 45;
    if (zoneAt(x, z) === 'meadow' && open(x, z, 1))
      spots.flower.push([
        x,
        height(x, z),
        z,
        0.8 + rand() * 0.6,
        ['#ff8fb8', '#ffe36e', '#ffffff', '#b79bff', '#ff9466'][Math.floor(rand() * 5)]
      ]);
  }
  for (let i = 0; i < 200; i++) {
    const x = rand() * 130 - 65,
      z = rand() * 130 - 65,
      zn = zoneAt(x, z);
    if (open(x, z, 1.6) && zn === 'forest') spots.mushroom.push([x, height(x, z), z, 0.5 + rand() * 0.9]);
    if (open(x, z, 2) && zn === 'frost' && i % 3 === 0) {
      spots.crystal.push([x, height(x, z), z, 0.7 + rand()]);
      solids.push({ x, z, r: 0.5 });
    }
  }
  for (const [k, l] of Object.entries(spots)) {
    const little = ['tuft', 'flower', 'mushroom'].includes(k);
    for (const m of scatter(scene, k, l, { shadow: !little }))
      plots.push({ m, little, x: m.boundingSphere.center.x, z: m.boundingSphere.center.z, r: m.boundingSphere.radius });
  }
  scatter(scene, 'spots', spots.mushroom, { shadow: false });
}

function landmarks() {
  lava = new THREE.MeshBasicMaterial({ color: '#ff7a1f', toneMapped: false });
  const l = [],
    add = (g, c, p, s, r) => l.push(piece(g, c, p, s, r));
  // fountain in the plaza
  add(cyl, '#d9dee8', [0, 0.25, 0], [2, 0.5, 2]);
  add(cyl, '#4bb8f0', [0, 0.46, 0], [1.75, 0.12, 1.75]);
  add(cyl, '#eef1f7', [0, 0.9, 0], [0.28, 1.5, 0.28]);
  add(cyl, '#d9dee8', [0, 1.6, 0], [0.95, 0.16, 0.95]);
  add(cyl, '#7fd4ff', [0, 1.68, 0], [0.82, 0.06, 0.82]);
  add(ball, '#ffd43b', [0, 2.05, 0], 0.3);
  solids.push({ x: 0, z: 0, r: 2.1 });
  // the bounty board
  for (const x of [-1.3, 1.3]) add(cyl, '#7a4a2b', [BOARD.x + x, 1.3, BOARD.z], [0.12, 2.6, 0.12]);
  add(box, '#a8683a', [BOARD.x, 1.75, BOARD.z], [2.9, 1.6, 0.16]);
  add(box, '#2f9e6e', [BOARD.x, 2.78, BOARD.z + 0.1], [3.4, 0.18, 0.8], [0.25, 0, 0]);
  [
    ['#fff7dc', -0.85, 1.95],
    ['#ffe1b8', 0, 1.7],
    ['#e6f3ff', 0.85, 1.9],
    ['#fff7dc', -0.45, 1.35],
    ['#ffd9e4', 0.6, 1.35]
  ].forEach(([c, x, y], i) => {
    add(box, c, [BOARD.x + x, y, BOARD.z + 0.1], [0.55, 0.6, 0.03], [0, 0, ((i % 3) - 1) * 0.09]);
    add(ball, '#e03131', [BOARD.x + x, y + 0.24, BOARD.z + 0.13], 0.045);
  });
  solids.push({ x: BOARD.x, z: BOARD.z, r: 1.1 });
  // lamps and fences
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785 + 0.39,
      x = Math.cos(a) * 6.4,
      z = Math.sin(a) * 6.4;
    add(cyl, '#39466b', [x, 1.4, z], [0.07, 2.8, 0.07]);
    add(ball, '#fff0b3', [x, 2.95, z], 0.24);
    add(cyl, '#39466b', [x, 3.18, z], [0.2, 0.08, 0.2]);
    solids.push({ x, z, r: 0.2 });
  }
  // an arch with the zone's colour where each road leaves town
  for (const [x, z, c] of [
    [-34, 0, '#2b8a3e'],
    [34, -3.3, '#22b8cf'],
    [0, 34, '#e8590c'],
    [0, -34, '#748ffc']
  ]) {
    const across = Math.abs(z) > 10;
    for (const s of [-2.6, 2.6]) {
      const px = x + (across ? s : 0),
        pz = z + (across ? 0 : s),
        y = height(px, pz);
      add(cyl, '#fff3d6', [px, y + 2, pz], [0.3, 4.2, 0.3]);
      add(ball, c, [px, y + 4.3, pz], 0.48);
      solids.push({ x: px, z: pz, r: 0.45 });
    }
    add(box, c, [x, height(x, z) + 3.8, z], across ? [5.6, 0.7, 0.35] : [0.35, 0.7, 5.6]);
  }
  const m = new THREE.Mesh(merge(l), matte);
  m.castShadow = m.receiveShadow = true;
  scene.add(m);
  for (const p of PLACES) scene.add(house(p));
  for (const p of PONDS) {
    const w = water(p.r * 2 + 1, p.r * 2 + 1);
    w.position.set(p.x, -0.28, p.z);
    scene.add(w);
  }
  const sea = water(150, 230, '#1277cf', '#5fd8ee', 40);
  sea.position.set(SEA + 74, -0.75, 0);
  scene.add(sea);
  for (const p of LAVA) {
    const y = height(p.x, p.z),
      rim = [];
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * 6.283;
      rim.push(
        piece(
          ball,
          i % 2 ? '#241630' : '#38254a',
          [p.x + Math.cos(a) * p.r, height(p.x + Math.cos(a) * p.r, p.z + Math.sin(a) * p.r), p.z + Math.sin(a) * p.r],
          [0.55, 0.42, 0.5]
        )
      );
    }
    scene.add(new THREE.Mesh(merge(rim), matte));
    const pool = new THREE.Mesh(new THREE.CircleGeometry(p.r, 26), lava);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(p.x, y + 0.3, p.z);
    scene.add(pool);
    solids.push({ x: p.x, z: p.z, r: p.r + 0.25 });
  }
  {
    const pool = new THREE.Mesh(new THREE.CircleGeometry(LAKE.r, 40), lava);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(LAKE.x, 0.32, LAKE.z);
    scene.add(pool);
    const l = [piece(cyl, '#4a3358', [LAKE.x, 0.3, LAKE.z], [LAKE.rock, 0.5, LAKE.rock])];
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * 6.283;
      l.push(
        piece(
          ball,
          i % 2 ? '#241630' : '#38254a',
          [LAKE.x + Math.cos(a) * LAKE.r, 0.2, LAKE.z + Math.sin(a) * LAKE.r],
          [0.85, 0.55, 0.75]
        )
      );
    }
    const m = new THREE.Mesh(merge(l), matte);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
  }
  scatter(
    scene,
    'palm',
    ISLES.flatMap(p =>
      [
        [-3.4, 1.5],
        [2.8, 2.8],
        [3.3, -2.4],
        [-1.5, -4]
      ].map(([x, z]) => {
        solids.push({ x: p.x + x, z: p.z + z, r: 0.4 });
        return [p.x + x, height(p.x + x, p.z + z) - 0.1, p.z + z, 1.1];
      })
    )
  );
  for (const c of Object.values(CAVES)) scene.add(entrance(c));
  // lamps, windows and mushrooms that light up after dark
  const g = [];
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785 + 0.39;
    g.push(piece(ball, '#ffe08a', [Math.cos(a) * 6.4, 2.95, Math.sin(a) * 6.4], 0.3));
  }
  for (const p of PLACES)
    for (const s of [-1, 1])
      for (const k of p.w > 8 ? [0.24, 0.4] : [0.34])
        g.push(piece(box, '#ffd070', [p.x + s * p.w * k, 2.1, p.z + p.d / 2 + 0.13], [1.02, 1.12, 0.08]));
  g.forEach(q => q.index || q.setIndex([...Array(q.attributes.position.count).keys()]));
  glowing = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, toneMapped: false });
  scene.add(new THREE.Mesh(merge(g), glowing));
  plaza = new THREE.PointLight('#ffcf7a', 0, 26, 1.4);
  plaza.position.set(0, 4.5, 0);
  lantern = new THREE.PointLight('#ffdca0', 0, 13, 1.3);
  scene.add(plaza, lantern);
  // the volcano itself, with a glowing crater and lava stream
  const v = new THREE.Mesh(
    new THREE.CylinderGeometry(6, 34, 34, 40, 6, true),
    new THREE.MeshStandardMaterial({ color: '#33203f', roughness: 1, side: THREE.DoubleSide, flatShading: true })
  );
  v.position.set(6, 13, 112);
  scene.add(v);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(6.6, 30), lava);
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(6, 28.4, 112);
  scene.add(pool);
  const stream = new THREE.Mesh(new THREE.PlaneGeometry(3, 44), lava);
  stream.position.set(4, 13.2, 91.6);
  stream.rotation.set(-0.69, Math.PI, 0.05);
  scene.add(stream);
}

// A rocky mound with a dark doorway, facing south.
function entrance(c) {
  const l = [],
    y = height(c.x, c.z),
    [dark, mid, shine_] = c.colours;
  for (const [x, h, z, s] of [
    [-2.2, 0.8, -0.4, 1.7],
    [2.2, 0.8, -0.4, 1.7],
    [0, 2.4, -1, 2.1],
    [-1.7, 2.2, -1.6, 1.6],
    [1.7, 2.3, -1.6, 1.6],
    [0, 1, -2.6, 2.7]
  ])
    l.push(piece(ball, x ? mid : dark, [x, h, z], [s, s * 0.95, s * 0.85]));
  l.push(piece(ball, '#0b0a1c', [0, 0.95, 0.55], [1.25, 1.5, 0.5]));
  for (const x of [-1.9, 1.9])
    for (const k of [0, 1])
      l.push(
        piece(
          new THREE.OctahedronGeometry(1),
          shine_,
          [x + k * 0.4 * Math.sign(x), 0.6 - k * 0.1, 1.1],
          [0.2, 0.85 - k * 0.3, 0.2],
          [0, 0, -x * 0.15]
        )
      );
  l.forEach(q => q.index || q.setIndex([...Array(q.attributes.position.count).keys()]));
  const m = new THREE.Mesh(merge(l), matte);
  m.position.set(c.x, y, c.z);
  m.castShadow = m.receiveShadow = true;
  solids.push({ x: c.x, z: c.z - 1.2, r: 3.2 });
  return m;
}
const CRYSTALS = [
  [-7, -1],
  [7.5, 0],
  [0, 4.5]
];
function cave(id) {
  const c = CAVES[id],
    s = new THREE.Scene(),
    l = [],
    [dark, mid, glowC] = c.colours,
    order = [0, 1, 2].sort(() => Math.random() - 0.5),
    add = (g, k, p, z, r) => l.push(piece(g, k, p, z, r));
  s.background = new THREE.Color(dark).multiplyScalar(0.35);
  s.fog = new THREE.Fog(s.background, 16, 42);
  add(cyl, mid, [0, -0.25, 0], [16, 0.5, 16]);
  for (let i = 0; i < 40; i++) {
    const a = i * 2.4,
      d = Math.sqrt(i / 40) * 14;
    add(
      cyl,
      i % 2 ? dark : new THREE.Color(mid).offsetHSL(0, 0, 0.03),
      [Math.cos(a) * d, 0.004 + i * 0.0004, Math.sin(a) * d],
      [1.2 + (i % 3) * 0.5, 0.01, 1]
    );
  }
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * 6.283,
      front = Math.sin(a) > 0.55,
      h = front ? 0.3 + (i % 3) * 0.12 : 3.4 + ((i * 7) % 5) * 0.9;
    add(ball, i % 2 ? dark : mid, [Math.cos(a) * 15.6, h * 0.4, Math.sin(a) * 15.6], [1.7, h, 1.7]);
  }
  const rocks = [];
  for (const [x, z] of [
    [-10, -6],
    [10, -7],
    [-11, 5],
    [11, 6],
    [-4.5, -6.3],
    [4.5, -6.3],
    [-5, 8],
    [6, 9]
  ]) {
    rocks.push({ x, z, r: 0.85 });
    add(cone_, mid, [x, 1.3, z], [0.9, 2.8, 0.9]);
    add(cone_, dark, [x + 0.7, 0.6, z + 0.3], [0.5, 1.3, 0.5]);
  }
  const g = [];
  for (let i = 0; i < 22; i++) {
    const a = i * 1.9,
      d = 10.5 + (i % 4);
    g.push(
      piece(
        new THREE.OctahedronGeometry(1),
        glowC,
        [Math.cos(a) * d, 0.5, Math.sin(a) * d],
        [0.16, 0.55 + (i % 3) * 0.25, 0.16],
        [Math.sin(i) * 0.4, 0, Math.cos(i) * 0.4]
      )
    );
  }
  l.forEach(q => q.index || q.setIndex([...Array(q.attributes.position.count).keys()]));
  const m = new THREE.Mesh(merge(l), matte);
  m.receiveShadow = m.castShadow = true;
  s.add(m, new THREE.Mesh(merge(g), new THREE.MeshBasicMaterial({ vertexColors: true })));
  s.add(new THREE.HemisphereLight(new THREE.Color(glowC).lerp(new THREE.Color('#ffffff'), 0.5), mid, 2.3));
  const top = new THREE.DirectionalLight('#f2f0ff', 2.2);
  top.position.set(5, 14, 8);
  top.castShadow = true;
  Object.assign(top.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17 });
  s.add(top);
  for (const [x, z] of [
    [-9, -4],
    [9, -4],
    [0, 8]
  ]) {
    const p = new THREE.PointLight(glowC, 40, 16);
    p.position.set(x, 3.5, z);
    s.add(p);
  }
  const crystals = CRYSTALS.map(([x, z], i) => {
    const mat = new THREE.MeshStandardMaterial({
        color: glowC,
        emissive: glowC,
        emissiveIntensity: 0.05,
        roughness: 0.2,
        flatShading: true
      }),
      k = new THREE.Mesh(new THREE.OctahedronGeometry(1), mat);
    k.scale.set(0.6, 1.3, 0.6);
    k.position.set(x, 1.4, z);
    k.castShadow = true;
    s.add(k);
    const n = order.indexOf(i) + 1;
    for (let q = 0; q < n; q++) {
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 12, 10),
        new THREE.MeshBasicMaterial({ color: '#fff6b0' })
      );
      dot.position.set(x + (q - (n - 1) / 2) * 0.48, 3.25, z);
      s.add(dot);
    }
    rocks.push({ x, z, r: 0.7 });
    return { x, z, k, lit: false, n };
  });
  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(9, 3, 0.3),
    new THREE.MeshBasicMaterial({ color: glowC, transparent: true, opacity: 0.45 })
  );
  wall.position.set(0, 1.5, -7.6);
  s.add(wall);
  const chest = makeChest(CHESTS.find(q => q.in === id));
  chest.body.position.set(0, 0, -11);
  Object.assign(chest, { x: 0, z: -11 });
  s.add(chest.body);
  rocks.push({ x: 0, z: -11, r: 0.8 });
  s.userData = { crystals, wall, chest, rocks, next: 1, solved: hooks.solved(id), wild: [], dots: particles(s, 300) };
  if (s.userData.solved)
    crystals.forEach(q => {
      q.lit = true;
    });
  const home = {
    zone: c.zone,
    id,
    x: 0,
    z: 1,
    r: 8,
    levels: hooks.levels(id) || c.levels,
    list: c.wild,
    parent: s,
    cave: true
  };
  s.userData.home = home;
  for (let i = 0; i < 3; i++) s.userData.wild.push(spawn(home));
  return s;
}
function touch(c) {
  const u = rooms[inside.id].userData;
  if (c.n !== u.next) {
    u.crystals.forEach(q => {
      q.lit = false;
    });
    u.next = 1;
    hooks.sound('free');
    return hooks.say('The crystals go dark. Count the little lights above each one!');
  }
  c.lit = true;
  u.next++;
  hooks.sound('heal');
  for (let i = 0; i < 24; i++)
    u.dots.add({
      x: c.x,
      y: 1.5,
      z: c.z,
      vx: (Math.random() - 0.5) * 4,
      vy: Math.random() * 3,
      vz: (Math.random() - 0.5) * 4,
      size: 0.2,
      life: 0.9,
      colour: CAVES[inside.id].colours[2]
    });
  if (u.next > 3) {
    u.solved = true;
    hooks.solve(inside.id);
    hooks.sound('emblem');
    hooks.say('The way is open!');
  }
}
function makeChest(c) {
  const [wood, trim] = c.gold ? ['#7a3ff2', '#ffd43b'] : ['#a8683a', '#f0c36a'],
    base = [piece(box, wood, [0, 0.32, 0], [1.15, 0.62, 0.78]), piece(box, trim, [0, 0.06, 0], [1.22, 0.12, 0.85])],
    top = [
      piece(cyl, wood, [0, 0, 0.39], [0.39, 1.15, 0.39], [0, 0, 1.57]),
      piece(box, trim, [0, 0.04, 0.8], [0.24, 0.3, 0.1])
    ];
  for (const x of [-0.42, 0.42]) {
    base.push(piece(box, trim, [x, 0.32, 0], [0.12, 0.64, 0.84]));
    top.push(piece(cyl, trim, [x, 0, 0.39], [0.43, 0.12, 0.43], [0, 0, 1.57]));
  }
  const body = new THREE.Group(),
    lid = new THREE.Group();
  lid.position.set(0, 0.63, -0.39);
  lid.add(new THREE.Mesh(merge(top), matte));
  body.add(new THREE.Mesh(merge(base), matte), lid);
  body.traverse(o => {
    o.castShadow = o.isMesh;
  });
  return { ...c, body, lid };
}

function room(p) {
  const s = new THREE.Scene(),
    l = [],
    add = (g, c, at, z, r) => l.push(piece(g, c, at, z, r));
  s.background = new THREE.Color('#1d2350');
  for (let x = -5; x <= 5; x++)
    for (let z = -4; z <= 4; z++) add(box, (x + z) % 2 ? '#e9c79a' : '#dfb985', [x, -0.1, z], [1, 0.2, 1]);
  add(box, p.wall, [0, 2.2, -4.6], [11.4, 4.6, 0.3]);
  for (const x of [-1, 1]) add(box, p.wall, [x * 5.6, 1.2, 0], [0.3, 2.6, 9.2]);
  add(box, '#8a5a35', [0, 0.2, -4.4], [11, 0.4, 0.1]);
  add(cyl, p.roof, [0, 0.02, 0.6], [2.4, 0.04, 2.4]);
  add(cyl, '#fff3d6', [0, 0.03, 0.6], [1.9, 0.04, 1.9]);
  for (const x of [-1, 1]) {
    add(box, '#8a5a35', [x * 3.8, 1.4, -4.1], [2.2, 2.8, 0.6]);
    for (let i = 0; i < 24; i++)
      add(
        box,
        ['#ff6b6b', '#4dabf7', '#ffd43b', '#69db7c'][(i * 5 + 1) % 4],
        [x * 3.8 - 0.87 + (i % 8) * 0.25, 0.65 + Math.floor(i / 8) * 0.85, -3.76],
        [0.18, 0.5 + ((i * 7) % 3) * 0.06, 0.14]
      );
    add(cyl, '#c8553d', [x * 4.6, 0.35, 3.2], [0.4, 0.7, 0.4]);
    for (const [a, b, c] of [
      [0, 1.1, 0],
      [0.3, 1.4, 0.1],
      [-0.25, 1.5, 0]
    ])
      add(ball, '#46ab58', [x * 4.6 + a, b, 3.2 + c], 0.45);
  }
  add(box, '#8a5a35', [0, 0.55, -1.9], [3.4, 1.1, 0.8]);
  add(box, '#f4e4b8', [0, 1.15, -1.9], [3.7, 0.12, 1.05]);
  add(cyl, '#ffffff', [1.2, 1.3, -1.9], [0.12, 0.22, 0.12]);
  add(box, '#4dabf7', [-1, 1.26, -1.85], [0.6, 0.1, 0.42], [0, 0.3, 0]);
  add(box, '#3a2a20', [0, 0.03, 4.2], [2, 0.06, 0.8]);
  for (const x of [-1.6, 1.6]) {
    add(box, '#ffffff', [x, 2.8, -4.42], [1.5, 1.3, 0.08]);
    add(box, '#9be0ff', [x, 2.8, -4.38], [1.28, 1.08, 0.06]);
  }
  const m = new THREE.Mesh(merge(l), matte);
  m.castShadow = m.receiveShadow = true;
  s.add(m);
  s.add(new THREE.HemisphereLight('#fff4e0', '#a07850', 2));
  const lamp = new THREE.DirectionalLight('#ffe9c4', 2.4);
  lamp.position.set(4, 9, 6);
  lamp.castShadow = true;
  Object.assign(lamp.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
  s.add(lamp);
  const keeper = person(p.who);
  keeper.position.set(0, 0, -3);
  s.add(keeper);
  s.userData.keeper = keeper;
  return s;
}

const pick = l => l[Math.floor(Math.random() * l.length)];
function spawn(home) {
  const z = home.list
      ? { wild: home.list, levels: home.levels }
      : { ...ZONES[home.zone], levels: hooks.levels(home.zone) || ZONES[home.zone].levels },
    mighty = hooks.mighty(),
    night = Object.keys(CREATURES).filter(
      n => ['Ghost', 'Dark'].includes(CREATURES[n].type) && CREATURES[n].stage === 1
    ),
    species =
      !home.cave && clock.night > 0.6 && Math.random() < 0.4
        ? pick(night)
        : !home.cave && Math.random() < 0.03 && hooks.catchable
          ? pick(hooks.catchable)
          : pick(z.wild),
    lv = hooks.wildLevel(home.id || home.zone, z.levels) + (mighty ? 4 : 0);
  const a = Math.random() * 6.3,
    d = Math.random() * home.r * 0.8,
    body = creature(species, mighty ? 1.15 : 0.72);
  (home.parent || scene).add(body);
  return {
    home,
    species,
    lv,
    mighty,
    body,
    x: home.x + Math.cos(a) * d,
    z: home.z + Math.sin(a) * d,
    face: a,
    wait: Math.random() * 3,
    going: false
  };
}
function remove(w) {
  w.body.removeFromParent();
  w.body.userData.mats.forEach(m => m.dispose());
  w.body.traverse(o => o.geometry?.dispose());
}

// Fresh creatures everywhere: used when the team has grown, or the difficulty is changed.
export function refreshWild() {
  const renew = list =>
    list.forEach((w, i) => {
      remove(w);
      list[i] = spawn(w.home);
    });
  if (!ready) return;
  renew(wild);
  for (const s of Object.values(rooms)) if (s.userData.wild) renew(s.userData.wild);
}
export function build(h) {
  hooks = h;
  light = lighting(scene);
  dots = particles(scene, 500);
  scene.add(terrain());
  landmarks();
  plant();
  hero = person({ coat: '#1fb6a6', hair: '#2b2f55', hat: '#ffc53d', bag: '#5f3dc4' }, true);
  scene.add(hero);
  people = PEOPLE.map(p => {
    const body = person(p);
    body.position.set(p.x, height(p.x, p.z), p.z);
    scene.add(body);
    solids.push({ x: p.x, z: p.z, r: 0.5 });
    return { ...p, body, face: Math.atan2(-p.x, -p.z) };
  });
  wild = PATCHES.flatMap(p => [spawn(p), spawn(p), spawn(p)]);
  legends = LEGENDS.map(l => {
    const body = creature(ZONES[l.zone].legend, 0.95);
    body.position.set(l.x, height(l.x, l.z), l.z);
    scene.add(body);
    return { ...l, body, species: ZONES[l.zone].legend };
  });
  chests = CHESTS.filter(c => !c.in).map(c => {
    const q = makeChest(c),
      y = c.id === 'lava' ? 0.55 : height(c.x, c.z);
    q.body.position.set(c.x, y, c.z);
    q.body.rotation.y = c.z < -30 ? 0 : Math.atan2(-c.x, -c.z) * 0.4;
    scene.add(q.body);
    solids.push({ x: c.x, z: c.z, r: 0.65 });
    return q;
  });
  petals = QUESTS.petals.spots.map(([x, z], i) => {
    const g = new THREE.Group(),
      m = new THREE.Mesh(
        merge(
          [0, 1, 2, 3, 4]
            .map(k =>
              piece(ball, '#7fb4ff', [Math.cos(k * 1.257) * 0.26, 0.62, Math.sin(k * 1.257) * 0.26], [0.21, 0.07, 0.21])
            )
            .concat(piece(ball, '#ffffff', [0, 0.68, 0], 0.13))
        ),
        new THREE.MeshBasicMaterial({ vertexColors: true })
      );
    g.add(m, new THREE.Mesh(piece(cyl, '#3f9d47', [0, 0.3, 0], [0.04, 0.6, 0.04]), matte));
    g.position.set(x, height(x, z), z);
    scene.add(g);
    return { i, x, z, body: g };
  });
  {
    const q = QUESTS.pup,
      [x, z] = q.at;
    lost = { x, z, body: creature(q.species, 0.55) };
    lost.body.position.set(x, height(x, z), z);
    scene.add(lost.body);
  }
  for (const [id, a] of Object.entries(AREAS)) {
    const g = gate(a.glow, false),
      [x, z] = a.gate;
    g.position.set(x, height(x, z) - 0.05, z);
    scene.add(g);
    gates[id] = g;
    for (const s of [-2.1, 2.1]) solids.push({ x: x + s, z, r: 0.8 });
  }
  ready = true;
}
export function enterWorld() {
  if (!ready) return;
  cooldown = 2.5;
  riding = riding && canRide();
  show(inside ? rooms[inside.id] : scene, frame);
}
export function lead(name) {
  if (!ready || name === palName) return;
  riding = false;
  if (pal) {
    pal.removeFromParent();
    pal.userData.mats.forEach(m => m.dispose());
  }
  palName = name;
  pal = name ? creature(name, 0.62, true, hooks.stars(name)) : null;
  if (pal) (inside ? rooms[inside.id] : scene).add(pal);
}
export function goTo(x, z) {
  if (inside) leave();
  riding = false;
  me.x = x;
  me.z = z;
  buddy.x = x + 1;
  buddy.z = z + 1;
  eye.set(x, 9, z + 14);
}
// For testing: stand exactly here, and see the cave's crystals.
export const rebuild = name => {
  if (palName === name) palName = '';
};
export const put = (x, z) => {
  me.x = x;
  me.z = z;
};
export const peek = () =>
  inside?.cave ? rooms[inside.id].userData.crystals.map(({ x, z, n, lit }) => ({ x, z, n, lit })) : null;
export const GUARDS = PEOPLE.filter(p => p.role === 'guardian');
export const styleOf = name => {
  const p = PEOPLE.find(q => nameOf(q) === name);
  return p && { coat: p.coat, hair: p.hair, hat: p.hat };
};
export const whereAmI = () => ({ x: me.x, z: me.z, inside: inside?.id });

const nameOf = p =>
  p.role === 'friend'
    ? hooks.friends()[Number(p.id.slice(-1)) - 1]
    : p.role === 'rival'
      ? hooks.rival()
      : p.role === 'guardian'
        ? GUARDIANS[p.id].name
        : p.name;
function enter(p) {
  riding = false;
  back = { x: p.x, z: p.z + p.d / 2 + 2.4 };
  inside = p;
  rooms[p.id] ||= room(p);
  rooms[p.id].add(hero);
  if (pal) rooms[p.id].add(pal);
  Object.assign(me, { x: 0, z: 3, face: Math.PI });
  Object.assign(buddy, { x: 1.2, z: 3.4 });
  eye.set(0, 6, 11);
  show(rooms[p.id], frame);
  hooks.sound('door');
}
export function enterArea(id) {
  if (inside) leave();
  riding = false;
  const a = AREAS[id];
  back = { x: a.gate[0], z: a.gate[1] + 2.6 };
  inside = { id, area: true, name: a.name };
  const s = (rooms[id] ||= buildArea(id, { chest: makeChest, spawn, levels: hooks.levels(id) || a.levels }));
  s.add(hero);
  if (pal) s.add(pal);
  Object.assign(me, { x: 0, z: 30, face: Math.PI, yaw: 0 });
  Object.assign(buddy, { x: 1.4, z: 31.4 });
  eye.set(0, 8, 42);
  look.set(0, 1, 30);
  cooldown = 2.5;
  zone = '';
  show(s, frame);
  hooks.sound('emblem');
  hooks.place(a.name);
  hooks.arrive(id);
}
export const THRONE_AT = { x: THRONE.x, z: THRONE.z };
function leave() {
  inside = null;
  scene.add(hero);
  if (pal) scene.add(pal);
  Object.assign(me, back, { face: 0 });
  Object.assign(buddy, { x: back.x + 1, z: back.z - 0.3 });
  eye.set(me.x, 8, me.z + 13);
  show(scene, frame);
  hooks.sound('door');
}

function enterCave(id) {
  const c = CAVES[id];
  riding = false;
  back = { x: c.x, z: c.z + 4 };
  inside = { id, cave: true, name: c.name };
  const s = (rooms[id] ||= cave(id));
  s.add(hero);
  if (pal) s.add(pal);
  Object.assign(me, { x: 0, z: 11, face: Math.PI, yaw: 0 });
  Object.assign(buddy, { x: 1.4, z: 12 });
  eye.set(0, 8, 22);
  look.set(0, 1, 11);
  cooldown = 2;
  zone = '';
  show(s, frame);
  hooks.sound('door');
  hooks.place(c.name);
}

// ---------- riding ----------
const kindOf = () => {
  const p = KINDS[palName] || {};
  return p.style === 'dive' || (p.type === 'Dragon' && p.stage >= 2)
    ? 'fly'
    : p.type === 'Water'
      ? 'swim'
      : p.type === 'Fire'
        ? 'lava'
        : 'run';
};
const canRide = () => !!pal && !inside && (KINDS[palName].stage || 2) >= 2;
const inLake = (x, z, gap = 0) => {
  const d = Math.hypot(x - LAKE.x, z - LAKE.z);
  return d < LAKE.r + gap && d > LAKE.rock - gap;
};
const atSea = (x, z) => x > SEA - 6 && height(x, z) < -0.9;
export function ride() {
  if (hooks.paused()) return;
  if (riding) {
    if (walkBlocked(me.x, me.z)) return hooks.say('You can’t get off here. Find some solid ground!');
    riding = false;
    buddy.x = me.x + 1.5;
    buddy.z = me.z + 0.6;
    hooks.sound('door');
    return;
  }
  if (!pal || inside) return;
  if (!canRide()) return hooks.say(`${palName} is too small to ride. It needs to grow first!`);
  riding = true;
  hooks.sound('level');
  hooks.voice(palName);
  hooks.say(
    {
      fly: `${palName} can fly over anything!`,
      swim: `${palName} can carry you across water!`,
      lava: `${palName} can walk on lava!`,
      run: `${palName} is ready to run!`
    }[kindOf()]
  );
}
function blocked(x, z) {
  if (!riding) return walkBlocked(x, z);
  const k = kindOf();
  if (!inBounds(x, z)) return true;
  if (k === 'fly') return false;
  if (k === 'swim' && (atSea(x, z) || inPond(x, z, 0.4))) return false;
  if (k === 'lava' && (inLake(x, z, 1) || LAVA.some(p => Math.hypot(x - p.x, z - p.z) < p.r + 0.7))) return false;
  return walkBlocked(x, z);
}
const walkBlocked = (x, z) =>
  inside?.area
    ? Math.hypot(x, z) > SIZE - 2 ||
      rooms[inside.id].userData.solids.some(s => (x - s.x) ** 2 + (z - s.z) ** 2 < (s.r + 0.3) ** 2)
    : inside?.cave
      ? Math.hypot(x, z) > 13.4 ||
        rooms[inside.id].userData.rocks.some(s => (x - s.x) ** 2 + (z - s.z) ** 2 < (s.r + 0.3) ** 2) ||
        (z < -6.9 && !rooms[inside.id].userData.solved)
      : inside
        ? Math.abs(x) > 5 || z < -3.9 || z > 4.5 || (Math.abs(x) < 2.1 && Math.abs(z + 1.9) < 0.9)
        : !inBounds(x, z) ||
          (x > SEA - 6 && height(x, z) < -0.9) ||
          inLake(x, z) ||
          nearBuilding(x, z, 0.5) ||
          inPond(x, z, -0.3) ||
          solids.some(s => (x - s.x) ** 2 + (z - s.z) ** 2 < (s.r + 0.3) ** 2);
const turn = (from, to, k) => {
  let d = (to - from) % 6.2832;
  if (d > Math.PI) d -= 6.2832;
  if (d < -Math.PI) d += 6.2832;
  return from + d * k;
};

function walk(dt) {
  let dx = pad.x,
    dz = pad.z;
  if (keys.has('arrowleft') || keys.has('a')) dx--;
  if (keys.has('arrowright') || keys.has('d')) dx++;
  if (keys.has('arrowup') || keys.has('w')) dz--;
  if (keys.has('arrowdown') || keys.has('s')) dz++;
  const len = Math.hypot(dx, dz);
  moving = len > 0.12;
  me.speed += ((moving ? Math.min(1, len) : 0) - me.speed) * Math.min(1, dt * 10);
  if (!moving) return;
  const yaw = inside && !inside.area ? 0 : me.yaw,
    a = Math.atan2(dx, dz) + yaw,
    v = (riding ? 15 : keys.has('shift') ? 11.5 : 7.8) * (1 + 0.12 * hooks.gear('boots')) * dt * Math.min(1, len);
  me.face = turn(me.face, a, Math.min(1, dt * 12));
  const nx = me.x + Math.sin(a) * v,
    nz = me.z + Math.cos(a) * v,
    stuck = blocked(me.x, me.z);
  if (!stuck && !inside && !riding && !warned && (atSea(nx, nz) || inLake(nx, nz))) {
    warned = 9;
    hooks.say(
      atSea(nx, nz)
        ? 'Too deep to swim! Ride a Water creature, or one that flies.'
        : 'Too hot! Ride a Fire creature, or one that flies.'
    );
  }
  if (stuck || !blocked(nx, me.z)) me.x = nx;
  if (stuck || !blocked(me.x, nz)) me.z = nz;
}
function findTarget() {
  if (inside?.area) {
    const u = rooms[inside.id].userData,
      box_ = u.chests.find(c => !hooks.opened(c.id) && Math.hypot(me.x - c.x, me.z - c.z) < 2.4);
    if (box_) return { label: 'Open the chest', run: () => open(box_) };
    if (Math.hypot(me.x - 6, me.z - 16) < 2.8)
      return {
        label: 'Talk to ' + AREAS[inside.id].local.name,
        run: () => hooks.talk({ role: 'local', say: AREAS[inside.id].local.say }, AREAS[inside.id].local.name)
      };
    const b = Math.hypot(me.x, me.z - THRONE.z) < 3.6 && hooks.throne(inside.id);
    if (b) return b;
    return Math.hypot(me.x, me.z - GATE.z) < 3
      ? { label: 'Go back home', run: leave }
      : pal && still > 1.2 && Math.hypot(me.x - buddy.x, me.z - buddy.z) < 3
        ? { label: 'Pet ' + palName, run: pet }
        : null;
  }
  if (!inside)
    for (const [id, a] of Object.entries(AREAS))
      if (Math.hypot(me.x - a.gate[0], me.z - a.gate[1]) < 2.9)
        return hooks.gateOpen(id)
          ? { label: 'Go to ' + a.name, run: () => enterArea(id) }
          : {
              label: 'Look at the old gate',
              run: () =>
                hooks.say(`This gate leads to ${a.name}. Beat ${GUARDIANS[a.land].name} in battle and it will open!`)
            };
  if (inside?.cave) {
    const u = rooms[inside.id].userData,
      c = !u.solved && u.crystals.find(q => !q.lit && Math.hypot(me.x - q.x, me.z - q.z) < 2.2);
    if (c) return { label: 'Touch the crystal', run: () => touch(c) };
    if (u.solved && !hooks.opened(u.chest.id) && Math.hypot(me.x, me.z + 11) < 2.4)
      return { label: 'Open the chest', run: () => open(u.chest) };
    return me.z > 10.5 && Math.abs(me.x) < 3 ? { label: 'Leave the cave', run: leave } : null;
  }
  const box_ = !inside && chests.find(c => !hooks.opened(c.id) && Math.hypot(me.x - c.x, me.z - c.z) < 2.3);
  if (box_) return { label: 'Open the chest', run: () => open(box_) };
  if (!inside && hooks.quest('pup') === 'on' && Math.hypot(me.x - lost.x, me.z - lost.z) < 2.6)
    return {
      label: 'Say hello to Finnip',
      run: () => {
        hooks.sound('caught');
        hooks.found('pup');
      }
    };
  if (!inside)
    for (const [id, c] of Object.entries(CAVES))
      if (Math.hypot(me.x - c.x, me.z - (c.z + 2.8)) < 2.3)
        return { label: 'Enter ' + c.name, run: () => enterCave(id) };
  if (inside) {
    if (Math.hypot(me.x, me.z + 1.2) < 2.2)
      return { label: 'Talk to ' + inside.who.name, run: () => hooks.talk(inside.who, inside.who.name) };
    return me.z > 3.3 && Math.abs(me.x) < 1.6 ? { label: 'Go outside', run: leave } : null;
  }
  if (Math.hypot(me.x - BOARD.x, me.z - BOARD.z) < 2.8)
    return { label: 'Read the bounty board', run: () => hooks.page('bounties') };
  const door = PLACES.find(p => Math.hypot(me.x - p.x, me.z - (p.z + p.d / 2 + 1.2)) < 2);
  if (door) return { label: 'Enter ' + door.name, run: () => enter(door) };
  const who = PEOPLE.find(p => Math.hypot(me.x - p.x, me.z - p.z) < 2.6);
  if (who) return { label: 'Talk to ' + nameOf(who), run: () => hooks.talk(who, nameOf(who)) };
  return pal && !riding && still > 1.2 && Math.hypot(me.x - buddy.x, me.z - buddy.z) < 3
    ? { label: 'Pet ' + palName, run: pet }
    : null;
}
function open(c) {
  hooks.sound('chest');
  hooks.open(c);
  const d = inside?.cave || inside?.area ? rooms[inside.id].userData.dots : dots,
    y = c.body.position.y;
  for (let i = 0; i < 60; i++)
    d.add({
      x: c.x,
      y: y + 0.7,
      z: c.z,
      vx: (Math.random() - 0.5) * 5,
      vy: 3 + Math.random() * 4,
      vz: (Math.random() - 0.5) * 5,
      gravity: 7,
      size: 0.2,
      life: 1.2,
      colour: ['#ffe066', '#ffffff', '#7fe8ff'][i % 3]
    });
}
function pet() {
  hooks.voice(palName);
  heartWait = 1.4;
  still = -2;
  const d = inside?.cave || inside?.area ? rooms[inside.id].userData.dots : dots;
  for (let i = 0; i < 12; i++)
    d.add({
      delay: i * 0.07,
      x: buddy.x + Math.random() - 0.5,
      y: pal.position.y + 1.3,
      z: buddy.z + Math.random() - 0.5,
      vy: 1.3,
      size: 0.24,
      life: 1.1,
      colour: i % 3 ? '#ff8fb8' : '#ffd6e4'
    });
}
export const rideLabel = () => (riding ? 'Hop off' : canRide() ? 'Ride' : '');
export const heading = p => ({
  turn: Math.atan2(p.x - me.x, p.z - me.z) - me.yaw,
  far: Math.round(Math.hypot(p.x - me.x, p.z - me.z))
});
export const placeOf = id => PEOPLE.find(p => p.id === id);
// ---------- rare visitors ----------
const VISIT = id => VISITS[id] || hooks.madeVisit(id);
export const visiting = () =>
  visit && { ...VISIT(visit.id), id: visit.id, here: visit.here, left: Math.max(0, Math.round(visit.left)) };
export function callVisit(id, t = 0) {
  if (visit) {
    if (!id) return;
    endVisit();
  }
  id ||= pick(
    Object.keys(VISITS)
      .filter(v => !hooks.has(VISITS[v].name))
      .concat(Object.keys(VISITS))
  );
  const v = VISIT(id);
  const y = height(v.x, v.z),
    body = creature(v.name, 0.85, true);
  body.visible = false;
  body.position.set(v.x, y, v.z);
  scene.add(body);
  if (!beam) {
    beam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 2.3, 46, 20, 1, true),
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        fog: false
      })
    );
    scene.add(beam);
  }
  beam.material.color.set(v.colour);
  beam.position.set(v.x, y + 22, v.z);
  beam.visible = true;
  visit = { id, body, y, t, here: false, left: v.made ? 900 : 130, friendly: Math.random() < 0.3 };
  hooks.visitWarn(v);
}
export function endVisit(why) {
  if (!visit) return;
  remove({ body: visit.body });
  beam.visible = false;
  const v = VISIT(visit.id);
  visit = null;
  nextVisit = 170 + Math.random() * 130;
  if (why === 'left') hooks.say(`${v.name} has gone… it’ll be back another day.`);
}
// ---------- league challengers ----------
// Every few minutes somebody from the league walks up. They wait a while, then wander off.
let rival = null,
  nextRival = 90;
export function sendRival() {
  const c = hooks.callChallenger();
  if (!c || rival) return;
  const a = Math.random() * 6.3,
    body = person(c.style, true);
  rival = { ...c, body, x: me.x + Math.cos(a) * 15, z: me.z + Math.sin(a) * 15, left: 80, speed: 0 };
  scene.add(body);
  hooks.say(`${c.label} is looking for you!`);
}
function dropRival() {
  if (rival) remove({ body: rival.body });
  rival = null;
  nextRival = 160 + Math.random() * 140;
}
function runRival(dt, t, paused) {
  if (!rival) {
    if (!paused && !hooks.busyWith() && !visit && (nextRival -= dt) < 0) {
      nextRival = 40;
      sendRival();
    }
    return;
  }
  const dx = me.x - rival.x,
    dz = me.z - rival.z,
    d = Math.hypot(dx, dz);
  if (!paused) {
    rival.left -= dt;
    if (rival.left < 0 || d > 60) return dropRival();
    const go = d > 3 ? Math.min(d - 2.9, dt * 6.2) : 0;
    rival.x += (dx / (d || 1)) * go;
    rival.z += (dz / (d || 1)) * go;
    rival.speed += ((go ? 1 : 0) - rival.speed) * Math.min(1, dt * 8);
  }
  rival.body.position.set(rival.x, Math.max(-0.4, height(rival.x, rival.z)), rival.z);
  rival.body.rotation.y = Math.atan2(dx, dz);
  pose(rival.body, t, rival.speed);
  tag(rival.x, rival.body.position.y + 2.7, rival.z, rival.label, 'boss');
  if (!paused && d < 4)
    offer(d, `Talk to ${rival.label}`, () => {
      const id = rival.id;
      dropRival();
      hooks.challenged(id);
    });
}
const ARRIVE = 7;
function runVisit(dt, t, paused) {
  if (!visit) {
    if (!paused && !hooks.busyWith() && (nextVisit -= dt) < 0) callVisit();
    return;
  }
  if (paused) return;
  const v = VISIT(visit.id),
    b = visit.body,
    r = () => Math.random() - 0.5,
    near = Math.hypot(me.x - v.x, me.z - v.z);
  visit.t += dt;
  beam.material.opacity = (0.16 + Math.sin(t * 3) * 0.05) * Math.min(1, visit.t / 2);
  beam.rotation.y = t * 0.3;
  if (!visit.here) {
    const k = visit.t / ARRIVE,
      late = Math.max(0, (k - 0.72) / 0.28); // the last part is the arrival itself
    if (visit.id === 'sky' && late) {
      const h = (1 - late) * 60;
      b.visible = true;
      b.position.set(v.x + (1 - late) * 26, visit.y + h, v.z - (1 - late) * 14);
      for (let i = 0; i < 4; i++)
        dots.add({
          x: b.position.x + r(),
          y: b.position.y + 1 + r(),
          z: b.position.z + r(),
          vx: 5,
          vy: 9,
          size: 0.7,
          life: 0.8,
          colour: i % 2 ? '#ffe27a' : v.colour
        });
    }
    if (visit.id !== 'sky' && Math.random() < 0.5 + k)
      dots.add({
        x: v.x + r() * 3.5,
        y: visit.y,
        z: v.z + r() * 3.5,
        vy: 1 + k * 5,
        gravity: visit.id === 'snow' ? 0 : 3,
        vx: r() * (visit.id === 'snow' ? 9 : 2),
        size: 0.2 + k * 0.25,
        life: 1.1,
        colour:
          Math.random() < 0.5
            ? v.colour
            : { sea: '#ffffff', lava: '#ffd84d', snow: '#ffffff', moss: '#a58a66' }[visit.id] || '#ffffff'
      });
    if (visit.id !== 'sky' && late) {
      b.visible = true;
      b.position.y = visit.y - 2.6 * (1 - late) + Math.sin(late * 3.14) * 3.2;
      b.rotation.y = late * 9;
    }
    if (near < 45) quake = Math.max(quake, k * 0.12);
    if (k >= 1) {
      visit.here = true;
      b.visible = true;
      b.position.set(v.x, visit.y, v.z);
      quake = near < 45 ? 0.7 : 0;
      for (let i = 0; i < 110; i++) {
        const a = Math.random() * 6.3;
        dots.add({
          x: v.x,
          y: visit.y + 0.4,
          z: v.z,
          vx: Math.cos(a) * (3 + Math.random() * 5),
          vz: Math.sin(a) * (3 + Math.random() * 5),
          vy: 2 + Math.random() * 5,
          gravity: 6,
          size: 0.35,
          life: 1.2,
          colour: i % 2 ? v.colour : '#ffffff'
        });
      }
      hooks.visitHere(v);
    }
    return;
  }
  visit.left -= dt;
  pose(b, t);
  b.rotation.y = turn(b.rotation.y, Math.atan2(me.x - v.x, me.z - v.z), Math.min(1, dt * 4));
  if (Math.random() < 0.3)
    dots.add({ x: v.x + r() * 3, y: visit.y, z: v.z + r() * 3, vy: 1.5, size: 0.2, life: 1.8, colour: v.colour });
  if (near < 40) tag(v.x, visit.y + 3.1, v.z, `${v.name}${v.made ? '' : ' · rare!'}`, 'boss');
  if (visit.left < 0) return endVisit('left');
  if (near < 3.6)
    offer(near, 'Meet ' + v.name, () => {
      const friendly = visit?.friendly;
      endVisit();
      keys.clear();
      hooks.meet(v, friendly);
    });
}
let quake = 0;
export function interact() {
  target?.run();
}

const tags = $('tags'),
  pool = [];
let used = 0;
function tag(x, y, z, text, cls = '') {
  const p = toScreen(x, y, z);
  if (!p.seen || p.x < -60 || p.x > innerWidth + 60 || p.y < 40) return;
  const e = (pool[used] ||= tags.appendChild(document.createElement('span')));
  used++;
  e.hidden = false;
  if (e.textContent !== text) e.textContent = text;
  if (e.className !== cls) e.className = cls;
  e.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-100%)`;
}

function weather(dt) {
  if (calm()) return;
  const r = () => Math.random() - 0.5,
    at = { x: me.x + r() * 34, z: me.z + r() * 30 - 4 },
    y = height(me.x, me.z),
    odds = dt * 60;
  const kinds = {
    frost: [0.9, { y: y + 12, vy: -1.7, vx: r(), size: 0.16, life: 7, colour: '#ffffff' }],
    volcano: [
      0.4,
      { y, vy: 1.8, vx: r() * 1.4, vz: r(), size: 0.13, life: 4, colour: Math.random() > 0.5 ? '#ff922b' : '#ffd43b' }
    ],
    forest: [
      0.22 + clock.night * 0.5,
      {
        y: y + 1 + Math.random() * 2.5,
        vy: 0.12,
        vx: r() * 0.7,
        vz: r() * 0.7,
        size: 0.16,
        life: 4,
        colour: Math.random() > 0.5 ? '#eaff8f' : '#7dfff0'
      }
    ],
    meadow: [
      0.14,
      {
        y: y + 8,
        vy: -0.8,
        vx: 0.8,
        size: 0.13,
        life: 8,
        colour: ['#ffc9de', '#ffffff'][Math.floor(Math.random() * 2)]
      }
    ],
    beach: [0.1, { y: y + 0.5 + Math.random(), vy: 0.15, vx: 0.9, size: 0.1, life: 4, colour: '#ffffff' }]
  };
  if (clock.night > 0.5)
    kinds.meadow = [
      0.4,
      { y: y + 0.6 + Math.random() * 2, vx: r() * 0.6, vz: r() * 0.6, vy: 0.1, size: 0.15, life: 4, colour: '#f4ff8a' }
    ];
  const [chance, o] = kinds[zone] || kinds.meadow;
  if (Math.random() < chance * odds) dots.add({ ...at, ...o });
  if (Math.hypot(me.x, me.z) < 30)
    for (let i = 0; i < 2; i++)
      dots.add({
        x: r() * 0.3,
        y: 2.3,
        z: r() * 0.3,
        vx: r() * 2.4,
        vz: r() * 2.4,
        vy: 3.2,
        gravity: 9,
        size: 0.13,
        life: 0.85,
        colour: '#d6f4ff'
      });
  if (me.speed > 0.6 && !inside && Math.random() < 0.3)
    dots.add({
      x: me.x + r() * 0.4,
      y: y + 0.1,
      z: me.z + r() * 0.4,
      vy: 0.6,
      vx: r(),
      vz: r(),
      size: 0.22,
      life: 0.45,
      colour: { frost: '#ffffff', beach: '#fff2c9', volcano: '#8d6f70' }[zone] || '#e9dcb0'
    });
}

// The closest creature you could meet right now. Nothing starts until the button is pressed.
let meeting = null;
const offer = (d, label, run) => {
  if (lift < 1 && (!meeting || d < meeting.d)) meeting = { d, label, run };
};
function stepWild(w, i, list, dt, t, paused) {
  const d = Math.hypot(me.x - w.x, me.z - w.z);
  w.body.visible = d < 55;
  if (d > 55) return;
  if (!paused) {
    w.wait -= dt;
    const far = Math.hypot(w.x - w.home.x, w.z - w.home.z) > w.home.r * 0.85;
    if (w.wait < 0 || (far && !w.returning)) {
      w.going = far || Math.random() < 0.65;
      w.returning = far;
      w.wait = 1.2 + Math.random() * 2.6;
      w.face = far ? Math.atan2(w.home.x - w.x, w.home.z - w.z) : Math.random() * 6.3;
    }
    if (!far) w.returning = false;
    if (d < 6 && !cooldown) {
      w.going = d > 2.2;
      w.face = Math.atan2(me.x - w.x, me.z - w.z);
    } // curious about you
    if (w.going) {
      w.x += Math.sin(w.face) * dt * 1.7;
      w.z += Math.cos(w.face) * dt * 1.7;
    }
    if (d < 3.4)
      offer(d, `Battle ${w.mighty ? 'mighty ' : ''}${w.species} (Lv ${w.lv})`, () => {
        const at = list.indexOf(w);
        if (at < 0) return;
        cooldown = 4;
        keys.clear();
        remove(w);
        list[at] = spawn(w.home);
        hooks.encounter(w.species, w.lv, w.home.zone, w.mighty);
      });
  }
  w.body.position.set(w.x, w.home.cave ? 0 : height(w.x, w.z), w.z);
  w.body.rotation.y = turn(w.body.rotation.y, w.face, Math.min(1, dt * 6));
  pose(w.body, t, w.going && !paused ? 0.8 : 0);
  if (d < 13)
    tag(
      w.x,
      w.body.position.y + w.body.userData.height * 0.95 + 0.3,
      w.z,
      `${w.mighty ? 'Mighty ' : ''}${w.species} Lv ${w.lv}`,
      w.mighty ? 'boss' : 'wild'
    );
  if (w.mighty && d < 40 && Math.random() < 0.12 && !w.home.parent)
    dots.add({
      x: w.x + Math.random() * 2 - 1,
      y: w.body.position.y,
      z: w.z + Math.random() * 2 - 1,
      vy: 1.6,
      size: 0.2,
      life: 1.4,
      colour: '#ffb84d'
    });
}
function frame(dt, t) {
  meeting = null;
  const paused = hooks.paused();
  used = 0;
  if (paused) {
    me.speed *= 0.8;
    keys.clear();
  } else {
    walk(dt);
    cooldown = Math.max(0, cooldown - dt);
    warned = Math.max(0, warned - dt);
    still = moving ? 0 : still + dt;
  }
  const ground = (x, z) => (inside ? 0 : Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.rock ? 0.55 : height(x, z)),
    kind = riding ? kindOf() : '';
  lift += ((kind === 'fly' ? 6.6 + Math.sin(t * 1.3) * 0.25 : 0) - lift) * Math.min(1, dt * 2.6);
  if (inside) lift = 0;
  let y = ground(me.x, me.z);
  if (riding) {
    if (atSea(me.x, me.z)) y = Math.max(y, TIDE - 0.1);
    else if (inPond(me.x, me.z, 0)) y = Math.max(y, -0.4);
    else if (inLake(me.x, me.z)) y = 0.35;
    else for (const p of LAVA) if (Math.hypot(me.x - p.x, me.z - p.z) < p.r) y = height(p.x, p.z) + 0.3;
  }
  y += lift;
  const seat = riding ? (pal.userData.base.body.y + 0.32) * 1.15 * 0.95 - 0.6 : 0;
  hero.position.set(me.x, y + seat, me.z);
  hero.rotation.y = me.face;
  pose(hero, t, riding ? 0 : me.speed);
  {
    const j = hero.userData.joints;
    j.legL.rotation.z = riding ? -0.95 : 0;
    j.legR.rotation.z = riding ? 0.95 : 0;
    if (riding) {
      j.legL.rotation.x = j.legR.rotation.x = -0.5;
      j.armL.rotation.x = j.armR.rotation.x = -0.8;
      hero.position.y += pal.userData.joints.body.position.y - pal.userData.base.body.y;
    }
  }
  if (pal && riding) {
    Object.assign(buddy, { x: me.x, z: me.z, face: me.face, speed: me.speed });
    pal.scale.setScalar(0.95);
    pal.position.set(me.x, y, me.z);
    pal.rotation.y = me.face;
    pose(pal, t, me.speed);
    if (kind === 'swim' && me.speed > 0.3 && y < -0.3)
      for (let i = 0; i < 2; i++)
        dots.add({
          x: me.x + (Math.random() - 0.5),
          y: y + 0.2,
          z: me.z + (Math.random() - 0.5),
          vx: (Math.random() - 0.5) * 3,
          vy: 2,
          vz: (Math.random() - 0.5) * 3,
          gravity: 7,
          size: 0.22,
          life: 0.6,
          colour: '#e3fbff'
        });
  } else if (pal) {
    pal.scale.setScalar(0.62);
    const dx = me.x - buddy.x,
      dz = me.z - buddy.z,
      d = Math.hypot(dx, dz),
      go = d > 2.1;
    if (d > 16) {
      buddy.x = me.x - 1;
      buddy.z = me.z + 1;
    }
    if (go) {
      const v = Math.min(d - 1.9, dt * (6 + d));
      buddy.x += (dx / d) * v;
      buddy.z += (dz / d) * v;
      buddy.face = turn(buddy.face, Math.atan2(dx, dz), Math.min(1, dt * 9));
    }
    buddy.speed += ((go && me.speed > 0.2 ? 1 : 0) - buddy.speed) * Math.min(1, dt * 9);
    pal.position.set(buddy.x, ground(buddy.x, buddy.z), buddy.z);
    pal.rotation.y = buddy.face;
    pose(pal, t, buddy.speed);
    if (heartWait > 0) {
      heartWait -= dt;
      pal.position.y += Math.abs(Math.sin(t * 9)) * 0.35;
    }
  }
  const lidUp = c => {
    const o = hooks.opened(c.id) ? -1.9 : 0;
    c.lid.rotation.x += (o - c.lid.rotation.x) * Math.min(1, dt * 6);
  };
  if (inside?.cave) {
    const u = rooms[inside.id].userData;
    eye.lerp(new THREE.Vector3(me.x * 0.8, 7.4, me.z + 11), Math.min(1, dt * 5));
    look.lerp(new THREE.Vector3(me.x * 0.9, 1.2, me.z - 1), Math.min(1, dt * 8));
    camera.position.copy(eye);
    camera.lookAt(look);
    camera.updateMatrixWorld();
    u.dots.update(dt);
    lidUp(u.chest);
    u.crystals.forEach((c, i) => {
      c.k.rotation.y = t * 0.7 + i;
      c.k.position.y = 1.5 + Math.sin(t * 1.6 + i) * 0.12;
      c.k.material.emissiveIntensity += ((c.lit ? 1.5 : 0.05) - c.k.material.emissiveIntensity) * Math.min(1, dt * 5);
    });
    u.wall.material.opacity = u.solved
      ? Math.max(0, u.wall.material.opacity - dt * 0.6)
      : 0.38 + Math.sin(t * 2) * 0.08;
    u.wall.visible = u.wall.material.opacity > 0.01;
    if (Math.random() < 0.2)
      u.dots.add({
        x: (Math.random() - 0.5) * 24,
        y: 0,
        z: (Math.random() - 0.5) * 24,
        vy: 0.7,
        size: 0.12,
        life: 5,
        colour: CAVES[inside.id].colours[2]
      });
    u.wild.forEach((w, i) => stepWild(w, i, u.wild, dt, t, paused));
    tag(0, 0.5, 13, 'Way out', 'sign');
  } else if (inside?.area) {
    const u = rooms[inside.id].userData,
      a = AREAS[inside.id],
      far = 11.5;
    eye.lerp(new THREE.Vector3(me.x + Math.sin(me.yaw) * far, 6.4, me.z + Math.cos(me.yaw) * far), Math.min(1, dt * 5));
    look.lerp(new THREE.Vector3(me.x, 1.7, me.z), Math.min(1, dt * 8));
    camera.position.copy(eye);
    camera.lookAt(look);
    camera.updateMatrixWorld();
    u.light.update(1);
    u.light.follow(me.x, 0, me.z);
    u.dots.update(dt);
    u.home.userData.spin.rotation.z = -t;
    u.spin.forEach(([m, v], i) => {
      m.rotation.z = t * v * (i % 2 ? -1 : 1) * (hooks.won('city') ? 0.8 : 0.02);
    });
    if (u.spin.bell) u.spin.bell.rotation.x = hooks.won('hush') ? Math.sin(t * 1.6) * 0.28 : 0;
    u.big.forEach((f, i) => {
      const k = t * (0.1 + i * 0.02) + i * 1.3;
      f.position.set(Math.cos(k) * (14 + i * 4), 9 + i + Math.sin(k * 3) * 0.6, Math.sin(k) * (14 + i * 4));
      f.rotation.y = -k;
      pose(f, t, 0.4);
    });
    const r = () => Math.random() - 0.5,
      o = {
        gloam: { y: 0.5 + Math.random() * 3, vy: 0.15, size: 0.14, life: 4, colour: '#9dfff0' },
        reef: { y: 0, vy: 1.8, size: 0.2, life: 5, colour: '#d8f8ff' },
        city: { y: 3, vy: 0.7, size: 0.3, life: 3, grow: 1.5, colour: '#e8ddd0' },
        sky: { y: 4, vy: -0.3, vx: 1, size: 0.14, life: 6, colour: '#fff3b0' }
      }[inside.id];
    if (!calm() && Math.random() < 0.5) u.dots.add({ x: me.x + r() * 34, z: me.z + r() * 30, vx: r(), vz: r(), ...o });
    const there = hooks.bossHere(inside.id);
    u.boss.visible = there;
    pose(u.local, t);
    u.local.rotation.y = Math.atan2(me.x - 6, me.z - 16);
    if (there) {
      pose(u.boss, t);
      u.boss.rotation.y = Math.atan2(me.x, me.z - THRONE.z);
      if (Math.hypot(me.x, me.z - THRONE.z) < 26) {
        tag(0, 3.2, THRONE.z, HUSH[inside.id].name, 'boss');
        tag(0, 4, THRONE.z, '!', 'alert');
      }
    }
    if (Math.hypot(me.x - 6, me.z - 16) < 16) tag(6, 2.6, 16, a.local.name);
    if (Math.hypot(me.x, me.z - GATE.z) < 18) tag(0, 5, GATE.z, 'Way home', 'sign');
    u.chests.forEach(lidUp);
    u.wild.forEach((w, i) => stepWild(w, i, u.wild, dt, t, paused));
  } else if (inside) {
    pose(rooms[inside.id].userData.keeper, t);
    eye.lerp(new THREE.Vector3(me.x * 0.3, 5.6, 9.6), Math.min(1, dt * 5));
    camera.position.copy(eye);
    camera.lookAt(me.x * 0.3, 1, -1);
    camera.updateMatrixWorld();
    tag(0, 2.6, -3, inside.who.name);
    tag(0, 0.4, 4.2, 'Exit', 'sign');
  } else {
    const now = zoneAt(me.x, me.z);
    if (now !== zone) {
      zone = now;
      light.set(MOODS[zone]);
      hooks.zone(zone);
    }
    for (const p of plots)
      p.m.visible = Math.hypot(p.x - me.x, p.z - me.z) - p.r < (p.little ? detail.small : detail.far) + lift * 4;
    light.update(Math.min(1, dt * 1.6));
    light.follow(me.x, y, me.z);
    glowing.opacity = clock.night;
    shine.opacity = clock.night * 0.75;
    plaza.intensity = clock.night * 60;
    lantern.intensity = clock.night * 16;
    lantern.position.set(me.x, y + 3, me.z);
    weather(dt);
    dots.update(dt);
    lava.color.setHSL(0.055 + Math.sin(t) * 0.015, 1, 0.54 + Math.sin(t * 2.3) * 0.03);
    const back_ = innerWidth < innerHeight ? 13.5 : 11.5,
      want = new THREE.Vector3(me.x + Math.sin(me.yaw) * back_, y + 6.3, me.z + Math.cos(me.yaw) * back_);
    want.y = Math.max(want.y, height(want.x, want.z) + 2);
    eye.lerp(want, Math.min(1, dt * 5));
    look.lerp(new THREE.Vector3(me.x, y + 1.7, me.z), Math.min(1, dt * 8));
    camera.position.copy(eye);
    if (quake > 0.01 && !calm()) {
      camera.position.x += (Math.random() - 0.5) * quake;
      camera.position.y += (Math.random() - 0.5) * quake;
      quake *= 0.95;
    }
    camera.lookAt(look);
    camera.updateMatrixWorld();
    runVisit(dt, t, paused);
    runRival(dt, t, paused);
    for (const p of people) {
      const d = Math.hypot(me.x - p.x, me.z - p.z);
      p.body.visible = d < 60;
      if (d > 60) continue;
      p.body.rotation.y = turn(
        p.body.rotation.y,
        d < 9 ? Math.atan2(me.x - p.x, me.z - p.z) : p.face,
        Math.min(1, dt * 5)
      );
      pose(p.body, t);
      if (d < 15) tag(p.x, p.body.position.y + 2.6, p.z, nameOf(p), p.role === 'guardian' ? 'boss' : '');
      if (d < 28 && p.role === 'guardian' && !hooks.beaten(p.id)) tag(p.x, p.body.position.y + 3.3, p.z, '!', 'alert');
      const mark = d < 34 && hooks.mark(p.id);
      if (mark) tag(p.x, p.body.position.y + 3.3, p.z, mark, mark === '!' ? 'ask' : 'ask ready');
    }
    if (Math.hypot(me.x - BOARD.x, me.z - BOARD.z) < 24)
      tag(
        BOARD.x,
        3.7,
        BOARD.z,
        hooks.bountyReady() ? 'Bounty ready!' : 'Bounty board',
        hooks.bountyReady() ? 'wild' : 'sign'
      );
    for (const p of PLACES) if (Math.hypot(me.x - p.x, me.z - p.z) < 24) tag(p.x, 6.7, p.z + p.d / 2, p.name, 'sign');
    wild.forEach((w, i) => stepWild(w, i, wild, dt, t, paused));
    for (const c of chests) {
      lidUp(c);
      const d = Math.hypot(me.x - c.x, me.z - c.z);
      c.body.visible = d < 70;
      if (d < 30 && !hooks.opened(c.id) && Math.random() < 0.06)
        dots.add({
          x: c.x + Math.random() - 0.5,
          y: c.body.position.y + 0.8,
          z: c.z + Math.random() - 0.5,
          vy: 0.9,
          size: 0.17,
          life: 1.3,
          colour: '#ffe98a'
        });
    }
    const picking = hooks.quest('petals') === 'on';
    for (const p of petals) {
      p.body.visible = picking && !hooks.picked(p.i);
      if (!p.body.visible) continue;
      p.body.rotation.y = t;
      if (Math.random() < 0.08)
        dots.add({
          x: p.x,
          y: p.body.position.y + 0.6,
          z: p.z,
          vy: 0.8,
          vx: Math.random() - 0.5,
          size: 0.16,
          life: 1.4,
          colour: '#9cc8ff'
        });
      if (!paused && lift < 1 && Math.hypot(me.x - p.x, me.z - p.z) < 1.5) {
        hooks.sound('heal');
        hooks.pick(p.i);
      }
    }
    lost.body.visible = hooks.quest('pup') === 'on';
    if (lost.body.visible) {
      pose(lost.body, t);
      lost.body.rotation.y = Math.atan2(me.x - lost.x, me.z - lost.z);
      if (Math.hypot(me.x - lost.x, me.z - lost.z) < 22)
        tag(lost.x, lost.body.position.y + 1.6, lost.z, 'Lost Finnip', 'wild');
    }
    for (const [id, a] of Object.entries(AREAS)) {
      const g = gates[id],
        [x, z] = a.gate,
        d = Math.hypot(me.x - x, me.z - z),
        o = hooks.gateOpen(id);
      g.visible = d < 90;
      if (g.userData.open !== o) openGate(g, o);
      g.userData.spin.rotation.z = -t;
      if (o && d < 40 && Math.random() < 0.3)
        dots.add({
          x: x + (Math.random() - 0.5) * 3,
          y: g.position.y + 1 + Math.random() * 2.5,
          z,
          vz: 1,
          vy: 0.4,
          size: 0.18,
          life: 1.2,
          colour: a.glow
        });
      if (d < 26) tag(x, g.position.y + 5, z, o ? a.name : 'Old gate', o ? 'boss' : 'sign');
    }
    for (const [id, c] of Object.entries(CAVES))
      if (Math.hypot(me.x - c.x, me.z - c.z) < 20) {
        hooks.discover(id);
        tag(c.x, height(c.x, c.z) + 5, c.z, c.name, 'sign');
      }
    for (const l of legends) {
      const there = hooks.beaten(l.zone) && !hooks.has(l.species),
        d = Math.hypot(me.x - l.x, me.z - l.z);
      l.body.visible = there && d < 70;
      if (!l.body.visible) continue;
      pose(l.body, t);
      l.body.rotation.y = Math.atan2(me.x - l.x, me.z - l.z);
      if (Math.random() < 0.3)
        dots.add({
          x: l.x + Math.random() * 4 - 2,
          y: l.body.position.y,
          z: l.z + Math.random() * 4 - 2,
          vy: 1.6,
          size: 0.2,
          life: 2,
          colour: '#ffe066'
        });
      if (d < 26) tag(l.x, l.body.position.y + 4.6, l.z, l.species, 'boss');
      if (!paused && d < 4)
        offer(d, `Battle ${l.species} (Lv ${hooks.legendLevel()})`, () => {
          cooldown = 6;
          keys.clear();
          hooks.encounter(l.species, hooks.legendLevel(), l.zone);
        });
    }
  }
  if (paused) used = 0;
  for (let i = used; i < pool.length; i++) pool[i].hidden = true;
  const rb = $('ride'),
    rl = paused ? '' : rideLabel();
  rb.hidden = !rl;
  if (rl && rb.textContent !== rl) rb.textContent = rl;
  target = paused ? null : lift > 1.5 ? null : findTarget();
  if (!paused && meeting && (!target || target.label.startsWith('Pet '))) target = meeting;
  const b = $('act');
  b.hidden = !target;
  if (target && b.textContent !== target.label) b.textContent = target.label;
}

addEventListener('keydown', e => {
  if (hooks?.paused() || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  const k = e.key.toLowerCase();
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (k === 'r') return ride();
  if ((k === 'e' || k === ' ' || k === 'enter') && target) {
    e.preventDefault();
    return interact();
  }
  if (/^(w|a|s|d|shift|arrow(up|down|left|right))$/.test(k)) {
    keys.add(k);
    if (k !== 'shift') e.preventDefault();
  }
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());
const stick = $('stick'),
  stop = () => {
    pad.x = pad.z = 0;
    stick.firstElementChild.style.transform = '';
  };
const drag = e => {
  const b = stick.getBoundingClientRect(),
    x = ((e.clientX - b.left) / b.width) * 2 - 1,
    y = ((e.clientY - b.top) / b.height) * 2 - 1,
    n = Math.max(1, Math.hypot(x, y));
  pad.x = x / n;
  pad.z = y / n;
  stick.firstElementChild.style.transform = `translate(${pad.x * 34}px,${pad.z * 34}px)`;
};
stick.addEventListener('pointerdown', e => {
  stick.setPointerCapture(e.pointerId);
  drag(e);
});
stick.addEventListener('pointermove', e => stick.hasPointerCapture(e.pointerId) && drag(e));
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) stick.addEventListener(n, stop);
// Drag anywhere else to look around.
let hold = null;
canvas.addEventListener('pointerdown', e => {
  hold = e.clientX;
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', e => {
  if (hold !== null) {
    me.yaw -= (e.clientX - hold) * 0.006;
    hold = e.clientX;
  }
});
for (const n of ['pointerup', 'pointercancel'])
  canvas.addEventListener(n, () => {
    hold = null;
  });
