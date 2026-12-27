// The creature maker: a workshop with a live 3D preview.
import * as THREE from 'three';
import { creature, pose, piece, merge, cyl } from './sculpt.js';
import { show, camera, lighting, MOODS } from './stage.js';
import { matte } from './scenery.js';

const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]),
  box = document.getElementById('maker'),
  pick = l => l[Math.floor(Math.random() * l.length)];
const scene = new THREE.Scene();
let light,
  model,
  m,
  ctx,
  step = 0,
  ideas = {},
  waiting = '';
const stage = new THREE.Mesh(
  merge([
    piece(cyl, '#4c6ef5', [0, -0.1, 0], [2.1, 0.2, 2.1]),
    piece(cyl, '#ffd43b', [0, 0.02, 0], [1.85, 0.06, 1.85]),
    piece(cyl, '#e7edff', [0, 0.05, 0], [1.7, 0.06, 1.7])
  ]),
  matte
);
stage.receiveShadow = true;
scene.add(stage);
const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 40), new THREE.MeshStandardMaterial({ color: '#8fd2ee' }));
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.2;
floor.receiveShadow = true;
scene.add(floor);

function rebuild() {
  if (model) {
    model.removeFromParent();
    model.userData.mats.forEach(x => x.dispose());
    model.traverse(o => o.geometry?.dispose());
  }
  KINDS['?maker'] = { type: m.type, stage: 2, look: m.look };
  model = creature('?maker', 1, true);
  delete KINDS['?maker'];
  model.position.y = 0.08;
  scene.add(model);
}
function frame(dt, t) {
  light.update(1);
  light.follow(0, 0, 0);
  if (model) {
    model.rotation.y = 0.5 + Math.sin(t * 0.5) * 0.9;
    pose(model, t);
  }
  const wide = innerWidth > 700,
    far = wide ? 8.2 : 9.5,
    aim = wide ? 1.55 : 0;
  camera.position.set(aim, 2.7, far);
  camera.lookAt(aim, wide ? 1.05 : -0.6, 0);
  camera.updateMatrixWorld();
}
const buttons = (k, p) =>
  `<fieldset><legend>${p.label}</legend>${Object.entries(p.options)
    .map(([v, l]) => `<button data-part="${k}:${v}" class="${m.look[k] === v ? 'on' : ''}">${l}</button>`)
    .join('')}</fieldset>`;
const slotNames = Object.keys(SLOTS);
function draw() {
  const y = box.firstElementChild?.scrollTop || 0,
    name = cleanName(m.name),
    taken = ctx.taken(name);
  const looks = () => `<fieldset><legend>Type</legend>${Object.keys(TYPE_COLOURS)
    .map(t => `<button data-type="${t}" class="${m.type === t ? 'on' : ''}">${t}</button>`)
    .join('')}</fieldset>
    ${m.type === 'Normal' ? '<p class="muted">A Normal creature starts out plain. Later, its adventures decide which types it can turn into, and you choose!</p>' : ''}
    <div class="swatch">${[
      ['c1', 'Main'],
      ['c2', 'Tummy'],
      ['c3', 'Details']
    ]
      .map(([k, l]) => `<label>${l}<input type="color" data-colour="${k}" value="${m.look[k]}"></label>`)
      .join('')}</div>${Object.entries(PARTS)
      .map(([k, p]) => buttons(k, p))
      .join('')}
    <div class="row"><button data-mix>Surprise me</button><button class="gold" data-step="1">Next: attacks</button></div>`;
  const moves =
    () => `<p class="muted">Every creature has four attacks. Choose from others of the same type, or tell the AI your idea and it will invent some just for this creature.</p>${slotNames
      .map((s, i) => {
        const v = m.moves[i],
          mineOnly = v && !borrowable(m.type, s).some(b => b.name === v.name);
        return `<div class="move" style="--c:${TYPES[m.type][1]}"><b>${SLOTS[s].label} · ${SLOTS[s].dmg} damage</b><small>${SLOTS[s].text}</small>
      <select data-borrow="${i}" aria-label="${SLOTS[s].label} attack"><option value="">Choose an attack…</option>${mineOnly ? `<option value="own" selected>${esc(v.name)} (made for this creature)</option>` : ''}${borrowable(
        m.type,
        s
      )
        .map(
          b =>
            `<option value="${esc(b.name)}" ${v?.name === b.name ? 'selected' : ''}>${esc(b.name)} (from ${esc(b.from)})</option>`
        )
        .join('')}</select>${v?.text ? `<small>${esc(v.text)}</small>` : ''}
      <div class="row"><input data-idea="${i}" maxlength="120" placeholder="Your idea: it shoots glitter from its tail" value="${esc(ideas[i]?.said || '')}" aria-label="Attack idea"><button class="slim" data-invent-move="${i}" ${waiting ? 'disabled' : ''}>${waiting === s ? 'Thinking…' : 'Invent it'}</button></div>
      ${ideas[i]?.moves ? `<div class="ideas">${ideas[i].note ? `<small>${esc(ideas[i].note)}</small>` : ''}${ideas[i].moves.map((q, k) => `<button data-take="${i}:${k}">${esc(q.name)}<small>${esc(q.text)}</small></button>`).join('')}</div>` : ''}</div>`;
      })
      .join('')}
    <div class="row"><button data-step="0">Back</button><button class="gold" data-step="2" ${m.moves.every(Boolean) ? '' : 'disabled'}>Next: name</button></div>`;
  const naming =
    () => `<label>What is it called?<input data-name maxlength="14" value="${esc(m.name)}" placeholder="Its very own name"></label>${name && taken ? '<p class="muted">That name is already taken. Try another!</p>' : ''}<label>What is special about it?<input data-about maxlength="120" value="${esc(m.about)}" placeholder="It only eats blue things"></label>
    ${
      ctx.first
        ? ''
        : `<fieldset><legend>Where does it live?</legend>${Object.entries(ZONES)
            .map(([k, z]) => `<button data-zone="${k}" class="${m.zone === k ? 'on' : ''}">${z.name}</button>`)
            .join('')}</fieldset><p class="muted">When you finish, go there and meet it!</p>`
    }<div class="row"><button data-step="1">Back</button><button class="gold" data-finish ${name.length > 1 && !taken ? '' : 'disabled'}>It’s alive!</button></div>`;
  box.innerHTML = `<div class="desk"><div class="row"><h2>${['How does it look?', 'How does it fight?', 'Who is it?'][step]}</h2><button class="slim" data-cancel>Close</button></div>${[looks, moves, naming][step]()}</div>`;
  box.firstElementChild.scrollTop = y;
}
const go = n => {
  step = n;
  draw();
  box.firstElementChild.scrollTop = 0;
};
function mix() {
  for (const [k, p] of Object.entries(PARTS)) m.look[k] = pick(Object.keys(p.options));
  m.type = pick(Object.keys(TYPE_COLOURS));
  const h = Math.random(),
    c = new THREE.Color();
  m.look.c1 = '#' + c.setHSL(h, 0.62, 0.56).getHexString();
  m.look.c2 = '#' + c.setHSL((h + 0.08) % 1, 0.7, 0.88).getHexString();
  m.look.c3 = '#' + c.setHSL((h + 0.45) % 1, 0.75, 0.55).getHexString();
  m.moves = [null, null, null, null];
  ideas = {};
}

box.addEventListener('click', async e => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  e.stopPropagation();
  ctx.sound('tap');
  const d = b.dataset;
  if (d.part) {
    const [k, v] = d.part.split(':');
    m.look[k] = v;
    rebuild();
    draw();
  } else if (d.type) {
    const old = TYPE_COLOURS[m.type];
    m.type = d.type;
    ['c1', 'c2', 'c3'].forEach((c, i) => {
      if (m.look[c] === old[i]) m.look[c] = TYPE_COLOURS[d.type][i];
    });
    m.moves = [null, null, null, null];
    ideas = {};
    rebuild();
    draw();
  } else if ('mix' in d) {
    mix();
    rebuild();
    draw();
  } else if (d.step) go(Number(d.step));
  else if (d.zone) {
    m.zone = d.zone;
    draw();
  } else if ('cancel' in d) ctx.done(null);
  else if ('finish' in d) {
    m.name = cleanName(m.name);
    ctx.done(m);
  } else if (d.take) {
    const [i, k] = d.take.split(':').map(Number);
    m.moves[i] = ideas[i].moves[k];
    ctx.sound('caught');
    draw();
  } else if (d.inventMove) {
    const i = Number(d.inventMove),
      me = m,
      said = ideas[i]?.said || '';
    waiting = slotNames[i];
    draw();
    const r = await ctx.askMoves({ ...m, name: cleanName(m.name) || 'my new creature' }, slotNames[i], said);
    waiting = '';
    if (m !== me) return;
    ideas[i] = { said, moves: r.moves, note: r.ai ? '' : 'The AI is resting, so here are some homemade ideas.' };
    ctx.sound('level');
    draw();
  }
});
box.addEventListener('input', e => {
  const d = e.target.dataset;
  if (d.colour) {
    m.look[d.colour] = e.target.value;
    rebuild();
  }
  if (d.idea) ideas[d.idea] = { ...ideas[d.idea], said: e.target.value };
  if ('about' in d) m.about = e.target.value;
  if ('name' in d) {
    m.name = e.target.value;
    const n = cleanName(m.name);
    box.querySelector('[data-finish]').disabled = n.length < 2 || ctx.taken(n);
  }
});
box.addEventListener('change', e => {
  e.stopPropagation();
  const d = e.target.dataset;
  if (d.borrow) {
    const i = Number(d.borrow),
      v = borrowable(m.type, slotNames[i]).find(b => b.name === e.target.value);
    if (v) m.moves[i] = { name: v.name, fx: v.fx, text: '' };
    else if (!e.target.value) m.moves[i] = null;
    draw();
  }
  if ('name' in d) draw();
});

export function openMaker(context) {
  ctx = context;
  step = 0;
  ideas = {};
  waiting = '';
  m = {
    name: '',
    type: 'Psychic',
    about: '',
    zone: 'meadow',
    look: {
      body: 'round',
      legs: 'four',
      ears: 'cat',
      eyes: 'round',
      wings: 'none',
      tail: 'fluffy',
      marks: 'spots',
      extra: 'none'
    },
    moves: [null, null, null, null]
  };
  TYPE_COLOURS.Psychic.forEach((c, i) => {
    m.look['c' + (i + 1)] = c;
  });
  if (!light) {
    light = lighting(scene);
    light.set(MOODS.meadow);
  }
  box.hidden = false;
  rebuild();
  draw();
  show(scene, frame);
}
export function closeMaker() {
  box.hidden = true;
  box.innerHTML = '';
}
