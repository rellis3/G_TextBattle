// A small 3D-style arena drawn on a canvas: no libraries. The trainers and creatures are original designs.
const arena = (() => {
  const canvas = document.createElement('canvas'), g = canvas.getContext && canvas.getContext('2d');
  if (!g) return { show() {}, turn() {} };
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Animated battle arena with two trainers and their creatures');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HOME = [{ x:-1.9, y:0.95, z:0 }, { x:1.9, y:0.95, z:1.5 }];
  let types = ['Water','Dark'], effects = [], shake = 0, w = 0, h = 0, yaw = 0, running = false;
  const colour = t => (TYPES[t] || ['', '#888'])[1];

  // Turn a point in the arena into a point on screen.
  function project(p) {
    const x = p.x * Math.cos(yaw) - p.z * Math.sin(yaw), z = p.x * Math.sin(yaw) + p.z * Math.cos(yaw) + 10;
    const f = Math.min(w, h * 1.7) * 1.1 / z;
    return { x:w / 2 + x * f, y:h * 0.28 + (3.2 - p.y) * f, s:f };
  }
  function line(a, b, style, width = 1) {
    const p = project(a), q = project(b);
    g.strokeStyle = style; g.lineWidth = width; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke();
  }
  function glow(x, y, r, c, alpha = 1) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, '#fff'); gr.addColorStop(0.35, c); gr.addColorStop(1, 'transparent');
    g.globalAlpha = alpha; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = 1;
  }
  // Flat shapes drawn in "units", so characters shrink and grow with distance.
  function shape(fill, points) {
    g.fillStyle = fill; g.beginPath(); points.forEach(([x, y], n) => n ? g.lineTo(x, y) : g.moveTo(x, y));
    g.closePath(); g.fill(); g.stroke();
  }
  function oval(fill, x, y, rx, ry) { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); g.stroke(); }
  function place(at, draw, facing) {
    const floor = project({ x:at.x, y:0, z:at.z }), p = project(at);
    g.fillStyle = '#0008'; g.beginPath(); g.ellipse(floor.x, floor.y, floor.s * 0.7, floor.s * 0.18, 0, 0, 7); g.fill();
    g.save(); g.translate(p.x, p.y); g.scale(p.s * facing, p.s); g.lineWidth = 0.05; g.strokeStyle = '#10142b'; g.lineJoin = 'round';
    draw(); g.restore();
  }

  // Original trainers. Their feet are at y = 0.
  const TRAINERS = [ { coat:'#1fb6a6', hair:'#2b2f55', extra:'#ffd83d' }, { coat:'#8e44ad', hair:'#e8e8f5', extra:'#ff7a45' } ];
  function trainer(i) {
    const look = TRAINERS[i];
    place({ x:i ? 3.7 : -3.6, y:0, z:i ? 2.4 : -0.6 }, () => {
      shape('#27304f', [[-0.3,-0.75],[-0.05,-0.75],[-0.12,0],[-0.4,0]]);
      shape('#27304f', [[0.05,-0.75],[0.3,-0.75],[0.4,0],[0.12,0]]);
      shape(look.coat, [[-0.35,-1.55],[0.35,-1.55],[0.45,-0.7],[-0.45,-0.7]]);
      shape(look.coat, [[0.3,-1.5],[0.85,-1.75],[0.92,-1.58],[0.36,-1.2]]); // pointing arm
      oval('#c98d68', 0.93, -1.69, 0.11, 0.11);
      shape(look.extra, [[-0.3,-1.58],[0.3,-1.58],[0,-1.3]]); // scarf
      oval('#c98d68', 0, -1.95, 0.34, 0.36);
      shape(look.hair, i ? [[-0.4,-1.9],[-0.38,-2.35],[0.1,-2.45],[0.42,-2.15],[0.05,-2.18],[-0.22,-2.02],[-0.55,-1.5]]
                         : [[-0.38,-1.85],[-0.4,-2.25],[0,-2.42],[0.4,-2.25],[0.38,-2.05],[0.1,-2.18],[-0.2,-2.1]]);
      if (!i) { g.strokeStyle = look.extra; g.lineWidth = 0.08; g.beginPath(); g.arc(0, -2.02, 0.42, Math.PI, 0); g.stroke(); g.strokeStyle = '#10142b'; g.lineWidth = 0.05; oval(look.extra, -0.38, -1.94, 0.1, 0.16); }
      oval('#10142b', 0.08, -1.95, 0.04, 0.06); oval('#10142b', 0.24, -1.95, 0.04, 0.06);
    }, i ? -1 : 1);
  }

  // An original creature for each type: a round body with its own head feature.
  function creature(i, t) {
    const type = types[i], c = colour(type);
    const at = { ...HOME[i], y:HOME[i].y + (calm ? 0 : Math.abs(Math.sin(t * 2.5 + i * 2)) * 0.2) };
    const aura = project(at);
    glow(aura.x, aura.y, aura.s * 1.3, c, 0.4);
    place(at, () => {
      if (type === 'Dragon') { shape(c, [[-0.5,-0.2],[-1.35,-0.8],[-1.1,0.15]]); shape(c, [[0.5,-0.2],[1.35,-0.8],[1.1,0.15]]); }
      oval(c, -0.38, 0.72, 0.26, 0.17); oval(c, 0.38, 0.72, 0.26, 0.17);
      if (type === 'Water') shape('#8fe3ff', [[-0.3,-0.65],[0.05,-1.35],[0.3,-0.65]]);
      else if (type === 'Fire') shape('#ffc233', [[-0.4,-0.6],[-0.35,-1.15],[-0.1,-0.9],[0.05,-1.4],[0.2,-0.9],[0.4,-1.1],[0.4,-0.6]]);
      else if (type === 'Electric') shape('#fff27a', [[0,-0.65],[-0.25,-1.05],[0.05,-1.05],[-0.1,-1.5],[0.35,-0.95],[0.08,-0.95],[0.2,-0.65]]);
      else if (type === 'Grass') { oval('#8ce36b', -0.25, -0.98, 0.3, 0.14); oval('#8ce36b', 0.25, -1.08, 0.3, 0.14); }
      else if (type === 'Psychic') oval('#ffb3d1', 0, -1.15, 0.2, 0.2);
      else if (type === 'Steel') { shape('#cfd8e3', [[-0.08,-0.7],[-0.08,-1.15],[0.08,-1.15],[0.08,-0.7]]); oval('#cfd8e3', 0, -1.25, 0.16, 0.16); }
      else if (type === 'Dragon') { shape('#fff', [[-0.5,-0.55],[-0.45,-1.05],[-0.2,-0.7]]); shape('#fff', [[0.2,-0.7],[0.45,-1.05],[0.5,-0.55]]); }
      else if (type === 'Ghost') shape(c, [[-0.55,-0.45],[-0.15,-1.3],[0.1,-0.8],[0.55,-1.05],[0.55,-0.45]]);
      else shape('#b9c2ff', [[-0.35,-0.75],[0,-1.3],[0.4,-1.2],[0.1,-1.05],[0.05,-0.75]]);
      oval(c, 0, 0, 0.75, 0.75);
      oval('#ffffff55', 0.08, 0.28, 0.45, 0.35);
      for (const x of [-0.08, 0.42]) { oval('#fff', x, -0.15, 0.17, 0.22); oval('#10142b', x + 0.05, -0.12, 0.09, 0.13); oval('#fff', x + 0.08, -0.18, 0.03, 0.03); }
      g.beginPath(); g.arc(0.2, 0.15, 0.17, 0.3, 2.8); g.stroke();
    }, i ? -1 : 1);
  }
  function frame(ms) {
    if (!canvas.isConnected) { running = false; return; }
    const t = ms / 1000, now = performance.now();
    if (w !== canvas.clientWidth || h !== canvas.clientHeight) { w = canvas.width = canvas.clientWidth; h = canvas.height = canvas.clientHeight; }
    yaw = calm ? 0 : Math.sin(t * 0.3) * 0.15;
    g.clearRect(0, 0, w, h);
    g.save();
    if (shake > 0.5 && !calm) { g.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); shake *= 0.9; }
    for (let i = -6; i <= 6; i += 1.5) {
      line({ x:i, y:0, z:-4 }, { x:i, y:0, z:6 }, '#38d5ff40');
      line({ x:-6, y:0, z:i * 0.83 + 1 }, { x:6, y:0, z:i * 0.83 + 1 }, '#38d5ff40');
    }
    trainer(1); creature(1, t); trainer(0); creature(0, t);
    effects = effects.filter(e => now < e.start + e.life);
    for (const e of effects) {
      const k = (now - e.start) / e.life;
      if (k < 0) continue;
      const from = HOME[e.from], to = HOME[1 - e.from];
      if (e.kind === 'shot') {
        for (let j = 0; j < 10; j++) {
          const u = Math.max(0, Math.min(1, k * 1.3 - j * 0.03));
          const p = project({ x:from.x + (to.x - from.x) * u, y:1.3 + Math.sin(u * Math.PI) * e.arc, z:from.z + (to.z - from.z) * u + Math.sin(u * 12 + e.arc) * 0.25 });
          glow(p.x, p.y, p.s * (e.big ? 0.55 : 0.3) * (1 - j / 12), e.c);
        }
      } else if (e.kind === 'burst') {
        for (const d of e.bits) {
          const p = project({ x:to.x + d[0] * k * 3, y:1.3 + d[1] * k * 3 - k * k * 2, z:to.z + d[2] * k * 3 });
          glow(p.x, p.y, p.s * 0.18, e.c, 1 - k);
        }
      } else {
        const p = project({ x:to.x, y:2.4 + k * 1.5, z:to.z });
        g.globalAlpha = 1 - k * k; g.font = `900 ${Math.round(p.s * 0.55)}px system-ui`; g.textAlign = 'center';
        g.lineWidth = 4; g.strokeStyle = '#000'; g.strokeText(e.text, p.x, p.y); g.fillStyle = '#ffd83d'; g.fillText(e.text, p.x, p.y); g.globalAlpha = 1;
      }
    }
    g.restore();
    requestAnimationFrame(frame);
  }
  function attack(from, type, damage, delay, big) {
    const start = performance.now() + delay, c = colour(type);
    for (let i = 0; i < (big ? 6 : 1); i++) effects.push({ kind:'shot', from, c, big, arc:big ? i * 0.5 - 0.6 : 0.8, start:start + i * 70, life:650 });
    const bits = Array.from({ length:big ? 60 : 25 }, () => [Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5]);
    effects.push({ kind:'burst', from, c, bits, start:start + 500, life:700 });
    effects.push({ kind:'text', from, text:'-' + damage, start:start + 500, life:1100 });
    setTimeout(() => { shake = big ? 22 : 9; }, delay + 500);
  }
  return {
    show(holder, mine, theirs) {
      types = [mine, theirs];
      if (!holder) return;
      holder.append(canvas);
      if (!running) { running = true; requestAnimationFrame(frame); }
    },
    turn({ attacker, foeType, dealt, taken, special }) {
      if (taken > 0) attack(1, foeType, taken, 0, false);
      if (dealt > 0) attack(0, attacker, dealt, taken > 0 ? 500 : 0, special);
    }
  };
})();
