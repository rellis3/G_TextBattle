// A small WebGL toon renderer and the original low-poly models. No libraries.
const GFX = (() => {
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

  // ---------- shapes: every mesh is a list of [position, normal, colour] ----------
  function shape(rings, seg) {
    const tris = [];
    for (let r = 0; r < rings.length - 1; r++) for (let s = 0; s < seg; s++) {
      const at = (ri, si) => { const a = si / seg * Math.PI * 2, k = rings[ri]; return [[Math.cos(a) * k[0], k[1], Math.sin(a) * k[0]], [Math.cos(a) * k[2], k[3], Math.sin(a) * k[2]]]; };
      const a = at(r, s), b = at(r + 1, s), c = at(r + 1, s + 1), d = at(r, s + 1);
      tris.push(a, b, c, a, c, d);
    }
    return tris;
  }
  const SPHERE = shape(Array.from({ length:11 }, (_, i) => { const a = -Math.PI / 2 + i / 10 * Math.PI, c = Math.cos(a), s = Math.sin(a); return [c, s, c, s]; }), 14);
  const CONE = shape([[0,-.5,0,-1],[1,-.5,0,-1],[1,-.5,.9,.45],[0,.5,.9,.45]], 10);
  const CYL = shape([[0,-.5,0,-1],[1,-.5,0,-1],[1,-.5,1,0],[1,.5,1,0],[1,.5,0,1],[0,.5,0,1]], 12);
  const BOX = (() => {
    const out = [];
    for (let ax = 0; ax < 3; ax++) for (const d of [-1, 1]) {
      const n = [0,0,0]; n[ax] = d;
      const q = [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u, v]) => { const p = [0,0,0]; p[ax] = d * .5; p[(ax + 1) % 3] = u * .5; p[(ax + 2) % 3] = v * .5; return [p, n]; });
      out.push(q[0], q[1], q[2], q[0], q[2], q[3]);
    }
    return out;
  })();

  // Add a shape to a list, scaled, tilted (x then z, then turned about y) and moved.
  function add(list, base, colour, pos, size, rot = [0,0,0]) {
    const c = rgb(colour), [rx, ry, rz] = rot;
    const turn = p => {
      let [x, y, z] = p;
      [y, z] = [y * Math.cos(rx) - z * Math.sin(rx), y * Math.sin(rx) + z * Math.cos(rx)];
      [x, y] = [x * Math.cos(rz) - y * Math.sin(rz), x * Math.sin(rz) + y * Math.cos(rz)];
      [x, z] = [x * Math.cos(ry) + z * Math.sin(ry), -x * Math.sin(ry) + z * Math.cos(ry)];
      return [x, y, z];
    };
    for (const [p, n] of base) {
      const v = turn([p[0] * size[0], p[1] * size[1], p[2] * size[2]]);
      const m = turn([n[0] / size[0], n[1] / size[1], n[2] / size[2]]), len = Math.hypot(...m) || 1;
      list.push(v[0] + pos[0], v[1] + pos[1], v[2] + pos[2], m[0] / len, m[1] / len, m[2] / len, c[0], c[1], c[2]);
    }
    return list;
  }
  const ball = (l, c, p, s, r) => add(l, SPHERE, c, p, typeof s === 'number' ? [s,s,s] : s, r);
  const box = (l, c, p, s, r) => add(l, BOX, c, p, s, r);
  const cone = (l, c, p, s, r) => add(l, CONE, c, p, s, r);
  const cyl = (l, c, p, s, r) => add(l, CYL, c, p, s, r);

  // ---------- original creatures, one body design per type, all facing +z ----------
  function eyes(l, y, z, gap, size = .13) {
    for (const x of [-gap, gap]) {
      ball(l, '#ffffff', [x, y, z], [size, size * 1.25, size * .6]);
      ball(l, '#1b1f3a', [x, y - .01, z + size * .48], [size * .62, size * .85, size * .35]);
      ball(l, '#ffffff', [x + size * .2, y + size * .35, z + size * .8], size * .2);
    }
  }
  const legs = (l, c, x, z, h = .35) => { for (const a of [-x, x]) for (const b of [-z, z]) { cyl(l, c, [a, h / 2, b], [.13, h, .13]); ball(l, c, [a, .07, b + .05], [.17, .1, .2]); } };

  const BUILD = {
    Water(l) { // round otter-like swimmer with a tall fin
      ball(l, '#2f9be8', [0,.55,0], [.55,.5,.65]); ball(l, '#d9f4ff', [0,.45,.3], [.38,.34,.4]); ball(l, '#3fabf2', [0,1.15,.2], [.46,.42,.42]);
      cone(l, '#8ff0ff', [0,1.72,.08], [.07,.55,.34], [-.35,0,0]); eyes(l, 1.2, .56, .17); ball(l, '#14324f', [0,1.03,.62], [.06,.04,.04]);
      for (const x of [-.36,.36]) { ball(l, '#2274b8', [x,.14,.35], [.2,.12,.3]); ball(l, '#2274b8', [x,.14,-.25], [.2,.12,.26]); }
      ball(l, '#2f9be8', [0,.42,-.72], [.18,.16,.4], [.4,0,0]); ball(l, '#8ff0ff', [0,.62,-1.05], [.34,.08,.22]);
    },
    Fire(l) { // little ram with a flame mane
      ball(l, '#f26a2e', [0,.65,-.05], [.5,.42,.62]); legs(l, '#7a2e18', .27, .32); ball(l, '#ff8a45', [0,1.12,.45], [.36,.34,.34]);
      for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; cone(l, i % 2 ? '#ffc53d' : '#ff8a1f', [Math.cos(a) * .4, 1.12 + Math.sin(a) * .4, .28], [.14,.42,.1], [0,0,a - Math.PI / 2]); }
      for (const x of [-.3,.3]) ball(l, '#5a2414', [x,1.38,.42], [.12,.16,.2], [.5,0,0]);
      eyes(l, 1.16, .76, .13, .1); ball(l, '#ffd9b0', [0,.98,.74], [.17,.12,.11]); cone(l, '#ffc53d', [0,.95,-.75], [.2,.6,.2], [-.9,0,0]);
    },
    Electric(l) { // beetle with antennae and glowing wing cases
      ball(l, '#3a3f66', [0,.6,0], [.48,.36,.6]);
      for (const x of [-.22,.22]) ball(l, '#ffd62e', [x,.78,-.12], [.34,.28,.55], [0,x,0]);
      ball(l, '#4a5080', [0,.86,.55], [.38,.34,.32]); eyes(l, .92, .83, .15, .12);
      for (const x of [-.2,.2]) { cyl(l, '#22264a', [x * 1.4,1.34,.55], [.035,.55,.035], [0,0,-x * 1.6]); ball(l, '#fff17a', [x * 2.6,1.62,.55], .11); }
      for (const x of [-.45,.45]) for (const z of [-.3,0,.3]) cyl(l, '#22264a', [x,.24,z], [.05,.5,.05], [0,0,x * 1.3]);
    },
    Grass(l) { // long-necked sprout deer
      ball(l, '#58b957', [0,.75,-.1], [.38,.36,.56]); legs(l, '#3c7f43', .22, .34, .55); cyl(l, '#6fcb65', [0,1.12,.32], [.15,.55,.15], [.45,0,0]);
      ball(l, '#7bd872', [0,1.45,.5], [.32,.29,.32]); eyes(l, 1.5, .77, .13, .095); ball(l, '#f4ffd6', [0,1.33,.79], [.14,.1,.1]);
      for (const x of [-1,1]) { ball(l, '#2f9e44', [x * .3,1.82,.42], [.3,.07,.17], [0,0,x * .6]); ball(l, '#b7f36b', [x * .4,1.53,.4], [.2,.06,.11], [0,0,-x * .3]); }
      ball(l, '#ff8fb8', [0,1.8,.45], .11); ball(l, '#b7f36b', [0,.95,-.68], [.2,.28,.1], [-.6,0,0]);
    },
    Psychic(l) { // floating jelly with ribbons and a gem
      ball(l, '#f27bb8', [0,1.15,0], [.56,.46,.56]); ball(l, '#ffc4e1', [0,.93,0], [.62,.16,.62]); eyes(l, 1.14, .52, .18);
      ball(l, '#7ff6ff', [0,1.64,.05], [.13,.17,.13]);
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, x = Math.cos(a) * .35, z = Math.sin(a) * .35; ball(l, '#d65fa8', [x,.68,z], [.07,.2,.07]); ball(l, '#ffc4e1', [x * 1.15,.4,z * 1.15], [.055,.14,.055]); }
    },
    Ghost(l) { // lantern wisp
      ball(l, '#7b55c7', [0,1.0,0], [.55,.58,.5]); cone(l, '#7b55c7', [0,.38,-.08], [.42,.65,.38], [Math.PI,0,0]);
      cyl(l, '#2b2352', [0,1.62,0], [.34,.1,.34]); cone(l, '#2b2352', [0,1.82,0], [.28,.3,.28]); ball(l, '#9dffd8', [0,2.02,0], .09);
      eyes(l, 1.08, .46, .18, .15); ball(l, '#2b2352', [0,.82,.48], [.12,.08,.05]);
      for (const x of [-.72,.72]) ball(l, '#9dffd8', [x,.85,.15], .15);
    },
    Dark(l) { // night owl with a moon mark
      ball(l, '#3d4468', [0,.78,0], [.52,.64,.46]); ball(l, '#8b93c4', [0,.62,.26], [.34,.4,.26]); eyes(l, 1.07, .39, .2, .17);
      cone(l, '#ffb72e', [0,.89,.52], [.09,.18,.09], [Math.PI / 2,0,0]); ball(l, '#ffe36e', [0,1.36,.27], [.11,.11,.05]); ball(l, '#3d4468', [.05,1.39,.31], [.09,.09,.05]);
      for (const x of [-1,1]) { ball(l, '#2a3052', [x * .56,.72,-.03], [.12,.46,.3], [0,0,x * .25]); cone(l, '#2a3052', [x * .34,1.43,0], [.11,.3,.08], [0,0,-x * .45]); ball(l, '#ffb72e', [x * .2,.1,.2], [.15,.08,.2]); }
    },
    Steel(l) { // armoured crab
      ball(l, '#8fa3b8', [0,.6,0], [.68,.34,.5]); ball(l, '#c6d5e4', [0,.78,-.05], [.48,.26,.36]); box(l, '#ff6b4a', [0,1.05,-.05], [.12,.12,.12], [.6,.6,0]);
      for (const x of [-1,1]) { cyl(l, '#63768d', [x * .22,.98,.3], [.05,.3,.05]); ball(l, '#8fa3b8', [x * .85,.72,.35], [.26,.2,.3]); cone(l, '#c6d5e4', [x * .8,.83,.66], [.11,.34,.09], [Math.PI / 2,0,0]);
        cone(l, '#c6d5e4', [x * .95,.63,.64], [.09,.3,.08], [Math.PI / 2,0,0]); for (const z of [-.3,0,.2]) cyl(l, '#63768d', [x * .66,.22,z], [.07,.48,.07], [0,0,x * .7]); }
      eyes(l, 1.16, .34, .22, .11);
    },
    Dragon(l) { // coiled sky serpent
      for (let i = 0; i < 9; i++) ball(l, i % 2 ? '#6a5ae0' : '#7d6cf0', [Math.sin(i * .9) * .35, .3 + Math.max(0, 4 - i) * .24, .25 - i * .19], .33 - i * .026);
      ball(l, '#7d6cf0', [0,1.55,.36], [.38,.34,.4]); ball(l, '#c9c1ff', [0,1.42,.68], [.22,.16,.2]); eyes(l, 1.66, .68, .17, .11);
      for (const x of [-1,1]) { cone(l, '#ffe36e', [x * .24,1.96,.25], [.07,.4,.07], [-.4,0,-x * .4]); ball(l, '#5ee0d0', [x * .66,1.08,-.05], [.45,.06,.24], [0,x * .4,x * .5]); }
      cone(l, '#5ee0d0', [.34,.5,-1.45], [.2,.36,.06], [-1.2,0,0]);
    }
  };

  // ---------- original people ----------
  function person(l, { coat = '#1fb6a6', hair = '#2b2f55', skin = '#d29a73', legs:leg = '#2c355e', hat }) {
    for (const x of [-.17,.17]) { cyl(l, leg, [x,.4,0], [.13,.8,.13]); ball(l, '#f4f4fa', [x,.08,.07], [.16,.1,.24]); }
    ball(l, coat, [0,1.12,0], [.4,.46,.3]); cyl(l, '#ffffff', [0,1.52,0], [.17,.08,.17]);
    for (const x of [-1,1]) { cyl(l, coat, [x * .43,1.12,0], [.1,.6,.1], [0,0,x * .22]); ball(l, skin, [x * .51,.8,0], .11); }
    ball(l, skin, [0,1.93,0], [.4,.4,.38]); ball(l, hair, [0,2.07,-.07], [.44,.34,.42]); ball(l, hair, [0,2.2,.2], [.3,.14,.2]);
    for (const x of [-.14,.14]) { ball(l, '#1b1f3a', [x,1.94,.36], [.05,.08,.04]); ball(l, '#ffffff', [x + .015,1.97,.39], .018); }
    if (hat) { cyl(l, hat, [0,2.34,0], [.42,.14,.42]); cyl(l, hat, [0,2.29,.3], [.26,.04,.3]); }
    return l;
  }
  const creature = type => { const l = []; (BUILD[type] || BUILD.Water)(l); return l; };

  // ---------- drawing ----------
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
  const model = (x = 0, y = 0, z = 0, turn = 0, s = 1) => new Float32Array([Math.cos(turn) * s,0,-Math.sin(turn) * s,0, 0,s,0,0, Math.sin(turn) * s,0,Math.cos(turn) * s,0, x,y,z,1]);
  function camera(eye, target, aspect, fov = .9) {
    const sub = (a, b) => a.map((v, i) => v - b[i]), norm = a => { const n = Math.hypot(...a) || 1; return a.map(v => v / n); };
    const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]], dot = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
    const z = norm(sub(eye, target)), x = norm(cross([0,1,0], z)), y = cross(z, x);
    const view = new Float32Array([x[0],y[0],z[0],0, x[1],y[1],z[1],0, x[2],y[2],z[2],0, -dot(x,eye),-dot(y,eye),-dot(z,eye),1]);
    const f = 1 / Math.tan(fov / 2), near = .5, far = 200;
    const proj = new Float32Array([f / aspect,0,0,0, 0,f,0,0, 0,0,(far+near)/(near-far),-1, 0,0,2*far*near/(near-far),0]);
    return mul(proj, view);
  }

  function renderer(canvas) {
    const gl = canvas.getContext && canvas.getContext('webgl', { antialias:true, alpha:true, preserveDrawingBuffer:false });
    if (!gl) return null;
    const compile = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, `attribute vec3 p, n, c; uniform mat4 vp, m; uniform float grow; varying vec3 vn, vc; varying float depth;
      void main(){ vec4 w = m * vec4(p + n * grow, 1.0); vn = mat3(m) * n; vc = c; gl_Position = vp * w; depth = gl_Position.w; }`));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, `precision mediump float; varying vec3 vn, vc; varying float depth; uniform float flat_, fade; uniform vec3 fog;
      void main(){ vec3 n = normalize(vn); float d = dot(n, normalize(vec3(0.4, 0.8, 0.5)));
        float light = 0.62 + 0.28 * smoothstep(-0.15, 0.1, d) + 0.16 * smoothstep(0.55, 0.65, d);
        vec3 col = flat_ > 0.5 ? vc : vc * light + vec3(0.04, 0.05, 0.09) * (1.0 - n.y);
        col = mix(col, fog, clamp((depth - 28.0) / 55.0, 0.0, 0.85) * fade);
        gl_FragColor = vec4(flat_ > 1.5 ? vec3(0.09, 0.11, 0.22) : col, 1.0); }`));
    gl.linkProgram(prog); gl.useProgram(prog);
    const loc = n => gl.getUniformLocation(prog, n), U = { vp:loc('vp'), m:loc('m'), grow:loc('grow'), flat:loc('flat_'), fade:loc('fade'), fog:loc('fog') };
    const A = ['p','n','c'].map(n => gl.getAttribLocation(prog, n));
    A.forEach(a => gl.enableVertexAttribArray(a));
    gl.enable(gl.DEPTH_TEST); gl.uniform3f(U.fog, .74, .88, 1); gl.uniform1f(U.fade, 1);
    let vp;
    return {
      mesh(list) { const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.STATIC_DRAW); return { buf, count:list.length / 9 }; },
      begin(eye, target, fov) {
        const ratio = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * ratio), h = Math.round(canvas.clientHeight * ratio);
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        // Narrow screens pull the view wider so nothing is cut off.
        const aspect = w / h || 1;
        vp = camera(eye, target, aspect, aspect < 1.2 ? 2 * Math.atan(Math.tan(fov / 2) * 1.2 / aspect) : fov);
        gl.uniformMatrix4fv(U.vp, false, vp);
      },
      draw(mesh, m = model(), { outline = 0, flat = false } = {}) {
        gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buf);
        A.forEach((a, i) => gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 36, i * 12));
        gl.uniformMatrix4fv(U.m, false, m);
        if (outline) { // draw a slightly bigger dark back side to get a cartoon edge
          gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); gl.uniform1f(U.grow, outline); gl.uniform1f(U.flat, 2);
          gl.drawArrays(gl.TRIANGLES, 0, mesh.count); gl.disable(gl.CULL_FACE);
        }
        gl.uniform1f(U.grow, 0); gl.uniform1f(U.flat, flat ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
      },
      // Where a point in the world lands on screen, in CSS pixels.
      screen(x, y, z) {
        const v = [0,1,2,3].map(r => vp[r] * x + vp[4 + r] * y + vp[8 + r] * z + vp[12 + r]);
        return { x:(v[0] / v[3] + 1) / 2 * canvas.clientWidth, y:(1 - v[1] / v[3]) / 2 * canvas.clientHeight, seen:v[3] > 0 };
      }
    };
  }
  return { renderer, model, ball, box, cone, cyl, person, creature, types:Object.keys(BUILD) };
})();
