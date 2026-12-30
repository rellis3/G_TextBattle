// The 3D battle stage: acts out whatever the battle engine says happened.
import * as THREE from 'three';
import { creature, person, pose, tint, piece, merge, ball, cyl, box } from './sculpt.js';
import { show, camera, lighting, particles, toScreen, MOODS, calm, clock } from './stage.js';
import { scatter, matte, rand, reseed, TINT, water } from './scenery.js';
import { sound, voice } from './audio.js';

const HUE = {
  Electric: ['#ffe14d', '#fff9c4'],
  Water: ['#3bb4ff', '#d6f5ff'],
  Fire: ['#ff7a1f', '#ffd84d'],
  Ghost: ['#8a5cf0', '#a8ffe0'],
  Dark: ['#4c3f99', '#b197fc'],
  Grass: ['#4cc552', '#d4ff8a'],
  Psychic: ['#ff6fc8', '#c4f0ff'],
  Steel: ['#b9c9da', '#ffffff'],
  Dragon: ['#6a7bff', '#5ff0d8'],
  Normal: ['#fff3c9', '#c9bfe0']
};
const HOME = [new THREE.Vector3(-2.7, 0, 3.1), new THREE.Vector3(2.5, 0, -1.5), new THREE.Vector3(0.1, 0, 4)],
  opp = i => (i === 1 ? 0 : 1),
  sizes = [0.98, 0.98, 0.98];
const SETS = {
  meadow: ['#9bd24c', 'round', '#b4e05e'],
  forest: ['#2f8f7c', 'pine', '#3ba48c'],
  beach: ['#ffdcae', 'palm', '#ffcb9c'],
  volcano: ['#3f2b4f', 'burnt', '#543763'],
  frost: ['#e9ecff', 'snowpine', '#cfd6fb'],
  gloam: ['#2f5a70', 'bigshroom', '#3b6c80'],
  reef: ['#ecdcae', 'coral', '#dcc996'],
  city: ['#a08c7a', 'tower', '#8d7a69'],
  sky: ['#d3e8ff', 'cloudtree', '#ffffff'],
  stadium: ['#4f79c9', '', '#3b5fae']
};
const scene = new THREE.Scene();
let light,
  dots,
  sets = {},
  bosses = {},
  boss,
  current,
  fighters = [null, null, null],
  trainers = [null, null],
  orb,
  shake = 0,
  shot = 'wide',
  dim = 1,
  shade = 1,
  moon,
  bolts = [],
  floats = [],
  drift = 0;
const eye = new THREE.Vector3(-6, 5, 12),
  look = new THREE.Vector3(0, 1.2, 0);
const wait = ms => new Promise(r => setTimeout(r, ms));
// Runs f(0..1) over some milliseconds, frame by frame.
const tweens = new Set();
const over = (ms, f) => new Promise(done => tweens.add({ t: 0, ms, f, done }));
const ease = k => 1 - (1 - k) ** 3;

function makeSet(place) {
  const g = new THREE.Group(),
    [ground, tree, rim] = SETS[place],
    l = [],
    add = (geo, c, p, s, r) => l.push(piece(geo, c, p, s, r));
  reseed(place.length * 31 + 5);
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(80, 60),
    new THREE.MeshStandardMaterial({ color: ground, roughness: 0.95 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  g.add(floor);
  if (place === 'stadium') {
    add(cyl, '#e8eefc', [0, 0.02, 0], [9.5, 0.05, 9.5]);
    add(cyl, '#3f6fd1', [0, 0.04, 0], [9.1, 0.05, 9.1]);
    for (let r = 0; r < 5; r++)
      for (let i = 0; i < 44; i++) {
        const a = (i / 44) * 6.283,
          d = 15 + r * 1.7,
          y = 0.8 + r * 1.25;
        add(
          box,
          r % 2 ? '#33488a' : '#3d56a3',
          [Math.cos(a) * d, y - 0.6, Math.sin(a) * d],
          [1.75, 1.3, d * 0.148],
          [0, -a, 0]
        );
        if (rand() < 0.8) {
          const c = ['#ff6b81', '#ffd43b', '#69db7c', '#4dabf7', '#ffffff', '#da77f2'][Math.floor(rand() * 6)];
          add(ball, c, [Math.cos(a) * d, y + 0.4, Math.sin(a) * d], [0.36, 0.46, 0.36]);
          add(ball, ['#f1c9a5', '#d29a73', '#8d5a3b'][i % 3], [Math.cos(a) * d, y + 1.02, Math.sin(a) * d], 0.27);
        }
      }
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047 + 0.5,
        x = Math.cos(a) * 25,
        z = Math.sin(a) * 25;
      add(cyl, '#dfe6f7', [x, 7, z], [0.3, 14, 0.3]);
      add(box, '#fffbe0', [x * 0.97, 14, z * 0.97], [0.4, 1.8, 3.4], [0, -a, 0.35]);
    }
  } else {
    for (let i = 0; i < 90; i++) {
      const a = rand() * 6.3,
        d = 3 + rand() * 30;
      add(
        cyl,
        rim,
        [Math.cos(a) * d, 0.004 + rand() * 0.008, Math.sin(a) * d],
        [0.5 + rand() * 1.6, 0.01, 0.4 + rand() * 1.3]
      );
    }
    const trees = [],
      rocks = [],
      tufts = [],
      flowers = [];
    for (let i = 0; i < 95; i++) {
      const a = rand() * 6.3,
        d = 13 + rand() * 32,
        x = Math.cos(a) * d,
        z = Math.sin(a) * d;
      if (z > 7 && Math.abs(x) < 14) continue;
      (rand() < 0.85 ? trees : rocks).push([
        x,
        0,
        z,
        0.9 + rand() * 0.8,
        { volcano: '#8a6aa0', forest: '#8fe0d0' }[place]
      ]);
    }
    for (let i = 0; i < 1300; i++) {
      const a = rand() * 6.3,
        d = 4.6 + Math.sqrt(rand()) * 22;
      tufts.push([Math.cos(a) * d, 0, Math.sin(a) * d, 0.6 + rand() * 0.8, TINT[place]]);
      if (i % 14 === 0)
        flowers.push([Math.cos(a) * d, 0, Math.sin(a) * d, 1.1, ['#ff8fb8', '#ffe36e', '#b79bff'][i % 3]]);
    }
    scatter(g, tree, trees);
    scatter(g, place === 'frost' ? 'crystal' : 'rock', rocks);
    scatter(g, 'tuft', tufts.slice(0, { beach: 200, volcano: 350, frost: 350 }[place] || 1300), { shadow: false });
    if (place === 'meadow' || place === 'forest') scatter(g, 'flower', flowers, { shadow: false });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.3,
        h = 9 + rand() * 13;
      add(
        ball,
        new THREE.Color(rim).lerp(new THREE.Color(MOODS[place].low), 0.45),
        [Math.cos(a) * 72, -2, Math.sin(a) * 72],
        [17, h, 17]
      );
    }
    for (const h of HOME) add(cyl, new THREE.Color(ground).offsetHSL(0, 0, 0.05), [h.x, 0.015, h.z], [2.1, 0.03, 2.1]);
  }
  const m = new THREE.Mesh(
    merge(
      l.map(q => {
        q.index || q.setIndex([...Array(q.attributes.position.count).keys()]);
        return q;
      })
    ),
    matte
  );
  m.receiveShadow = true;
  g.add(m);
  return g;
}
// A guardian's own arena: standing stones, banners and a painted ring in their colour.
const BOSS = {
  forest: ['#2b8a3e', '#a3e635', '#2f6f5e'],
  beach: ['#0c8599', '#ffd8a8', '#7fb8c4'],
  volcano: ['#c92a2a', '#ffb347', '#3a2446'],
  frost: ['#5c7cfa', '#e7f5ff', '#a9b8ee']
};
function makeBoss(zone) {
  const [main, light_, stone] = BOSS[zone],
    g = new THREE.Group(),
    l = [],
    add = (geo, c, p, s, r) => l.push(piece(geo, c, p, s, r));
  add(cyl, stone, [0, 0.03, 0], [7.2, 0.08, 7.2]);
  add(cyl, main, [0, 0.05, 0], [6.7, 0.08, 6.7]);
  add(cyl, stone, [0, 0.07, 0], [6.2, 0.08, 6.2]);
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785;
    add(box, light_, [Math.cos(a) * 3.4, 0.115, Math.sin(a) * 3.4], [2.6, 0.02, 0.22], [0, -a, 0]);
  }
  add(cyl, light_, [0, 0.1, 0], [1.5, 0.06, 1.5]);
  add(cyl, main, [0, 0.12, 0], [1.1, 0.06, 1.1]);
  for (let i = 0; i < 11; i++) {
    const a = Math.PI * 1.02 + (i / 10) * Math.PI * 0.96,
      d = 10.2,
      x = Math.cos(a) * d,
      z = Math.sin(a) * d,
      h = 4.4 + (i % 2) * 1.5;
    add(box, stone, [x, h / 2, z], [1.25, h, 1], [0, -a, 0]);
    add(box, new THREE.Color(stone).offsetHSL(0, 0, 0.08), [x, h + 0.15, z], [1.6, 0.4, 1.35], [0, -a, 0]);
    if (i % 2) {
      add(box, main, [x * 0.945, h - 1.7, z * 0.945], [0.1, 2.4, 1], [0, -a, 0]);
      add(ball, light_, [x * 0.94, h - 1.5, z * 0.94], 0.26);
    } else add(ball, light_, [x, h + 0.75, z], 0.42);
  }
  const m = new THREE.Mesh(
    merge(
      l.map(q => {
        q.index || q.setIndex([...Array(q.attributes.position.count).keys()]);
        return q;
      })
    ),
    matte
  );
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  return g;
}
// The guardian's trick, shown on the battlefield.
let trick = null,
  thorns,
  flood,
  vent = 0;
function drawTrick(dt, t) {
  const k = trick?.kind;
  if (thorns) thorns.visible = k === 'shield' && trick.n > 0 && !!fighters[1]?.visible;
  if (flood) {
    const want = k === 'tide' ? (trick.n ? 0.5 : 0.06) : -0.6;
    flood.position.y += (want + Math.sin(t * 1.4) * 0.04 - flood.position.y) * Math.min(1, dt * 2.5);
    flood.visible = flood.position.y > -0.4;
  }
  if (k === 'shield') {
    if (!thorns) {
      thorns = new THREE.Group();
      for (let q = 0; q < 2; q++) {
        const l = [];
        for (let i = 0; i < 26; i++) {
          const a = (i / 26) * 6.283,
            y = 0.5 + q * 0.75 + Math.sin(i * 1.3) * 0.22,
            r = 1.75 - q * 0.15;
          l.push(piece(ball, i % 2 ? '#2f7d3a' : '#4caf50', [Math.cos(a) * r, y, Math.sin(a) * r], [0.27, 0.2, 0.27]));
          if (i % 2)
            l.push(
              piece(
                new THREE.ConeGeometry(1, 1, 8),
                '#d8f0a0',
                [Math.cos(a) * (r + 0.28), y, Math.sin(a) * (r + 0.28)],
                [0.09, 0.5, 0.09],
                [Math.sin(a) * 1.4, 0, -Math.cos(a) * 1.4]
              )
            );
        }
        const m = new THREE.Mesh(merge(l), matte);
        m.castShadow = true;
        thorns.add(m);
      }
      thorns.position.copy(HOME[1]);
      scene.add(thorns);
    }
    thorns.children.forEach((m, i) => {
      m.visible = i < trick.n;
      m.rotation.y = t * (i ? -0.5 : 0.4);
    });
  }
  if (k === 'tide' && !flood) {
    flood = water(70, 70, '#1277cf', '#7fe8f0', 1);
    flood.position.y = -0.5;
    scene.add(flood);
  }
  if (k === 'heat') {
    vent += dt * (2 + trick.n * 16);
    while (vent > 1) {
      vent--;
      const a = Math.random() * 6.3,
        d = 5.5 + Math.random() * 2.5;
      dots.add({
        x: Math.cos(a) * d,
        y: 0.1,
        z: Math.sin(a) * d,
        vy: 1.5 + trick.n * 0.9,
        size: 0.2 + trick.n * 0.08,
        life: 1.2,
        colour: Math.random() < 0.5 ? '#ff7a1f' : '#ffd84d'
      });
    }
  }
  if (k === 'mirror' && Math.random() < 0.3) {
    const a = Math.random() * 6.3;
    dots.add({
      x: HOME[1].x + Math.cos(a) * 1.6,
      y: Math.random() * 2.6,
      z: HOME[1].z + Math.sin(a) * 1.6,
      vy: 0.3,
      size: 0.2,
      life: 0.9,
      colour: '#d8f3ff'
    });
  }
}
function clearFighter(i) {
  const f = fighters[i];
  if (f) {
    f.removeFromParent();
    f.userData.mats.forEach(m => m.dispose());
    f.traverse(o => o.geometry?.dispose());
  }
  fighters[i] = null;
}
const face = (o, to) => {
  o.rotation.y = Math.atan2(to.x - o.position.x, to.z - o.position.z);
};

async function enterRing(i, name, quick) {
  clearFighter(i);
  const f = (fighters[i] = creature(name, sizes[i], true, i === 1 ? 0 : mastery.stars(name))),
    S = sizes[i];
  f.position.copy(HOME[i]);
  face(f, HOME[opp(i)]);
  scene.add(f);
  if (quick) return;
  sparkle(HOME[i], '#ffffff', 26);
  tint(f, '#ffffff', 1.4);
  voice(name);
  await over(420, k => {
    f.scale.setScalar(S * Math.max(0.02, ease(k) * (1 + Math.sin(k * 3.14) * 0.15)));
    tint(f, '#ffffff', 1.4 * (1 - k));
  });
  tint(f, '#000000', 0);
}
const chest = i => {
  const f = fighters[i];
  return new THREE.Vector3(HOME[i].x, (f?.userData.height || 2) * 0.5, HOME[i].z);
};
function sparkle(p, colour, n = 20, power = 4) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.3,
      e = Math.random() * 2 - 0.6,
      v = power * (0.4 + Math.random() * 0.6);
    dots.add({
      x: p.x,
      y: p.y + 0.9,
      z: p.z,
      vx: Math.cos(a) * v,
      vy: e * v * 0.8,
      vz: Math.sin(a) * v,
      gravity: 4,
      size: 0.16 + Math.random() * 0.22,
      life: 0.5 + Math.random() * 0.5,
      colour
    });
  }
}

// Each type of attack moves in its own way.
function launch(from, type, special, to = opp(from)) {
  const a = chest(from),
    b = chest(to),
    [c1, c2] = HUE[type] || HUE.Water,
    n = special ? 190 : 60,
    d = b.clone().sub(a),
    side = new THREE.Vector3(-d.z, 0, d.x).normalize(),
    fly = special ? 0.62 : 0.5,
    spread = special ? 0.85 : 0.35;
  const at = (k, s, up) => [a.x + d.x * k + side.x * s, a.y + d.y * k + up, a.z + d.z * k + side.z * s];
  if (type === 'Electric') {
    for (let i = 0; i < (special ? 9 : 3); i++)
      bolts.push({
        delay: 0.12 + i * 0.09,
        life: 0.16,
        to: b.clone().add(new THREE.Vector3((Math.random() - 0.5) * i * 0.4, -0.8, (Math.random() - 0.5) * i * 0.4)),
        from:
          i % 2 && !special
            ? a
            : b.clone().add(new THREE.Vector3((Math.random() - 0.5) * 3, 9, (Math.random() - 0.5) * 3))
      });
  }
  for (let i = 0; i < n; i++) {
    const q = i / n,
      turn = q * 40,
      r = Math.random() - 0.5,
      delay = q * (special ? 0.75 : 0.3),
      o = {
        delay,
        life: fly,
        colour: Math.random() < 0.5 ? c1 : c2,
        size: (special ? 0.42 : 0.3) * (0.6 + Math.random() * 0.8)
      };
    o.path =
      {
        Fire: k => at(k, r * spread * (1 + k * 2), Math.sin(k * 9 + i) * 0.15 + r * k),
        Water: k => at(k, Math.sin(turn) * spread * 0.5, Math.cos(turn) * spread * 0.5 + Math.sin(k * 3.14) * 0.7),
        Grass: k => at(k, Math.sin(k * 11 + turn) * spread * 1.6, Math.cos(k * 11 + turn) * spread),
        Psychic: k =>
          at(
            Math.floor(q * 5) * 0.06 + k * 0.85,
            Math.sin(turn * 3) * (0.2 + k * spread * 1.6),
            Math.cos(turn * 3) * (0.2 + k * spread * 1.6)
          ),
        Ghost: k =>
          at(k, Math.sin(k * 6.28 + (i % 3) * 2.1) * 1.5 * (1 - k), Math.abs(Math.sin(k * 7 + (i % 3))) * 0.7),
        Dark: k => at(k, (q - 0.5) * 3.4 * (0.4 + k), -0.4 + Math.abs(r) * 0.7),
        Dragon: k =>
          at(
            k,
            Math.sin(k * 16 + (i % 2) * 3.14) * (0.35 + spread),
            Math.cos(k * 16 + (i % 2) * 3.14) * (0.35 + spread)
          ),
        Steel: k => {
          const drop = (1 - k) * 6;
          return [b.x + r * 2.4 - d.x * 0.12 * (1 - k) * 3, b.y + drop, b.z + Math.sin(turn) * 1.2];
        },
        Electric: k => at(k, r * 0.8, Math.sin(turn + k * 30) * 0.4)
      }[type] || (k => at(k, r * spread, 0));
    dots.add(o);
  }
  return special ? 780 : 480;
}
async function strike(e) {
  const f = fighters[e.side],
    foe = e.target ?? opp(e.side),
    S = sizes[e.side],
    type = HUE[e.fx] ? e.fx : f.userData.type,
    fx = HUE[type];
  lastFx[e.side] = type;
  voice(f.userData.name);
  const dir = HOME[foe].clone().sub(HOME[e.side]).normalize();
  if (e.special) {
    shot = e.side ? 'foe' : 'mine';
    sound('charge');
    dim = 0.28;
    const p = HOME[e.side];
    for (let i = 0; i < 150; i++) {
      const a = Math.random() * 6.3,
        r = 2.5 + Math.random() * 2,
        h = Math.random() * 3;
      dots.add({
        delay: Math.random() * 0.8,
        life: 0.6,
        size: 0.24,
        colour: fx[i % 2],
        path: k => [
          p.x + Math.cos(a + k * 3) * r * (1 - k),
          h * (1 - k) + 1.1 * k,
          p.z + Math.sin(a + k * 3) * r * (1 - k)
        ]
      });
    }
    await over(1150, k => {
      tint(f, fx[0], k * 0.8);
      f.position.y = Math.sin(k * 1.57) * 0.5;
    });
    shot = 'wide';
  }
  sound('shot');
  const ms = launch(e.side, type, e.special, foe);
  const home = HOME[e.side],
    style = KINDS[f.userData.name].style,
    spin0 = f.rotation.y,
    arc = (k, far, up) => {
      f.position.copy(home).addScaledVector(dir, Math.sin(k * Math.PI) * far);
      f.position.y = Math.sin(k * Math.PI) * up;
    };
  const act = {
    // [milliseconds, movement]
    glide: [
      700,
      k => {
        arc(k, 2.6, 2.1);
        f.rotation.z = Math.sin(k * 6.28) * 0.5;
      }
    ],
    surf: [
      620,
      k => {
        arc(k, 2.6, 0.5);
        f.position.x += Math.sin(k * 12.6) * 0.35;
        f.rotation.y = spin0 + Math.sin(k * 6.28) * 0.5;
      }
    ],
    phase: [
      700,
      k => {
        arc(k, 3, 0.5);
        f.scale.setScalar(S * (1 - Math.sin(k * 3.14) * 0.3));
        f.rotation.y = spin0 + k * 6.283;
      }
    ],
    slam: [
      640,
      k => {
        arc(k, 1.5, 1.7);
        f.rotation.x = Math.sin(k * 6.28) * -0.5;
        if (k > 0.5 && !f.userData.thud) {
          f.userData.thud = true;
          shake = Math.max(shake, 0.3);
        }
      }
    ],
    dive: [
      700,
      k => {
        arc(k, 3, 2.8 * (1 - k * 0.5));
        f.rotation.x = (k - 0.3) * 0.9 * Math.sin(k * 3.14);
      }
    ],
    spin: [
      620,
      k => {
        arc(k, 3, 0.25);
        f.rotation.x = k * 12.566;
      }
    ]
  }[style] || [420, k => arc(k, 1.1, 0.35)];
  over(act[0], act[1]).then(() => {
    f.position.copy(home);
    f.rotation.set(0, spin0, 0);
    f.scale.setScalar(S);
    f.userData.thud = false;
  });
  await wait(ms);
  if (e.special) {
    over(400, k => tint(f, fx[0], 0.8 * (1 - k)));
  }
}
function flash(strength) {
  const el = document.getElementById('flash');
  el.style.transition = 'none';
  el.style.opacity = calm() ? 0 : strength;
  requestAnimationFrame(() => {
    el.style.transition = 'opacity .45s';
    el.style.opacity = 0;
  });
}

function number(side, text, cls = '') {
  const el = document.createElement('b');
  el.textContent = text;
  el.className = cls;
  document.getElementById('floats').append(el);
  floats.push({ el, side, t: 0 });
}

// What each lasting effect looks like while it lasts.
let marks = [null, null],
  ice = [null, null],
  ally = null;
const AURA = {
  burn: ['#ff7a1f', '#ffd84d'],
  shock: ['#ffe14d', '#ffffff'],
  sleep: ['#c4b5ff', '#ffffff'],
  freeze: ['#bdefff', '#ffffff'],
  crack: ['#b9a3ff', '#6b4fa8']
};
function auras(t) {
  marks.forEach((kind, i) => {
    const f = fighters[i],
      h = f?.userData.height || 2;
    if (ice[i]) ice[i].visible = kind === 'freeze' && !!f?.visible;
    if (!kind || !f?.visible) return;
    if (kind === 'freeze') {
      if (!ice[i]) {
        const l = [];
        for (let q = 0; q < 9; q++) {
          const a = q * 0.7;
          const g = piece(
            new THREE.OctahedronGeometry(1),
            q % 2 ? '#a5e4ff' : '#dff6ff',
            [Math.cos(a) * 1.15, 0.55 + (q % 3) * 0.3, Math.sin(a) * 1.15],
            [0.34, 0.95 + (q % 3) * 0.4, 0.34],
            [Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35]
          );
          g.index || g.setIndex([...Array(g.attributes.position.count).keys()]);
          l.push(g);
        }
        ice[i] = new THREE.Mesh(
          merge(l),
          new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.72, roughness: 0.1 })
        );
        ice[i].position.copy(HOME[i]);
        scene.add(ice[i]);
        ice[i].visible = true;
      }
    }
    const c = AURA[kind],
      a = Math.random() * 6.3,
      x = HOME[i].x + Math.cos(a) * 0.8,
      z = HOME[i].z + Math.sin(a) * 0.8;
    if (kind === 'burn' && Math.random() < 0.5)
      dots.add({
        x,
        y: Math.random() * h * 0.6,
        z,
        vy: 1.8,
        size: 0.28,
        life: 0.7,
        colour: c[Math.random() < 0.5 ? 0 : 1]
      });
    if (kind === 'shock' && Math.random() < 0.35)
      dots.add({
        x,
        y: Math.random() * h,
        z,
        vx: (Math.random() - 0.5) * 5,
        vy: (Math.random() - 0.5) * 5,
        size: 0.15,
        life: 0.22,
        colour: c[0]
      });
    if (kind === 'sleep' && Math.random() < 0.035) number(i, 'z', 'zzz');
    if (kind === 'crack' && Math.random() < 0.15)
      dots.add({ x, y: h * 0.7, z, vy: -0.8, size: 0.14, life: 0.8, colour: c[1] });
  });
}

// Filled in when the game starts: how many mastery stars one of the player's creatures has.
export const mastery = { stars: () => 0 };
const lastFx = [null, null];

export const arena = {
  status(side, kind, fresh) {
    marks[side] = kind || null;
    if (fresh && kind) {
      sound(kind === 'sleep' ? 'free' : kind === 'burn' ? 'shot' : 'brace');
      sparkle(HOME[side], AURA[kind][0], 40, 4);
      number(side, EFFECTS[kind].name + '!', 'good');
    }
  },
  trick(k) {
    trick = k ? { ...k } : null;
  },
  async trickTurn(k) {
    this.trick(k);
    if (k.kind === 'heat') {
      sound(k.n ? 'charge' : 'dodge');
      if (!k.n)
        for (let i = 0; i < 80; i++)
          dots.add({
            x: (Math.random() - 0.5) * 9,
            y: 0.1,
            z: (Math.random() - 0.5) * 9,
            vy: 3 + Math.random() * 4,
            size: 0.6,
            life: 1,
            grow: 1.5,
            colour: '#ffffff'
          });
      else shake = 0.12 * k.n;
    } else sound(k.kind === 'tide' ? 'shot' : 'brace');
    return wait(350);
  },
  // Two friends leap at a giant at the same moment.
  async both() {
    sound('charge');
    this.ring(0, '#ffe066');
    this.ring(2, '#8fe3ff');
    await wait(700);
    await Promise.all([strike({ side: 0, special: true }), strike({ side: 2, special: true })]);
  },
  chain(n) {
    sound('good');
    number(0, 'x' + n, 'good');
  },
  async tick(e) {
    sound('hit');
    number(e.side, '-' + e.amount);
    const f = fighters[e.side];
    await over(320, k => {
      tint(f, '#ff7a1f', 0.9 * (1 - k));
    });
    tint(f, '#000000', 0);
  },
  // Two creatures charge up side by side, leap together and hit as one.
  async duo(e) {
    const f = fighters[0],
      a = HOME[0],
      b = a.clone().add(new THREE.Vector3(2.5, 0, 1.1)),
      foe = HOME[1],
      c1 = HUE[f.userData.type];
    ally = creature(e.partner, 0.98, true);
    ally.position.copy(b);
    face(ally, foe);
    scene.add(ally);
    const c2 = HUE[ally.userData.type];
    shot = 'duo';
    voice(e.partner);
    sparkle(b, '#ffffff', 30);
    await over(380, k => {
      ally.scale.setScalar(0.98 * Math.max(0.02, ease(k)));
    });
    voice(f.userData.name);
    sound('charge');
    dim = 0.25;
    for (let i = 0; i < 260; i++) {
      const p = i % 2 ? a : b,
        q = (i / 260) * 25,
        r = 1.9;
      dots.add({
        delay: Math.random() * 0.9,
        life: 0.9,
        size: 0.26,
        colour: (i % 2 ? c1 : c2)[i % 4 > 1 ? 1 : 0],
        path: k => [
          p.x + Math.cos(q + k * 6) * r * (1 - k * 0.5),
          k * 3.4,
          p.z + Math.sin(q + k * 6) * r * (1 - k * 0.5)
        ]
      });
    }
    await over(1350, k => {
      tint(f, c1[0], k * 0.8);
      tint(ally, c2[0], k * 0.8);
      f.position.y = ally.position.y = Math.sin(k * 1.57) * 0.7;
    });
    shot = 'wide';
    sound('big');
    flash(0.5);
    launch(0, f.userData.type, true);
    launch(0, ally.userData.type, true);
    await over(760, k => {
      const s = Math.sin(k * 3.14) * 0.75;
      f.position.lerpVectors(a, foe, s);
      ally.position.lerpVectors(b, foe, s);
      f.position.y = ally.position.y = Math.sin(k * 3.14) * 2.2;
      f.position.x -= Math.sin(k * 6.28) * 0.8;
      ally.position.x += Math.sin(k * 6.28) * 0.8;
      tint(f, c1[0], 0.8 * (1 - k));
      tint(ally, c2[0], 0.8 * (1 - k));
    });
    f.position.copy(a);
    tint(f, '#000000', 0);
    const gone = ally;
    ally = null;
    over(420, k => {
      gone.position.copy(b);
      gone.scale.setScalar(0.98 * (1 - k) + 0.001);
    }).then(() => {
      gone.removeFromParent();
      gone.userData.mats.forEach(m => m.dispose());
      gone.traverse(o => o.geometry?.dispose());
    });
  },
  // sides: names of the two fighters. rival: draw a trainer opposite.
  async open(place, names, rival, resumed, prize, { ally: friend, giant } = {}) {
    sizes[1] = giant ? 1.75 : 0.98;
    clearFighter(2);
    light ||= lighting(scene);
    dots ||= particles(scene, 1400);
    if (current) scene.remove(current);
    current = sets[place] ||= makeSet(place);
    scene.add(current);
    if (boss) scene.remove(boss);
    boss = BOSS[prize] ? (bosses[prize] ||= makeBoss(prize)) : null;
    if (boss) scene.add(boss);
    trick = null;
    light.set(MOODS[place]);
    light.update(1);
    light.follow(0, 0, 0);
    dots.clear();
    dim = 1;
    shot = 'wide';
    drift = 0;
    marks = [null, null];
    ice.forEach(m => {
      if (m) m.visible = false;
    });
    trainers.forEach(t => t?.removeFromParent());
    trainers = [
      person({ coat: '#1fb6a6', hair: '#2b2f55', hat: '#ffc53d', bag: '#5f3dc4' }, true),
      rival ? person(typeof rival === 'object' ? rival : { coat: '#8e44ad', hair: '#e8e8f5' }, true) : null
    ];
    trainers.forEach((t, i) => {
      if (t) {
        t.position
          .copy(HOME[i])
          .multiplyScalar(i ? 2.1 : 1.55)
          .add(new THREE.Vector3(i ? 0 : -2.3, 0, i ? 0 : -1.6));
        face(t, HOME[1 - i]);
        scene.add(t);
      }
    });
    eye.set(resumed ? -6 : -13, resumed ? 5 : 11, resumed ? 12 : 16);
    clearFighter(0);
    clearFighter(1);
    show(scene, frame);
    await enterRing(1, names[1], resumed);
    if (!resumed) await wait(250);
    await enterRing(0, names[0], resumed);
    if (friend) await enterRing(2, friend, resumed);
  },
  strike,
  async hit(e) {
    const f = fighters[e.side],
      p = HOME[e.side],
      away = HOME[e.side]
        .clone()
        .sub(HOME[e.from ?? opp(e.side)])
        .normalize(),
      fx = HUE[lastFx[e.from ?? opp(e.side)] || fighters[e.from ?? opp(e.side)]?.userData.type] || HUE.Ghost;
    sound(e.special ? 'big' : 'hit');
    flash(e.special ? 0.85 : e.effect > 1 ? 0.35 : 0.12);
    dim = 1;
    shake = e.special ? 0.9 : e.effect > 1 ? 0.45 : 0.22;
    sparkle(p, fx[0], e.special ? 110 : 30, e.special ? 9 : 5);
    sparkle(p, fx[1], e.special ? 60 : 14, 4);
    number(e.side, '-' + e.amount, e.effect > 1 || e.special ? 'strong' : '');
    await over(440, k => {
      f.position.copy(p).addScaledVector(away, Math.sin(k * 3.14) * (e.special ? 1.3 : 0.55));
      f.rotation.z = Math.sin(k * 19) * 0.12 * (1 - k);
      tint(f, '#ffffff', k < 0.5 && Math.floor(k * 14) % 2 ? 0.9 : 0);
    });
    f.rotation.z = 0;
    f.position.copy(p);
    tint(f, '#000000', 0);
  },
  async dodge(side) {
    const f = fighters[side],
      p = HOME[side];
    sound('dodge');
    number(side, 'Dodged!', 'good');
    for (let i = 0; i < 16; i++)
      dots.add({
        x: p.x,
        y: 0.2,
        z: p.z,
        vx: (Math.random() - 0.5) * 5,
        vz: (Math.random() - 0.5) * 5,
        vy: 1,
        size: 0.35,
        life: 0.4,
        colour: '#ffffff'
      });
    await over(520, k => {
      const s = Math.sin(k * Math.PI);
      f.position.set(p.x + s * 2.1 * (side ? 1 : -1), s * 1.5, p.z + s * 0.8);
      f.rotation.z = Math.sin(k * 6.28) * 0.35;
    });
    f.position.copy(p);
    f.rotation.z = 0;
  },
  guard(side) {
    sound('brace');
    const c = chest(side);
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * 6.28;
      dots.add({
        life: 0.7,
        size: 0.2,
        colour: '#8fe3ff',
        path: k => [c.x + Math.cos(a) * 1.7, c.y + Math.sin(a) * 1.7, c.z + k * 0.2]
      });
    }
  },
  heal(side) {
    sound('heal');
    const p = HOME[side];
    for (let i = 0; i < 50; i++) {
      const a = Math.random() * 6.3;
      dots.add({
        delay: Math.random() * 0.5,
        x: p.x + Math.cos(a) * 1.2,
        y: 0.1,
        z: p.z + Math.sin(a) * 1.2,
        vy: 2.6,
        size: 0.2,
        life: 0.9,
        colour: i % 2 ? '#8cffb0' : '#ffffff'
      });
    }
    return wait(700);
  },
  level(side) {
    sound('level');
    this.ring(side, '#ffe066');
    return wait(350);
  },
  ring(side, colour) {
    const p = HOME[side];
    for (let i = 0; i < 90; i++) {
      const a = (i / 90) * 18.8;
      dots.add({
        delay: i * 0.006,
        life: 0.9,
        size: 0.22,
        colour,
        path: k => [p.x + Math.cos(a + k * 4) * 1.4, (i / 90) * 2.6 + k * 0.7, p.z + Math.sin(a + k * 4) * 1.4]
      });
    }
  },
  async faint(side) {
    const f = fighters[side];
    marks[side] = null;
    if (!f) return;
    sound('faint');
    voice(f.userData.name, true);
    await over(650, k => {
      f.rotation.x = -k * 0.5;
      f.position.y = -k * 1.2;
      f.scale.setScalar(sizes[side] * (1 - k * 0.85));
    });
    sparkle(HOME[side], '#ffffff', 14, 2);
    f.visible = false;
  },
  send(side, name, kind) {
    marks[side] = kind || null;
    return enterRing(side, name);
  },
  async recall(side) {
    const f = fighters[side];
    if (f?.visible) {
      sound('dodge');
      await over(300, k => {
        f.scale.setScalar(0.98 * (1 - k * 0.97));
        tint(f, '#9be0ff', k * 1.5);
      });
    }
  },
  // A glowing orb: it opens, pulls the creature in, wobbles, then clicks shut or bursts.
  async capture(ok) {
    const f = fighters[1],
      p = HOME[1],
      from = HOME[0].clone().setY(1.8);
    orb ||= (() => {
      const g = new THREE.Group(),
        core = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.34, 2),
          new THREE.MeshStandardMaterial({
            color: '#7ff0e0',
            emissive: '#19b5a5',
            emissiveIntensity: 0.8,
            roughness: 0.15,
            flatShading: true
          })
        ),
        band = new THREE.Mesh(
          new THREE.TorusGeometry(0.4, 0.055, 10, 30),
          new THREE.MeshStandardMaterial({ color: '#ffcf4d', roughness: 0.3 })
        );
      band.rotation.x = 1.2;
      core.castShadow = true;
      g.add(core, band);
      return g;
    })();
    scene.add(orb);
    orb.visible = true;
    sound('throw');
    shot = 'foe';
    await over(650, k => {
      orb.position.lerpVectors(from, new THREE.Vector3(p.x, 2, p.z + 0.8), k);
      orb.position.y += Math.sin(k * 3.14) * 2.4;
      orb.rotation.y = k * 14;
    });
    sparkle(p, '#7ff0e0', 40);
    tint(f, '#7ff0e0', 1.6);
    await over(420, k => {
      f.scale.setScalar(0.98 * (1 - k) + 0.001);
      f.position.lerpVectors(p, orb.position, k);
    });
    f.visible = false;
    await over(420, k => {
      orb.position.y = 2 - 1.62 * k * k;
    });
    for (let i = 0; i < (ok ? 3 : 1 + Math.floor(Math.random() * 2)); i++) {
      await wait(360);
      sound('wobble');
      await over(380, k => {
        orb.rotation.z = Math.sin(k * 6.28) * 0.5;
      });
    }
    await wait(350);
    if (ok) {
      sound('caught');
      sparkle(orb.position.clone().setY(0), '#ffe066', 70, 5);
      this.ring(1, '#7ff0e0');
      await wait(900);
    } else {
      sound('free');
      sparkle(p, '#7ff0e0', 40);
      orb.visible = false;
      f.visible = true;
      f.position.copy(p);
      await over(300, k => {
        f.scale.setScalar(0.98 * ease(k));
        tint(f, '#7ff0e0', 1.4 * (1 - k));
      });
      tint(f, '#000000', 0);
    }
    shot = 'wide';
  },
  async evolve(from, to) {
    shot = 'mine';
    const p = HOME[0];
    clearFighter(1);
    trainers.forEach(t => {
      if (t) t.visible = false;
    });
    await enterRing(0, from, true);
    sound('charge');
    this.ring(0, '#ffffff');
    await over(2200, k => {
      tint(fighters[0], '#ffffff', k * 1.6);
      fighters[0].scale.setScalar(0.98 + Math.sin(k * k * 40) * 0.12 * k);
      if (Math.random() < 0.5) sparkle(p, '#fff3a0', 2, 3);
    });
    flash(1);
    await enterRing(0, to);
    sound('emblem');
    this.ring(0, '#ffe066');
    sparkle(p, '#ffe066', 90, 6);
    await wait(900);
  },
  cheer() {
    for (let i = 0; i < 170; i++)
      dots.add({
        x: (Math.random() - 0.5) * 16,
        y: 7 + Math.random() * 5,
        z: (Math.random() - 0.5) * 12,
        vy: -1.5,
        vx: Math.random() - 0.5,
        gravity: 0.4,
        size: 0.22,
        life: 3.5,
        delay: Math.random() * 1.5,
        colour: ['#ff6b81', '#ffd43b', '#69db7c', '#4dabf7', '#da77f2'][i % 5]
      });
  },
  shot(s) {
    shot = s;
  }
};

const zig = new THREE.LineSegments(
  new THREE.BufferGeometry(),
  new THREE.LineBasicMaterial({ color: '#fff9c4', toneMapped: false })
);
zig.frustumCulled = false;
function lightning(dt) {
  if (!zig.parent) scene.add(zig);
  const p = [];
  for (const b of bolts) {
    b.delay -= dt;
    if (b.delay > 0) continue;
    if (!b.hit) {
      b.hit = true;
      sparkle(b.to.clone().setY(b.to.y - 0.9), '#ffe14d', 12, 5);
    }
    b.life -= dt;
    for (let c = 0; c < 5; c++) {
      let last = b.from;
      for (let i = 1; i <= 9; i++) {
        const q = b.from.clone().lerp(b.to, i / 9),
          j = i < 9 ? 0.55 : 0;
        q.x += (Math.random() - 0.5) * j;
        q.y += (Math.random() - 0.5) * j;
        q.z += (Math.random() - 0.5) * j;
        p.push(last.x, last.y, last.z, q.x, q.y, q.z);
        last = q;
      }
    }
  }
  bolts = bolts.filter(b => b.life > 0);
  zig.geometry.dispose();
  zig.geometry = new THREE.BufferGeometry();
  zig.geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  zig.visible = p.length > 0;
}
const stuck_ = i => marks[i] === 'freeze';
function frame(dt, t) {
  for (const w of [...tweens]) {
    w.t += dt * 1000;
    const k = Math.min(1, w.t / w.ms);
    w.f(k);
    if (k === 1) {
      tweens.delete(w);
      w.done();
    }
  }
  for (const f of [...fighters, ...trainers, ally])
    if (f) pose(f, (f === fighters[0] && stuck_(0)) || (f === fighters[1] && stuck_(1)) ? 0 : t);
  auras(t);
  drawTrick(dt, t);
  dots.update(dt);
  lightning(dt);
  drift += dt;
  shake *= Math.pow(0.02, dt);
  shade += (dim - shade) * Math.min(1, dt * 6);
  light.update(1, shade);
  if (!moon) {
    moon = new THREE.PointLight('#cfd8ff', 0, 34, 1.1);
    moon.position.set(-3, 8, 7);
    scene.add(moon);
  }
  moon.intensity = clock.night * 95 * shade;
  const tall = innerHeight > innerWidth,
    sway = calm() ? 0 : Math.sin(drift * 0.3) * 0.55;
  const view = {
      wide: [tall ? [-5 + sway, 6.2, 15.5] : [-4.6 + sway, 3.5, 9.4], tall ? [0.1, -0.9, 0] : [0.5, 0.15, 0]],
      mine: [
        [-0.2, 1.7, 7.6],
        [-2.6, 1.3, 3]
      ],
      duo: [
        [-3.6, 2.5, 9.6],
        [-1.3, 1.5, 3]
      ],
      foe: [
        [0.2, 2.2, 3.2],
        [2.5, 1.2, -1.5]
      ]
    }[shot],
    k = Math.min(1, dt * (shot === 'wide' ? 2.6 : 4.5));
  eye.lerp(new THREE.Vector3(...view[0]), k);
  look.lerp(new THREE.Vector3(...view[1]), k);
  const j = calm() ? 0 : shake;
  camera.position.set(eye.x + (Math.random() - 0.5) * j, eye.y + (Math.random() - 0.5) * j, eye.z);
  camera.lookAt(look);
  camera.updateMatrixWorld();
  floats = floats.filter(f => {
    f.t += dt;
    if (f.t > 1.2) {
      f.el.remove();
      return false;
    }
    const p = toScreen(HOME[f.side].x, 2.3 * Math.max(1, sizes[f.side]) + f.t * 1.1, HOME[f.side].z);
    f.el.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-100%) scale(${Math.min(1, f.t * 9)})`;
    f.el.style.opacity = Math.min(1, (1.2 - f.t) * 3);
    return true;
  });
}

// Small portraits for the menus, drawn once per creature with the main renderer.
const shots = {};
export const forget = name => {
  delete shots[name];
};
export function portrait(name) {
  if (shots[name]) return shots[name];
  const { renderer } = portrait;
  if (!renderer) return '';
  const S = 220,
    s = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50),
    f = creature(name, 1, mastery.stars(name) >= 3 && 'gold', mastery.stars(name)),
    target = new THREE.WebGLRenderTarget(S, S, { samples: 4, colorSpace: THREE.SRGBColorSpace });
  s.add(f, new THREE.HemisphereLight('#ffffff', '#b9a98c', 2.2));
  const d = new THREE.DirectionalLight('#fff3dc', 2.6);
  d.position.set(3, 5, 6);
  s.add(d);
  pose(f, 0.5);
  f.rotation.y = 0.45;
  const b = new THREE.Box3().setFromObject(f),
    c = b.getCenter(new THREE.Vector3()),
    z = b.getSize(new THREE.Vector3()),
    far = Math.max(z.x * 0.9, z.y) * 2.15;
  cam.position.set(c.x, c.y + far * 0.12, c.z + far);
  cam.lookAt(c);
  const px = new Uint8Array(S * S * 4);
  renderer.setRenderTarget(target);
  renderer.setClearColor(0, 0);
  renderer.clear();
  renderer.render(s, cam);
  renderer.readRenderTargetPixels(target, 0, 0, S, S, px);
  renderer.setRenderTarget(null);
  target.dispose();
  f.traverse(o => o.geometry?.dispose());
  const c2 = document.createElement('canvas');
  c2.width = c2.height = S;
  const g = c2.getContext('2d'),
    im = g.createImageData(S, S);
  for (let y = 0; y < S; y++) im.data.set(px.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), y * S * 4);
  g.putImageData(im, 0, 0);
  return (shots[name] = c2.toDataURL());
}
