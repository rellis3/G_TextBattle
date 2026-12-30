const assert = require('assert');
const {
  fighter,
  matchup,
  guardianBattle,
  wildBattle,
  catchChance,
  newGame,
  storyBattle,
  rematch,
  act,
  parse,
  DEFAULT_TEAM
} = require('./public/battle.js');
const { ZONES, GUARDIANS, CREATURES, CUP, HEROES, HERO_TEAM } = require('./public/creatures.js');
const no = () => 0.99,
  yes = () => 0;

// The story battle still plays out as written.
const s = storyBattle();
assert.strictEqual(s.incoming[0], 'Ink Wave');
assert.strictEqual(parse(s, 'hidro beem').move, 'Hydro Beam');
assert.strictEqual(parse(s, 'use all moves in one').move, 'Ocean Storm Frenzy');
assert.deepStrictEqual(parse(s, 'dodge all attacks'), { type: 'dodge' });
assert.ok(act(s, parse(s, 'dodge it with zip dash'), yes));
assert.strictEqual(s.team[0].hp, 150);
assert.strictEqual(s.foes[3].hp, 115);
act(s, parse(s, 'again'), yes);
assert.strictEqual(s.foes[3].hp, 80);
act(s, parse(s, 'ocean storm frenzy'), yes);
assert.strictEqual(s.over, 'win');
assert.ok(s.team[0].lv > 50, 'winning earns levels');

// Every trainer battle can be finished.
for (const make of [
  () => rematch('Robin', DEFAULT_TEAM),
  () => guardianBattle('cup', DEFAULT_TEAM),
  ...Object.keys(GUARDIANS).map(z => () => guardianBattle(z, DEFAULT_TEAM))
]) {
  const r = make();
  for (let i = 0; i < 300 && !r.over; i++) {
    const me = r.team[r.active];
    assert.ok(
      act(
        r,
        me.hp
          ? { type: 'attack', move: require('./public/data.js').KINDS[me.name].moves[1].name }
          : { type: 'switch', name: r.team.find(p => p.hp).name }
      )
    );
  }
  assert.ok(r.over, r.foe);
}

const n = newGame('rival', DEFAULT_TEAM, 'Max', yes);
assert.strictEqual(n.foe, 'Max');
assert.strictEqual(new Set(n.foes.map(f => f.name)).size, 4);
act(n, { type: 'attack', move: 'Ripple Ring' }, no);
assert.ok(n.incoming);

// Signature moves need full power, and use it up.
const q = wildBattle('Clankrab', DEFAULT_TEAM, 100);
assert.strictEqual(act(q, { type: 'attack', move: 'Ocean Storm Frenzy' }), false);
act(q, { type: 'brace' });
assert.strictEqual(q.power, 100);
assert.ok(act(q, { type: 'attack', move: 'Ocean Storm Frenzy' }));
assert.ok(q.power < 50);

// Lasting effects, timing and team-ups.
const { teamUp, EFFECTS } = require('./public/battle.js');
{
  const mk = () => {
    const b = wildBattle('Clankrab', HERO_TEAM, 100);
    b.power = 100;
    return b;
  };
  const f = mk();
  act(f, { type: 'attack', move: 'Undertow' }, yes);
  assert.strictEqual(f.foes[0].status.kind, 'freeze');
  assert.strictEqual(f.incoming, null);
  assert.ok(act(f, { type: 'dodge' }, no));
  assert.ok(f.incoming, 'thaws after one free turn');
  assert.strictEqual(f.foes[0].status, null);
  const b = mk();
  b.active = 3;
  act(b, { type: 'attack', move: 'Hammer Tail' }, yes);
  assert.strictEqual(b.foes[0].status.kind, 'burn');
  const hp = b.foes[0].hp;
  act(b, { type: 'brace' }, no);
  assert.ok(b.foes[0].hp < hp);
  b.foes[0].hp = 2;
  b.foes[0].status = { kind: 'burn', turns: 3 };
  act(b, { type: 'brace' }, no);
  assert.strictEqual(b.foes[0].hp, 1, 'a burn never knocks out a wild creature');
  const lost = timing => {
    const x = mk();
    act(x, { type: 'attack', move: 'Foam Spiral', timing }, no);
    return x.foes[0].max - x.foes[0].hp;
  };
  assert.ok(lost('perfect') > lost('good') && lost('good') > lost());
  const c = mk();
  act(c, { type: 'brace' }, no);
  const was = c.foes[0].hp;
  act(c, { type: 'dodge', timing: 'perfect' }, no);
  assert.ok(c.foes[0].hp < was, 'a perfect dodge strikes back');
  assert.strictEqual(c.last.timing, undefined);
  const d = mk(),
    duo = teamUp(d.team[0], d.team[3], d.foes[0]);
  assert.strictEqual(duo.move, 'Tidal Inferno');
  assert.ok(duo.effect > 1, 'the better matchup counts');
  assert.deepStrictEqual(parse(d, 'team up with cragmaw'), { type: 'team', name: 'Cragmaw' });
  assert.ok(act(d, { type: 'team', name: 'Cragmaw' }, no));
  assert.strictEqual(d.power, 0);
  d.power = 100;
  assert.strictEqual(act(d, { type: 'team', name: 'Cragmaw' }, no), false, 'once a battle');
  const e = mk();
  e.team[0].status = { kind: 'sleep', turns: 2 };
  const h0 = e.foes[0].hp;
  act(e, { type: 'attack', move: 'Undertow' }, no);
  assert.strictEqual(e.foes[0].hp, h0);
  assert.strictEqual(e.team[0].status, null);
  const g = guardianBattle('forest', HERO_TEAM);
  g.foes[0].hp = g.foes[0].max = 9999;
  for (let i = 0; i < 3; i++) act(g, { type: 'dodge' }, () => 0.5);
  assert.strictEqual(g.incoming[2], true, 'guardians charge up');
}

// Typed chains do everything that was typed.
{
  const mk = (power = 100) => {
    const b = wildBattle('Clankrab', HERO_TEAM, 100);
    b.power = power;
    b.incoming = ['Clang', 40];
    return b;
  };
  let c = mk();
  assert.deepStrictEqual(parse(c, 'dodge then attack'), { type: 'attack', move: 'Tidebreaker', dodge: true });
  let ev = act(c, parse(c, 'dodge then attack'), yes);
  assert.ok(ev.some(e => e.k === 'dodge') && ev.some(e => e.k === 'hit' && e.side === 1), 'both happen');
  c = mk();
  assert.deepStrictEqual(parse(c, 'dodge, foam spiral and then undertow'), {
    type: 'combo',
    setup: { type: 'dodge' },
    moves: ['Foam Spiral', 'Undertow']
  });
  ev = act(c, parse(c, 'dodge, foam spiral and then undertow'), () => 0.5);
  assert.strictEqual(ev.filter(e => e.k === 'hit' && e.side === 1).length, 2);
  c = mk();
  ev = act(c, parse(c, 'foam spiral undertow shell skip'), () => 0.5);
  assert.strictEqual(ev.filter(e => e.k === 'hit' && e.side === 1).length, 3);
  c = mk(0);
  c.incoming = null;
  ev = act(c, parse(c, 'foam spiral then undertow then shell skip'), no);
  assert.strictEqual(ev.filter(e => e.k === 'hit' && e.side === 1).length, 1, 'chains need power');
  c = mk();
  ev = act(c, parse(c, 'go cragmaw and use hammer tail'), no);
  assert.strictEqual(c.team[c.active].name, 'Cragmaw');
  assert.ok(c.foes[0].hp < c.foes[0].max);
  c = mk();
  c.team[0].hp = 60;
  c.incoming = ['Clang', 20];
  act(c, parse(c, 'potion then undertow'), no);
  assert.ok(c.team[0].hp > 60 && c.foes[0].hp < c.foes[0].max);
  c = mk();
  c.team[1].hp = 0;
  assert.ok(act(c, { type: 'revive', name: 'Voltflit' }, no));
  assert.strictEqual(c.team[1].hp, 75);
}

// Guardians' tricks can be beaten the way the tip says.
{
  const { TRICKS, TRICK_OF, SHOP, GEAR } = require('./public/creatures.js');
  for (const l of Object.values(TRICK_OF)) for (const k of l) assert.ok(TRICKS[k]);
  for (const i of [...Object.values(SHOP), ...Object.values(GEAR)]) assert.ok(i.price > 0 && i.text);
  const g = z => {
      const b = guardianBattle(z, HERO_TEAM);
      b.foes[0].hp = b.foes[0].max = b.team[0].hp = b.team[0].max = 9999;
      b.power = 100;
      b.incoming = ['Clang', 40];
      return b;
    },
    hurt = (b, a) => {
      const h = b.foes[0].hp;
      act(b, a, no);
      return h - b.foes[0].hp;
    },
    A = move => ({ type: 'attack', move });
  let b = g('forest');
  const soaked = hurt(b, A('Undertow'));
  hurt(b, A('Undertow'));
  assert.strictEqual(b.trick.n, 0);
  assert.ok(hurt(b, A('Undertow')) > soaked * 3);
  b = g('beach');
  const low = hurt(b, A('Undertow'));
  b.trick.n = 1;
  assert.ok(low > hurt(b, A('Undertow')));
  b = g('volcano');
  b.trick.n = 4;
  act(b, { type: 'brace' }, no);
  assert.strictEqual(b.trick.n, 1);
  assert.strictEqual(b.foes[0].status.kind, 'crack');
  b = g('volcano');
  b.incoming = null;
  b.trick.n = 3;
  act(b, { type: 'brace' }, no);
  assert.strictEqual(b.trick.n, 1, 'bracing vents even with nothing incoming');
  b = g('frost');
  const fresh = hurt(b, A('Undertow'));
  assert.ok(hurt(b, A('Undertow')) < fresh / 2);
  hurt(b, A('Foam Spiral'));
  assert.strictEqual(hurt(b, A('Undertow')), fresh);
}

// Bounties can always be done, and charms work.
{
  const { makeBounty, CHARMS, LOOT, RARITY, rankOf } = require('./public/creatures.js'),
    caught = new Set(Object.values(ZONES).flatMap(z => z.wild));
  let charms = 0;
  for (let i = 0; i < 600; i++) {
    const j = makeBounty(i % 45, i % 2 ? ['Sproutle', 'Water', 'Sea Pearl'] : []);
    assert.ok(j.coins > 0 && j.need > 0 && j.ask && j.target, JSON.stringify(j));
    if (j.kind === 'bring') assert.ok(caught.has(j.target));
    if (j.kind === 'loot') assert.ok(Object.values(LOOT).includes(j.target));
    if (j.charm) {
      charms++;
      assert.ok(CHARMS[j.charm]);
    }
  }
  assert.ok(charms > 200);
  for (const c of Object.values(CHARMS)) assert.ok(RARITY[c.tier]);
  assert.strictEqual(rankOf(0), 0);
  assert.strictEqual(rankOf(40), 5);
  const hurt = charm => {
    const b = wildBattle('Clankrab', [{ ...fighter('Brinkit', 50, 100), charm }], 100);
    b.incoming = ['Clang', 40];
    act(b, { type: 'attack', move: 'Foam Spiral' }, no);
    return [b.foes[0].max - b.foes[0].hp, b.team[0].hp];
  };
  const [d0, h0] = hurt(),
    [d1, h1] = hurt(CHARMS['Aurora Mantle']);
  assert.ok(d1 > d0 && h1 > h0);
}

globalThis.ZONES = ZONES;
// The story can be finished, and two-player battles always end.
{
  Object.assign(globalThis, require('./public/battle.js'));
  const {
      AREAS,
      HUSH,
      CHAPTERS,
      GIANTS,
      newDuel,
      duelAct,
      newRaid,
      raidAct,
      raidGiant,
      raidTurn
    } = require('./public/story.js'),
    P = globalThis.KINDS;
  for (const [id, a] of Object.entries(AREAS)) {
    for (const n of a.wild) assert.ok(CREATURES[n], n);
    for (const [n] of HUSH[id].team) assert.ok(P[n], n);
    assert.ok(CHAPTERS.some(c => c.boss === id));
    assert.ok(HUSH[id].team.every(([, lv]) => lv + HUSH[id].fresh > 5));
  }
  assert.strictEqual(CHAPTERS.filter(c => c.emblem).length, 4);
  for (const c of CHAPTERS) assert.ok(c.goal && c.lines.length);
  for (const g of Object.keys(GIANTS)) assert.ok(P[g], g);
  const d = newDuel(['A', 'B'], [HERO_TEAM.slice(0, 3), HERO_TEAM.slice(3)]);
  let n = 0;
  while (d.over === null && n++ < 200) {
    const a = d.teams[d.turn][d.active[d.turn]];
    assert.ok(duelAct(d, { type: 'attack', move: P[a.name].moves[1].name }, '', n % 5 ? '' : 'perfect'));
  }
  assert.ok(d.over !== null && n > 5, 'duel ' + n);
  const results = [];
  for (const boss of Object.keys(GIANTS))
    for (const size of [1, 2]) {
      let seed = 5;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
        r = newRaid(
          boss,
          HERO_TEAM.slice(0, size).map(x => fighter(x, 40)),
          rnd
        );
      let k = 0;
      while (!r.over && k++ < 300) {
        const i = raidTurn(r);
        if (i < 0) {
          raidGiant(r, k % 3 ? 'good' : 'perfect', rnd);
          continue;
        }
        const p = r.party[i],
          mate = r.party[1 - i],
          low = r.party.some(q => q.hp && q.hp < q.max * 0.45);
        assert.ok(
          raidAct(
            r,
            mate && !mate.hp
              ? { type: 'revive' }
              : !r.acted.length && mate && r.power.every(x => x >= 100)
                ? { type: 'together' }
                : low
                  ? { type: 'heal' }
                  : { type: 'attack', move: P[p.name].moves[2].name },
            'good'
          )
        );
      }
      results.push(r.over);
    }
  assert.ok(
    results.every(x => x === 'win'),
    results.join()
  );
  const lose = newRaid('Octember', [fighter('Brinkit', 40)]);
  let q = 0;
  while (!lose.over && q++ < 50) {
    raidAct(lose, { type: 'guard' });
    lose.guard = false;
    raidGiant(lose, '');
  }
  assert.strictEqual(lose.over, 'loss');
}

// Saves from before the renaming carry over, and typed names are left alone.
{
  const { renameSave, RENAMED, RENAMED_PEOPLE } = require('./public/renames.js');
  globalThis.foeMoves = require('./public/battle.js').foeMoves;
  for (const n of Object.values(RENAMED)) assert.ok(KINDS[n], n);
  for (const n of Object.values(RENAMED_PEOPLE).slice(0, 7)) assert.ok(require('./public/data.js').REMATCH[n], n);
  const old = {
      player: 'Ash',
      rival: 'Gary',
      friends: ['Pikachu', 'Jo', 'Kit'],
      team: ['Vaporeon', 'Pikachu', 'Sproutle'],
      caught: ['Celebi'],
      level: { Vaporeon: 61 },
      hp: { Pikachu: 10 },
      owners: { 'Thunder Boom': 'Gengar' },
      worn: { Charizard: 'Tiger Ribbon' },
      gifts: ['Umbreon to Sam'],
      made: [{ name: 'Zorp', type: 'Psychic' }],
      jobs: [{ kind: 'beat', target: 'Psychic' }],
      records: [
        { foe: 'Gary', result: 'Victory' },
        { foe: 'Max', result: 'Defeat' }
      ],
      battle: {
        foe: 'Gary',
        idx: 0,
        active: 0,
        power: 50,
        over: null,
        foes: [{ name: 'Umbreon', hp: 80, max: 150, lv: 50, xp: 0 }],
        team: [{ name: 'Vaporeon', hp: 150, max: 150, lv: 50, xp: 0 }],
        incoming: ['Dark Pulse', 40],
        last: { type: 'attack', move: 'Quick Attack' },
        log: ['Vaporeon used Quick Attack!']
      }
    },
    now = renameSave(JSON.parse(JSON.stringify(old)));
  assert.deepStrictEqual(
    [now.player, now.rival, now.friends[0], now.made[0].type, now.jobs[0].target],
    ['Ash', 'Gary', 'Pikachu', 'Psychic', 'Psychic']
  );
  assert.deepStrictEqual(
    [now.team, now.caught, now.level, now.hp, now.owners, now.worn, now.gifts],
    [
      ['Rippletail', 'Fizzwick', 'Sproutle'],
      ['Amberlume'],
      { Rippletail: 61 },
      { Fizzwick: 10 },
      { 'Thunder Boom': 'Gigglegloom' },
      { Kilnhorn: 'Tiger Ribbon' },
      ['Inkfeather to Sam']
    ]
  );
  assert.deepStrictEqual(
    now.records.map(r => r.foe),
    ['Jasper', 'Max']
  );
  assert.deepStrictEqual(
    [now.battle.foe, now.battle.foes[0].name, now.battle.incoming, now.battle.last, now.battle.log[0]],
    ['Jasper', 'Inkfeather', ['Ink Wave', 40], null, 'Rippletail used Quick Attack!']
  );
  assert.ok(act(now.battle, { type: 'dodge' }, yes), 'the carried-over battle can be played on');
  assert.strictEqual(renameSave(now), now);
  assert.ok(!/Pok[eé]mon/i.test(JSON.stringify([KINDS, require('./public/story.js').CHAPTERS])));
}

// Normal creatures: every way of growing up works, and leaning offers sensible choices.
{
  const { GROWN, leanings, TUMBLE_FORMS, LAND_TYPE, AREAS } = {
    ...require('./public/creatures.js'),
    ...require('./public/story.js')
  };
  const { PARTS } = require('./public/maker.js');
  for (const [type, change] of Object.entries(GROWN)) {
    assert.ok(CREATURES[TUMBLE_FORMS[type][0]].type === type);
    for (const [k, v] of Object.entries(change)) assert.ok(k[0] === 'c' ? /^#/.test(v) : PARTS[k].options[v], type + k);
  }
  for (const z of [...Object.keys(ZONES), ...Object.keys(AREAS), 'stadium']) assert.ok(GROWN[LAND_TYPE[z]], z);
  assert.deepStrictEqual(leanings({ Fire: 2, Dark: 5, Water: 1, Ghost: 3, Steel: 1, asked: 9 }), [
    'Dark',
    'Ghost',
    'Fire',
    'Water'
  ]);
  assert.strictEqual(leanings().length, 3);
  for (const n of Object.keys(CREATURES))
    assert.deepStrictEqual([matchup('Tumblekin', n), matchup(n, 'Tumblekin')], [1, 1], n);
}

// The world keeps up with the team, however strong it gets.
{
  const G = require('./public/challenge.js'),
    { CHARMS, AREAS, CAVES } = { ...require('./public/creatures.js'), ...require('./public/story.js') };
  for (const id of [...Object.keys(ZONES), ...Object.keys(CAVES), ...Object.keys(AREAS)]) {
    assert.ok(Number.isFinite(G.LAND_STEP[id]), id);
    assert.deepStrictEqual(G.landLevels(id, [30, 40], 5), [30, 40], 'a young team meets the usual levels');
    const [lo, hi] = G.landLevels(id, [30, 40], 92);
    assert.ok(lo >= 75 && hi <= 120 && hi > lo, `${id} ${lo}-${hi}`);
  }
  assert.ok(G.landLevels('sky', [1, 2], 90)[0] > G.landLevels('meadow', [1, 2], 90)[1], 'further from town is harder');
  assert.ok(G.landLevels('frost', [1, 2], 90, 'fierce')[0] > G.landLevels('frost', [1, 2], 90, 'relaxed')[0]);
  assert.strictEqual(
    G.wildLevel('frost', [34, 34], 92, 'matched', () => 0),
    34,
    'some stay young and easy to catch'
  );
  assert.strictEqual(G.teamPower([90, 92, 94, 5, 6]), 92);
  assert.deepStrictEqual(
    G.raiseTeam(
      [
        ['A', 40],
        ['B', 46]
      ],
      10
    ),
    [
      ['A', 40],
      ['B', 46]
    ]
  );
  assert.deepStrictEqual(
    G.raiseTeam(
      [
        ['A', 40],
        ['B', 46]
      ],
      92
    ),
    [
      ['A', 89],
      ['B', 95]
    ]
  );
  // at level 92 with every upgrade and a legendary charm, even the biggest move can't end it in one go
  for (const n of HERO_TEAM) {
    const b = wildBattle('Tidalotter', [{ ...fighter(n, 92), charm: CHARMS['Crown of Embers'] }], 92);
    b.gear = { power: 5, guard: 5 };
    b.power = 100;
    act(b, { type: 'attack', move: KINDS[n].moves.at(-1).name, timing: 'perfect' }, no);
    if (matchup(n, 'Tidalotter') <= 1) assert.ok(b.foes[0].hp > 0, n);
  }
  const m = wildBattle('Fortclaw', HERO_TEAM, 95, 'frost', true);
  assert.ok(m.mighty && m.foes[0].max > wildBattle('Fortclaw', HERO_TEAM, 95).foes[0].max);
}

// Mastery stars: earned from XP at level 100, and worth having without breaking the balance.
{
  const M = require('./public/mastery.js'),
    all = M.STAR_XP.reduce((a, b) => a + b, 0);
  assert.deepStrictEqual(M.starProgress(0), { stars: 0, xp: 0, need: M.STAR_XP[0] });
  assert.deepStrictEqual(M.starProgress(M.STAR_XP[0] + 5), { stars: 1, xp: 5, need: M.STAR_XP[1] });
  assert.deepStrictEqual(M.starProgress(all * 3), { stars: 5, xp: 0, need: 0 });
  assert.deepStrictEqual(M.masteryOf(), { hit: 0, health: 1, power: 0 });
  const win = lv => {
    const b = wildBattle('Clankrab', [{ ...fighter('Brinkit', lv), starXp: 100 }, fighter('Voltflit', lv)], 100);
    b.foes[0].hp = 1;
    act(b, { type: 'attack', move: 'Undertow' }, no);
    return b.team;
  };
  const [a, c] = win(100);
  assert.strictEqual(a.lv, 100);
  assert.ok(a.starXp > 100 && c.starXp > 0 && c.starXp < a.starXp, 'both earn, the fighter most');
  assert.strictEqual(win(60)[0].starXp, 100, 'only at level 100');
  const hit = mastery => {
    const b = wildBattle('Clankrab', [{ ...fighter('Brinkit', 100), mastery }], 110);
    b.gear = { power: 5, guard: 5 };
    b.power = 100;
    act(b, { type: 'attack', move: 'Ocean Storm Frenzy', timing: 'perfect' }, no);
    return [b.foes[0].max - b.foes[0].hp, b.foes[0].hp];
  };
  const might = M.masteryOf(Array(5).fill('might'));
  assert.ok(hit(might)[0] > hit()[0], 'Might hits harder');
  assert.ok(hit(might)[1] > 0, 'but still cannot end a matched battle in one hit');
}

// The league: the ladder always holds 100 people, can be climbed to the top, and every opponent is a fair match.
{
  globalThis.CREATURES = CREATURES;
  const G = require('./public/league.js'),
    { leagueBattle } = require('./public/battle.js');
  let seed = 3;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  assert.strictEqual(Object.keys(G.ROSTER).length, 99);
  assert.strictEqual(new Set(Object.values(G.ROSTER).map(t => t.name)).size, 99, 'every name is different');
  const L = G.newLeague(),
    seen = new Set();
  let matches = 0;
  assert.strictEqual(G.rankIn(L), 100);
  while (G.rankIn(L) > 8 && matches++ < 300) {
    const list = G.pickRivals(L, rnd);
    assert.ok(list.length, 'somebody to battle at ' + G.rankIn(L));
    for (const r of list) assert.ok(G.ROSTER[r.id] && seen.add(r.kind), r.kind);
    const before = G.rankIn(L),
      r = list.at(-1),
      done = G.settle(L, r.id, rnd() < 0.7, rnd);
    seen.add(r.kind);
    assert.strictEqual(new Set(L.order).size, 100);
    if (r.kind !== 'promotion')
      assert.strictEqual(G.classOf(done.rank), G.classOf(before), 'only a promotion match changes class');
  }
  assert.ok(matches < 120 && matches > 12, 'about the right length: ' + matches);
  for (const k of ['safe', 'fair', 'bold', 'promotion']) assert.ok(seen.has(k), k);
  assert.deepStrictEqual(L.passed, [1, 2, 3]);
  // nobody else ever takes the Grey Lantern's place
  assert.strictEqual(G.rankIn(L, 's0'), 1);
  for (const lv of [5, 20, 50, 95])
    for (const id of ['t40', 't70', 's9', 's3', 's0']) {
      const levels = Array(G.matchSize(G.rankIn(L, id), 3)).fill(lv),
        foes = G.leagueTeam(L, id, levels),
        b = leagueBattle(G.ROSTER[id], foes, HERO_TEAM.slice(0, levels.length), G.leagueRules(L, id));
      assert.strictEqual(new Set(foes.map(f => f[0])).size, levels.length);
      for (const [n, l] of foes) assert.ok(KINDS[n] && Math.abs(l - lv) <= 9 && l >= 3, `${n} ${l} against ${lv}`);
      for (let i = 0; i < 400 && !b.over; i++) {
        const me = b.team[b.active];
        assert.ok(
          act(
            b,
            me.hp
              ? { type: 'attack', move: KINDS[me.name].moves[2].name }
              : { type: 'switch', name: b.team.find(p => p.hp).name }
          )
        );
      }
      assert.ok(b.over, id);
    }
  const duo = leagueBattle(G.ROSTER.s9, G.leagueTeam(L, 's9', [50, 50, 50]), HERO_TEAM.slice(0, 3), { duo: true });
  duo.foes.forEach(f => (f.hp = f.max = 9999));
  for (let i = 0; i < 3; i++) act(duo, { type: 'dodge' }, () => 0.5);
  assert.ok(duo.foeTeamed && duo.incoming[2], 'Gold rivals team up once');
  for (let i = 0; i < 20; i++) {
    const cup = G.newCup(L, rnd);
    assert.strictEqual(new Set(cup.rounds[0]).size, 8);
    assert.ok(G.cupRival(cup) !== 's0');
    G.cupAdvance(cup, rnd);
    G.cupAdvance(cup, rnd);
    assert.strictEqual(G.cupRival(cup), 's0', 'the final is always against the Grey Lantern');
    assert.strictEqual(G.cupAdvance(cup, rnd), true);
  }
  G.newSeason(L);
  assert.deepStrictEqual([G.rankIn(L), L.order.length, L.season], [50, 100, 2]);
}

// The creature maker always produces something playable, whatever it is given.
{
  const { homemadeMoves, borrowable, checkMade, addMade, SLOTS, TYPE_COLOURS, FIRST } = require('./public/maker.js');
  for (const type of Object.keys(TYPE_COLOURS))
    for (const slot of Object.keys(SLOTS)) {
      assert.strictEqual(homemadeMoves(type, slot).length, 3);
      assert.ok(borrowable(type, slot).length, type + slot);
    }
  assert.strictEqual(checkMade({ name: '<', type: 'Fire' }), null);
  assert.strictEqual(checkMade({ name: 'Zed', type: 'Cheese' }), null);
  const odd = checkMade({
    name: 'Zorp<b>',
    type: 'Fire',
    look: { body: 'nonsense', c1: 'red" onload' },
    moves: [{ name: '<img>', fx: 'x' }]
  });
  assert.strictEqual(odd.look.body, 'round');
  assert.ok(/^#/.test(odd.look.c1));
  assert.ok(!/[<>]/.test(JSON.stringify(odd)));
  assert.strictEqual(odd.moves.length, 4);
  addMade(odd);
  const b = wildBattle('Clankrab', [odd.name], 60);
  b.power = 100;
  assert.ok(act(b, { type: 'attack', move: odd.moves[3].name }, no));
  assert.ok(b.foes[0].hp < b.foes[0].max);
  assert.ok(act(wildBattle(odd.name, HERO_TEAM, 10), { type: 'capture' }, yes));
  for (let i = 0; i < 30; i++) assert.ok(!newGame('rival', HERO_TEAM, 'R').foes.some(f => f.name === odd.name));
  assert.strictEqual(newGame('rival', ['Moonhoot'], 'R').foes.length, 2);
  for (const n of Object.keys(FIRST)) assert.ok(CREATURES[n]);
  delete globalThis.KINDS[odd.name];
}

// Rare visitors are real creatures, never on rivals' teams, and each brings its own move.
{
  const { VISITS } = require('./public/creatures.js');
  const list = Object.values(VISITS);
  assert.strictEqual(new Set(list.map(v => v.scroll)).size, 5);
  for (const v of list) {
    assert.ok(CREATURES[v.name].rare, v.name);
    assert.ok(ZONES[v.zone]);
    assert.ok(!Object.values(globalThis.KINDS).some(p => p.moves.some(m => m.name === v.scroll)));
    assert.ok(act(wildBattle(v.name, HERO_TEAM, 50, v.zone), { type: 'brace' }, no));
  }
  for (let i = 0; i < 40; i++) assert.ok(!newGame('rival', HERO_TEAM, 'R').foes.some(f => CREATURES[f.name]?.rare));
}

// Types matter.
assert.strictEqual(matchup('Finnip', 'Cindram'), 1.5);
assert.strictEqual(matchup('Cindram', 'Finnip'), 0.7);

// Catching.
const w = wildBattle('Sproutle', DEFAULT_TEAM, 20);
assert.deepStrictEqual(parse(w, 'throw an orb'), { type: 'capture' });
act(w, { type: 'capture' }, no);
assert.strictEqual(w.over, null);
const odds = catchChance(w);
act(w, { type: 'attack', move: 'Ripple Ring' }, no);
assert.ok(catchChance(w) > odds);
act(w, { type: 'capture' }, yes);
assert.strictEqual(w.over, 'caught');

// Health carries over, and fainted members are skipped.
const h = wildBattle('Finnip', [fighter('Fizzwick', 50, 0), fighter('Gigglegloom', 50, 40)], 10);
assert.strictEqual(h.active, 1);
act(h, { type: 'potion' }, no);
assert.ok(h.team[1].hp > 40);

// The adventure only mentions creatures that exist.
for (const name of [
  ...Object.values(ZONES).flatMap(z => [...z.wild, z.legend || z.wild[0]]),
  ...[...Object.values(GUARDIANS), CUP].flatMap(g => g.team.map(x => x[0])),
  ...Object.values(CREATURES)
    .map(c => c.grows?.[0])
    .filter(Boolean)
])
  assert.ok(CREATURES[name], name);

// The new team: six creatures, each with a way to dodge and a signature move, able to finish a battle.

assert.strictEqual(HERO_TEAM.length, 6);
for (const n of HERO_TEAM) {
  assert.ok(
    KINDS[n].moves.some(m => m.special),
    n
  );
  assert.ok(
    KINDS[n].moves.some(m => m.dodges),
    n
  );
  assert.ok(HEROES[n].style);
}
const hb = storyBattle(HERO_TEAM);
act(hb, { type: 'attack', move: 'Ocean Storm Frenzy' }, yes);
assert.strictEqual(hb.over, 'win');

// Quests, caves and treasure all point at things that exist.
const { QUESTS, CHESTS, CAVES } = require('./public/creatures.js'),
  { train } = require('./public/battle.js');
assert.strictEqual(new Set(CHESTS.map(c => c.id)).size, CHESTS.length);
for (const c of CHESTS) assert.ok(c.in ? CAVES[c.in] : Number.isFinite(c.x + c.z), c.id);
for (const c of Object.values(CAVES)) for (const n of c.wild) assert.ok(CREATURES[n], n);
for (const id of Object.keys(CAVES))
  assert.ok(
    CHESTS.some(c => c.in === id),
    id
  );
for (const [id, q] of Object.entries(QUESTS)) {
  assert.ok(q.ask && q.hint && q.done, id);
  if (q.kind === 'chest')
    assert.ok(
      CHESTS.some(c => c.id === q.chest),
      id
    );
  if (q.kind === 'collect') assert.ok(q.spots.length >= q.need);
}
const tp = fighter('Brinkit', 50);
assert.ok(train(tp, 700));
assert.strictEqual(tp.lv, 52);
assert.strictEqual(tp.hp, tp.max);

(async () => {
  const { reply } = require('./ai');
  delete process.env.DEEPSEEK_API_KEY;
  assert.strictEqual((await reply({ moves: ['Sharp Peck'] })).ai, false);
  process.env.DEEPSEEK_API_KEY = 'test-only';
  const answer = move => async () => ({
    ok: true,
    json: async () => ({ choices: [{ message: { content: JSON.stringify({ move, line: 'Ha!' }) } }] })
  });
  global.fetch = answer('Sharp Peck');
  assert.deepStrictEqual(await reply({ moves: ['Sharp Peck'] }), { ai: true, move: 'Sharp Peck', line: 'Ha!' });
  global.fetch = answer('Cheat Beam');
  assert.strictEqual((await reply({ moves: ['Sharp Peck'] })).ai, false);
  global.fetch = answer('ignored');
  assert.deepStrictEqual(await reply({ moves: [], over: 'win' }), { ai: true, move: null, line: 'Ha!' });
  const { inventMoves } = require('./ai');
  global.fetch = async () => ({
    ok: true,
    json: async () => ({
      choices: [
        {
          message: {
            content: JSON.stringify({
              moves: [
                { name: 'Glitter <b>Bomb', text: 'Boom', fx: 'Fire' },
                { name: 'x' },
                { name: 'Sock Storm', text: 'Socks!', fx: 'Cheese' }
              ]
            })
          }
        }
      ]
    })
  });
  const made = await inventMoves({ type: 'Fire', slot: 'quick', idea: 'glitter' });
  assert.ok(made.ai);
  assert.deepStrictEqual(
    made.moves.map(m => [m.name, m.fx]),
    [
      ['Glitter bBomb', 'Fire'],
      ['Sock Storm', null]
    ]
  );
  console.log('All battle tests passed');
})().catch(e => {
  console.error(e);
  process.exit(1);
});
