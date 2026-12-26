// Battle engine. No page code here, so it can be tested with Node.
const D = (() => {
  if (typeof module === 'undefined') return { POKEMON, FOE_MOVES, REMATCH, STRONG, ZONES, GUARDIANS, CUP };
  const data = require('./data.js');
  globalThis.POKEMON = data.POKEMON;
  return { ...data, ...require('./creatures.js') };
})();
const DEFAULT_TEAM = ['Vaporeon','Pikachu','Gengar','Charizard','Dragonite','Metagross'];
const CHAMPION_LEVEL = 50, TOP_LEVEL = 100, POWER_STEP = 34;
const maxHp = lv => 50 + lv * 2; // level 50 = 150 HP
const xpNeeded = lv => 20 + lv * 6;
const fighter = (name, lv = CHAMPION_LEVEL, hp = maxHp(lv), xp = 0) => ({ name, lv, xp, max:maxHp(lv), hp:Math.min(hp, maxHp(lv)) });
const squad = team => team.map(p => typeof p === 'string' ? fighter(p) : Array.isArray(p) ? fighter(...p) : { ...p });

function battle(foe, foes, team, extra = {}) {
  const mine = squad(team);
  return { foe, foes:squad(foes), idx:0, team:mine, active:Math.max(0, mine.findIndex(p => p.hp)), power:67, incoming:null, last:null, over:null, hard:false, log:[], ...extra };
}

function garyBattle(team = DEFAULT_TEAM) {
  const s = battle('Gary', ['Blastoise','Arcanine','Electivire','Umbreon'], team, { idx:3, power:100, incoming:['Dark Pulse',40], place:'stadium' });
  s.foes.slice(0, 3).forEach(f => f.hp = 0);
  s.log = [
    'Vaporeon hit Blastoise with Quick Attack (35), Quick Attack (35) and Hydro Beam (70). Blastoise fainted!',
    'Vaporeon dodged Flamethrower, Extreme Speed and Fire Fang, then Ocean Storm Frenzy knocked out Arcanine (150).',
    'Ocean Storm Frenzy knocked out Electivire (150).',
    'Gary: “I’m bringing out my strongest Pokémon… GO, UMBREON!” 🌙',
    'Gary: “UMBREON, USE DARK PULSE!” 🌑\nA dark wave races towards you. Your move!'
  ];
  return s;
}

// A completely new game. "rival" is the AI opponent with a random team; other names are rematches.
function newGame(who, team, rivalName, rand = Math.random) {
  if (who !== 'rival') return rematch(who, team);
  const pool = Object.keys(D.POKEMON).filter(n => D.POKEMON[n].stage !== 3), picks = [];
  while (picks.length < 4) picks.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  const name = rivalName || 'AI Rival', best = Math.max(...squad(team).map(p => p.lv));
  const s = battle(name, picks.map((n, i) => [n, Math.max(5, best - 5 + i)]), team);
  s.log.push(`${name}: “A brand new battle! Go, ${picks[0]}!”`);
  return s;
}

function rematch(who, team) {
  const s = battle(who, D.REMATCH[who], team, { place:'stadium' });
  s.log.push(`${who}: “A rematch, Champion! Go, ${s.foes[0].name}!”`);
  return s;
}

function guardianBattle(zone, team) {
  const g = zone === 'cup' ? D.CUP : D.GUARDIANS[zone];
  const s = battle(g.name, g.team, team, { place:zone === 'cup' ? 'stadium' : zone, prize:zone });
  s.log.push(`${g.name}: “Go, ${s.foes[0].name}!”`);
  return s;
}

// A wild creature met in the world. It can be caught with a capture orb.
function wildBattle(species, team, lv = CHAMPION_LEVEL, place = 'meadow') {
  const s = battle('Wild', [[species, lv]], team, { wild:true, place });
  s.log.push(`A wild ${species} appeared!`);
  return s;
}
function catchChance(s) {
  const f = s.foes[s.idx], rare = D.POKEMON[f.name].stage || 1;
  return Math.min(0.95, (0.25 + 0.7 * (1 - f.hp / f.max)) * [1, 1, .85, .6][rare]);
}

function matchup(attacker, defender) {
  const a = D.POKEMON[attacker].type, d = D.POKEMON[defender].type;
  return D.STRONG[a]?.includes(d) ? 1.5 : a === d || D.STRONG[d]?.includes(a) ? 0.7 : 1;
}
// Signature moves are never weakened, so they always feel special.
function damage(from, to, base, special) {
  const effect = special ? Math.max(1, matchup(from.name, to.name)) : matchup(from.name, to.name);
  return { amount:Math.max(1, Math.round(base * (0.5 + from.lv / 100) * effect)), effect };
}

function foeMoves(name) {
  return D.FOE_MOVES[name] || D.POKEMON[name].moves.filter(x => !x.special).map(x => [x.name, Math.min(x.dmg, 45)]);
}
function foeChooses(s, rand) {
  const all = foeMoves(s.foes[s.idx].name), options = all.length > 1 ? all.filter(x => x[0] !== s.lastFoe) : all;
  s.incoming = options[Math.floor(rand() * options.length)];
  s.lastFoe = s.incoming[0];
}

// Adds XP and works out any new levels. Returns true if the fighter levelled up.
function train(p, amount) {
  if (p.lv >= TOP_LEVEL) return false;
  p.xp += amount; const before = p.lv;
  while (p.lv < TOP_LEVEL && p.xp >= xpNeeded(p.lv)) { p.xp -= xpNeeded(p.lv); p.lv++; }
  if (p.lv > before) { const was = p.max; p.max = maxHp(p.lv); if (p.hp) p.hp += p.max - was; }
  return p.lv > before;
}

function gainXp(s, foe, events) {
  const amount = Math.round((foe.lv * 5 + 20) * (s.wild ? 1 : 1.4));
  s.team.forEach((p, i) => {
    if (!p.hp || p.lv >= TOP_LEVEL) return;
    const up = train(p, i === s.active ? amount : Math.round(amount / 2));
    if (i === s.active) events.push({ k:'xp', text:`${p.name} gained ${amount} XP!` });
    if (up) events.push({ k:'level', name:p.name, active:i === s.active, lv:p.lv, text:`⭐ ${p.name} grew to level ${p.lv}!` });
  });
}

// action: {type:'attack', move, dodge} | dodge | brace | capture | potion | {type:'switch', name}
// Returns false if it can't be done, or the list of things that happened, in order, for the page to act out.
function act(s, action, rand = Math.random) {
  if (s.over || !action) return false;
  const me = s.team[s.active], foe = s.foes[s.idx], inc = s.incoming, events = [];
  const move = action.type === 'attack' && D.POKEMON[me.name].moves.find(x => x.name === action.move);
  const target = action.type === 'switch' ? s.team.findIndex(p => p.name === action.name) : -1;
  if (action.type === 'switch') { if (target < 0 || target === s.active || !s.team[target].hp) return false; }
  else if (!me.hp) return false;
  if (action.type === 'attack' && (!move || (move.special && s.power < 100))) return false;
  if (action.type === 'capture' && !s.wild) return false;
  if (action.type === 'potion' && me.hp >= me.max) return false;

  const say = text => events.push({ k:'say', text });
  const charge = n => { s.power = Math.min(100, s.power + n); };
  const foeHits = (part = 1) => {
    const p = s.team[s.active], hit = damage(foe, p, inc[1] * part);
    p.hp = Math.max(0, p.hp - hit.amount);
    events.push({ k:'attack', side:1, move:inc[0], text:`${foe.name} used ${inc[0]}!` });
    events.push({ k:'hit', side:0, hp:p.hp, max:p.max, amount:hit.amount, effect:hit.effect, braced:part < 1, text:part < 1 ? `🛡️ ${p.name} braced and only took ${hit.amount}!` : `${p.name} took ${hit.amount} damage!` });
    charge(16);
    if (!p.hp) events.push({ k:'faint', side:0, text:`${p.name} fainted!` });
  };
  const tryDodge = odds => {
    if (!inc) return;
    if (rand() >= odds) return foeHits();
    events.push({ k:'attack', side:1, move:inc[0], missed:true, text:`${foe.name} used ${inc[0]}!` });
    events.push({ k:'dodge', side:0, text:`💨 ${me.name} dodged it!` });
    charge(POWER_STEP);
  };

  if (action.type === 'capture') {
    const ok = rand() < catchChance(s);
    events.push({ k:'orb', ok, text:'You threw a capture orb!' });
    if (ok) { s.over = 'caught'; events.push({ k:'caught', text:`🔮 Click! You caught ${foe.name}!` }); }
    else { say(`${foe.name} broke free!`); if (inc) foeHits(); }
  } else if (action.type === 'switch') {
    const forced = !me.hp;
    if (!forced) say(`${me.name}, come back!`);
    s.active = target;
    events.push({ k:'send', side:0, name:action.name, text:`Go, ${action.name}!` });
    if (!forced && inc) foeHits();
  } else if (action.type === 'potion') {
    const was = me.hp; me.hp = Math.min(me.max, me.hp + 80);
    events.push({ k:'heal', side:0, hp:me.hp, max:me.max, text:`🧪 ${me.name} recovered ${me.hp - was} HP!` });
    if (inc) foeHits();
  } else if (action.type === 'dodge') tryDodge(s.hard ? 0.7 : 1);
  else if (action.type === 'brace') { charge(POWER_STEP); if (inc) foeHits(0.5); else say(`${me.name} takes a defensive stance.`); }
  else {
    if (action.dodge || move.dodges) tryDodge(s.hard ? 0.5 : 0.85); else if (inc) foeHits();
    if (me.hp) {
      if (move.special) s.power = 0; else charge(POWER_STEP);
      const hit = damage(me, foe, move.dmg, move.special);
      foe.hp = Math.max(0, foe.hp - hit.amount);
      events.push({ k:'attack', side:0, move:move.name, special:!!move.special, text:`${me.name} used ${move.name}!` });
      events.push({ k:'hit', side:1, hp:foe.hp, max:foe.max, amount:hit.amount, effect:hit.effect, special:!!move.special, text:(hit.effect > 1 ? 'Super strong! ' : hit.effect < 1 ? 'Not very strong… ' : '') + `${foe.name} took ${hit.amount} damage!` });
    }
  }
  s.last = action;
  s.incoming = null;

  if (!foe.hp) {
    events.push({ k:'faint', side:1, text:`${foe.name} fainted!` });
    gainXp(s, foe, events);
    const next = s.foes.findIndex(p => p.hp);
    if (next < 0) { s.over = 'win'; if (!s.wild) say(`${s.foe}: “Incredible… you really are the World Champion!” 🏆`); }
    else { s.idx = next; events.push({ k:'send', side:1, name:s.foes[next].name, text:`${s.foe}: “Not over yet! Go, ${s.foes[next].name}!”` }); }
  } else if (!s.over && !s.team.some(p => p.hp)) {
    s.over = 'loss'; say(s.wild ? 'Your whole team needs a rest.' : `${s.foe}: “I did it! I beat the Champion!”`);
  }
  if (!s.over && s.team[s.active].hp) foeChooses(s, rand);
  s.log.push(events.map(e => e.text).join('\n'));
  if (s.log.length > 60) s.log.splice(0, s.log.length - 60);
  return events;
}

// Typed commands, with forgiveness for spelling.
function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j-1] + 1, row[j] + 1, row[j-1] + (a[i-1] !== b[j-1]));
    row = next;
  }
  return row[b.length];
}
function closest(text, names) {
  const words = text.split(' ');
  let best = null, score = 0.34;
  for (const name of names) {
    const target = name.toLowerCase(), n = target.split(' ').length;
    for (let i = 0; i + n <= words.length; i++) {
      const d = distance(words.slice(i, i + n).join(' '), target) / target.length;
      if (d < score) { score = d; best = name; }
    }
  }
  return best;
}
function parse(s, input) {
  const text = input.toLowerCase().replace(/[^a-z0-9\- ]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!text) return null;
  if (/^(again|agen|agian)$/.test(text)) return s.last;
  const moves = D.POKEMON[s.team[s.active].name].moves;
  const dodge = /\bdod?ge?\b/.test(text);
  if (/\ball( the)? moves\b/.test(text)) {
    const c = moves.filter(x => x.special).pop();
    return c ? { type:'attack', move:c.name, dodge } : null;
  }
  const move = closest(text, moves.map(x => x.name));
  if (move) return { type:'attack', move, dodge };
  if (dodge) return { type:'dodge' };
  if (/\b(potion|heal)\b/.test(text)) return { type:'potion' };
  if (s.wild && /\b(catch|capture|throw|orb|ball)\b/.test(text)) return { type:'capture' };
  if (/\b(brace|defend|block|protect)\b/.test(text)) return { type:'brace' };
  const name = closest(text, s.team.map(p => p.name));
  return name ? { type:'switch', name } : null;
}

if (typeof module !== 'undefined') module.exports = { train, battle, fighter, maxHp, xpNeeded, matchup, damage, guardianBattle, wildBattle, catchChance, newGame, foeMoves, garyBattle, rematch, act, parse, DEFAULT_TEAM };
