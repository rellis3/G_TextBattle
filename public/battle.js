// Battle engine. No page code here, so it can be tested with Node.
const D = (() => {
  if (typeof module === 'undefined')
    return { extraHealth, extraForce, KINDS, FOE_MOVES, REMATCH, STRONG, ZONES, GUARDIANS, CUP, TRICKS, TRICK_OF };
  const data = require('./data.js');
  globalThis.KINDS = data.KINDS;
  return { ...data, ...require('./creatures.js'), ...require('./challenge.js') };
})();
const DEFAULT_TEAM = ['Rippletail', 'Fizzwick', 'Gigglegloom', 'Kilnhorn', 'Cloudrake', 'Anvilback'];
const CHAMPION_LEVEL = 50,
  TOP_LEVEL = 100,
  POWER_STEP = 34;
const maxHp = lv => 50 + lv * 2; // level 50 = 150 HP
const xpNeeded = lv => 20 + lv * 6;
const fighter = (name, lv = CHAMPION_LEVEL, hp = maxHp(lv), xp = 0) => ({
  name,
  lv,
  xp,
  max: maxHp(lv),
  hp: Math.min(hp, maxHp(lv))
});
const squad = team => team.map(p => (typeof p === 'string' ? fighter(p) : Array.isArray(p) ? fighter(...p) : { ...p }));

function battle(foe, foes, team, extra = {}) {
  const mine = squad(team);
  return {
    foe,
    foes: squad(foes).map(f => {
      const max = Math.round(f.max * D.extraHealth(f.lv, extra.wild) * (extra.mighty ? 1.5 : 1));
      return { ...f, max, hp: Math.min(max, Math.round((f.hp / f.max) * max)) };
    }),
    idx: 0,
    team: mine,
    active: Math.max(
      0,
      mine.findIndex(p => p.hp)
    ),
    power: 67,
    incoming: null,
    last: null,
    over: null,
    hard: false,
    log: [],
    ...extra
  };
}

// The story battle: it starts part-way through, with Jasper down to his last creature.
function storyBattle(team = DEFAULT_TEAM) {
  const s = battle('Jasper', ['Shellspout', 'Flarewool', 'Ampjack', 'Inkfeather'], team, {
    idx: 3,
    power: 100,
    incoming: ['Ink Wave', 40],
    place: 'stadium'
  });
  s.foes.slice(0, 3).forEach(f => (f.hp = 0));
  s.log = [
    'Rippletail hit Shellspout with Zip Dash (35), Zip Dash (35) and Hydro Beam (70). Shellspout fainted!',
    'Rippletail dodged Wool Blaze, Spark Sprint and Hot Hoof, then Ocean Storm Frenzy knocked out Flarewool (150).',
    'Ocean Storm Frenzy knocked out Ampjack (150).',
    'Jasper: “I’m bringing out my strongest friend… GO, INKFEATHER!” 🌙',
    'Jasper: “INKFEATHER, USE INK WAVE!” 🌑\nA dark wave races towards you. Your move!'
  ];
  return s;
}

// A completely new game. "rival" is the AI opponent with a random team; other names are rematches.
function newGame(who, team, rivalName, rand = Math.random) {
  if (who !== 'rival') return rematch(who, team);
  const pool = Object.keys(D.KINDS).filter(
      n => D.KINDS[n].stage !== 3 && !D.KINDS[n].rare && !D.KINDS[n].made && !D.KINDS[n].boss
    ),
    picks = [];
  const most = Math.min(4, team.length + 1);
  while (picks.length < most) picks.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  const name = rivalName || 'AI Rival',
    best = Math.max(...squad(team).map(p => p.lv));
  const s = battle(
    name,
    picks.map((n, i) => [n, Math.max(5, best - 3 + i)]),
    team
  );
  s.log.push(`${name}: “A brand new battle! Go, ${picks[0]}!”`);
  return s;
}

function rematch(who, team, foes = D.REMATCH[who]) {
  const s = battle(who, foes, team, { place: 'stadium' });
  s.log.push(`${who}: “A rematch, Champion! Go, ${s.foes[0].name}!”`);
  return s;
}

function newTrick(s) {
  const list = s.tricks || D.TRICK_OF[s.prize],
    kind = list && list[s.idx % list.length];
  s.trick = kind ? { kind, n: kind === 'shield' ? 2 : 0, t: 0 } : null;
}
// Moves the guardian's trick on by one turn.
function turnTrick(s, events) {
  const k = s.trick;
  if (!k) return;
  const tell = text => events.push({ k: 'trick', trick: { ...k }, text });
  k.t++;
  if (k.kind === 'shield' && !k.n) {
    if (++k.wait >= 3) {
      k.n = 2;
      k.wait = 0;
      tell('🌿 The thorns grow back!');
    }
  }
  if (k.kind === 'tide' && k.t % 2 === 0) {
    k.n = 1 - k.n;
    tell(k.n ? '🌊 High tide! Look out!' : '🏖️ Low tide! Now’s the time to attack!');
  }
  if (k.kind === 'heat' && k.n < 4) {
    k.n++;
    tell(k.n > 3 ? '🔥 The forge is roaring! Brace!' : `♨️ The forge is heating up (${k.n} of 4).`);
  }
}
function guardianBattle(zone, team, raise = foes => foes) {
  const g = zone === 'cup' ? D.CUP : D.GUARDIANS[zone];
  const s = battle(g.name, raise(g.team), team, { place: zone === 'cup' ? 'stadium' : zone, prize: zone });
  newTrick(s);
  s.log.push(`${g.name}: “Go, ${s.foes[0].name}!”`);
  return s;
}

// A match in the Skybell League. Everyone fights at full health, and it doesn't tire your team out afterwards.
function leagueBattle(who, foes, team, extra) {
  const s = battle(who.name, foes, team, { league: true, style: who.style, ...extra });
  newTrick(s);
  s.log.push(`${who.name}: “${who.line}”`);
  return s;
}

// One of the Quiet Order, in the story.
function hushBattle(id, boss, team) {
  const s = battle(boss.name, boss.team, team, { place: id, prize: 'hush:' + id });
  s.log.push(`${boss.name}: “Go, ${s.foes[0].name}!”`);
  return s;
}

// A wild creature met in the world. It can be caught with a capture orb.
// A mighty one is bigger, much healthier, and carries better prizes.
function wildBattle(species, team, lv = CHAMPION_LEVEL, place = 'meadow', mighty = false) {
  const s = battle('Wild', [[species, lv]], team, { wild: true, place, mighty });
  s.log.push(mighty ? `A MIGHTY ${species} blocks the way!` : `A wild ${species} appeared!`);
  return s;
}
function catchChance(s, star) {
  const f = s.foes[s.idx],
    rare = D.KINDS[f.name].stage || 1;
  return Math.min(
    0.95,
    (0.25 + 0.7 * (1 - f.hp / f.max) + (stuck(f) ? 0.2 : f.status ? 0.1 : 0)) *
      (star ? 1.6 : 1) *
      [1, 1, 0.85, 0.6][rare]
  );
}

// Strong moves can leave a lasting effect, decided by the attacker's type.
const EFFECTS = {
  burn: { name: 'Burned', turns: 3, start: 'is burning!' },
  shock: { name: 'Shocked', turns: 3, start: 'is crackling with static!' },
  sleep: { name: 'Asleep', turns: 2, start: 'fell asleep!' },
  freeze: { name: 'Frozen', turns: 1, start: 'is frozen solid!' },
  crack: { name: 'Cracked', turns: 3, start: 'has its guard cracked open!' }
};
const EFFECT_OF = {
  Fire: 'burn',
  Electric: 'shock',
  Water: 'freeze',
  Grass: 'sleep',
  Psychic: 'sleep',
  Ghost: 'sleep',
  Dark: 'crack',
  Steel: 'crack',
  Dragon: 'crack'
};
const effectOf = (name, move) =>
  move.special || (move.dmg >= 55 && !move.dodges) ? EFFECT_OF[D.KINDS[name].type] : null;
const stuck = p => p.status?.kind === 'sleep' || p.status?.kind === 'freeze';

// Two creatures attack as one: the name blends their types, and the better matchup counts.
const DUO = {
  Fire: ['Blazing', 'Inferno'],
  Water: ['Tidal', 'Tempest'],
  Electric: ['Thunder', 'Voltage'],
  Ghost: ['Haunted', 'Nightmare'],
  Dark: ['Midnight', 'Eclipse'],
  Grass: ['Wildwood', 'Overgrowth'],
  Psychic: ['Cosmic', 'Daydream'],
  Steel: ['Iron', 'Avalanche'],
  Dragon: ['Skyborne', 'Cyclone'],
  Normal: ['Mighty', 'Stampede']
};
function teamUp(me, partner, foe) {
  const a = D.KINDS[me.name].type,
    b = D.KINDS[partner.name].type,
    best = matchup(partner.name, foe.name) > matchup(me.name, foe.name) ? partner : me;
  return {
    move: a === b ? `Double ${DUO[a][1]}` : `${DUO[a][0]} ${DUO[b][1]}`,
    types: [a, b],
    ...damage({ ...best, lv: Math.round((me.lv + partner.lv) / 2) }, foe, 175, true)
  };
}

function matchup(attacker, defender) {
  const a = D.KINDS[attacker].type,
    d = D.KINDS[defender].type;
  return D.STRONG[a]?.includes(d) ? 1.5 : (a === d && a !== 'Normal') || D.STRONG[d]?.includes(a) ? 0.7 : 1;
}
// Signature moves are never weakened, so they always feel special.
function damage(from, to, base, special) {
  const effect = special ? Math.max(1, matchup(from.name, to.name)) : matchup(from.name, to.name);
  return {
    amount: Math.max(
      1,
      Math.round(
        base *
          (0.5 + from.lv / 100) *
          effect *
          (to.status?.kind === 'crack' ? 1.25 : 1) *
          (from.status?.kind === 'burn' ? 0.85 : 1)
      )
    ),
    effect
  };
}

function foeMoves(name) {
  return D.FOE_MOVES[name] || D.KINDS[name].moves.filter(x => !x.special).map(x => [x.name, Math.min(x.dmg, 45)]);
}
function foeChooses(s, rand, events) {
  const f = s.foes[s.idx],
    st = f.status,
    note = text => events.push({ k: 'say', text });
  s.turn = (s.turn || 0) + 1;
  s.incoming = null;
  turnTrick(s, events);
  if (stuck(f) && st.turns <= 0) {
    f.status = null;
    events.push({
      k: 'status',
      side: 1,
      kind: null,
      text: `${f.name} ${st.kind === 'sleep' ? 'woke up' : 'thawed out'}!`
    });
  } else if (stuck(f)) {
    st.turns--;
    note(st.kind === 'sleep' ? `💤 ${f.name} is fast asleep. Free hit!` : `🧊 ${f.name} can’t move. Free hit!`);
    return;
  }
  if (st?.kind === 'shock' && rand() < 0.35) {
    note(`⚡ ${f.name} is too shocked to attack!`);
    return;
  }
  // Guardians save up for a big one. Dodge it or brace!
  // From Gold upwards, league rivals bring out a second creature for one joint attack.
  const mate = s.duo && !s.foeTeamed && s.turn >= 3 && s.foes.find(p => p !== f && p.hp);
  if (mate) {
    s.foeTeamed = true;
    s.incoming = [teamUp(f, mate, s.team[s.active]).move, 72, true];
    note(`${f.name} and ${mate.name} are getting ready to attack together!`);
    return;
  }
  const big = (s.prize || s.boss) && s.turn % 4 === 3 && D.KINDS[f.name].moves.find(m => m.special);
  if (big) {
    s.incoming = [big.name, 68, true];
    s.lastFoe = big.name;
    note(`${f.name} is gathering all its power!`);
    return;
  }
  const all = foeMoves(s.foes[s.idx].name),
    options = all.length > 1 ? all.filter(x => x[0] !== s.lastFoe) : all;
  s.incoming = options[Math.floor(rand() * options.length)];
  s.lastFoe = s.incoming[0];
}

// Adds XP and works out any new levels. Returns true if the fighter levelled up.
function train(p, amount) {
  if (p.lv >= TOP_LEVEL) return false;
  p.xp += amount;
  const before = p.lv;
  while (p.lv < TOP_LEVEL && p.xp >= xpNeeded(p.lv)) {
    p.xp -= xpNeeded(p.lv);
    p.lv++;
  }
  if (p.lv > before) {
    const was = p.max;
    p.max = maxHp(p.lv);
    if (p.hp) p.hp += p.max - was;
  }
  return p.lv > before;
}

function gainXp(s, foe, events) {
  const amount = Math.round((foe.lv * 5 + 20) * (s.mighty ? 2 : s.wild ? 1 : 1.4));
  s.team.forEach((p, i) => {
    if (!p.hp) return;
    if (p.lv >= TOP_LEVEL) {
      p.starXp = (p.starXp || 0) + (i === s.active ? amount : Math.round(amount / 2));
      if (i === s.active) events.push({ k: 'xp', text: `${p.name} earned ${amount} mastery XP!` });
      return;
    }
    const up = train(p, i === s.active ? amount : Math.round(amount / 2));
    if (i === s.active) events.push({ k: 'xp', text: `${p.name} gained ${amount} XP!` });
    if (up)
      events.push({
        k: 'level',
        name: p.name,
        active: i === s.active,
        lv: p.lv,
        text: `⭐ ${p.name} grew to level ${p.lv}!`
      });
  });
}

// action: {type:'attack', move, dodge, timing} | {type:'combo', setup, moves} | {type:'team', name} | dodge | brace | capture | potion | {type:'switch', name}
// Returns false if it can't be done, or the list of things that happened, in order, for the page to act out.
function act(s, action, rand = Math.random) {
  if (s.over || !action) return false;
  const me = s.team[s.active],
    foe = s.foes[s.idx],
    inc = s.incoming,
    events = [];
  const move = action.type === 'attack' && D.KINDS[me.name].moves.find(x => x.name === action.move);
  const target = action.type === 'switch' ? s.team.findIndex(p => p.name === action.name) : -1;
  if (action.type === 'combo') {
    const go = action.setup,
      who = go?.type === 'switch' ? s.team.find(p => p.name === go.name) : me,
      has = who && action.moves.map(n => D.KINDS[who.name].moves.find(m => m.name === n));
    if (!me.hp && go?.type !== 'switch') return false;
    if (
      !who?.hp ||
      (go?.type === 'switch' && who === me) ||
      !has.length ||
      has.some(m => !m || (m.special && s.power < 100))
    )
      return false;
    if (go?.type === 'potion' && me.hp >= me.max && !me.status) return false;
  } else if (action.type === 'revive') {
    const p = s.team.find(q => q.name === action.name);
    if (!p || p.hp || !me.hp) return false;
  } else if (action.type === 'switch') {
    if (target < 0 || target === s.active || !s.team[target].hp) return false;
  } else if (!me.hp) return false;
  if (action.type === 'attack' && (!move || (move.special && s.power < 100))) return false;
  const partner = action.type === 'team' && s.team.find(p => p.name === action.name && p !== me && p.hp);
  if (action.type === 'team' && (!partner || s.teamed || s.power < 100)) return false;
  if (action.type === 'capture' && !s.wild) return false;
  if (action.type === 'potion' && me.hp >= me.max && !me.status) return false;

  const say = text => events.push({ k: 'say', text });
  const charge = n => {
    s.power = Math.min(100, s.power + n);
  };
  // A well-timed tap makes a hit land harder. Missing it costs nothing.
  const perfect = action.timing === 'perfect',
    timed = perfect ? 1.3 : action.timing === 'good' ? 1.12 : 1;
  const afflict = (side, kind, odds) => {
    const p = side ? foe : s.team[s.active];
    if (!kind || !p.hp || p.status || rand() >= odds) return;
    p.status = { kind, turns: EFFECTS[kind].turns };
    events.push({ k: 'status', side, kind, text: `${p.name} ${EFFECTS[kind].start}` });
  };
  const strike = (move, hit, extra = {}) => {
    const k = s.trick;
    let note = '';
    hit.amount = Math.round(
      hit.amount *
        (1 +
          0.05 * (s.gear?.power || 0) +
          ((s.team[s.active].charm?.hit || 0) + (s.team[s.active].mastery?.hit || 0)) / 100)
    );
    if (k?.kind === 'shield' && k.n) {
      if (extra.special) {
        k.n = 0;
        hit.amount = Math.round(hit.amount * 0.6);
      } else {
        k.n--;
        hit.amount = Math.ceil(hit.amount * 0.25);
      }
      if (!k.n) k.wait = 0;
      note = k.n ? ' One layer of thorns left!' : ' The thorns are gone!';
    }
    if (k?.kind === 'tide') hit.amount = Math.round(hit.amount * (k.n ? 0.7 : 1.4));
    if (k?.kind === 'mirror') {
      if (move && move.name === k.last) {
        hit.amount = Math.ceil(hit.amount * 0.4);
        note = ' It saw that one coming!';
      }
      if (move) k.last = move.name;
    }
    if (k) extra.trick = { ...k };
    foe.hp = Math.max(0, foe.hp - hit.amount);
    events.push({
      k: 'hit',
      side: 1,
      hp: foe.hp,
      max: foe.max,
      amount: hit.amount,
      effect: hit.effect,
      perfect,
      ...extra,
      text:
        (perfect ? 'Perfect timing! ' : '') +
        (hit.effect > 1 ? 'Super strong! ' : hit.effect < 1 ? 'Not very strong… ' : '') +
        `${foe.name} took ${hit.amount} damage!` +
        note
    });
  };
  // Bracing lets the steam out of a hot forge, whether or not an attack is coming.
  const ventHeat = () => {
    const k = s.trick;
    if (k?.kind !== 'heat' || !k.n) return;
    k.n = 0;
    events.push({
      k: 'trick',
      trick: { ...k },
      text: `💨 Whoosh! The steam bursts out${foe.status ? '' : ` and ${foe.name} loses its footing`}!`
    });
    if (!foe.status) {
      foe.status = { kind: 'crack', turns: 3 };
      events.push({ k: 'status', side: 1, kind: 'crack', text: `${foe.name} ${EFFECTS.crack.start}` });
    }
  };
  const foeHits = (part = 1) => {
    const p = s.team[s.active],
      k = s.trick,
      hit = damage(
        foe,
        p,
        inc[1] *
          D.extraForce(foe.lv) *
          part *
          (1 - 0.05 * (s.gear?.guard || 0) - (p.charm?.guard || 0) / 100) *
          (k?.kind === 'tide' ? (k.n ? 1.3 : 0.8) : k?.kind === 'heat' ? 1 + k.n * 0.12 : 1)
      );
    p.hp = Math.max(0, p.hp - hit.amount);
    events.push({
      k: 'attack',
      side: 1,
      move: inc[0],
      fx: D.KINDS[foe.name].moves.find(m => m.name === inc[0])?.fx,
      special: !!inc[2],
      text: `${foe.name} used ${inc[0]}!`
    });
    events.push({
      k: 'hit',
      special: !!inc[2],
      side: 0,
      hp: p.hp,
      max: p.max,
      amount: hit.amount,
      effect: hit.effect,
      braced: part < 1,
      text: part < 1 ? `🛡️ ${p.name} braced and only took ${hit.amount}!` : `${p.name} took ${hit.amount} damage!`
    });
    charge(16);
    if (inc[1] >= 40 && part === 1) afflict(0, EFFECT_OF[D.KINDS[foe.name].type], inc[2] ? 0.35 : 0.1);
    if (!p.hp) events.push({ k: 'faint', side: 0, text: `${p.name} fainted!` });
  };
  const tryDodge = odds => {
    if (!inc) {
      say(`💨 ${me.name} is on its toes, but nothing is coming yet.`);
      charge(12);
      return;
    }
    if (me.status?.kind === 'shock') odds *= 0.7;
    if (stuck(me)) {
      say(`${me.name} is ${me.status.kind === 'sleep' ? 'asleep' : 'frozen'} and can’t dodge!`);
      me.status = null;
      events.push({ k: 'status', side: 0, kind: null, text: `${me.name} is coming round!` });
      return foeHits();
    }
    if (!perfect && rand() >= odds) return foeHits();
    events.push({
      k: 'attack',
      side: 1,
      move: inc[0],
      missed: true,
      special: false,
      text: `${foe.name} used ${inc[0]}!`
    });
    events.push({ k: 'dodge', side: 0, text: `💨 ${me.name} dodged it!` });
    charge(POWER_STEP);
  };

  // One attack from whoever is out. share is how much of its strength is left later in a chain.
  const attackWith = (move, share = 1) => {
    const p = s.team[s.active];
    if (move.special) s.power = 0;
    const hit = damage(p, foe, move.dmg, move.special);
    hit.amount = Math.max(1, Math.round(hit.amount * timed * share));
    events.push({
      k: 'attack',
      side: 0,
      move: move.name,
      fx: move.fx,
      special: !!move.special,
      text: `${p.name} used ${move.name}!`
    });
    strike(move, hit, { special: !!move.special });
    afflict(1, effectOf(p.name, move), (move.special ? 0.6 : 0.3) * share);
  };
  const drink = mega => {
    const was = me.hp;
    me.hp = mega ? me.max : Math.min(me.max, me.hp + 80);
    me.status = null;
    events.push({
      k: 'heal',
      side: 0,
      hp: me.hp,
      max: me.max,
      text: `🧪 ${me.name} feels better! (+${me.hp - was} HP)`
    });
  };
  const sendOut = name => {
    const old = s.team[s.active],
      forced = !old.hp;
    if (!forced) say(`${old.name}, come back!`);
    s.active = s.team.findIndex(p => p.name === name);
    events.push({ k: 'send', side: 0, name, text: `Go, ${name}!` });
    return forced;
  };

  if (action.type === 'combo') {
    const go = action.setup?.type,
      first = D.KINDS[go === 'switch' ? action.setup.name : me.name].moves;
    let share = 1;
    if (go === 'switch') {
      if (!sendOut(action.setup.name) && inc) foeHits();
      share = 0.6;
    } else if (go === 'potion') {
      drink(action.setup.mega);
      if (inc) foeHits();
      share = 0.6;
    } else if (go === 'brace') {
      if (inc) foeHits(0.5);
      ventHeat();
      share = 0.6;
    } else if (go === 'dodge' || (inc && first.find(m => m.name === action.moves[0]).dodges))
      tryDodge(s.hard ? 0.5 : 0.85);
    else if (inc) foeHits();
    const p = s.team[s.active];
    if (p.hp && stuck(p)) {
      say(`${p.name} can’t attack yet… but it’s coming round!`);
      p.status = null;
      events.push({ k: 'status', side: 0, kind: null, text: `${p.name} is ready to go!` });
    } else
      for (const [i, name] of action.moves.slice(0, 3).entries()) {
        if (!p.hp || !foe.hp) break;
        const m = D.KINDS[p.name].moves.find(x => x.name === name);
        // Every extra hit in a chain costs some signature power.
        if (i) {
          if (s.power < POWER_STEP && !action.free) {
            say(`${p.name} is out of puff! Build up more power for longer chains.`);
            break;
          }
          s.power = Math.max(0, s.power - POWER_STEP);
          share *= i === 1 ? 0.7 : 0.75;
          events.push({ k: 'chain', n: i + 1, text: `Chain x${i + 1}!` });
        }
        attackWith(m, share);
      }
    if (action.moves.length === 1 && p.hp) charge(POWER_STEP);
  } else if (action.type === 'revive') {
    const p = s.team.find(q => q.name === action.name);
    p.hp = Math.ceil(p.max / 2);
    say(`☀️ ${p.name} is back on its feet!`);
    if (inc) foeHits();
  } else if (action.type === 'capture') {
    const ok = rand() < catchChance(s, action.star);
    events.push({ k: 'orb', ok, text: action.star ? 'You threw a star orb!' : 'You threw a capture orb!' });
    if (ok) {
      s.over = 'caught';
      events.push({ k: 'caught', text: `🔮 Click! You caught ${foe.name}!` });
    } else {
      say(`${foe.name} broke free!`);
      if (inc) foeHits();
    }
  } else if (action.type === 'switch') {
    if (!sendOut(action.name) && inc) foeHits();
  } else if (action.type === 'potion') {
    drink(action.mega);
    if (inc) foeHits();
  } else if (action.type === 'dodge') {
    const before = me.hp;
    tryDodge(s.hard ? 0.7 : 1);
    if (perfect && inc && me.hp === before) {
      const hit = damage(me, foe, 28);
      events.push({ k: 'attack', side: 0, move: 'Counter', text: `${me.name} strikes back!` });
      strike(null, hit);
    }
  } else if (action.type === 'team') {
    if (inc) foeHits();
    if (me.hp) {
      const duo = teamUp(me, partner, foe);
      s.power = 0;
      s.teamed = true;
      events.push({
        k: 'duo',
        side: 0,
        partner: partner.name,
        move: duo.move,
        special: true,
        text: `${me.name} and ${partner.name} used ${duo.move}!`
      });
      strike(null, { ...duo, amount: Math.round(duo.amount * timed) }, { special: true });
      for (const t of duo.types) afflict(1, EFFECT_OF[t], 0.6);
    }
  } else if (action.type === 'brace') {
    charge(POWER_STEP);
    if (inc) foeHits(0.5);
    else say(`${me.name} takes a defensive stance.`);
    ventHeat();
  } else {
    if (action.dodge || (move.dodges && inc)) tryDodge(s.hard ? 0.5 : 0.85);
    else if (inc) foeHits();
    if (me.hp && stuck(me)) {
      say(`${me.name} is ${me.status.kind === 'sleep' ? 'asleep' : 'frozen'}… but it’s coming round!`);
      me.status = null;
      events.push({ k: 'status', side: 0, kind: null, text: `${me.name} is ready to go!` });
    } else if (me.hp) {
      if (!move.special) charge(POWER_STEP);
      attackWith(move);
    }
  }
  // Burns hurt at the end of each turn. They never finish off your own creature, or a wild one you may want to catch.
  if (!s.over)
    for (const [side, p] of [
      [0, s.team[s.active]],
      [1, foe]
    ]) {
      if (!p.hp || !p.status || stuck(p)) continue;
      if (p.status.kind === 'burn') {
        const was = p.hp;
        p.hp = Math.max(side && !s.wild ? 0 : 1, p.hp - Math.ceil(p.max * 0.07));
        if (was > p.hp)
          events.push({
            k: 'tick',
            side,
            hp: p.hp,
            max: p.max,
            amount: was - p.hp,
            text: `🔥 ${p.name} is hurt by its burn!`
          });
      }
      if (--p.status.turns < 0) {
        p.status = null;
        events.push({ k: 'status', side, kind: null, text: `${p.name} shook it off.` });
      }
    }
  {
    const p = s.team[s.active],
      h = p.charm?.heal;
    if (h && !s.over && p.hp && p.hp < p.max && foe.hp) {
      const was = p.hp;
      p.hp = Math.min(p.max, p.hp + Math.ceil((p.max * h) / 100));
      events.push({
        k: 'mend',
        side: 0,
        hp: p.hp,
        max: p.max,
        text: `💚 ${p.name}’s charm restored ${p.hp - was} HP.`
      });
    }
  }
  s.last = { ...action, timing: undefined };
  s.incoming = null;

  if (!foe.hp) {
    events.push({ k: 'faint', side: 1, text: `${foe.name} fainted!` });
    gainXp(s, foe, events);
    const next = s.foes.findIndex(p => p.hp);
    if (next < 0) {
      s.over = 'win';
      if (!s.wild) say(`${s.foe}: “Incredible… you really are the World Champion!” 🏆`);
    } else {
      s.idx = next;
      if (s.prize || s.tricks) newTrick(s);
      events.push({
        k: 'send',
        side: 1,
        name: s.foes[next].name,
        text: `${s.foe}: “Not over yet! Go, ${s.foes[next].name}!”`
      });
    }
  } else if (!s.over && !s.team.some(p => p.hp)) {
    s.over = 'loss';
    say(s.wild ? 'Your whole team needs a rest.' : `${s.foe}: “I did it! I beat the Champion!”`);
  }
  if (!s.over && s.team[s.active].hp) foeChooses(s, rand, events);
  s.log.push(events.map(e => e.text).join('\n'));
  if (s.log.length > 60) s.log.splice(0, s.log.length - 60);
  return events;
}

// Typed commands, with forgiveness for spelling.
function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]));
    row = next;
  }
  return row[b.length];
}
function closest(text, names) {
  const words = text.split(' ');
  let best = null,
    score = 0.34;
  for (const name of names) {
    const target = name.toLowerCase(),
      n = target.split(' ').length;
    for (let i = 0; i + n <= words.length; i++) {
      const d = distance(words.slice(i, i + n).join(' '), target) / target.length;
      if (d < score) {
        score = d;
        best = name;
      }
    }
  }
  return best;
}
// Every move named in the text, in the order it was typed.
function findMoves(text, moves) {
  const words = text.split(' '),
    found = [];
  for (let i = 0; i < words.length;) {
    let best = null,
      score = 0.34;
    for (const m of moves) {
      const t = m.name.toLowerCase().replace(/[^a-z0-9\- ]/g, ''),
        n = t.split(' ').length;
      if (i + n > words.length) continue;
      const d = distance(words.slice(i, i + n).join(' '), t) / t.length;
      if (d < score) {
        score = d;
        best = [m.name, n];
      }
    }
    if (best) {
      found.push(best[0]);
      i += best[1];
    } else i++;
  }
  return found;
}
// Understands one command or several: "dodge then attack", "go Cragmaw, hammer tail and magma spit".
function parse(s, input) {
  const text = input
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9\- ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return null;
  if (/^(again|agen|agian)$/.test(text)) return s.last;
  const me = s.team[s.active],
    others = s.team.filter((p, i) => i !== s.active && p.hp).map(p => p.name),
    foe = s.foes[s.idx],
    dodge = /\b(do?d?ge?|dodge|dogde|avoid)\b/.test(text);
  if (/\b(team|together|combine)\b/.test(text)) {
    const n = closest(text, others);
    if (n) return { type: 'team', name: n };
  }
  if (/\ball( the)? moves\b/.test(text)) {
    const c = D.KINDS[me.name].moves.filter(x => x.special).pop();
    return c ? { type: 'attack', move: c.name, dodge } : null;
  }
  let moves = findMoves(text, D.KINDS[me.name].moves),
    setup = null;
  const other = closest(text, others);
  if (dodge) setup = { type: 'dodge' };
  else if (/\b(brace|defend|block|protect)\b/.test(text)) setup = { type: 'brace' };
  else if (/\b(potion|heal)\b/.test(text)) setup = { type: 'potion' };
  else if (other && !moves.length) {
    setup = { type: 'switch', name: other };
    moves = findMoves(text, D.KINDS[other].moves);
  }
  // Just "attack" picks the strongest ordinary move.
  if (!moves.length && /\b(attack|atack|attak|hit|strike|fight)\b/.test(text)) {
    const p = s.team.find(q => q.name === (setup?.type === 'switch' ? setup.name : me.name));
    moves = [D.KINDS[p.name].moves.filter(m => !m.special).sort((a, b) => b.dmg - a.dmg)[0].name];
  }
  if (moves.length === 1 && (!setup || dodge)) return { type: 'attack', move: moves[0], dodge };
  if (moves.length) return { type: 'combo', setup, moves: moves.slice(0, 3) };
  if (setup) return setup;
  return s.wild && /\b(catch|capture|throw|orb|ball)\b/.test(text) ? { type: 'capture' } : null;
}

if (typeof module !== 'undefined')
  module.exports = {
    leagueBattle,
    hushBattle,
    newTrick,
    findMoves,
    EFFECTS,
    effectOf,
    teamUp,
    train,
    battle,
    fighter,
    maxHp,
    xpNeeded,
    matchup,
    damage,
    guardianBattle,
    wildBattle,
    catchChance,
    newGame,
    foeMoves,
    storyBattle,
    rematch,
    act,
    parse,
    DEFAULT_TEAM
  };
