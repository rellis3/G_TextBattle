// Battle engine. No page code here, so it can be tested with Node.
const D = typeof module !== 'undefined' ? require('./data.js') : { POKEMON, FOE_MOVES, REMATCH };
const MAX = 150;
const DEFAULT_TEAM = ['Vaporeon','Pikachu','Gengar','Charizard','Dragonite','Metagross'];
const fresh = names => names.map(name => ({ name, hp: MAX }));

function garyBattle() {
  const foes = fresh(['Blastoise','Arcanine','Electivire','Umbreon']);
  foes.slice(0, 3).forEach(f => f.hp = 0);
  return { foe:'Gary', foes, idx:3, team:fresh(DEFAULT_TEAM), active:0, incoming:['Dark Pulse',40], last:null, used:[], over:null, hard:false,
    log:[
      'Vaporeon hit Blastoise with Quick Attack (35), Quick Attack (35) and Hydro Beam (70). Blastoise fainted!',
      'Vaporeon dodged Flamethrower, Extreme Speed and Fire Fang, then Ocean Storm Frenzy knocked out Arcanine (150).',
      'Ocean Storm Frenzy knocked out Electivire (150).',
      'Gary: “I’m bringing out my strongest Pokémon… GO, UMBREON!” 🌙',
      'Gary: “UMBREON, USE DARK PULSE!” 🌑\nA dark wave races towards Vaporeon. Your move!'
    ] };
}

// A completely new game. "rival" is the AI opponent with a random team; other names are rematches.
function newGame(who, team, rivalName, rand = Math.random) {
  if (who !== 'rival') return rematch(who, team);
  const pool = Object.keys(D.POKEMON), picks = [];
  while (picks.length < 4) picks.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  const name = rivalName || 'AI Rival';
  const s = { foe:name, foes:fresh(picks), idx:0, team:fresh(team), active:0, incoming:null, last:null, used:[], over:null, hard:false, log:[] };
  s.log.push(`${name}: “A brand new battle! Go, ${picks[0]}!”\nYou move first.`);
  return s;
}

// A wild creature met in the world. It can be caught with a capture orb.
function wildBattle(species, team) {
  const s = { foe:'Wild', wild:true, foes:fresh([species]), idx:0, team:fresh(team), active:0, incoming:null, last:null, used:[], over:null, hard:false, log:[] };
  s.log.push(`A wild ${species} appeared! Weaken it, then throw a capture orb.`);
  return s;
}
const catchChance = s => Math.min(0.95, 0.25 + 0.7 * (1 - s.foes[s.idx].hp / MAX));

function foeMoves(name) {
  return D.FOE_MOVES[name] || D.POKEMON[name].moves.filter(x => !x.special).map(x => [x.name, Math.min(x.dmg, 45)]);
}

function rematch(who, team) {
  const s = { foe:who, foes:fresh(D.REMATCH[who]), idx:0, team:fresh(team), active:0, incoming:null, last:null, used:[], over:null, hard:false, log:[] };
  s.log.push(`${who}: “A rematch, Champion! Go, ${s.foes[0].name}!”\nYou move first.`);
  return s;
}

function foeAttacks(s, rand) {
  const foe = s.foes[s.idx], all = foeMoves(foe.name);
  const options = all.length > 1 ? all.filter(x => x[0] !== s.lastFoe) : all;
  s.incoming = options[Math.floor(rand() * options.length)];
  s.lastFoe = s.incoming[0];
  s.log.push(s.wild ? `The wild ${foe.name} is about to use ${s.incoming[0]}!\nYour move!` : `${s.foe}: “${foe.name.toUpperCase()}, USE ${s.incoming[0].toUpperCase()}!”\nYour move!`);
}

// action: {type:'attack', move, dodge} | {type:'dodge'} | {type:'brace'} | {type:'switch', name}
function act(s, action, rand = Math.random) {
  if (s.over) return false;
  const me = s.team[s.active], foe = s.foes[s.idx], inc = s.incoming, lines = [];
  const takeHit = amount => {
    const p = s.team[s.active];
    p.hp = Math.max(0, p.hp - amount);
    lines.push(`💥 ${inc[0]} hits ${p.name} for ${amount}! (${p.hp}/${MAX})`);
    if (!p.hp) lines.push(`${p.name} fainted! Choose your next Pokémon.`);
  };
  const tryDodge = () => {
    if (!inc) return true;
    const ok = !s.hard || rand() < 0.7;
    if (ok) lines.push(`💨 ${s.team[s.active].name} dodges ${inc[0]}!`); else takeHit(inc[1]);
    return ok;
  };

  if (action.type === 'capture') {
    if (!s.wild || !me.hp) return false;
    if (rand() < catchChance(s)) {
      s.over = 'caught'; s.incoming = null; s.log.push(`🔮 The orb shakes... click! You caught ${foe.name}!`);
      return true;
    }
    lines.push(`🔮 ${foe.name} broke free!`);
    if (inc) takeHit(inc[1]);
  } else if (action.type === 'switch') {
    const i = s.team.findIndex(p => p.name === action.name);
    if (i < 0 || i === s.active || !s.team[i].hp) return false;
    const forced = !me.hp;
    s.active = i;
    lines.push(`${action.name}, I choose you! ✨`);
    if (!forced && inc) takeHit(inc[1]);
  } else {
    if (!me.hp) return false;
    if (action.type === 'dodge') tryDodge();
    else if (action.type === 'brace') {
      if (inc) { lines.push(`🛡️ ${me.name} braces!`); takeHit(Math.ceil(inc[1] / 2)); }
      else lines.push(`🛡️ ${me.name} takes a defensive stance.`);
    } else {
      const move = D.POKEMON[me.name].moves.find(x => x.name === action.move);
      if (!move) return false;
      const key = me.name + ':' + move.name;
      if (s.hard && move.special && s.used.includes(key)) return false;
      if (action.dodge || move.dodges) tryDodge(); else if (inc) takeHit(inc[1]);
      if (me.hp) {
        if (move.special) s.used.push(key);
        foe.hp = Math.max(0, foe.hp - move.dmg);
        lines.push(`${move.special ? '🌟' : '⚔️'} ${me.name.toUpperCase()} USES ${move.name.toUpperCase()}!\n💥 ${foe.name} takes ${move.dmg} damage! (${foe.hp}/${MAX})`);
      }
    }
  }
  s.last = action;
  s.incoming = null;
  s.log.push(lines.join('\n'));

  if (!foe.hp) {
    const next = s.foes.findIndex(p => p.hp);
    if (next < 0) { s.over = 'win'; s.log.push(s.wild ? `The wild ${foe.name} fainted, so it got away.` : `${foe.name} fainted!\n${s.foe}: “Incredible… you really are the World Champion!” 🏆`); }
    else { s.idx = next; s.log.push(`${foe.name} fainted!\n${s.foe}: “Not over yet! Go, ${s.foes[next].name}!”`); }
  } else if (!s.team.some(p => p.hp)) {
    s.over = 'loss'; s.log.push(s.wild ? 'Your whole team fainted. Nurse Pippa will look after them.' : `${s.foe}: “I did it! I beat the Champion!”`);
  } else if (s.team[s.active].hp) {
    if (action.type === 'dodge' && !s.wild) s.log.push(`${s.foe}: “HOW are you that fast?!”`);
    foeAttacks(s, rand);
  }
  return true;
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
  if (s.wild && /\b(catch|capture|throw|orb|ball)\b/.test(text)) return { type:'capture' };
  if (/\b(brace|defend|block|protect)\b/.test(text)) return { type:'brace' };
  const name = closest(text, s.team.map(p => p.name));
  return name ? { type:'switch', name } : null;
}

if (typeof module !== 'undefined') module.exports = { wildBattle, catchChance, newGame, foeMoves, garyBattle, rematch, act, parse, DEFAULT_TEAM };
