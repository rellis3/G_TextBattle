// The open world: walk around, meet people, enter buildings and find wild creatures.
const world = (() => {
  // Buildings have a door on their south side. Each has one person inside.
  const PLACES = [
    { id:'hall', name:'Champion Hall', x:0, z:-17, w:9, d:6, wall:'#fff3d6', roof:'#e2a11b', who:{ name:'Curator Bram', role:'records', coat:'#b5651d', hair:'#dddddd', say:'Welcome, Champion. Your victories are recorded here.' } },
    { id:'school', name:'Alola Pokémon School', x:-18, z:-5, w:8, d:5, wall:'#d9f3ff', roof:'#2f8fd8', who:{ name:'Professor Quill', role:'team', coat:'#f4f4fa', hair:'#5b3a29', say:'Let’s look at your team. Choose wisely!' } },
    { id:'lab', name:'Pallet Town Lab', x:18, z:-4, w:8, d:5, wall:'#f1f1fb', roof:'#7a63d9', who:{ name:'Researcher Ivy', role:'collection', coat:'#e8fff6', hair:'#1f6f54', say:'Every creature you catch is listed in your collection.' } },
    { id:'museum', name:'Alola Museum', x:-15, z:14, w:7, d:5, wall:'#ffe6dc', roof:'#c8553d', who:{ name:'Guide Noor', role:'story', coat:'#c8553d', hair:'#24202b', say:'Celebi hatched right here. Shall we go over your adventure?' } },
    { id:'stadium', name:'Indigo Stadium', x:16, z:15, w:10, d:6, wall:'#e6e9ff', roof:'#d8405f', who:{ name:'Referee Mo', role:'league', coat:'#24304f', hair:'#111111', hat:'#d8405f', say:'Rematches and the story battle are waiting.' } }
  ];
  const PEOPLE = [
    { id:'friend1', role:'friend', x:-6, z:-3, coat:'#ff7a45', hair:'#4a2a1a' },
    { id:'friend2', role:'friend', x:8, z:6, coat:'#4d7cfe', hair:'#f0c24b' },
    { id:'friend3', role:'friend', x:-9, z:8, coat:'#38b26d', hair:'#2a2a3a' },
    { id:'rival', role:'rival', x:5, z:-7, coat:'#8e44ad', hair:'#e8e8f5' },
    { id:'t1', name:'Trainer Marlo', role:'trainer', x:-4, z:13, coat:'#d8405f', hair:'#3a2418', hat:'#24304f' },
    { id:'t2', name:'Trainer Tess', role:'trainer', x:13, z:-12, coat:'#f2b705', hair:'#7a1f4f' },
    { id:'nurse', name:'Nurse Pippa', role:'nurse', x:-4, z:-11, coat:'#ff9ec4', hair:'#8a3b52', hat:'#ffffff' }
  ];
  const GRASS = [{ x:-25, z:5, r:6 }, { x:26, z:6, r:6 }, { x:0, z:25, r:7 }, { x:-14, z:-22, r:5 }, { x:19, z:-21, r:5 }];
  const PONDS = [{ x:9, z:18, r:3.5 }, { x:-22, z:-17, r:3 }];
  const LIMIT = 33;

  const root = document.createElement('div');
  root.className = 'world';
  root.innerHTML = `<canvas aria-label="3D open world"></canvas><div class="labels"></div>
    <div class="chip" id="where">Walk with WASD, arrow keys or the joystick</div>
    <div class="stick" aria-label="Joystick"><i></i></div><button class="act" hidden></button>`;
  const canvas = root.querySelector('canvas'), labels = root.querySelector('.labels'), where = root.querySelector('#where'), button = root.querySelector('.act'), stick = root.querySelector('.stick');
  let r, ground, rooms = {}, meshes = {}, inside = null, target = null, running = false, last = 0, trees = [], wild = [];
  let hooks = { friends:() => [], rival:() => 'AI Rival', paused:() => false, talk() {}, encounter() {}, save() {} };
  const me = { x:0, z:2, face:Math.PI, moving:false };
  let outsidePos = { x:0, z:2 }, cooldown = 0;
  const keys = new Set(), pad = { x:0, z:0 };
  let seed = 7; const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const mesh = (key, build) => meshes[key] || (meshes[key] = r.mesh(build()));
  const clear = (x, z, pad_) => !PLACES.some(p => Math.abs(x - p.x) < p.w / 2 + pad_ && Math.abs(z - p.z) < p.d / 2 + pad_) && !PONDS.some(p => Math.hypot(x - p.x, z - p.z) < p.r + pad_);

  function buildGround() {
    const l = [], { box, cone, cyl, ball } = GFX;
    box(l, '#7fd36a', [0,-.5,0], [90,1,90]);
    for (let i = 0; i < 260; i++) { const x = rand() * 76 - 38, z = rand() * 76 - 38; cyl(l, rand() > .5 ? '#76c962' : '#8adb73', [x,.005 + rand() * .004,z], [.6 + rand() * 1.4,.01,.6 + rand() * 1.4]); }
    // paths from the plaza to each door
    cyl(l, '#e8d29c', [0,.02,0], [5,.02,5]); cyl(l, '#f4e4b8', [0,.035,0], [3.6,.02,3.6]);
    for (const p of PLACES) { const dz = p.z + p.d / 2 + 1, len = Math.hypot(p.x, dz); box(l, '#e8d29c', [p.x / 2,.025,dz / 2], [2,.02,len], [0, Math.atan2(p.x, dz), 0]); cyl(l, '#e8d29c', [p.x,.026,dz], [1.6,.02,1.6]); }
    for (const p of PONDS) { cyl(l, '#f0dca0', [p.x,.03,p.z], [p.r + .5,.04,p.r + .5]); cyl(l, '#4bb8f0', [p.x,.06,p.z], [p.r,.04,p.r]); cyl(l, '#7fd4ff', [p.x - .6,.09,p.z - .5], [p.r * .4,.01,p.r * .25]); }
    for (const p of PLACES) {
      const f = p.z + p.d / 2;
      box(l, '#b9a48a', [p.x,.15,p.z], [p.w + .4,.3,p.d + .4]); box(l, p.wall, [p.x,1.8,p.z], [p.w,3.2,p.d]);
      for (const side of [-1,1]) box(l, p.roof, [p.x,4.15,p.z + side * p.d * .25], [p.w + .8,.3,p.d * .68], [side * .55,0,0]);
      box(l, p.wall, [p.x,3.7,p.z], [p.w - .1,.9,p.d * .45]); box(l, '#ffffff', [p.x,5.05,p.z], [p.w + .9,.18,.3]);
      box(l, '#ffffff', [p.x,1.2,f + .03], [1.9,2.2,.1]); box(l, '#7a4a2b', [p.x,1.1,f + .09], [1.5,1.95,.1]); ball(l, '#ffd83d', [p.x + .45,1.1,f + .17], .09);
      for (const s of [-1,1]) for (const k of p.w > 8 ? [.22,.38] : [.32]) { const x = p.x + s * p.w * k; box(l, '#ffffff', [x,2,f + .03], [1.15,1.15,.08]); box(l, '#8fdcff', [x,2,f + .08], [.95,.95,.06]); box(l, '#ffffff', [x,2,f + .12], [.07,.95,.02]); }
    }
    // trees: a ring around the edge and clumps inside
    const spots = [];
    for (let i = 0; i < 100; i++) { const a = i / 100 * Math.PI * 2, d = 36 + rand() * 4; spots.push([Math.cos(a) * d, Math.sin(a) * d]); }
    for (let i = 0; i < 90 && spots.length < 140; i++) { const x = rand() * 62 - 31, z = rand() * 62 - 31; if (Math.hypot(x, z) > 11 && clear(x, z, 3) && !GRASS.some(g => Math.hypot(x - g.x, z - g.z) < g.r + 1) && !PEOPLE.some(p => Math.hypot(x - p.x, z - p.z) < 3) && !PLACES.some(p => Math.abs(x - p.x / 2) < 3 && Math.abs(z - (p.z + p.d / 2) / 2) < 3)) spots.push([x, z]); }
    for (const [x, z] of spots) {
      const s = .8 + rand() * .6, pine = rand() > .6;
      cyl(l, '#8a5a35', [x,.7 * s,z], [.22 * s,1.4 * s,.22 * s]);
      if (pine) for (let k = 0; k < 3; k++) cone(l, ['#2f8f4e','#37a058','#42b064'][k], [x,(1.6 + k * .7) * s,z], [(1.3 - k * .3) * s,1.3 * s,(1.3 - k * .3) * s]);
      else { ball(l, '#46ab58', [x,2 * s,z], 1.05 * s); ball(l, '#5cc46c', [x + .5 * s,2.55 * s,z + .2], .7 * s); ball(l, '#3f9d51', [x - .55 * s,2.3 * s,z - .1], .65 * s); }
      trees.push({ x, z, r:.5 * s });
    }
    for (const g of GRASS) for (let i = 0; i < g.r * g.r * 4; i++) { const a = rand() * 7, d = Math.sqrt(rand()) * g.r; cone(l, rand() > .5 ? '#2e9d46' : '#45b955', [g.x + Math.cos(a) * d,.3,g.z + Math.sin(a) * d], [.13,.55 + rand() * .3,.13]); }
    for (let i = 0; i < 220; i++) { const x = rand() * 60 - 30, z = rand() * 60 - 30; if (clear(x, z, 1)) { cyl(l, '#2e9d46', [x,.12,z], [.03,.24,.03]); ball(l, ['#ff8fb8','#ffe36e','#ffffff','#b79bff'][i % 4], [x,.28,z], [.14,.09,.14]); } }
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, d = 55 + rand() * 8, h = 12 + rand() * 12; cone(l, '#7d9ac4', [Math.cos(a) * d,h / 2 - 1,Math.sin(a) * d], [11,h,11]); cone(l, '#ffffff', [Math.cos(a) * d,h - 2.2,Math.sin(a) * d], [3,3.1,3]); }
    return l;
  }

  function buildRoom(p) {
    const l = [], { box, cyl, ball } = GFX;
    for (let x = -5; x <= 5; x++) for (let z = -4; z <= 4; z++) box(l, (x + z) % 2 ? '#e9c79a' : '#dfb985', [x,-.1,z], [1,.2,1]);
    box(l, p.wall, [0,1.8,-4.6], [11.4,3.8,.3]);
    for (const s of [-1,1]) box(l, p.wall, [s * 5.6,.7,0], [.3,1.6,9.2]);
    box(l, p.roof, [0,3.4,-4.4], [11,.4,.1]); cyl(l, p.roof, [0,.02,.3], [2.6,.03,2.6]);
    for (const s of [-1,1]) { box(l, '#8a5a35', [s * 3.8,1.2,-4.1], [2,2.4,.6]); for (let i = 0; i < 9; i++) box(l, ['#ff6b6b','#4dabf7','#ffd43b'][i % 3], [s * 3.8 - .75 + (i % 3) * .75,.6 + Math.floor(i / 3) * .7,-3.75], [.45,.45,.12]); cyl(l, '#c8553d', [s * 4.6,.35,3.2], [.4,.7,.4]); ball(l, '#46ab58', [s * 4.6,1.2,3.2], .65); }
    box(l, '#8a5a35', [0,.55,-1.9], [3.2,1.1,.8]); box(l, '#f4e4b8', [0,1.15,-1.9], [3.4,.12,1]);
    box(l, '#3a2a20', [0,.04,4.3], [2,.06,.7]);
    return l;
  }

  function spawn(g) { const a = Math.random() * 7, d = Math.random() * g.r * .8; return { x:g.x + Math.cos(a) * d, z:g.z + Math.sin(a) * d, home:g, face:Math.random() * 7, species:hooks.species(), wait:Math.random() * 3 }; }

  const nameOf = p => p.role === 'friend' ? hooks.friends()[Number(p.id.slice(-1)) - 1] : p.role === 'rival' ? hooks.rival() : p.name;

  function move(dt) {
    let dx = pad.x, dz = pad.z;
    if (keys.has('arrowleft') || keys.has('a')) dx -= 1;
    if (keys.has('arrowright') || keys.has('d')) dx += 1;
    if (keys.has('arrowup') || keys.has('w')) dz -= 1;
    if (keys.has('arrowdown') || keys.has('s')) dz += 1;
    const len = Math.hypot(dx, dz);
    me.moving = len > .1;
    if (!me.moving) return;
    const speed = 7 * dt * Math.min(1, len) / len;
    me.face = Math.atan2(dx, dz);
    const free = (x, z) => inside ? Math.abs(x) < 5 && z > -4 && z < 4.6 && !(Math.abs(x) < 2 && Math.abs(z + 1.9) < .9)
      : Math.abs(x) < LIMIT && Math.abs(z) < LIMIT && clear(x, z, .45) && !trees.some(t => Math.hypot(x - t.x, z - t.z) < t.r);
    if (free(me.x + dx * speed, me.z)) me.x += dx * speed;
    if (free(me.x, me.z + dz * speed)) me.z += dz * speed;
  }

  function findTarget() {
    if (inside) {
      if (Math.hypot(me.x, me.z + 1.2) < 2.2) return { label:'💬 Talk to ' + inside.who.name, run:() => hooks.talk(inside.who, inside.who.name) };
      if (me.z > 3.4 && Math.abs(me.x) < 1.6) return { label:'🚪 Go outside', run:leave };
      return null;
    }
    const door = PLACES.find(p => Math.hypot(me.x - p.x, me.z - (p.z + p.d / 2 + .7)) < 1.9);
    if (door) return { label:'🚪 Enter ' + door.name, run:() => enter(door) };
    const person = PEOPLE.find(p => Math.hypot(me.x - p.x, me.z - p.z) < 2.4);
    return person ? { label:'💬 Talk to ' + nameOf(person), run:() => hooks.talk(person, nameOf(person)) } : null;
  }
  function enter(p) { inside = p; outsidePos = { x:p.x, z:p.z + p.d / 2 + 1.2 }; me.x = 0; me.z = 3; me.face = Math.PI; }
  function leave() { inside = null; me.x = outsidePos.x; me.z = outsidePos.z; me.face = 0; }

  function label(x, y, z, text, cls = '') { const p = r.screen(x, y, z); if (p.seen && p.x > -40 && p.x < canvas.clientWidth + 40 && p.y > 0) return `<span class="${cls}" style="left:${p.x}px;top:${p.y}px">${esc(text)}</span>`; return ''; }

  function frame(ms) {
    if (!root.isConnected) { running = false; return; }
    const dt = Math.min(.05, (ms - last) / 1000 || 0), t = ms / 1000; last = ms;
    const paused = hooks.paused();
    if (!paused) { move(dt); cooldown = Math.max(0, cooldown - dt); }
    const zoom = canvas.clientWidth < 600 ? .85 : 1;
    if (inside) r.begin([me.x * .25, 8.5, 11], [me.x * .25, .6, -.6], .75);
    else r.begin([me.x, 9.5 * zoom, me.z + 13 * zoom], [me.x, 1.2, me.z - 2], .8);
    let tags = '';
    const person_ = (p, x, z, face, bob = 0) => { r.draw(mesh(p.coat + p.hair + (p.hat || ''), () => GFX.person([], p)), GFX.model(x, bob, z, face), { outline:.03 }); };
    if (inside) {
      r.draw(rooms[inside.id] || (rooms[inside.id] = r.mesh(buildRoom(inside))));
      person_(inside.who, 0, -3, 0);
      tags += label(0, 2.9, -3, inside.who.name) + label(0, .3, 4.3, 'Exit', 'sign');
    } else {
      r.draw(ground);
      for (const p of PLACES) if (Math.hypot(me.x - p.x, me.z - p.z) < 26) tags += label(p.x, 5.8, p.z + p.d / 2, p.name, 'sign');
      for (const p of PEOPLE) {
        person_(p, p.x, p.z, Math.atan2(me.x - p.x, me.z - p.z), Math.abs(Math.sin(t * 2 + p.x)) * .04);
        if (Math.hypot(me.x - p.x, me.z - p.z) < 16) tags += label(p.x, 2.9, p.z, nameOf(p));
      }
      for (let i = 0; i < wild.length; i++) {
        const w = wild[i];
        if (!paused) {
          w.wait -= dt;
          if (w.wait < 0) { w.wait = 1.5 + Math.random() * 3; w.face = Math.hypot(w.x - w.home.x, w.z - w.home.z) > w.home.r * .7 ? Math.atan2(w.home.x - w.x, w.home.z - w.z) : Math.random() * 7; }
          if (w.wait > 1) { w.x += Math.sin(w.face) * dt * .9; w.z += Math.cos(w.face) * dt * .9; }
          if (!cooldown && Math.hypot(me.x - w.x, me.z - w.z) < 1.5) { cooldown = 4; wild[i] = spawn(w.home); keys.clear(); hooks.encounter(w.species); }
        }
        const type = POKEMON[w.species].type;
        r.draw(mesh('c' + type, () => GFX.creature(type)), GFX.model(w.x, Math.abs(Math.sin(t * 4 + i)) * .2, w.z, w.face, .9), { outline:.035 });
        if (Math.hypot(me.x - w.x, me.z - w.z) < 12) tags += label(w.x, 2.4, w.z, 'Wild ' + w.species, 'wild');
      }
    }
    person_({ coat:'#1fb6a6', hair:'#2b2f55', hat:'#ffd83d' }, me.x, me.z, me.face, me.moving ? Math.abs(Math.sin(t * 11)) * .14 : 0);
    labels.innerHTML = tags;
    target = paused ? null : findTarget();
    button.hidden = !target; if (target) button.textContent = target.label + '  (E)';
    const place = inside ? inside.name : GRASS.some(g => Math.hypot(me.x - g.x, me.z - g.z) < g.r) ? 'Tall grass: walk into a creature to battle it' : (matchMedia('(pointer:coarse)').matches ? 'Walk with the joystick' : 'Walk with WASD, arrow keys or the joystick');
    if (where.textContent !== place) where.textContent = place;
    requestAnimationFrame(frame);
  }

  button.addEventListener('click', () => target && target.run());
  window.addEventListener('keydown', e => {
    if (!root.isConnected || hooks.paused() || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if (k === 'e' && target) return target.run();
    if (['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)) { keys.add(k); e.preventDefault(); }
  });
  window.addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());
  const drag = e => {
    const b = stick.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 2 - 1, y = (e.clientY - b.top) / b.height * 2 - 1, n = Math.max(1, Math.hypot(x, y));
    pad.x = x / n; pad.z = y / n; stick.firstChild.style.transform = `translate(${pad.x * 30}px,${pad.z * 30}px)`;
  };
  const stop = () => { pad.x = pad.z = 0; stick.firstChild.style.transform = ''; };
  stick.addEventListener('pointerdown', e => { stick.setPointerCapture(e.pointerId); drag(e); });
  stick.addEventListener('pointermove', e => stick.hasPointerCapture(e.pointerId) && drag(e));
  stick.addEventListener('pointerup', stop); stick.addEventListener('pointercancel', stop); stick.addEventListener('lostpointercapture', stop);

  return {
    show(holder, h) {
      hooks = h; holder.append(root);
      if (r === undefined) {
        r = GFX.renderer(canvas);
        if (r) { ground = r.mesh(buildGround()); wild = GRASS.flatMap(g => [spawn(g), spawn(g)]); }
      }
      if (!r) { where.textContent = '3D is not available in this browser. Use the menu to play battles.'; return; }
      if (!running) { running = true; requestAnimationFrame(frame); }
    },
    // for testing and returning players
    go(x, z) { inside = null; me.x = x; me.z = z; }
  };
})();
