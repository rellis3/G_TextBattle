const assert = require('assert');
const { fighter, matchup, guardianBattle, wildBattle, catchChance, newGame, garyBattle, rematch, act, parse, DEFAULT_TEAM } = require('./public/battle.js');
const { ZONES, GUARDIANS, CREATURES, CUP, HEROES, HERO_TEAM } = require('./public/creatures.js');
const no = () => 0.99, yes = () => 0;

// The story battle still plays out as written.
const s = garyBattle();
assert.strictEqual(s.incoming[0], 'Dark Pulse');
assert.strictEqual(parse(s, 'hidro beem').move, 'Hydro Beam');
assert.strictEqual(parse(s, 'use all moves in one').move, 'Ocean Storm Frenzy');
assert.deepStrictEqual(parse(s, 'dodge all attacks'), { type:'dodge' });
assert.ok(act(s, parse(s, 'dodge it with quick attack'), yes));
assert.strictEqual(s.team[0].hp, 150);
assert.strictEqual(s.foes[3].hp, 115);
act(s, parse(s, 'again'), yes);
assert.strictEqual(s.foes[3].hp, 80);
act(s, parse(s, 'ocean storm frenzy'), yes);
assert.strictEqual(s.over, 'win');
assert.ok(s.team[0].lv > 50, 'winning earns levels');

// Every trainer battle can be finished.
for (const make of [() => rematch('Ash', DEFAULT_TEAM), () => guardianBattle('cup', DEFAULT_TEAM), ...Object.keys(GUARDIANS).map(z => () => guardianBattle(z, DEFAULT_TEAM))]) {
  const r = make();
  for (let i = 0; i < 300 && !r.over; i++) {
    const me = r.team[r.active];
    assert.ok(act(r, me.hp ? { type:'attack', move:require('./public/data.js').POKEMON[me.name].moves[1].name } : { type:'switch', name:r.team.find(p => p.hp).name }));
  }
  assert.ok(r.over, r.foe);
}

const n = newGame('rival', DEFAULT_TEAM, 'Max', yes);
assert.strictEqual(n.foe, 'Max');
assert.strictEqual(new Set(n.foes.map(f => f.name)).size, 4);
act(n, { type:'attack', move:'Water Pulse' }, no);
assert.ok(n.incoming);

// Signature moves need full power, and use it up.
const q = wildBattle('Clankrab', DEFAULT_TEAM, 100);
assert.strictEqual(act(q, { type:'attack', move:'Ocean Storm Frenzy' }), false);
act(q, { type:'brace' }); assert.strictEqual(q.power, 100);
assert.ok(act(q, { type:'attack', move:'Ocean Storm Frenzy' })); assert.ok(q.power < 50);

// Types matter.
assert.strictEqual(matchup('Finnip', 'Cindram'), 1.5);
assert.strictEqual(matchup('Cindram', 'Finnip'), 0.7);

// Catching.
const w = wildBattle('Sproutle', DEFAULT_TEAM, 20);
assert.deepStrictEqual(parse(w, 'throw an orb'), { type:'capture' });
act(w, { type:'capture' }, no);
assert.strictEqual(w.over, null);
const odds = catchChance(w); act(w, { type:'attack', move:'Water Pulse' }, no);
assert.ok(catchChance(w) > odds);
act(w, { type:'capture' }, yes);
assert.strictEqual(w.over, 'caught');

// Health carries over, and fainted members are skipped.
const h = wildBattle('Finnip', [fighter('Pikachu', 50, 0), fighter('Gengar', 50, 40)], 10);
assert.strictEqual(h.active, 1);
act(h, { type:'potion' }, no); assert.ok(h.team[1].hp > 40);

// The adventure only mentions creatures that exist.
for (const name of [...Object.values(ZONES).flatMap(z => [...z.wild, z.legend || z.wild[0]]), ...[...Object.values(GUARDIANS), CUP].flatMap(g => g.team.map(x => x[0])), ...Object.values(CREATURES).map(c => c.grows?.[0]).filter(Boolean)]) assert.ok(CREATURES[name], name);

// The new team: six creatures, each with a way to dodge and a signature move, able to finish a battle.
const { POKEMON } = require('./public/data.js');
assert.strictEqual(HERO_TEAM.length, 6);
for (const n of HERO_TEAM) { assert.ok(POKEMON[n].moves.some(m => m.special), n); assert.ok(POKEMON[n].moves.some(m => m.dodges), n); assert.ok(HEROES[n].style); }
const hb = garyBattle(HERO_TEAM); act(hb, { type:'attack', move:'Ocean Storm Frenzy' }, yes); assert.strictEqual(hb.over, 'win');

// Quests, caves and treasure all point at things that exist.
const { QUESTS, CHESTS, CAVES } = require('./public/creatures.js'), { train } = require('./public/battle.js');
assert.strictEqual(new Set(CHESTS.map(c => c.id)).size, CHESTS.length);
for (const c of CHESTS) assert.ok(c.in ? CAVES[c.in] : Number.isFinite(c.x + c.z), c.id);
for (const c of Object.values(CAVES)) for (const n of c.wild) assert.ok(CREATURES[n], n);
for (const id of Object.keys(CAVES)) assert.ok(CHESTS.some(c => c.in === id), id);
for (const [id, q] of Object.entries(QUESTS)) { assert.ok(q.ask && q.hint && q.done, id); if (q.kind === 'chest') assert.ok(CHESTS.some(c => c.id === q.chest), id); if (q.kind === 'collect') assert.ok(q.spots.length >= q.need); }
const tp = fighter('Brinkit', 50); assert.ok(train(tp, 700)); assert.strictEqual(tp.lv, 52); assert.strictEqual(tp.hp, tp.max);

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
