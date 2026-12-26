// Sound effects and original background music, made live by the browser. No audio files.
let ctx, master, music, muted = false, song = null, step = 0, next = 0, timer = null;
function ready() {
  if (ctx) return true;
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return false;
  ctx = new A(); master = ctx.createGain(); master.gain.value = muted ? 0 : .5; master.connect(ctx.destination);
  music = ctx.createGain(); music.gain.value = .3; music.connect(master); timer = setInterval(schedule, 60); return true;
}
const hz = n => 440 * Math.pow(2, (n - 69) / 12);
function tone(at, freq, len, { type = 'triangle', vol = .3, to, out = master } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(freq, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + len);
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + .012); g.gain.exponentialRampToValueAtTime(.001, at + len); o.connect(g).connect(out); o.start(at); o.stop(at + len + .02);
}
let hiss;
function noise(at, len, { vol = .3, from = 2000, to = 300, out = master } = {}) {
  if (!hiss) { hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = hiss; s.loop = true; f.type = 'bandpass'; f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to, at + len);
  g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.001, at + len); s.connect(f).connect(g).connect(out); s.start(at); s.stop(at + len);
}
const run = (t, notes, gap, o) => notes.forEach((n, i) => tone(t + i * gap, hz(n), gap * 1.8, o));
const SOUNDS = {
  tap:t => tone(t, 620, .07, { vol:.12, to:820 }), door:t => { tone(t, 300, .12, { to:200 }); tone(t + .1, 420, .14, { to:520 }); },
  battle:t => { for (let i = 0; i < 6; i++) tone(t + i * .07, 260 + i * 90, .12, { type:'square', vol:.12 }); noise(t + .4, .5, { vol:.25, from:400, to:4000 }); },
  shot:t => noise(t, .4, { vol:.22, from:700, to:3200 }), hit:t => { noise(t, .22, { vol:.55, from:1400, to:160 }); tone(t, 170, .2, { vol:.45, to:55 }); },
  big:t => { noise(t, .9, { vol:.6, from:3200, to:80 }); tone(t, 120, .8, { vol:.55, to:30 }); tone(t, 700, .5, { type:'sawtooth', vol:.1, to:90 }); }, charge:t => { tone(t, 140, .9, { type:'sawtooth', vol:.12, to:1100 }); noise(t, .9, { vol:.1, from:300, to:5000 }); },
  dodge:t => noise(t, .18, { vol:.25, from:900, to:4200 }), brace:t => { tone(t, 380, .25, { type:'square', vol:.1 }); tone(t, 570, .25, { vol:.2 }); }, heal:t => run(t, [72,76,79,84,88], .08, { type:'sine', vol:.22 }),
  perfect:t => run(t, [84,91], .06, { type:'square', vol:.13 }), good:t => tone(t, 880, .1, { vol:.2 }), coin:t => run(t, [83,88], .07, { type:'square', vol:.1 }), alarm:t => { for (let i = 0; i < 3; i++) { tone(t + i * .42, 587, .2, { type:'square', vol:.1 }); tone(t + .2 + i * .42, 880, .2, { type:'square', vol:.1 }); } noise(t, 1.5, { vol:.2, from:120, to:900 }); }, bell:t => { for (const [n, v] of [[60,.3],[72,.2],[79,.12],[84,.08]]) tone(t, hz(n), 3.2, { type:'sine', vol:v }); }, chest:t => run(t, [60,64,67,72,76,79], .07, { type:'square', vol:.1 }), throw:t => tone(t, 320, .4, { vol:.2, to:950 }), wobble:t => tone(t, 230, .12, { type:'square', vol:.12, to:170 }), caught:t => run(t, [67,71,74,79,74,79,83], .11, { vol:.28 }), free:t => tone(t, 700, .3, { vol:.2, to:180 }),
  faint:t => tone(t, 420, .7, { vol:.25, to:70 }), level:t => run(t, [69,73,76,81], .09, { type:'square', vol:.12 }), win:t => run(t, [64,68,71,76,71,76,80,83], .13, { vol:.3 }), emblem:t => run(t, [62,66,69,74,78,81,86], .15, { vol:.3 })
};
export function sound(name) { if (!ready() || muted) return; SOUNDS[name]?.(ctx.currentTime + .01); }
// Every creature has its own voice, worked out from its name.
export function voice(name, sad) { if (!ready() || muted) return; let h = 7; for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0; const deep = [1.25, .8, .5][(POKEMON[name]?.stage || 2) - 1], t = ctx.currentTime + .01; for (let i = 0; i < 2 + h % 3; i++) { const f = (260 + (h >> i * 4) % 420) * deep * (sad ? .7 : 1); tone(t + i * .11, f, .16, { type:h % 2 ? 'sawtooth' : 'square', vol:.09, to:f * (sad ? .5 : (h >> i) % 2 ? 1.5 : .72) }); } }

// Songs: chord roots, then a rule for wandering melodies that stay in key.
const SONGS = {
  meadow:{ bpm:104, chords:[[60,64,67],[65,69,72],[57,60,64],[67,71,74]], scale:[72,74,76,79,81,84] }, forest:{ bpm:88, chords:[[57,60,64],[62,65,69],[53,57,60],[55,59,62]], scale:[69,72,74,76,79] }, beach:{ bpm:112, chords:[[62,66,69],[67,71,74],[59,62,66],[69,73,76]], scale:[74,76,78,81,83,86] },
  volcano:{ bpm:96, chords:[[52,55,59],[53,57,60],[50,53,57],[52,56,59]], scale:[64,67,69,71,74] }, frost:{ bpm:80, chords:[[64,68,71],[61,64,68],[57,61,64],[59,63,66]], scale:[76,80,83,85,88] }, gloam:{ bpm:72, chords:[[57,60,64],[53,57,60],[50,53,57],[52,56,59]], scale:[69,71,72,76,77] }, reef:{ bpm:84, chords:[[62,65,69],[58,62,65],[60,64,67],[57,60,64]], scale:[74,77,79,81,84] }, city:{ bpm:120, chords:[[55,59,62],[60,64,67],[57,60,64],[62,66,69]], scale:[71,74,76,79,83] }, sky:{ bpm:92, chords:[[65,69,72],[60,64,67],[62,65,69],[58,62,65]], scale:[77,79,81,84,86,89] }, battle:{ bpm:152, drive:true, chords:[[57,60,64],[53,57,60],[55,59,62],[52,56,59]], scale:[69,71,72,74,76,79] }, boss:{ bpm:164, drive:true, chords:[[50,53,57],[58,62,65],[55,58,62],[57,61,64]], scale:[74,76,77,79,81,84] }
};
let tune = [];
export function playSong(name) { if (song === name) return; song = name; step = 0; let s = name.length * 77, at = 2; tune = Array.from({ length:32 }, (_, i) => { s = (s * 1103 + 12345) % 65536; if (s % 100 < (SONGS[name].drive ? 22 : 45) && i % 8) return null; at = Math.max(0, Math.min(SONGS[name].scale.length - 1, at + s % 5 - 2)); return at; }); if (ctx) next = ctx.currentTime + .1; }
function schedule() {
  if (!song || ctx.state !== 'running') return;
  const s = SONGS[song], beat = 30 / s.bpm; if (next < ctx.currentTime - .5) next = ctx.currentTime + .05;
  while (next < ctx.currentTime + .2) {
    if (!muted) {
      const i = step % 32, c = s.chords[Math.floor(i / 8)], n = tune[i];
      if (n !== null) tone(next, hz(s.scale[n]), beat * 1.7, { type:s.drive ? 'square' : 'triangle', vol:s.drive ? .13 : .3, out:music });
      if (s.drive) { tone(next, hz(c[0] - 12 - (i % 4 === 3 ? -7 : 0)), beat * .8, { type:'sawtooth', vol:.16, out:music }); if (i % 4 === 0) tone(next, 130, .12, { vol:.6, to:45, out:music }); noise(next, .04, { vol:i % 4 === 2 ? .4 : .12, from:6000, to:5000, out:music }); }
      else { if (i % 8 === 0) tone(next, hz(c[0] - 12), beat * 7, { type:'sine', vol:.5, out:music }); if (i % 2) tone(next, hz(c[(i >> 1) % 3]), beat * 1.6, { type:'sine', vol:.17, out:music }); }
    }
    next += beat; step++;
  }
}
export function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : .5; }
addEventListener('pointerdown', () => { if (ready() && ctx.state === 'suspended') ctx.resume(); }); addEventListener('keydown', () => { if (ready() && ctx.state === 'suspended') ctx.resume(); });
