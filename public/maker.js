// Data for the creature maker and for starting a new adventure.
const PARTS = {
  body: { label: 'Body', options: { round: 'Round', long: 'Long', tall: 'Tall', snake: 'Snaky', rock: 'Chunky' } },
  legs: { label: 'Legs', options: { four: 'Four legs', two: 'Two legs', none: 'Floats' } },
  ears: {
    label: 'Head',
    options: {
      cat: 'Pointy ears',
      bunny: 'Long ears',
      horns: 'Horns',
      antlers: 'Antlers',
      fins: 'Fins',
      antennae: 'Antennae',
      none: 'Nothing'
    }
  },
  eyes: { label: 'Eyes', options: { round: 'Friendly', fierce: 'Fierce', sleepy: 'Sleepy' } },
  wings: { label: 'Wings', options: { none: 'None', feather: 'Feathers', dragon: 'Leathery', butterfly: 'Butterfly' } },
  tail: {
    label: 'Tail',
    options: { fluffy: 'Fluffy', fish: 'Fishy', spikes: 'Spiky', flame: 'Flame', bolt: 'Zigzag', none: 'None' }
  },
  marks: { label: 'Markings', options: { none: 'Plain', spots: 'Spots', stripes: 'Stripes', glow: 'Glowing dots' } },
  extra: {
    label: 'Something special',
    options: { none: 'Nothing', mane: 'Mane', gem: 'Gem', crown: 'Crown', shell: 'Shell', flower: 'Flower' }
  }
};
const TYPE_COLOURS = {
  Normal: ['#b9b2c9', '#fff6e6', '#5fb8a8'],
  Fire: ['#f2673a', '#ffe0b8', '#8c2f1f'],
  Water: ['#3f9fe0', '#dff5ff', '#2ec4b6'],
  Grass: ['#67bd5a', '#f3ffd9', '#e86fa0'],
  Electric: ['#ffd23f', '#fff6cf', '#3a3f66'],
  Psychic: ['#c77dff', '#ffe5fb', '#5ce1e6'],
  Ghost: ['#7259c1', '#d9d0ff', '#8dffd6'],
  Dark: ['#4a5386', '#b9c0ec', '#ffb52e'],
  Steel: ['#9db2c6', '#eef5fb', '#ff7a52'],
  Dragon: ['#3f6fe0', '#e4e2ff', '#ffd43b']
};
// How strong an attack is depends on its slot, so every creature stays fair.
const SLOTS = {
  quick: { label: 'Quick', dmg: 35, dodges: true, text: 'May dodge' },
  medium: { label: 'Medium', dmg: 50, text: 'Reliable' },
  strong: { label: 'Strong', dmg: 68, text: 'Can leave an effect' },
  signature: { label: 'Signature', dmg: 130, special: true, text: 'Needs full power' }
};
const WORDS = {
  Normal: ['Tumble', 'Pebble', 'Bouncy', 'Hearty'],
  Fire: ['Cinder', 'Blaze', 'Scorch', 'Firework'],
  Water: ['Splash', 'Wave', 'Bubble', 'Whirlpool'],
  Grass: ['Petal', 'Thicket', 'Bramble', 'Pollen'],
  Electric: ['Static', 'Zigzag', 'Crackle', 'Voltage'],
  Psychic: ['Dream', 'Prism', 'Riddle', 'Starlight'],
  Ghost: ['Whisper', 'Lantern', 'Shiver', 'Moonbeam'],
  Dark: ['Midnight', 'Shadow', 'Dusk', 'Eclipse'],
  Steel: ['Gear', 'Hammer', 'Anvil', 'Magnet'],
  Dragon: ['Sky', 'Scale', 'Tempest', 'Wyvern']
};
const ACTIONS = {
  quick: ['Dash', 'Tap', 'Hop', 'Flick'],
  medium: ['Spin', 'Lash', 'Burst', 'Swirl'],
  strong: ['Crash', 'Quake', 'Storm', 'Breaker'],
  signature: ['Finale', 'Grand Slam', 'Spectacular', 'Supernova']
};
// Used when the AI can't be reached, so the button always does something.
function homemadeMoves(type, slot, known = [], rand = Math.random) {
  const out = [],
    all = WORDS[type].flatMap(w => ACTIONS[slot].map(a => `${w} ${a}`)).filter(n => !known.includes(n));
  while (out.length < 3 && all.length) {
    const [name] = all.splice(Math.floor(rand() * all.length), 1);
    if (!out.some(o => o.name.split(' ')[0] === name.split(' ')[0]))
      out.push({
        name,
        text: `A ${SLOTS[slot].label.toLowerCase()} attack full of ${type.toLowerCase()} power.`,
        fx: type
      });
  }
  return out;
}
// Attacks already known by creatures of the same type that suit a slot.
function borrowable(type, slot) {
  const seen = new Set(),
    s = SLOTS[slot];
  return Object.entries(KINDS)
    .filter(([, p]) => p.type === type && (p.original || p.hero) && !p.made && !p.boss)
    .flatMap(([from, p]) =>
      p.moves
        .filter(m =>
          slot === 'signature'
            ? m.special
            : slot === 'quick'
              ? m.dodges
              : !m.special && !m.dodges && (slot === 'strong' ? m.dmg >= 54 : m.dmg < 62)
        )
        .map(m => ({ name: m.name, from }))
    )
    .filter(m => !seen.has(m.name) && seen.add(m.name))
    .map(m => ({ ...m, fx: type, dmg: s.dmg }));
}
const cleanName = t =>
  String(t || '')
    .replace(/[^\p{L} '-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 14);
const hex = c => /^#[0-9a-f]{6}$/i.test(c);
// Rebuilds a creature from saved data, ignoring anything that doesn't belong.
function checkMade(m) {
  if (!m || cleanName(m.name).length < 2 || !TYPE_COLOURS[m.type]) return null;
  const look = {};
  for (const [k, p] of Object.entries(PARTS)) look[k] = p.options[m.look?.[k]] ? m.look[k] : Object.keys(p.options)[0];
  ['c1', 'c2', 'c3'].forEach((c, i) => {
    look[c] = hex(m.look?.[c]) ? m.look[c] : TYPE_COLOURS[m.type][i];
  });
  const moves = Object.keys(SLOTS).map((slot, i) => {
    const v = m.moves?.[i],
      back = homemadeMoves(m.type, slot, [], () => 0)[0];
    return {
      name: String(v?.name || back.name)
        .replace(/[<>"&]/g, '')
        .slice(0, 24),
      text: String(v?.text || '').slice(0, 110),
      fx: TYPE_COLOURS[v?.fx] ? v.fx : m.type
    };
  });
  return {
    name: cleanName(m.name),
    type: m.type,
    look,
    moves,
    zone: ZONES[m.zone] ? m.zone : 'meadow',
    about: String(m.about || '').slice(0, 120)
  };
}
function addMade(m) {
  KINDS[m.name] = {
    type: m.type,
    stage: m.type === 'Normal' ? 1 : 2, // Normal creatures are young: they change once they've found their type
    made: true,
    look: m.look,
    text: m.about || 'One of a kind, made by you.',
    stats: [80, 80, 80, 80, 80, 80],
    moves: m.moves.map((v, i) => {
      const s = Object.values(SLOTS)[i];
      return {
        name: v.name,
        text: v.text,
        fx: v.fx,
        dmg: s.dmg,
        ...(s.dodges && { dodges: true }),
        ...(s.special && { special: true })
      };
    })
  };
}

// A fresh start: one young creature, and lands that get tougher as you travel.
const FIRST = {
  Tumblekin: 'A Normal creature that could become anything at all.',
  Moonhoot: 'A sleepy little owl that comes alive at night.',
  Clankrab: 'A shiny crab who takes its job very seriously.',
  Jellumi: 'A daydreaming jelly that floats beside you.'
};
const FRESH = {
  meadow: [4, 9],
  forest: [10, 17],
  beach: [18, 25],
  volcano: [27, 34],
  frost: [36, 44],
  grotto: [17, 21],
  hollow: [33, 38],
  cavern: [43, 48],
  guardians: { forest: -25, beach: -21, volcano: -15, frost: -9, cup: -6 }
};
if (typeof module !== 'undefined')
  module.exports = {
    PARTS,
    SLOTS,
    TYPE_COLOURS,
    homemadeMoves,
    borrowable,
    cleanName,
    checkMade,
    addMade,
    FIRST,
    FRESH
  };
