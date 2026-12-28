// The Skybell League: 100 trainers on one ladder, four classes, and the Masters Tournament. Rules and names live here.
const LEAGUE_CLASSES = [
  { name: 'Bronze', from: 100, to: 61, size: 1, edge: -3, colour: '#b0713f' },
  { name: 'Silver', from: 60, to: 31, size: 2, edge: -2, colour: '#7f8fa8' },
  { name: 'Gold', from: 30, to: 9, size: 3, edge: 0, colour: '#d99a00' },
  { name: 'Master Eight', from: 8, to: 1, size: 6, edge: 1, colour: '#7a3ff2' }
];
const classOf = rank => LEAGUE_CLASSES.find(c => rank >= c.to);
// The people at the top. Everyone else is made up from the lists below, the same way every time.
const LANTERN = 'The Grey Lantern';
const LEAGUE_STARS = [
  [LANTERN, 'Ghost', { coat: '#8d93a5', hair: '#d5d9e3', hat: '#4c5266', mask: true }, '…'],
  [
    'Grandmaster Orla',
    'Dragon',
    { coat: '#d4a017', hair: '#ffffff' },
    'I’ve lost to only one person in my life. You’ll have to be the second.'
  ],
  [
    'Augusta Stormcrown',
    'Electric',
    { coat: '#3b3f8f', hair: '#ffe066' },
    'Do you hear thunder? That’s my team arriving.'
  ],
  ['Ranger Bel', 'Psychic', { coat: '#748ffc', hair: '#e7f5ff', hat: '#ffffff' }, 'Careful. It’s slippery at the top.'],
  ['Magnus Thorne', 'Steel', { coat: '#5c5f66', hair: '#212529' }, 'I’ve forgotten what losing feels like.'],
  ['Smith Cinder', 'Fire', { coat: '#c92a2a', hair: '#343a40' }, 'Only the strongest metal reaches this far.'],
  [
    'Juniper Vale',
    'Grass',
    { coat: '#2b8a3e', hair: '#c2410c' },
    'You’re doing brilliantly! I’m still going to win, though.'
  ],
  ['Captain Coral', 'Water', { coat: '#0c8599', hair: '#ff8787', hat: '#ffffff' }, 'All hands on deck!'],
  ['Corvin', 'Dark', { coat: '#343a55', hair: '#adb5bd' }, 'Let’s find out who you are.'],
  ['Odette', 'Dark', { coat: '#5f3dc4', hair: '#f8f9fa' }, 'Shall we dance?'],
  ['Jasper', 'Water', { coat: '#1971c2', hair: '#8a5a35' }, 'You again! I’ve been training for this.'],
  ['Warden Fern', 'Grass', { coat: '#2b8a3e', hair: '#a3e635' }, 'Even tall trees started small.'],
  ['Barnaby', 'Grass', { coat: '#8a5a35', hair: '#ffd43b' }, 'Ha! Finally, somebody fun!'],
  ['Isolde', 'Psychic', { coat: '#f783ac', hair: '#fff0f6' }, 'I knew you would come today.'],
  ['Quentin', 'Steel', { coat: '#868e96', hair: '#495057' }, 'Precision wins battles.'],
  ['Talon', 'Dragon', { coat: '#e8590c', hair: '#212529' }, 'Look up. That’s where we’re going.'],
  ['Robin', 'Fire', { coat: '#1fb6a6', hair: '#2b2f55', hat: '#ff6b6b' }, 'Best friends make the best battles!'],
  ['Baron Von Wobble', 'Normal', { coat: '#e64980', hair: '#fcc419' }, 'Tremble before my wobble!'],
  ['Sir Reginald Fluff', 'Normal', { coat: '#fab005', hair: '#ffffff' }, 'They are small, round and TERRIFYING.']
];
const FIRST_NAMES =
  'Ada Bram Cleo Dov Elsie Finn Greta Hugo Isla Jory Kaya Leif Mina Ned Olive Petra Quill Rosa Sully Tilda Uma Vik Willa Xan Yara Zeke Agnes Boris Coco Dexter'.split(
    ' '
  );
const LAST_NAMES =
  'Applegate Birch Copperfield Dunwoody Everly Foxglove Greenhill Hartley Inkwell Jumper Kettle Lightfoot Marsh Nettle Oakes Pepper Quickly Rainwood Sparrow Thistle Underhill Velvet Whitlock Yarrow'.split(
    ' '
  );
const CHATTER = [
  'I’ve been practising all week!',
  'My team had an extra big breakfast.',
  'I heard you were good. Let’s see!',
  'No hard feelings when I win, all right?',
  'This is my favourite place to battle.',
  'I wrote a song about winning. Want to hear it after?',
  'I’m going all the way to the top!',
  'Ready when you are!'
];
const COATS = ['#d8405f', '#4d7cfe', '#38b26d', '#f2b705', '#8e44ad', '#22b8cf', '#fd7e14', '#e64980', '#5c940d'];
const HAIRS = ['#3a2418', '#f0c24b', '#2a2a3a', '#c2410c', '#e8e8f5', '#7a1f4f', '#8a5a35'];
const LEAGUE_TYPES = Object.keys({
  Fire: 1,
  Water: 1,
  Grass: 1,
  Electric: 1,
  Psychic: 1,
  Ghost: 1,
  Dark: 1,
  Steel: 1,
  Dragon: 1,
  Normal: 1
});
const HOMES = ['meadow', 'forest', 'beach', 'volcano', 'frost', 'stadium'];
const ROSTER = {};
LEAGUE_STARS.forEach(([name, type, style, line], i) => {
  ROSTER['s' + i] = { id: 's' + i, name, type, style, line, home: i < 8 ? 'stadium' : HOMES[i % HOMES.length] };
});
for (let i = LEAGUE_STARS.length; i < 99; i++)
  ROSTER['t' + i] = {
    id: 't' + i,
    name: `${FIRST_NAMES[(i * 7) % FIRST_NAMES.length]} ${LAST_NAMES[(i * 5) % LAST_NAMES.length]}`,
    type: LEAGUE_TYPES[(i * 3) % LEAGUE_TYPES.length],
    style: {
      coat: COATS[i % COATS.length],
      hair: HAIRS[(i * 3) % HAIRS.length],
      hat: i % 3 ? undefined : COATS[(i * 5 + 2) % COATS.length]
    },
    line: CHATTER[i % CHATTER.length],
    home: HOMES[i % HOMES.length]
  };

const newLeague = () => ({
  order: [...Object.keys(ROSTER), 'me'],
  season: 1,
  wins: 0,
  losses: 0,
  best: 100,
  passed: [],
  titles: 0,
  hall: [],
  cup: null
});
const rankIn = (L, id = 'me') => L.order.indexOf(id) + 1;
// Leaving a class takes a promotion match, against whoever holds the last place in the next one.
const gateAbove = L => {
  const c = classOf(rankIn(L)),
    i = LEAGUE_CLASSES.indexOf(c);
  return i < 3 && rankIn(L) === c.to && !L.passed.includes(i + 1) ? i + 1 : 0;
};
// Three people to choose from: a safe match, a fair one and a bold one. Or the promotion match, when it is time.
function pickRivals(L, rand = Math.random) {
  const me = rankIn(L),
    c = classOf(me),
    at = r => L.order[r - 1];
  if (gateAbove(L)) return [{ id: at(me - 1), kind: 'promotion' }];
  const choose = (from, to) => from + Math.floor(rand() * (to - from + 1)),
    out = [];
  if (me < c.from) out.push({ id: at(choose(me + 1, Math.min(c.from, me + 4))), kind: 'safe' });
  const roof = c.to;
  if (me > roof) out.push({ id: at(choose(Math.max(roof, me - 5), me - 1)), kind: 'fair' });
  if (me - 6 >= roof) out.push({ id: at(choose(Math.max(roof, me - 13), me - 6)), kind: 'bold' });
  return out;
}
// Moves everyone after a match. Returns what happened, for telling the player.
function settle(L, id, won, rand = Math.random) {
  const before = rankIn(L),
    theirs = rankIn(L, id),
    gate = gateAbove(L),
    c = classOf(before),
    move = to => {
      L.order.splice(L.order.indexOf('me'), 1);
      L.order.splice(to - 1, 0, 'me');
    };
  L[won ? 'wins' : 'losses']++;
  if (won && gate && theirs === before - 1) {
    L.passed.push(gate);
    move(theirs);
  } else if (won) move(theirs < before ? theirs : Math.max(c.to, before - 1));
  else move(Math.min(c.from, before + 2));
  // Everybody else has been battling as well. Neighbours swap places, but nobody jumps over you.
  for (let n = 0; n < 14; n++) {
    const i = 8 + Math.floor(rand() * 90);
    if (L.order[i] !== 'me' && L.order[i + 1] && L.order[i + 1] !== 'me')
      [L.order[i], L.order[i + 1]] = [L.order[i + 1], L.order[i]];
  }
  const rank = rankIn(L);
  L.best = Math.min(L.best, rank);
  return { before, rank, promoted: won && gate ? LEAGUE_CLASSES[gate].name : '' };
}

// ---------- their teams ----------
const matchSize = (rank, mine) => Math.max(1, Math.min(classOf(rank).size, mine));
// Opponents are matched to your own level, a little tougher as you climb and with every new season.
function leagueTeam(L, id, levels, stage = 0) {
  const who = ROSTER[id],
    mine = rankIn(L),
    rank = rankIn(L, id),
    n = levels.length,
    average = levels.reduce((a, b) => a + b, 0) / n,
    base = average + classOf(rank).edge + (L.season - 1) * 2 + Math.max(-2, Math.min(3, (mine - rank) / 4)) + stage;
  const all = Object.keys(CREATURES).filter(x => !CREATURES[x].rare && CREATURES[x].stage < 3),
    seedOf = x => [...(id + x + L.season)].reduce((h, ch) => (h * 33 + ch.charCodeAt(0)) >>> 0, 7),
    grown = base >= 20 ? 2 : 1,
    order = all.sort((a, b) => score(b) - score(a));
  function score(x) {
    return (CREATURES[x].type === who.type ? 3 : 0) + (CREATURES[x].stage === grown ? 2 : 0) + (seedOf(x) % 100) / 50;
  }
  const names =
    who.name === LANTERN
      ? ['Lanternox', 'Noctalon', 'Wispkin', 'Quiltergeist', 'Skywyrm', 'Candlewyrm'].slice(6 - n)
      : order.slice(0, n);
  return names.map((x, i) => [x, Math.max(3, Math.min(100, Math.round(base - 1 + (i / Math.max(1, n - 1)) * 2)))]);
}
// Extra rules by class: team-ups from Gold, and guardian-style tricks among the Master Eight.
function leagueRules(L, id, special) {
  const rank = rankIn(L, id),
    kinds = ['shield', 'tide', 'heat', 'mirror'];
  return {
    duo: rank <= 30,
    boss: rank <= 8 || special,
    tricks: rank <= 8 ? (id === 's0' ? kinds : [kinds[rank % 4]]) : null
  };
}

// ---------- the Masters Tournament ----------
const ROUNDS = ['Quarter-final', 'Semi-final', 'Final'];
// Eight places on the bracket. You start at one end and the Grey Lantern waits at the other.
function newCup(L, rand = Math.random) {
  const others = L.order
    .slice(0, 9)
    .filter(x => x !== 'me' && x !== 's0')
    .slice(0, 6);
  for (let i = others.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [others[i], others[j]] = [others[j], others[i]];
  }
  return { rounds: [['me', ...others, 's0']] };
}
const cupRival = cup => cup.rounds.at(-1)[1];
// Your match is settled; the others play theirs. The Grey Lantern never loses to anybody else.
function cupAdvance(cup, rand = Math.random) {
  const now = cup.rounds.at(-1),
    next = [];
  for (let i = 0; i < now.length; i += 2)
    next.push(now[i] === 'me' ? 'me' : now[i + 1] === 's0' ? 's0' : now[i + Math.floor(rand() * 2)]);
  cup.rounds.push(next);
  return next.length === 1;
}
// A new season: everyone shuffles up a little, and you start again in Silver.
function newSeason(L) {
  L.season++;
  L.cup = null;
  L.passed = [1];
  L.order.splice(L.order.indexOf('me'), 1);
  L.order.splice(49, 0, 'me');
}
const REVEAL = [
  [LANTERN, 'It’s over. After all these years… it’s finally over.'],
  [LANTERN, 'I suppose you’d like to know who has been standing here all this time.'],
  ['', 'The Grey Lantern reaches up and takes off the mask.'],
  ['Nurse Pippa', 'Surprise, {me}! It was me all along!'],
  ['{me}', 'Nurse PIPPA?!'],
  [
    'Nurse Pippa',
    'I’ve looked after ten thousand creatures. When you’ve bandaged that many paws, you learn exactly how they think.'
  ],
  [
    'Nurse Pippa',
    'I wore the mask so nobody would be afraid to bring me a creature they’d lost with. A nurse should never look scary.'
  ],
  ['Nurse Pippa', 'I’ve been waiting for someone who battles with kindness and never gives up. That’s you, {me}.'],
  ['Candlewyrm', '♪'],
  [
    'Nurse Pippa',
    'Somebody would like to travel with a World Champion. Look after each other. And keep my secret, won’t you?'
  ]
];
if (typeof module !== 'undefined')
  module.exports = {
    LEAGUE_CLASSES,
    classOf,
    ROSTER,
    LANTERN,
    newLeague,
    rankIn,
    gateAbove,
    pickRivals,
    settle,
    matchSize,
    leagueTeam,
    leagueRules,
    ROUNDS,
    newCup,
    cupRival,
    cupAdvance,
    newSeason,
    REVEAL
  };
