// A small 3D-style arena drawn on a canvas: no libraries. The fighters are original elemental spirits.
const arena = (() => {
  const canvas = document.createElement('canvas'), g = canvas.getContext && canvas.getContext('2d');
  if (!g) return { show() {}, turn() {} };
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Animated battle arena with two elemental spirits');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HOME = [{ x:-3, y:1.3, z:0 }, { x:3, y:1.3, z:1.5 }];
  let types = ['Water','Dark'], effects = [], shake = 0, w = 0, h = 0, yaw = 0, running = false;
  const colour = t => (TYPES[t] || ['', '#888'])[1];

  // Turn a point in the arena into a point on screen.
  function project(p) {
    const x = p.x * Math.cos(yaw) - p.z * Math.sin(yaw), z = p.x * Math.sin(yaw) + p.z * Math.cos(yaw) + 10;
    const f = Math.min(w, h * 1.7) * 1.1 / z;
    return { x:w / 2 + x * f, y:h * 0.38 + (3.2 - p.y) * f, s:f };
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
  // A floating core with shards orbiting it, in the type's colour.
  function spirit(i, t) {
    const at = { ...HOME[i], y:HOME[i].y + (calm ? 0 : Math.sin(t * 2 + i * 3) * 0.18) };
    const floor = project({ x:at.x, y:0, z:at.z }), c = colour(types[i]), p = project(at);
    g.fillStyle = '#0008'; g.beginPath(); g.ellipse(floor.x, floor.y, floor.s * 0.8, floor.s * 0.22, 0, 0, 7); g.fill();
    glow(p.x, p.y, p.s * 1.1, c);
    for (let k = 0; k < 7; k++) {
      const a = k * 0.9 + (calm ? 0 : t * (i ? -1.3 : 1.3));
      const q = project({ x:at.x + Math.cos(a) * 1.1, y:at.y + Math.sin(a * 2) * 0.35, z:at.z + Math.sin(a) * 1.1 });
      const r = q.s * 0.14;
      g.fillStyle = c; g.strokeStyle = '#fff'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(q.x, q.y - r * 1.8); g.lineTo(q.x + r, q.y); g.lineTo(q.x, q.y + r * 1.8); g.lineTo(q.x - r, q.y); g.closePath(); g.fill(); g.stroke();
    }
  }
  function frame(ms) {
    if (!canvas.isConnected) { running = false; return; }
    const t = ms / 1000, now = performance.now();
    if (w !== canvas.clientWidth || h !== canvas.clientHeight) { w = canvas.width = canvas.clientWidth; h = canvas.height = canvas.clientHeight; }
    yaw = calm ? 0 : Math.sin(t * 0.3) * 0.25;
    g.clearRect(0, 0, w, h);
    g.save();
    if (shake > 0.5 && !calm) { g.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); shake *= 0.9; }
    for (let i = -6; i <= 6; i += 1.5) {
      line({ x:i, y:0, z:-4 }, { x:i, y:0, z:6 }, '#38d5ff40');
      line({ x:-6, y:0, z:i * 0.83 + 1 }, { x:6, y:0, z:i * 0.83 + 1 }, '#38d5ff40');
    }
    spirit(1, t); spirit(0, t);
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
