// The 3D battle view inside the pop-up.
const arena = (() => {
  const wrap = document.createElement('div'), canvas = document.createElement('canvas'), layer = document.createElement('div');
  wrap.className = 'scene'; layer.className = 'fx'; wrap.append(canvas, layer);
  canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', '3D battle between two creatures');
  let r, stage, meshes = {}, types = ['Water','Dark'], trainers = [], effects = [], shake = 0, running = false;
  const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HOME = [[-2.3, 0, .9], [2.3, 0, -.9]];
  const mesh = (key, build) => meshes[key] || (meshes[key] = r.mesh(build()));

  function init() {
    if (r !== undefined) return r;
    r = GFX.renderer(canvas);
    if (!r) return r;
    const l = [];
    GFX.cyl(l, '#6fcf63', [0,-.35,0], [6.4,.6,4.2]); GFX.cyl(l, '#d9c08a', [0,-.75,0], [6.7,.3,4.45]);
    GFX.cyl(l, '#ffffff', [0,-.04,0], [2.1,.02,1.4]); GFX.cyl(l, '#7ed971', [0,-.03,0], [1.95,.02,1.28]);
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, x = Math.cos(a) * 5.6, z = Math.sin(a) * 3.6; if (i % 2) GFX.cone(l, '#3c9e4c', [x,.22,z], [.22,.5,.22]); else GFX.ball(l, i % 4 ? '#ff8fb8' : '#ffe36e', [x,.08,z], .1); }
    for (const [x, z, s] of [[-7,-6,1.3],[-3,-7.5,1],[4,-7,1.5],[8,-4,1],[-9,-2,1]]) { GFX.cyl(l, '#8a5a35', [x,.3 * s,z], [.25,1.4 * s,.25]); GFX.ball(l, '#46ab58', [x,1.5 * s,z], s); GFX.ball(l, '#59c06a', [x + .5,1.9 * s,z + .2], .65 * s); }
    stage = r.mesh(l);
    return r;
  }

  function frame(ms) {
    if (!wrap.isConnected) { running = false; return; }
    const t = ms / 1000, now = performance.now(), sway = calm() ? 0 : Math.sin(t * .35) * .8;
    const jolt = shake > .01 && !calm() ? (Math.random() - .5) * shake : 0; shake *= .88;
    r.begin([sway + jolt, 3.6 + jolt, 9.2], [0, .9, 0], .72);
    r.draw(stage);
    types.forEach((type, i) => {
      const [x, , z] = HOME[i], hit = effects.find(e => e.kind === 'burst' && e.from !== i && now > e.start && now < e.start + 250);
      const lunge = effects.find(e => e.kind === 'shot' && e.from === i && now > e.start && now < e.start + 300);
      const push = lunge ? Math.sin((now - lunge.start) / 300 * Math.PI) * .6 : 0;
      r.draw(mesh(type, () => GFX.creature(type)), GFX.model(x + (i ? -push : push) + (hit ? Math.sin(now / 20) * .12 : 0), calm() ? 0 : Math.abs(Math.sin(t * 2.4 + i * 1.7)) * .14, z, i ? -1.0 : 1.0, 1.15), { outline:.035 });
      if (trainers[i]) r.draw(mesh('trainer' + i, () => GFX.person([], i ? { coat:'#8e44ad', hair:'#e8e8f5' } : { coat:'#1fb6a6', hat:'#ffd83d' })), GFX.model(i ? 3.7 : -3.7, 0, i ? -1.3 : 1.3, i ? -1.2 : 1.2), { outline:.03 });
    });
    effects = effects.filter(e => now < e.start + e.life);
    let html = '';
    for (const e of effects) {
      const k = (now - e.start) / e.life;
      if (k < 0) continue;
      const a = HOME[e.from], b = HOME[1 - e.from], gem = mesh('fx' + e.colour, () => GFX.ball([], e.colour, [0,0,0], 1));
      if (e.kind === 'shot') for (let j = 0; j < 8; j++) {
        const u = Math.max(0, Math.min(1, k * 1.25 - j * .035));
        r.draw(gem, GFX.model(a[0] + (b[0] - a[0]) * u, 1 + Math.sin(u * Math.PI) * e.arc, a[2] + (b[2] - a[2]) * u, 0, (e.big ? .3 : .2) * (1 - j / 10)), { flat:true });
      }
      else if (e.kind === 'burst') for (const d of e.bits) r.draw(gem, GFX.model(b[0] + d[0] * k * 3.5, 1 + d[1] * k * 3.5 - k * k * 2, b[2] + d[2] * k * 3.5, 0, .16 * (1 - k)), { flat:true });
      else { const p = r.screen(b[0], 2.2 + k * 1.2, b[2]); html += `<b style="left:${p.x}px;top:${p.y}px;opacity:${1 - k * k}">${e.text}</b>`; }
    }
    layer.innerHTML = html;
    requestAnimationFrame(frame);
  }

  function attack(from, type, damage, delay, big) {
    const start = performance.now() + delay, colour = TYPES[type][1];
    for (let i = 0; i < (big ? 6 : 1); i++) effects.push({ kind:'shot', from, colour, big, arc:big ? i * .5 - .3 : .9, start:start + i * 70, life:620 });
    const bits = Array.from({ length:big ? 45 : 20 }, () => [Math.random() - .5, Math.random() - .25, Math.random() - .5]);
    effects.push({ kind:'burst', from, colour, bits, start:start + 500, life:650 });
    effects.push({ kind:'text', from, colour, text:'-' + damage, start:start + 500, life:1100 });
    setTimeout(() => { shake = big ? .6 : .25; }, delay + 500);
  }

  return {
    // showTrainers: [player's, rival's]. Named rivals are not drawn.
    show(holder, mine, theirs, showTrainers) {
      if (!holder) return;
      types = [mine, theirs]; trainers = showTrainers;
      if (!init()) { holder.textContent = '3D is not available in this browser. The battle still works.'; return; }
      holder.append(wrap);
      if (!running) { running = true; requestAnimationFrame(frame); }
    },
    turn({ attacker, foeType, dealt, taken, special }) {
      if (taken > 0) attack(1, foeType, taken, 0, false);
      if (dealt > 0) attack(0, attacker, dealt, taken > 0 ? 500 : 0, special);
    }
  };
})();
