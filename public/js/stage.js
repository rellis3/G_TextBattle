// One renderer shared by the world and the battles, plus sky, light and particles.
import * as THREE from 'three';

export const canvas = document.getElementById('view');
export let renderer = null;
const small = matchMedia('(pointer:coarse)').matches;
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const camera = new THREE.PerspectiveCamera(46, 1, .3, 420);
let scene = null, tick = null, last = 0, slow = 0, ratio = Math.min(devicePixelRatio || 1, small ? 1.5 : 2);
export const uniforms = { time:{ value:0 } };

export function start() {
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias:true, powerPreference:'high-performance' }); } catch { return false; }
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = .95;
  renderer.setPixelRatio(ratio);
  const fit = () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? 62 : 46; camera.updateProjectionMatrix(); };
  addEventListener('resize', fit); fit();
  renderer.setAnimationLoop(ms => {
    const raw = (ms - last) / 1000 || 0, dt = Math.min(.05, raw); last = ms;
    // Slower devices drop to a softer picture instead of stuttering.
    slow = raw > .045 && raw < .5 ? slow + 1 : Math.max(0, slow - .5);
    if (slow > 50 && ratio > .7) { ratio *= .8; renderer.setPixelRatio(ratio); fit(); slow = 0; }
    uniforms.time.value = ms / 1000;
    tick?.(dt, ms / 1000);
    if (scene) renderer.render(scene, camera);
  });
  return true;
}
export function show(next, onTick) { scene = next; tick = onTick; }

const skyMaterial = () => new THREE.ShaderMaterial({ side:THREE.BackSide, depthWrite:false, fog:false,
  uniforms:{ top:{ value:new THREE.Color('#2f86e6') }, low:{ value:new THREE.Color('#cfeeff') }, time:uniforms.time },
  vertexShader:'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader:`varying vec3 v; uniform vec3 top, low; uniform float time;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
    void main(){ vec3 d = normalize(v); vec3 c = mix(low, top, smoothstep(0., .55, d.y));
      if (d.y > .02) { vec2 p = d.xz / (d.y + .18) * 1.7 + time * .012; float f = n(p) * .55 + n(p * 2.1) * .28 + n(p * 4.3) * .17; c = mix(c, vec3(1.), smoothstep(.5, .68, f) * smoothstep(.02, .2, d.y) * .9); }
      float s = max(dot(d, normalize(vec3(.45,.5,-.75))), 0.); c += vec3(1.,.85,.55) * (pow(s, 350.) * 1.5 + pow(s, 14.) * .22);
      gl_FragColor = vec4(c, 1.); \n#include <colorspace_fragment>\n
    }` });

// Sky, sun with soft shadows, and fog. set() eases them to a mood; follow() keeps the shadow where the action is.
export function lighting(target) {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), skyMaterial()), sun = new THREE.DirectionalLight('#fff0d0', 2.6), fill = new THREE.HemisphereLight('#d8f0ff', '#7f9a5a', 1.25);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 1024 : 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04;
  Object.assign(sun.shadow.camera, { left:-24, right:24, top:24, bottom:-24, near:1, far:90 });
  target.fog = new THREE.Fog('#cfeeff', 45, 150);
  target.add(sky, sun, sun.target, fill);
  const goal = { top:new THREE.Color('#2f86e6'), low:new THREE.Color('#cfeeff'), sun:new THREE.Color('#fff0d0'), ground:new THREE.Color('#7f9a5a') };
  return {
    set({ top, low, sun:s, ground }) { goal.top.set(top); goal.low.set(low); goal.sun.set(s || '#fff0d0'); goal.ground.set(ground || '#7f9a5a'); },
    update(k = 1) { const u = sky.material.uniforms; u.top.value.lerp(goal.top, k); u.low.value.lerp(goal.low, k); target.fog.color.lerp(goal.low, k); sun.color.lerp(goal.sun, k); fill.groundColor.lerp(goal.ground, k); },
    follow(x, y, z) { sun.target.position.set(x, y, z); sun.position.set(x + 14, y + 30, z + 16); sky.position.set(x, 0, z); },
    sun, fill
  };
}
export const MOODS = {
  meadow:{ top:'#2f86e6', low:'#cfeeff' }, forest:{ top:'#2c7fae', low:'#b5e3cf', sun:'#e9ffc4', ground:'#3f6b3a' }, beach:{ top:'#1488e8', low:'#d9f7ff', sun:'#fff3cf', ground:'#d8c58a' },
  volcano:{ top:'#5b2b4f', low:'#ff9e6b', sun:'#ffb27a', ground:'#6b3326' }, frost:{ top:'#5a8fe0', low:'#eaf5ff', sun:'#eef4ff', ground:'#a9c2e0' }, stadium:{ top:'#152a6e', low:'#6fa0f5', sun:'#fff6e0', ground:'#3b5a8a' }
};

// Particles: one draw call for up to MAX soft dots.
export function particles(target, MAX = 900) {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(MAX * 3), col = new Float32Array(MAX * 4), size = new Float32Array(MAX), list = [];
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('tone', new THREE.BufferAttribute(col, 4)); geo.setAttribute('size', new THREE.BufferAttribute(size, 1));
  const make = blending => new THREE.ShaderMaterial({ transparent:true, depthWrite:false, blending,
    uniforms:{ scale:{ value:600 } },
    vertexShader:'attribute float size; attribute vec4 tone; varying vec4 c; uniform float scale; void main(){ c = tone; vec4 p = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix * p; gl_PointSize = size * scale / -p.z; }',
    fragmentShader:'varying vec4 c; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = smoothstep(1., .15, d); if (a < .02) discard; gl_FragColor = vec4(c.rgb + smoothstep(.5, 0., d) * .35, a * c.a); \n#include <colorspace_fragment>\n }' });
  const points = new THREE.Points(geo, make(THREE.NormalBlending)); points.frustumCulled = false; target.add(points);
  const tone = new THREE.Color();
  return {
    // o: { x,y,z, vx,vy,vz, colour, size, life, gravity, path(k) } where path returns [x,y,z] to steer it exactly
    add(o) { if (list.length < MAX) { tone.set(o.colour); list.push({ vx:0, vy:0, vz:0, gravity:0, delay:0, size:.2, life:1, ...o, r:tone.r, g:tone.g, b:tone.b, age:-(o.delay || 0) }); } },
    update(dt) {
      for (let i = list.length - 1; i >= 0; i--) { const p = list[i]; p.age += dt; if (p.age >= p.life) { list[i] = list[list.length - 1]; list.pop(); } }
      let n = 0;
      for (const p of list) {
        if (p.age < 0) continue;
        const k = p.age / p.life;
        if (p.path) [p.x, p.y, p.z] = p.path(k); else { p.vy -= p.gravity * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
        pos.set([p.x, p.y, p.z], n * 3); col.set([p.r, p.g, p.b, Math.min(1, (1 - k) * 2.2)], n * 4); size[n] = p.size * (p.grow ? 1 + k * p.grow : 1 - k * .4); n++;
      }
      geo.setDrawRange(0, n);
      for (const a of ['position','tone','size']) geo.attributes[a].needsUpdate = true;
      points.material.uniforms.scale.value = canvas.height / (2 * Math.tan(camera.fov * Math.PI / 360));
    },
    clear() { list.length = 0; }
  };
}
const spot = new THREE.Vector3();
export function toScreen(x, y, z) { spot.set(x, y, z).project(camera); return { x:(spot.x + 1) / 2 * innerWidth, y:(1 - spot.y) / 2 * innerHeight, seen:spot.z < 1 }; }
