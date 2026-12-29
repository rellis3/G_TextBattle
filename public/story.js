// The story, "The Broken Skybell", and the far lands it opens. {me}, {friend} and {pal} are filled in as it plays.
const AREAS = {
  gloam: {
    name: 'Gloamwood',
    land: 'forest', // beating this land's guardian opens the gate
    gate: [-57, -24],
    levels: [50, 58],
    fresh: [16, 21],
    wild: ['Wickwisp', 'Moonhoot', 'Lanternox', 'Noctalon', 'Thornelk'],
    ground: ['#27465c', '#31596b'],
    glow: '#7dffe0',
    prop: 'bigshroom',
    chests: [
      { orbs: 8, xp: 300 },
      { potions: 4, xp: 500, gold: true }
    ],
    local: {
      name: 'Lamplighter Odd',
      coat: '#364fc7',
      hair: '#ffe8a3',
      say: 'It’s always night here, but it never used to be this quiet. Even the crickets have stopped.'
    }
  },
  reef: {
    name: 'Sunken Reef',
    land: 'beach', // beating this land's guardian opens the gate
    gate: [50, 4],
    levels: [54, 62],
    fresh: [24, 30],
    wild: ['Finnip', 'Tidalotter', 'Clankrab', 'Jellumi', 'Auroress'],
    ground: ['#e9d7a6', '#d9c48e'],
    glow: '#7fe8ff',
    prop: 'coral',
    chests: [
      { orbs: 10, xp: 400 },
      { potions: 5, xp: 700, gold: true }
    ],
    local: {
      name: 'Pearl-diver Nim',
      coat: '#0c8599',
      hair: '#ff8787',
      say: 'Breathe easy, the bubbles look after visitors. The whales used to sing down here, you know.'
    }
  },
  city: {
    name: 'Cogwheel City',
    land: 'volcano', // beating this land's guardian opens the gate
    gate: [-27, 38],
    levels: [58, 66],
    fresh: [32, 38],
    wild: ['Zapbeet', 'Boltitan', 'Clankrab', 'Fortclaw', 'Cindram'],
    ground: ['#9a8676', '#ab9685'],
    glow: '#ffc14d',
    prop: 'tower',
    chests: [
      { orbs: 12, xp: 600 },
      { potions: 6, xp: 900, gold: true }
    ],
    local: {
      name: 'Engineer Tock',
      coat: '#e8590c',
      hair: '#495057',
      hat: '#ffd43b',
      say: 'Every clock in the city stopped at the same moment. Tick, and then… nothing.'
    }
  },
  sky: {
    name: 'Skybell Isle',
    land: 'frost', // beating this land's guardian opens the gate
    gate: [20, -60],
    levels: [62, 70],
    fresh: [44, 50],
    wild: ['Coilet', 'Skywyrm', 'Auroress', 'Noctalon', 'Boltitan'],
    ground: ['#cfe8ff', '#e6f3ff'],
    glow: '#ffe27a',
    prop: 'cloudtree',
    chests: [
      { orbs: 15, xp: 800 },
      { potions: 8, xp: 1400, gold: true }
    ],
    local: {
      name: 'Bellkeeper Una',
      coat: '#f1c40f',
      hair: '#f8f9fa',
      say: 'My family has looked after the Skybell for three hundred years. I was the one on watch when it cracked.'
    }
  }
};
// The Quiet Order: they think the world would be happier without any noise.
const HUSH = {
  gloam: {
    name: 'Murmur',
    coat: '#343a55',
    hair: '#adb5bd',
    team: [
      ['Moonhoot', 52],
      ['Noctalon', 55],
      ['Lanternox', 58]
    ],
    fresh: -36,
    say: 'Shhh. This forest finally sleeps, and I intend to keep it that way.'
  },
  reef: {
    name: 'Whist',
    coat: '#343a55',
    hair: '#66d9e8',
    team: [
      ['Jellumi', 56],
      ['Fortclaw', 59],
      ['Auroress', 62]
    ],
    fresh: -31,
    say: 'No more whale song. No more splashing. Isn’t it peaceful?'
  },
  city: {
    name: 'Professor Stillwater',
    coat: '#343a55',
    hair: '#ced4da',
    hat: '#212529',
    team: [
      ['Boltitan', 60],
      ['Blazehorn', 62],
      ['Fortclaw', 65],
      ['Quiltergeist', 66]
    ],
    fresh: -26,
    say: 'I stopped every clock myself. Do you know how loud a whole city of clocks is?'
  },
  sky: {
    name: 'Madam Quell',
    coat: '#212549',
    hair: '#ffffff',
    team: [
      ['Noctalon', 63],
      ['Skywyrm', 66],
      ['Lanternox', 67],
      ['Galewing', 69]
    ],
    fresh: -18,
    say: 'You brought the noise all the way up here. How very tiresome.'
  }
};
const B_ = 'Curator Bram',
  Q_ = 'Professor Quill';
const CHAPTERS = [
  {
    title: 'The Broken Skybell',
    goal: 'Talk to Curator Bram in Champion Hall',
    talk: 'records',
    at: [0, -12.6],
    lines: [
      [B_, '{me}! Thank goodness. Listen… do you hear that?'],
      ['{me}', 'I can’t hear anything.'],
      [
        B_,
        'Exactly! High above the clouds hangs the Skybell. Its song keeps the sea, the forest, the fire and the snow in tune with each other.'
      ],
      [
        B_,
        'Last night it cracked. Its four chimes fell into lands beyond our own. That’s why rare creatures keep appearing: they’re lost, and looking for the music.'
      ],
      [
        Q_,
        'The guardians each know a gate to one of those lands. But they’ll only show it to somebody who has earned their emblem.'
      ],
      [B_, 'Start with Warden Fern, west of town. And {me}… take {pal} with you.']
    ]
  },
  {
    title: 'Whispers in the wood',
    goal: 'Win the Leaf Emblem from Warden Fern',
    emblem: 'forest',
    lines: [
      ['Warden Fern', 'You fight like the wind in the high branches. I believe you can help.'],
      [
        'Warden Fern',
        'There’s an old gate in the north-west of my forest. I had almost forgotten it. The quiet makes it hard to think.'
      ],
      [
        'Warden Fern',
        'Beyond it lies Gloamwood. Somebody in a grey coat went through last night. They were carrying something that shone.'
      ]
    ]
  },
  {
    title: 'The Night Chime',
    goal: 'Go through the forest gate and find who took the Night Chime',
    boss: 'gloam',
    lines: [
      ['Murmur', 'You… you’re so LOUD! Fine. Take the silly chime.'],
      ['{me}', 'Why would anyone want to keep it?'],
      [
        'Murmur',
        'The Quiet Order is going to make the whole world silent. No shouting, no storms, no crying. Madam Quell promised it would be better.'
      ],
      ['Lamplighter Odd', 'Listen! A cricket! Oh, {me}, the wood is waking up.'],
      [B_, '(by carrier owl) One chime found! Captain Coral has seen grey coats on the beach. Hurry!']
    ]
  },
  {
    title: 'A song under the sea',
    goal: 'Win the Wave Emblem from Captain Coral',
    emblem: 'beach',
    lines: [
      ['Captain Coral', 'Ha! Well sailed, {me}! Now, see that gate on my beach? It leads straight down.'],
      [
        'Captain Coral',
        'The Sunken Reef. The whales stopped singing three days ago. I’ve never known that in all my years.'
      ]
    ]
  },
  {
    title: 'The Tide Chime',
    goal: 'Go through the beach gate and find the Tide Chime',
    boss: 'reef',
    lines: [
      ['Whist', 'Oh, well done. Now they’ll all start singing again.'],
      ['Pearl-diver Nim', 'They already have. Hear that? The little one is singing the wrong words.'],
      ['Whist', '…It’s actually rather nice. I had forgotten. Madam Quell said music only makes people sad.'],
      ['{me}', 'Sometimes it does. That’s allowed.'],
      [B_, '(by carrier owl) Two chimes! The third fell somewhere hot. Find Smith Cinder.']
    ]
  },
  {
    title: 'Sparks and secrets',
    goal: 'Win the Ember Emblem from Smith Cinder',
    emblem: 'volcano',
    lines: [
      [
        'Smith Cinder',
        'You didn’t crack. Good. I forged the hinges on that gate myself. It’s back towards town, on the west side.'
      ],
      [
        'Smith Cinder',
        'It goes to Cogwheel City. My brother builds clocks there. He hasn’t written since the quiet began.'
      ]
    ]
  },
  {
    title: 'The Gear Chime',
    goal: 'Go through the volcano gate and find the Gear Chime',
    boss: 'city',
    lines: [
      ['Professor Stillwater', 'Remarkable. My calculations said you had no chance at all.'],
      [
        'Professor Stillwater',
        'I should tell you something. Madam Quell isn’t in charge any more. She woke a creature to swallow the noise. We call it the Hush.'
      ],
      ['Engineer Tock', 'And it’s still hungry, isn’t it?'],
      ['Professor Stillwater', 'It has grown bigger every day. I’m afraid of it. So is she.'],
      [B_, '(by carrier owl) One chime left, {me}. {friend} says good luck, and that you should wear a scarf.']
    ]
  },
  {
    title: 'Up to the snow line',
    goal: 'Win the Frost Emblem from Ranger Bel',
    emblem: 'frost',
    lines: [
      ['Ranger Bel', 'That’s all four emblems. I’ve only ever met one other person who managed it.'],
      [
        'Ranger Bel',
        'Her name was Quell. She used to ring the Skybell every morning. Then somebody she loved went away, and she couldn’t bear to hear it.'
      ],
      ['Ranger Bel', 'The last gate is high on my mountain. Be brave up there. And be kind.']
    ]
  },
  {
    title: 'Madam Quell',
    goal: 'Go through the mountain gate and face Madam Quell',
    boss: 'sky',
    lines: [
      ['Madam Quell', 'Stop. Please. I’m so tired.'],
      ['Madam Quell', 'I only wanted it to stop hurting. I thought if everything was silent, I wouldn’t miss him.'],
      ['{me}', 'Did it work?'],
      ['Madam Quell', 'No. It was only quieter.'],
      ['Bellkeeper Una', '{me}! Look up! The Hush has seen the chimes!'],
      ['Madam Quell', 'It’s too big for one of us. Don’t fight it alone. Choose a second friend, and stand together!']
    ]
  },
  {
    title: 'The Hush',
    goal: 'Face the Hush at the top of Skybell Isle',
    giant: true,
    lines: [
      ['Bellkeeper Una', 'It’s shrinking! Look, underneath all that shadow it’s only small.'],
      ['Hushling', '…?'],
      [
        'Madam Quell',
        'It was never wicked. I found it all alone in the dark. I told it to be hungry, and it did what I asked.'
      ],
      ['Madam Quell', 'I’m sorry, little one. And I’m sorry, {me}. Would you help me hang the chimes?'],
      ['Bellkeeper Una', 'Together, then. One, two, three…'],
      ['', 'The Skybell rings. Far below, the forest, the sea, the fire and the snow all answer.']
    ]
  },
  {
    title: 'The song goes on',
    goal: 'Tell Curator Bram what happened',
    talk: 'records',
    at: [0, -12.6],
    lines: [
      [B_, 'I heard it! Everybody heard it! They’re dancing by the fountain!'],
      [Q_, 'Madam Quell is going to ring the bell again, every morning. She asked if you’d visit.'],
      [B_, 'There is one more thing. The Hushling followed you home. It’s hiding behind the bookcase.']
    ],
    choice: {
      ask: 'What will you say to it?',
      options: [
        [
          'stay',
          'Come and live with us!',
          [
            ['Hushling', '…! ♪'],
            [B_, 'I believe that was its very first note.']
          ]
        ],
        [
          'free',
          'You’re free. Go wherever you like.',
          [
            ['Hushling', '…♪'],
            [B_, 'It’s flying up to the bell. I think it wants to learn to sing. It left this for you.']
          ]
        ]
      ]
    }
  }
];

// ---------- two players ----------
// Giants for teaming up. The Hush can be challenged again once the story is finished.
const GIANTS = {
  Mumblemoss: { place: 'forest', moves: ['Boulder Hug', 'Mossquake', 'Mushroom Rain'] },
  Octember: { place: 'volcano', moves: ['Eight-Arm Slam', 'Coal Shower', 'Magma Whirl'] },
  Lumawhale: { place: 'beach', moves: ['Belly Flop', 'Lamp Flash', 'Tidal Yawn'] },
  Stormscale: { place: 'frost', moves: ['Blizzard Breath', 'Tail Avalanche', 'Sky Coil'] },
  'The Hush': { place: 'sky', moves: ['Swallow Sound', 'Long Silence', 'Falling Dark'], story: true }
};
const alive = l => l.filter(p => p.hp);
const tapBonus = t => (t === 'perfect' ? 1.3 : t === 'good' ? 1.12 : 1);

// A duel: players take turns. One attacks, the other taps to defend.
function newDuel(names, teams, lv = 50) {
  return {
    names,
    teams: teams.map(t => t.map(n => fighter(n, lv))),
    active: [0, 0],
    power: [34, 34],
    turn: 0,
    over: null
  };
}
function duelAct(d, action, attackTap, defendTap) {
  const me = d.turn,
    you = 1 - me,
    a = d.teams[me][d.active[me]],
    b = d.teams[you][d.active[you]],
    ev = [];
  if (d.over !== null) return false;
  if (action.type === 'switch') {
    const i = d.teams[me].findIndex(p => p.name === action.name && p.hp);
    if (i < 0 || i === d.active[me]) return false;
    d.active[me] = i;
    ev.push({ k: 'send', side: me, name: action.name, text: `${d.names[me]} sends out ${action.name}!` });
    d.turn = you;
    return ev;
  }
  const m = KINDS[a.name].moves.find(x => x.name === action.move);
  if (!m || (m.special && d.power[me] < 100)) return false;
  d.power[me] = m.special ? 0 : Math.min(100, d.power[me] + 34);
  const hit = damage(a, b, m.dmg, m.special),
    dodged = defendTap === 'perfect' && !m.special;
  ev.push({
    k: 'attack',
    side: me,
    move: m.name,
    fx: m.fx,
    special: !!m.special,
    missed: dodged,
    text: `${a.name} used ${m.name}!`
  });
  if (dodged) {
    d.power[you] = Math.min(100, d.power[you] + 34);
    ev.push({ k: 'dodge', side: you, text: `${b.name} dodged it! Brilliant, ${d.names[you]}!` });
  } else {
    const amount = Math.max(
      1,
      Math.round(hit.amount * tapBonus(attackTap) * (defendTap === 'perfect' ? 0.5 : defendTap === 'good' ? 0.7 : 1))
    );
    b.hp = Math.max(0, b.hp - amount);
    d.power[you] = Math.min(100, d.power[you] + 16);
    ev.push({
      k: 'hit',
      side: you,
      hp: b.hp,
      max: b.max,
      amount,
      effect: hit.effect,
      special: !!m.special,
      text:
        (hit.effect > 1 ? 'Super strong! ' : '') + `${b.name} took ${amount} damage!${defendTap ? ' Good block!' : ''}`
    });
    if (!b.hp) {
      ev.push({ k: 'faint', side: you, text: `${b.name} fainted!` });
      const n = d.teams[you].findIndex(p => p.hp);
      if (n < 0) d.over = me;
      else {
        d.active[you] = n;
        ev.push({
          k: 'send',
          side: you,
          name: d.teams[you][n].name,
          text: `${d.names[you]} sends out ${d.teams[you][n].name}!`
        });
      }
    }
  }
  d.turn = you;
  return ev;
}

// A giant: one or two friends each take a turn, then the giant attacks.
function newRaid(boss, party, rand = Math.random) {
  const strength = party.reduce((n, p) => n + 0.5 + p.lv / 100, 0),
    max = Math.round(430 * strength),
    r = {
      boss: { name: boss, lv: Math.max(...party.map(p => p.lv)) + 5, hp: max, max },
      party,
      power: party.map(() => 50),
      acted: [],
      guard: false,
      over: null,
      angry: false
    };
  aim(r, rand);
  return r;
}
function aim(r, rand) {
  const up = r.party.map((p, i) => (p.hp ? i : -1)).filter(i => i >= 0),
    all = up.length > 1 && rand() < 0.45,
    g = GIANTS[r.boss.name];
  r.incoming = { name: g.moves[Math.floor(rand() * g.moves.length)], all, target: up[Math.floor(rand() * up.length)] };
}
const raidTurn = r => r.party.findIndex((p, i) => p.hp && !r.acted.includes(i));
function raidAct(r, action, tap) {
  const i = raidTurn(r),
    p = r.party[i],
    mate = r.party[1 - i],
    side = i ? 2 : 0,
    ev = [];
  if (r.over || !p) return false;
  const smash = (amount, extra) => {
    r.boss.hp = Math.max(0, r.boss.hp - amount);
    ev.push({
      k: 'hit',
      side: 1,
      from: side,
      hp: r.boss.hp,
      max: r.boss.max,
      amount,
      ...extra,
      text: `${r.boss.name} took ${amount} damage!`
    });
    if (!r.boss.hp) {
      r.over = 'win';
      ev.push({ k: 'faint', side: 1, text: `${r.boss.name} is beaten!` });
    } else if (!r.angry && r.boss.hp < r.boss.max / 2) {
      r.angry = true;
      ev.push({ k: 'say', text: `${r.boss.name} is furious! Its attacks are stronger now.` });
    }
  };
  if (action.type === 'attack') {
    const m = KINDS[p.name].moves.find(x => x.name === action.move);
    if (!m || (m.special && r.power[i] < 100)) return false;
    r.power[i] = m.special ? 0 : Math.min(100, r.power[i] + 34);
    const hit = damage(p, r.boss, m.dmg, m.special);
    ev.push({ k: 'attack', side, move: m.name, fx: m.fx, special: !!m.special, text: `${p.name} used ${m.name}!` });
    smash(Math.round(hit.amount * tapBonus(tap)), { effect: hit.effect, special: !!m.special });
  } else if (action.type === 'guard') {
    r.guard = true;
    r.power[i] = Math.min(100, r.power[i] + 34);
    ev.push({ k: 'guard', side, text: `${p.name} stands in front to protect everyone!` });
  } else if (action.type === 'heal') {
    const who = mate && mate.hp && mate.hp / mate.max < p.hp / p.max ? mate : p,
      was = who.hp;
    if (was >= who.max) return false;
    who.hp = Math.min(who.max, who.hp + Math.round(who.max * 0.4));
    ev.push({
      k: 'heal',
      side: r.party.indexOf(who) ? 2 : 0,
      hp: who.hp,
      max: who.max,
      text: `${who.name} recovered ${who.hp - was} HP!`
    });
  } else if (action.type === 'revive') {
    if (!mate || mate.hp) return false;
    mate.hp = Math.round(mate.max * 0.4);
    r.acted.push(1 - i);
    ev.push({
      k: 'up',
      side: r.party.indexOf(mate) ? 2 : 0,
      name: mate.name,
      hp: mate.hp,
      max: mate.max,
      text: `${p.name} helps ${mate.name} back up!`
    });
  } else if (action.type === 'together') {
    if (!mate?.hp || r.acted.length || r.power.some(x => x < 100)) return false;
    const duo = teamUp(p, mate, r.boss);
    r.power = [0, 0];
    r.acted.push(1 - i);
    ev.push({
      k: 'both',
      move: duo.move,
      special: true,
      text: `${p.name} and ${mate.name} used ${duo.move} together!`
    });
    smash(Math.round(duo.amount * 1.5 * tapBonus(tap)), { effect: duo.effect, special: true });
  } else return false;
  r.acted.push(i);
  return ev;
}
function raidGiant(r, tap, rand = Math.random) {
  const a = r.incoming,
    hit = r.party.map((p, i) => (p.hp && (a.all || i === a.target) ? i : -1)).filter(i => i >= 0),
    ev = [
      {
        k: 'attack',
        side: 1,
        target: hit[0] ? 2 : 0,
        move: a.name,
        special: false,
        text: `${r.boss.name} used ${a.name}!`
      }
    ],
    cut = (tap === 'perfect' ? 0.45 : tap === 'good' ? 0.7 : 1) * (r.guard ? 0.5 : 1) * (r.angry ? 1.25 : 1);
  for (const i of hit) {
    const p = r.party[i],
      amount = Math.max(1, Math.round(p.max * (a.all ? 0.26 : 0.38) * cut));
    p.hp = Math.max(0, p.hp - amount);
    r.power[i] = Math.min(100, r.power[i] + 16);
    ev.push({
      k: 'hit',
      side: i ? 2 : 0,
      from: 1,
      hp: p.hp,
      max: p.max,
      amount,
      effect: 1,
      text: `${p.name} took ${amount} damage!${tap === 'perfect' ? ' Perfect dodge!' : ''}`
    });
    if (!p.hp) ev.push({ k: 'faint', side: i ? 2 : 0, text: `${p.name} fainted!` });
  }
  if (!alive(r.party).length) r.over = 'loss';
  r.acted = [];
  r.guard = false;
  if (!r.over) aim(r, rand);
  return ev;
}
if (typeof module !== 'undefined')
  module.exports = { AREAS, HUSH, CHAPTERS, GIANTS, newDuel, duelAct, newRaid, raidAct, raidGiant, raidTurn };
