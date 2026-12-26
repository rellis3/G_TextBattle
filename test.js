const assert = require('assert');
const { wildBattle, catchChance, newGame, garyBattle, rematch, act, parse, DEFAULT_TEAM } = require('./public/battle.js');
const s = garyBattle();
assert.strictEqual(s.incoming[0], 'Dark Pulse');
assert.strictEqual(parse(s, 'hidro beem').move, 'Hydro Beam');
assert.strictEqual(parse(s, 'use all moves in one').move, 'Ocean Storm Frenzy');
assert.deepStrictEqual(parse(s, 'dodge all attacks'), { type:'dodge' });
act(s, parse(s, 'dodge it with quick attack'));
assert.strictEqual(s.team[0].hp, 150);
assert.strictEqual(s.foes[3].hp, 115);
act(s, parse(s, 'again'));
assert.strictEqual(s.foes[3].hp, 80);
act(s, parse(s, 'ocean storm frenzy'));
assert.strictEqual(s.over, 'win');
const r = rematch('Ash', DEFAULT_TEAM);
for (let i = 0; i < 200 && !r.over; i++) {
  if (!r.team[r.active].hp) act(r, { type:'switch', name:r.team.find(p => p.hp).name });
  else act(r, { type:'attack', move: parse(r, 'thunderbolt')?.move || 'Water Pulse' });
}
assert.ok(r.over);
const n = newGame('rival', DEFAULT_TEAM, 'Max', () => 0);
assert.strictEqual(n.foe, 'Max');
assert.strictEqual(new Set(n.foes.map(f => f.name)).size, 4);
assert.deepStrictEqual(n.foes.map(f => f.hp), [150,150,150,150]);
act(n, { type:'attack', move:'Water Pulse' });
assert.ok(n.incoming);

const w = wildBattle('Celebi', DEFAULT_TEAM);
assert.deepStrictEqual(parse(w, 'throw an orb'), { type:'capture' });
act(w, { type:'capture' }, () => 0.99);
assert.strictEqual(w.over, null);
act(w, { type:'attack', move:'Hydro Beam' }, () => 0.5);
assert.ok(catchChance(w) > 0.5);
act(w, { type:'capture' }, () => 0);
assert.strictEqual(w.over, 'caught');

(async () => {
  const { reply } = require('./ai');
  delete process.env.DEEPSEEK_API_KEY;
  assert.strictEqual((await reply({ moves:['Bite'] })).ai, false);
  process.env.DEEPSEEK_API_KEY = 'test-only';
  const answer = move => async () => ({ ok:true, json:async () => ({ choices:[{ message:{ content:JSON.stringify({ move, line:'Ha!' }) } }] }) });
  global.fetch = answer('Bite');
  assert.deepStrictEqual(await reply({ moves:['Bite'] }), { ai:true, move:'Bite', line:'Ha!' });
  global.fetch = answer('Cheat Beam');
  assert.strictEqual((await reply({ moves:['Bite'] })).ai, false);
  global.fetch = answer('ignored');
  assert.deepStrictEqual(await reply({ moves:[], over:'win' }), { ai:true, move:null, line:'Ha!' });
  console.log('All battle tests passed');
})().catch(e => { console.error(e); process.exit(1); });
