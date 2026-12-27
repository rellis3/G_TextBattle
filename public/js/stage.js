// One renderer shared by the world and the battles, plus sky, light and particles.
import * as THREE from 'three';

export const canvas = document.getElementById('view');
export let renderer = null;
const small = matchMedia('(pointer:coarse)').matches;
// Small plants and shadows can be turned down on slower computers.
export const detail = { far: 95, small: 46 };
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const camera = new THREE.PerspectiveCamera(46, 1, 0.3, 420);
let scene = null,
  tick = null,
  last = 0,
  slow = 0,
  ratio = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.5);
export const uniforms = { time: { value: 0 }, night: { value: 0 } };
// One day lasts DAY seconds. hour runs 0..24; the game starts mid-morning.
const DAY = 600;
export const clock = { hour: 9, night: 0, dusk: 0, speed: 24 / DAY };
const ramp = (a, b, v) => {
  const k = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
export function setHour(h) {
  clock.hour = ((h % 24) + 24) % 24;
  const x = clock.hour;
  clock.night = 1 - ramp(5, 7, x) + ramp(18.7, 20.5, x);
  clock.dusk = Math.max(0, 1 - Math.abs(x - 6.3) / 1.3, 1 - Math.abs(x - 18.8) / 1.6);
  uniforms.night.value = clock.night;
}

export function start() {
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch {
    return false;
  }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.setPixelRatio(ratio);
  const fit = () => {
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.fov = camera.aspect < 1 ? 62 : 46;
    camera.updateProjectionMatrix();
  };
  addEventListener('resize', fit);
  fit();
  renderer.setAnimationLoop(ms => {
    const raw = (ms - last) / 1000 || 0,
      dt = Math.min(0.05, raw);
    last = ms;
    // Slower devices drop to a softer picture instead of stuttering.
    slow = raw > 0.045 && raw < 0.5 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 50 && quality === 'auto' && ratio > 0.7) {
      ratio *= 0.85;
      if (ratio < 1 && renderer.shadowMap.enabled && ratio < 0.85) detail.small = 30;
      renderer.setPixelRatio(ratio);
      fit();
      slow = 0;
    }
    uniforms.time.value = ms / 1000;
    setHour(clock.hour + dt * clock.speed);
    tick?.(dt, ms / 1000);
    if (scene) renderer.render(scene, camera);
  });
  return true;
}
let quality = 'auto';
export function setQuality(q) {
  quality = q;
  ratio = q === 'fast' ? 0.8 : Math.min(devicePixelRatio || 1, small ? 1.5 : q === 'best' ? 2 : 1.5);
  detail.small = q === 'fast' ? 26 : q === 'best' ? 70 : 46;
  slow = 0;
  if (renderer) {
    renderer.setPixelRatio(ratio);
    renderer.setSize(innerWidth, innerHeight, false);
  }
}
export const now = () => [scene, tick];
export function show(next, onTick) {
  scene = next;
  tick = onTick;
}

const skyMaterial = () =>
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      top: { value: new THREE.Color('#2f86e6') },
      low: { value: new THREE.Color('#cfeeff') },
      time: uniforms.time,
      night: uniforms.night
    },
    vertexShader:
      'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 v; uniform vec3 top, low; uniform float time, night;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
    void main(){ vec3 d = normalize(v); vec3 c = mix(low, top, smoothstep(0., .55, d.y));
      if (d.y > .02) { vec2 p = d.xz / (d.y + .18) * 1.7 + time * .012; float f = n(p) * .55 + n(p * 2.1) * .28 + n(p * 4.3) * .17; c = mix(c, vec3(1.), smoothstep(.5, .68, f) * smoothstep(.02, .2, d.y) * (.9 - night * .72)); }
      if (night > .01 && d.y > 0.) { vec2 g = d.xz / (d.y + .35) * 34., id = floor(g); float r = h(id); float tw = .65 + .35 * sin(time * (1. + r * 3.) + r * 50.); c += vec3(.95,.97,1.) * step(.955, r) * smoothstep(.32, .04, length(fract(g) - .5)) * tw * night * smoothstep(.03, .3, d.y);
        float m = dot(d, normalize(vec3(-.42,.5,-.75))); c += vec3(1.,.97,.86) * (smoothstep(.9982, .9986, m) + pow(max(m, 0.), 60.) * .22) * night; }
      float s = max(dot(d, normalize(vec3(.45,.5,-.75))), 0.); c += vec3(1.,.85,.55) * (pow(s, 350.) * 1.5 + pow(s, 14.) * .22) * (1. - night);
      gl_FragColor = vec4(c, 1.); \n#include <colorspace_fragment>\n
    }`
  });

// Sky, sun with soft shadows, and fog. set() eases them to a mood; follow() keeps the shadow where the action is.
export function lighting(target) {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), skyMaterial()),
    sun = new THREE.DirectionalLight('#fff0d0', 2.6),
    fill = new THREE.HemisphereLight('#d8f0ff', '#7f9a5a', 1.25);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 90 });
  target.fog = new THREE.Fog('#cfeeff', 45, 150);
  target.add(sky, sun, sun.target, fill);
  const goal = {
      top: new THREE.Color('#2f86e6'),
      low: new THREE.Color('#cfeeff'),
      sun: new THREE.Color('#fff0d0'),
      ground: new THREE.Color('#7f9a5a')
    },
    now = Object.fromEntries(Object.entries(goal).map(([k, c]) => [k, c.clone()]));
  const NIGHT = {
      top: new THREE.Color('#0d1445'),
      low: new THREE.Color('#33408f'),
      sun: new THREE.Color('#9db4ff'),
      ground: new THREE.Color('#2c3a66')
    },
    DUSK = { top: new THREE.Color('#5a4a9e'), low: new THREE.Color('#ffb08a'), sun: new THREE.Color('#ffb072') };
  return {
    set({ top, low, sun: s, ground }) {
      goal.top.set(top);
      goal.low.set(low);
      goal.sun.set(s || '#fff0d0');
      goal.ground.set(ground || '#7f9a5a');
    },
    // Each land keeps a hint of its own colour through dusk and night. dim darkens everything for a big attack.
    update(k = 1, dim = 1) {
      const u = sky.material.uniforms,
        { night, dusk } = clock,
        mix = (out, key) => {
          now[key].lerp(goal[key], k);
          out.copy(now[key]);
          if (DUSK[key]) out.lerp(DUSK[key], dusk * 0.75);
          out.lerp(NIGHT[key], night * 0.84);
        };
      mix(u.top.value, 'top');
      mix(u.low.value, 'low');
      target.fog.color.copy(u.low.value);
      mix(sun.color, 'sun');
      mix(fill.groundColor, 'ground');
      fill.color.set('#d8f0ff').lerp(NIGHT.sun, night * 0.8);
      sun.intensity = (2.6 - night * 1.5) * dim;
      fill.intensity = (1.25 - night * 0.35) * Math.max(0.35, dim);
    },
    follow(x, y, z) {
      sun.target.position.set(x, y, z);
      const low = clock.dusk * 14;
      sun.position.set(
        x + (14 + low) * (clock.hour < 12 ? 1 : -1) * (0.35 + Math.min(1, Math.abs(clock.hour - 12) / 6) * 0.65),
        y + 30 - low,
        z + 16
      );
      sky.position.set(x, 0, z);
    },
    sun,
    fill
  };
}
export const MOODS = {
  meadow: { top: '#2b8cf0', low: '#fff0cf', sun: '#ffeec2', ground: '#93a84c' },
  forest: { top: '#1c6f86', low: '#8fdccb', sun: '#dcffe0', ground: '#1f5a5a' },
  beach: { top: '#0a8fe0', low: '#d2fbf4', sun: '#fff0d2', ground: '#e8b99a' },
  volcano: { top: '#2b1748', low: '#f0693f', sun: '#ffab78', ground: '#5a2a55' },
  frost: { top: '#5b7fe6', low: '#efe6ff', sun: '#f4edff', ground: '#a3b4ea' },
  gloam: { top: '#1a1f5c', low: '#5a6fc0', sun: '#c0c8ff', ground: '#2f5a70' },
  reef: { top: '#1272c4', low: '#7fd6f0', sun: '#e0fbff', ground: '#d8c9a0' },
  city: { top: '#c77b4a', low: '#ffe0b0', sun: '#ffdfae', ground: '#8a6a50' },
  sky: { top: '#4f7ff0', low: '#ffd9ec', sun: '#fff4d8', ground: '#cfdcff' },
  stadium: { top: '#152a6e', low: '#6fa0f5', sun: '#fff6e0', ground: '#3b5a8a' }
};

// Particles: one draw call for up to MAX soft dots.
export function particles(target, MAX = 900) {
  const geo = new THREE.BufferGeometry(),
    pos = new Float32Array(MAX * 3),
    col = new Float32Array(MAX * 4),
    size = new Float32Array(MAX),
    list = [];
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('tone', new THREE.BufferAttribute(col, 4));
  geo.setAttribute('size', new THREE.BufferAttribute(size, 1));
  const make = blending =>
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending,
      uniforms: { scale: { value: 600 } },
      vertexShader:
        'attribute float size; attribute vec4 tone; varying vec4 c; uniform float scale; void main(){ c = tone; vec4 p = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * p; gl_PointSize = size * scale / -p.z; }',
      fragmentShader:
        'varying vec4 c; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = smoothstep(1., .15, d); if (a < .02) discard; gl_FragColor = vec4(c.rgb + smoothstep(.5, 0., d) * .35, a * c.a); \n#include <colorspace_fragment>\n }'
    });
  const points = new THREE.Points(geo, make(THREE.NormalBlending));
  points.frustumCulled = false;
  target.add(points);
  const tone = new THREE.Color();
  return {
    // o: { x,y,z, vx,vy,vz, colour, size, life, gravity, path(k) } where path returns [x,y,z] to steer it exactly
    add(o) {
      if (list.length < MAX) {
        tone.set(o.colour);
        list.push({
          vx: 0,
          vy: 0,
          vz: 0,
          gravity: 0,
          delay: 0,
          size: 0.2,
          life: 1,
          ...o,
          r: tone.r,
          g: tone.g,
          b: tone.b,
          age: -(o.delay || 0)
        });
      }
    },
    update(dt) {
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.age += dt;
        if (p.age >= p.life) {
          list[i] = list[list.length - 1];
          list.pop();
        }
      }
      let n = 0;
      for (const p of list) {
        if (p.age < 0) continue;
        const k = p.age / p.life;
        if (p.path) [p.x, p.y, p.z] = p.path(k);
        else {
          p.vy -= p.gravity * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
        }
        pos.set([p.x, p.y, p.z], n * 3);
        col.set([p.r, p.g, p.b, Math.min(1, (1 - k) * 2.2)], n * 4);
        size[n] = p.size * (p.grow ? 1 + k * p.grow : 1 - k * 0.4);
        n++;
      }
      geo.setDrawRange(0, n);
      for (const a of ['position', 'tone', 'size']) geo.attributes[a].needsUpdate = true;
      points.material.uniforms.scale.value = canvas.height / (2 * Math.tan((camera.fov * Math.PI) / 360));
    },
    clear() {
      list.length = 0;
    }
  };
}
const spot = new THREE.Vector3();
export function toScreen(x, y, z) {
  spot.set(x, y, z).project(camera);
  return { x: ((spot.x + 1) / 2) * innerWidth, y: ((1 - spot.y) / 2) * innerHeight, seen: spot.z < 1 };
}
