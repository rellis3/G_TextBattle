// Original creatures and the new adventure. Safe to edit: names, levels, places and moves all live here.
// Each line has a body design (js/sculpt.js) picked by its type, and a stage: 1 young, 2 grown, 3 legendary.
const CREATURES = {
  Sproutle: {
    type: 'Grass',
    stage: 1,
    grows: ['Thornelk', 18],
    text: 'Naps in sunny spots. The flower between its ears opens when it is happy.'
  },
  Thornelk: { type: 'Grass', stage: 2, text: 'Its leafy antlers grow a new branch for every friend it makes.' },
  Cindram: {
    type: 'Fire',
    stage: 1,
    grows: ['Blazehorn', 20],
    text: 'Its mane crackles like a campfire. Marshmallows are its favourite food.'
  },
  Blazehorn: {
    type: 'Fire',
    stage: 2,
    text: 'Charges with a burning mane. Its horns glow white when it is determined.'
  },
  Finnip: {
    type: 'Water',
    stage: 1,
    grows: ['Tidalotter', 18],
    text: 'Surfs on its own tail and splashes anyone who looks too serious.'
  },
  Tidalotter: { type: 'Water', stage: 2, text: 'Can call up a wave from the smallest puddle.' },
  Zapbeet: {
    type: 'Electric',
    stage: 1,
    grows: ['Boltitan', 22],
    text: 'Stores static in its wing cases. Do not hug on a dry day.'
  },
  Boltitan: { type: 'Electric', stage: 2, text: 'The storm between its antennae can light a whole town.' },
  Wickwisp: {
    type: 'Ghost',
    stage: 1,
    grows: ['Lanternox', 24],
    text: 'Guides lost travellers home, usually by the scenic route.'
  },
  Lanternox: { type: 'Ghost', stage: 2, text: 'Every light it carries is a secret somebody told it.' },
  Moonhoot: {
    type: 'Dark',
    stage: 1,
    grows: ['Noctalon', 22],
    text: 'Wide awake at midnight and very grumpy at breakfast.'
  },
  Noctalon: { type: 'Dark', stage: 2, text: 'Flies so quietly that only its shadow gives it away.' },
  Jellumi: {
    type: 'Psychic',
    stage: 1,
    grows: ['Auroress', 24],
    text: 'Floats on daydreams. It changes colour to match nearby moods.'
  },
  Auroress: { type: 'Psychic', stage: 2, text: 'Its ribbons paint lights across the northern sky.' },
  Clankrab: {
    type: 'Steel',
    stage: 1,
    grows: ['Fortclaw', 25],
    text: 'Polishes its shell every morning and expects you to notice.'
  },
  Fortclaw: { type: 'Steel', stage: 2, text: 'A walking castle. Smaller creatures shelter under it in storms.' },
  Coilet: {
    type: 'Dragon',
    stage: 1,
    grows: ['Skywyrm', 30],
    text: 'Curls up like a rope and pretends to be treasure.'
  },
  Skywyrm: { type: 'Dragon', stage: 2, text: 'Swims through clouds. Rainbows appear where it has been.' },
  Sunmane: { type: 'Fire', stage: 3, text: 'A legend of the volcano. It is said the first sunrise was its roar.' },
  Verdanth: { type: 'Grass', stage: 3, text: 'A legend of the forest. Flowers bloom in every footprint.' },
  Maristral: { type: 'Water', stage: 3, text: 'A legend of the coast. The tide waits for its permission.' },
  Cometail: {
    type: 'Psychic',
    stage: 2,
    rare: 'sky',
    text: 'A star-fox that rides falling comets. It makes a wish whenever it sees a person.'
  },
  Lumawhale: {
    type: 'Water',
    stage: 2,
    rare: 'sea',
    text: 'A little whale from the deepest dark. The lamp on its nose hums lullabies.'
  },
  Octember: {
    type: 'Fire',
    stage: 2,
    rare: 'lava',
    text: 'A lava octopus. It juggles hot coals and is very proud of never dropping one.'
  },
  Jackalfrost: {
    type: 'Dark',
    stage: 2,
    rare: 'snow',
    text: 'An antlered snow hare that only appears in blizzards. Nobody has ever beaten it in a race.'
  },
  Mumblemoss: {
    type: 'Grass',
    stage: 2,
    rare: 'moss',
    text: 'A mossy boulder that woke up. It mutters old forest stories to anyone who sits on it.'
  },
  Candlewyrm: {
    type: 'Ghost',
    stage: 2,
    rare: 'story',
    text: 'A dragon made of paper lanterns. It lights one for every battle it has ever fought.'
  },
  Hushling: {
    type: 'Ghost',
    stage: 2,
    rare: 'story',
    text: 'It once swallowed every sound in the world. Now it is learning to hum.'
  },
  Stormscale: { type: 'Dragon', stage: 3, text: 'A legend of the frozen peak. Winter is the sound of it sleeping.' }
};

// The champion's own team. Each has its own body, attack style and one of the signature moves from the original adventure.
const HEROES = {
  Brinkit: {
    type: 'Water',
    style: 'surf',
    text: 'A sea-ferret in a shell collar. It collects smooth glass and never forgets a wave.',
    moves: [
      ['Shell Skip', 35, 1],
      ['Foam Spiral', 45],
      ['Undertow', 60],
      ['Tidebreaker', 70],
      ['Ocean Storm Frenzy', 150, 2]
    ]
  },
  Voltflit: {
    type: 'Electric',
    style: 'glide',
    text: 'A lynx kitten with moth wings. It dances around street lamps and leaves sparks behind.',
    moves: [
      ['Static Pounce', 35, 1],
      ['Moth Bolt', 50],
      ['Flicker Claw', 60],
      ['Lamplight Dive', 70],
      ['Thunderstorm Frenzy', 130, 2]
    ]
  },
  Quiltergeist: {
    type: 'Ghost',
    style: 'phase',
    text: 'A haunted patchwork quilt. Every patch is a dream it has looked after.',
    moves: [
      ['Button Toss', 35, 1],
      ['Loose Thread', 50],
      ['Blanket Drop', 60],
      ['Bad Dream', 75],
      ['Phantom Apocalypse', 140, 2]
    ]
  },
  Cragmaw: {
    type: 'Fire',
    style: 'slam',
    text: 'A six-legged lava drake with a hammer tail. Its armour glows brighter when it is proud.',
    moves: [
      ['Cinder Hop', 35, 1],
      ['Magma Spit', 50],
      ['Hammer Tail', 60],
      ['Faultline', 75],
      ['Firefly', 110, 2],
      ['Inferno Storm', 140, 2]
    ]
  },
  Galewing: {
    type: 'Dragon',
    style: 'dive',
    text: 'A sky-ray with antlers. Whole flocks of birds rest on its back during long flights.',
    moves: [
      ['Slipstream', 35, 1],
      ['Cloud Lash', 50],
      ['Jet Dive', 60],
      ['Hurricane Turn', 75],
      ['Dragon Storm Frenzy', 140, 2]
    ]
  },
  Cogadillo: {
    type: 'Steel',
    style: 'spin',
    text: 'A clockwork armadillo. Nobody knows who winds it up each morning.',
    moves: [
      ['Gear Roll', 35, 1],
      ['Spring Punch', 50],
      ['Clock Strike', 60],
      ['Boulder Bowl', 70],
      ['Thunder Floor', 120, 2]
    ]
  }
};
const HERO_TEAM = Object.keys(HEROES);
for (const [name, h] of Object.entries(HEROES))
  KINDS[name] = {
    type: h.type,
    style: h.style,
    stage: 2,
    hero: true,
    text: h.text,
    stats: [88, 92, 88, 92, 88, 92],
    moves: h.moves.map(([n, dmg, k]) => ({
      name: n,
      dmg,
      ...(k === 1 && { dodges: true }),
      ...(k === 2 && { special: true })
    }))
  };

const KIT = {
  Normal: ['Pebble Hop', 'Tumble Spin', 'Shoulder Barge', 'Whole Heart'],
  Grass: ['Leaf Flick', 'Vine Lash', 'Petal Storm', 'Forest’s Fury'],
  Fire: ['Ember Kick', 'Flare Rush', 'Lava Burst', 'Volcano Heart'],
  Water: ['Splash Jab', 'Tide Spin', 'Riptide', 'Ocean’s Roar'],
  Electric: ['Spark Tap', 'Volt Dash', 'Thunder Drum', 'Sky Splitter'],
  Ghost: ['Boo Bop', 'Lantern Glare', 'Spirit Swirl', 'Midnight Parade'],
  Dark: ['Shadow Swipe', 'Night Dive', 'Eclipse Beam', 'Endless Night'],
  Psychic: ['Mind Tap', 'Dream Wave', 'Aurora Ray', 'Cosmic Bloom'],
  Steel: ['Clang', 'Iron Spin', 'Meteor Slam', 'Fortress Crash'],
  Dragon: ['Tail Snap', 'Wyrm Rush', 'Cloudbreaker', 'Heaven Spiral']
};
// ---------- Normal creatures ----------
// A Normal creature leans towards a type each time it wins: from the land it is in, from the night, and from
// whatever it beat. Once it is ready, its trainer chooses from the types it has leaned towards.
const AWAKEN = { level: 18, tough: 10 }; // ready at 18, or from 10 straight after a tough battle
const LAND_TYPE = {
  meadow: 'Electric',
  forest: 'Grass',
  beach: 'Water',
  volcano: 'Fire',
  frost: 'Psychic',
  stadium: 'Dragon',
  gloam: 'Ghost',
  reef: 'Water',
  city: 'Steel',
  sky: 'Dragon'
};
// What each type changes about how a Normal creature looks. Everything else about it stays the same.
const GROWN = {
  Fire: { c1: '#f0683c', c3: '#ffb02e', tail: 'flame', extra: 'mane' },
  Water: { c1: '#3d9fe0', c3: '#2ec4b6', tail: 'fish', ears: 'fins' },
  Grass: { c1: '#67bd5a', c3: '#e86fa0', ears: 'antlers', extra: 'flower' },
  Electric: { c1: '#f2c230', c3: '#3a3f66', tail: 'bolt', ears: 'antennae' },
  Psychic: { c1: '#b98af0', c3: '#5ce1e6', wings: 'butterfly', extra: 'gem' },
  Ghost: { c1: '#7259c1', c3: '#8dffd6', legs: 'none', marks: 'glow' },
  Dark: { c1: '#454d7d', c3: '#ffb52e', eyes: 'fierce', tail: 'spikes', marks: 'stripes' },
  Steel: { c1: '#9db2c6', c3: '#ff7a52', eyes: 'fierce', extra: 'shell' },
  Dragon: { c1: '#3f6fe0', c3: '#ffd43b', ears: 'horns', wings: 'dragon' }
};
const grownLook = (look, type) => ({ ...look, ...GROWN[type] });
// The types to choose between: the four it leans towards most, always at least three.
function leanings(points = {}) {
  const felt = Object.keys(GROWN)
    .filter(t => points[t])
    .sort((a, b) => points[b] - points[a]);
  for (const t of ['Electric', 'Grass', 'Water']) if (felt.length < 3 && !felt.includes(t)) felt.push(t);
  return felt.slice(0, 4);
}
// The wild Normal creature, and the nine it can become.
const TUMBLE_LOOK = {
  body: 'round',
  legs: 'four',
  ears: 'none',
  eyes: 'sleepy',
  wings: 'none',
  tail: 'fluffy',
  marks: 'spots',
  extra: 'none',
  c1: '#b9b2c9',
  c2: '#fff6e6',
  c3: '#5fb8a8'
};
const TUMBLE_FORMS = {
  Fire: ['Cinderkin', 'It found its spark on the volcano. Its mane is warm enough to toast bread.'],
  Water: ['Ripplekin', 'It learned to swim by falling in, over and over, and enjoying it.'],
  Grass: ['Fernkin', 'Birds sometimes nest in its antlers. It stands very still for them.'],
  Electric: ['Fizzkin', 'It rolled through a thunderstorm and never quite stopped tingling.'],
  Psychic: ['Dreamkin', 'It listens to the northern lights and hums along.'],
  Ghost: ['Wispkin', 'It forgot to touch the ground one day, and decided it liked that better.'],
  Dark: ['Duskin', 'It keeps watch at night so that everyone else can sleep.'],
  Steel: ['Rivetkin', 'It collected so much shiny metal that it became some.'],
  Dragon: ['Galekin', 'It jumped off a hill for fun. It has not come down much since.']
};
CREATURES.Tumblekin = {
  type: 'Normal',
  stage: 1,
  look: TUMBLE_LOOK,
  text: 'A round, dozy creature that copies whatever it admires. Nobody can say what it will grow up to be.'
};
for (const [type, [name, text]] of Object.entries(TUMBLE_FORMS))
  CREATURES[name] = { type, stage: 2, form: 'Tumblekin', look: grownLook(TUMBLE_LOOK, type), text };

for (const [name, c] of Object.entries(CREATURES)) {
  const k = KIT[c.type],
    up = (c.stage - 1) * 8;
  KINDS[name] = {
    type: c.type,
    stage: c.stage,
    text: c.text,
    grows: c.grows,
    rare: c.rare,
    look: c.look,
    original: true,
    stats: [60, 60, 60, 60, 60, 60].map((v, i) => v + up * 3 + ((i * 7 + name.length * 5) % 17)),
    moves: [
      { name: k[0], dmg: 32 + up, dodges: true },
      { name: k[1], dmg: 44 + up },
      { name: k[2], dmg: 56 + up },
      { name: k[3], dmg: 110 + up, special: true }
    ]
  };
}

KINDS['The Hush'] = { ...KINDS.Hushling, design: 'Hushling', boss: true, text: 'A silence that grew too big.' };
// Each type is strong against these, and weak the other way round.
const STRONG = {
  Fire: ['Grass', 'Steel'],
  Water: ['Fire'],
  Grass: ['Water'],
  Electric: ['Water', 'Steel'],
  Ghost: ['Psychic'],
  Dark: ['Ghost'],
  Psychic: ['Dragon'],
  Steel: ['Dark'],
  Dragon: ['Electric']
};

const ZONES = {
  meadow: {
    name: 'Champion Meadow',
    levels: [8, 16],
    wild: ['Tumblekin', 'Sproutle', 'Zapbeet', 'Finnip', 'Moonhoot']
  },
  forest: {
    name: 'Whispering Forest',
    levels: [16, 26],
    wild: ['Tumblekin', 'Sproutle', 'Moonhoot', 'Wickwisp', 'Thornelk'],
    legend: 'Verdanth'
  },
  beach: {
    name: 'Coral Coast',
    levels: [20, 32],
    wild: ['Finnip', 'Clankrab', 'Jellumi', 'Tidalotter'],
    legend: 'Maristral'
  },
  volcano: {
    name: 'Ember Ridge',
    levels: [28, 40],
    wild: ['Cindram', 'Clankrab', 'Coilet', 'Blazehorn'],
    legend: 'Sunmane'
  },
  frost: {
    name: 'Frostbell Peak',
    levels: [34, 48],
    wild: ['Jellumi', 'Wickwisp', 'Coilet', 'Auroress'],
    legend: 'Stormscale'
  }
};
// Beat a zone's guardian to earn its emblem. All four open the Grand Cup.
const GUARDIANS = {
  forest: {
    name: 'Warden Fern',
    emblem: 'Leaf Emblem',
    team: [
      ['Moonhoot', 38],
      ['Lanternox', 42],
      ['Thornelk', 46]
    ],
    say: 'The forest has been whispering about you. Show me why!'
  },
  beach: {
    name: 'Captain Coral',
    emblem: 'Wave Emblem',
    team: [
      ['Fortclaw', 42],
      ['Auroress', 44],
      ['Tidalotter', 49]
    ],
    say: 'Tide’s coming in, Champion. Can you stay standing?'
  },
  volcano: {
    name: 'Smith Cinder',
    emblem: 'Ember Emblem',
    team: [
      ['Fortclaw', 47],
      ['Coilet', 48],
      ['Blazehorn', 54]
    ],
    say: 'I forge champions here. Let’s see if you crack!'
  },
  frost: {
    name: 'Ranger Bel',
    emblem: 'Frost Emblem',
    team: [
      ['Lanternox', 50],
      ['Auroress', 52],
      ['Skywyrm', 58]
    ],
    say: 'You climbed all this way? Then you are ready for my best.'
  }
};
// Each guardian fights with a trick. Work it out and the battle gets much easier.
const TRICKS = {
  shield: { name: 'Thorn Shield', tip: 'Each hit tears off one layer. Chain moves together to rip through it!' },
  tide: { name: 'Turning Tide', tip: 'Dodge and brace at high tide. Attack at low tide!' },
  heat: { name: 'Forge Heat', tip: 'The forge gets hotter every turn. Brace to let the steam out!' },
  mirror: { name: 'Mirror Ice', tip: 'It learns your last move. Never use the same one twice in a row!' }
};
const TRICK_OF = {
  forest: ['shield'],
  beach: ['tide'],
  volcano: ['heat'],
  frost: ['mirror'],
  cup: ['shield', 'tide', 'heat', 'mirror', 'shield']
};
const CUP = {
  name: 'Grand Master Orla',
  team: [
    ['Boltitan', 58],
    ['Noctalon', 58],
    ['Fortclaw', 60],
    ['Skywyrm', 62],
    ['Sunmane', 65]
  ]
};

// Hidden places. Light the three crystals in the right order (count the little lights above each) to open the way to the chest.
const CAVES = {
  grotto: {
    name: 'Glimmer Grotto',
    zone: 'forest',
    x: -38,
    z: -27,
    levels: [28, 38],
    wild: ['Lanternox', 'Thornelk', 'Noctalon', 'Wickwisp'],
    colours: ['#1f4a55', '#2c6a6d', '#6ff5dc']
  },
  hollow: {
    name: 'Ember Hollow',
    zone: 'volcano',
    x: 30,
    z: 46,
    levels: [42, 52],
    wild: ['Blazehorn', 'Fortclaw', 'Boltitan', 'Coilet'],
    colours: ['#3a2140', '#54304f', '#ff8a3d']
  },
  cavern: {
    name: 'Icebell Cavern',
    zone: 'frost',
    x: 27,
    z: -47,
    levels: [48, 58],
    wild: ['Auroress', 'Skywyrm', 'Lanternox', 'Boltitan'],
    colours: ['#33417f', '#5066ae', '#a8e6ff']
  }
};
// Treasure. 'in' puts a chest at the back of a cave.
const CHESTS = [
  { id: 'plaza', x: -11, z: -22, orbs: 5 },
  { id: 'pond', x: -28, z: -20, potions: 2 },
  { id: 'museum', x: -21, z: 20, orbs: 4 },
  { id: 'stadium', x: 26, z: 21, potions: 3 },
  { id: 'meadow', x: 24, z: -17, orbs: 5 },
  { id: 'woods1', x: -61, z: -14, orbs: 8 },
  { id: 'woods2', x: -46, z: 28, potions: 3 },
  { id: 'shore1', x: 49, z: 31, orbs: 8 },
  { id: 'shore2', x: 39, z: -31, potions: 3 },
  { id: 'ridge', x: 9, z: 64, orbs: 10 },
  { id: 'peak1', x: -30, z: -54, potions: 4 },
  { id: 'peak2', x: 6, z: -66, orbs: 10 },
  { id: 'isle1', x: 80, z: -16, orbs: 15, xp: 600, gold: true },
  { id: 'isle2', x: 87, z: 23, potions: 6, xp: 600, gold: true },
  { id: 'lava', x: -28, z: 58, orbs: 12, xp: 900, gold: true },
  { id: 'grotto', in: 'grotto', orbs: 12, xp: 700, gold: true },
  { id: 'hollow', in: 'hollow', potions: 6, xp: 1100, gold: true },
  { id: 'cavern', in: 'cavern', orbs: 20, xp: 1500, gold: true }
];
// Jobs from people in the world. kind: find, collect, deliver, catch, chest. 'from' is the person who asks (js/world.js).
// Rare visitors. A warning sounds, then one arrives for a short while. Each brings a move that anyone can learn.
const VISITS = {
  sky: {
    name: 'Cometail',
    zone: 'meadow',
    x: 28,
    z: -10,
    warn: 'Something is falling from the sky!',
    where: 'the east side of town',
    scroll: 'Wishing Star',
    colour: '#c4a6ff'
  },
  sea: {
    name: 'Lumawhale',
    zone: 'beach',
    x: 54,
    z: 12,
    warn: 'Something huge is glowing under the sea!',
    where: 'the Coral Coast',
    scroll: 'Deep Song',
    colour: '#6fe0ff'
  },
  lava: {
    name: 'Octember',
    zone: 'volcano',
    x: -19,
    z: 57,
    warn: 'The lava lake is bubbling over!',
    where: 'the Ember Ridge lava lake',
    scroll: 'Coal Juggle',
    colour: '#ff8a3d'
  },
  snow: {
    name: 'Jackalfrost',
    zone: 'frost',
    x: -27,
    z: -44,
    warn: 'A blizzard is racing down the mountain!',
    where: 'Frostbell Peak',
    scroll: 'White Rush',
    colour: '#d5ecff'
  },
  moss: {
    name: 'Mumblemoss',
    zone: 'forest',
    x: -40,
    z: 18,
    warn: 'The ground is rumbling in the forest!',
    where: 'the Whispering Forest',
    scroll: 'Old Story',
    colour: '#a6f07a'
  }
};
const SCROLL_POWER = 85;

// ---------- bounties and loot ----------
// Wild creatures sometimes drop something. Bounties ask for them.
const LOOT = {
  Normal: 'Soft Tuft',
  Grass: 'Curly Leaf',
  Fire: 'Warm Ember',
  Water: 'Sea Pearl',
  Electric: 'Fizzing Spark',
  Ghost: 'Silver Thread',
  Dark: 'Night Feather',
  Psychic: 'Dream Bubble',
  Steel: 'Bright Bolt',
  Dragon: 'Sky Scale'
};
const RARITY = [
  ['Common', '#6b7a99'],
  ['Rare', '#2f7de1'],
  ['Epic', '#9b3fe0'],
  ['Legendary', '#e08a00']
];
// Charms are worn by one creature each. hit and guard are percentages, heal is health back each turn, spark is starting power.
const CHARMS = {
  'Acorn Badge': { tier: 0, hit: 4 },
  'Pebble Button': { tier: 0, guard: 4 },
  'Clover Clip': { tier: 0, heal: 2 },
  'Tin Whistle': { tier: 0, spark: 12 },
  'Tiger Ribbon': { tier: 1, hit: 9 },
  'Turtle Brooch': { tier: 1, guard: 9 },
  'Honey Locket': { tier: 1, heal: 4 },
  'Copper Bell': { tier: 1, spark: 22, hit: 3 },
  'Stormglass Ring': { tier: 2, hit: 14, spark: 10 },
  'Castle Crest': { tier: 2, guard: 14, heal: 2 },
  'Moonwell Drop': { tier: 2, heal: 7, guard: 4 },
  'Crown of Embers': { tier: 3, hit: 22, spark: 15 },
  'Heart of the Deep': { tier: 3, heal: 9, guard: 12 },
  'Aurora Mantle': { tier: 3, hit: 12, guard: 12, heal: 4, spark: 12 }
};
const RANKS = [
  [0, 'Newcomer'],
  [3, 'Scout'],
  [8, 'Ranger'],
  [15, 'Pathfinder'],
  [25, 'Hero'],
  [40, 'Legend']
];
const rankOf = n => RANKS.filter(r => n >= r[0]).length - 1;
const ASKERS = [
  'Old Tobbin',
  'Baker Suli',
  'Captain Coral',
  'Little Ned',
  'Doctor Fenwick',
  'Granny Marrow',
  'Clockmaker Iris',
  'Postman Pell'
];
const zonesOf = n => Object.values(ZONES).filter(z => z.wild.includes(n));
// Makes one new job. taken lists targets already on the board, so no two are the same.
function makeBounty(done, taken = [], rand = Math.random) {
  const pick = l => l[Math.floor(rand() * l.length)],
    rank = rankOf(done),
    lands = Object.values(ZONES).slice(0, 2 + rank),
    wild = [...new Set(lands.flatMap(z => z.wild))].filter(n => !taken.includes(n)),
    types = [...new Set(lands.flatMap(z => z.wild).map(n => CREATURES[n].type))].filter(
      t => !taken.includes(t) && !taken.includes(LOOT[t])
    );
  const kind = pick(['bring', 'bring', 'loot', 'beat']),
    type = pick(types),
    from = pick(ASKERS),
    roll = rand() + rank * 0.07,
    tier = roll > 1.12 ? 3 : roll > 0.9 ? 2 : roll > 0.6 ? 1 : roll > 0.3 ? 0 : -1,
    pool = Object.keys(CHARMS).filter(c => CHARMS[c].tier === tier);
  const b = {
    kind,
    from,
    n: 0,
    coins: 60 + rank * 25 + Math.floor(rand() * 5) * 10,
    charm: pool.length ? pick(pool) : null
  };
  if (kind === 'bring') {
    b.target = pick(wild);
    b.need = 1;
    b.coins += 60 + CREATURES[b.target].stage * 30;
    b.ask = pick([
      `I’ve always wanted a ${b.target} of my own. Could you catch one for me?`,
      `A ${b.target} would be perfect company in my workshop. Bring me one?`,
      `I’m drawing every creature there is, and I’m missing ${b.target}!`
    ]);
  }
  if (kind === 'loot') {
    b.target = LOOT[type];
    b.type = type;
    b.need = 3 + Math.floor(rand() * 3);
    b.coins += b.need * 12;
    b.ask = `I need ${b.need} of these for a special project: ${b.target}. ${type} creatures drop them.`;
  }
  if (kind === 'beat') {
    b.target = type;
    b.need = 2 + Math.floor(rand() * 3);
    b.coins += b.need * 15;
    b.ask = `Wild ${type} creatures keep eating my sandwiches. Win ${b.need} battles against them!`;
  }
  return b;
}

// The shop. Coins come from battles, quests and treasure chests.
const SHOP = {
  orbs: { name: 'Capture orb', price: 20, text: 'For catching wild creatures.' },
  stars: { name: 'Star orb', price: 70, text: 'Much better at catching.' },
  potions: { name: 'Potion', price: 30, text: 'Heals 80 HP and clears burns and the like.' },
  megas: { name: 'Mega potion', price: 80, text: 'Heals one creature completely.' },
  berries: { name: 'Sunberry', price: 100, text: 'Wakes up a fainted creature with half health.' }
};
const GEAR = {
  power: { name: 'Power Band', price: 200, max: 5, text: 'Your whole team hits 5% harder.' },
  guard: { name: 'Guard Charm', price: 200, max: 5, text: 'Your whole team takes 5% less damage.' },
  spark: { name: 'Spark Heart', price: 150, max: 3, text: 'Start battles with more signature power.' },
  boots: { name: 'Swift Boots', price: 150, max: 3, text: 'Walk and ride faster.' },
  luck: { name: 'Lucky Coin', price: 250, max: 3, text: 'Find 20% more coins.' }
};
const CAKE = { name: 'Level cake', price: 150, text: 'One creature goes up a level straight away.' };
const QUESTS = {
  pup: {
    from: 'friend1',
    title: 'The lost Finnip',
    kind: 'find',
    species: 'Finnip',
    at: [-44, -20],
    ask: 'My little Finnip wandered off towards the forest and hasn’t come back! Will you look for it?',
    hint: 'Search the edge of the Whispering Forest',
    done: 'You found my Finnip! It smells of mushrooms. Thank you!',
    orbs: 6,
    xp: 300
  },
  parcel: {
    from: 'friend2',
    title: 'Special delivery',
    kind: 'deliver',
    to: 't4',
    ask: 'I baked shell biscuits for Surfer Kai. Could you take them to the Coral Coast before they go soft?',
    hint: 'Take the biscuits to Surfer Kai, east of town',
    handover: 'Shell biscuits? Still warm! Tell Jo they’re the best on the coast.',
    done: 'Kai liked them? Brilliant! Here, take these.',
    potions: 3,
    xp: 300
  },
  ghost: {
    from: 'friend3',
    title: 'Things that go bump',
    kind: 'catch',
    type: 'Ghost',
    ask: 'I heard a spooky noise last night. Can you catch a Ghost creature and find out what it was?',
    hint: 'Catch any Ghost creature. They come out after dark',
    done: 'It was only singing? That’s much less scary. Thanks!',
    orbs: 8,
    xp: 400
  },
  petals: {
    from: 'nurse',
    title: 'Moonpetal medicine',
    kind: 'collect',
    need: 5,
    spots: [
      [-14, -3],
      [10, 12],
      [-3, -26],
      [25, -9],
      [-20, 24],
      [7, 30],
      [-28, -9]
    ],
    ask: 'I’m out of moonpetals for my medicine. Could you pick five? They glow blue all over the meadow.',
    hint: 'Pick five glowing blue moonpetals in the meadow',
    done: 'Perfect, still glowing! These potions are for you.',
    potions: 5,
    xp: 300
  },
  grotto: {
    from: 't3',
    title: 'The singing crystals',
    kind: 'chest',
    chest: 'grotto',
    ask: 'There’s a cave north of the forest path with three crystals inside. Nobody can work out how to open it. Can you?',
    hint: 'Open the chest in Glimmer Grotto',
    done: 'You counted the little lights? Of course! Clever.',
    orbs: 10,
    xp: 600
  },
  island: {
    from: 't4',
    title: 'Message in a bottle',
    kind: 'chest',
    chest: 'isle1',
    ask: 'A bottle washed up with a treasure map! It’s on an island too far to swim. Ride a Water creature, or fly.',
    hint: 'Ride across the sea to the northern island',
    done: 'A real treasure island! I knew that map was true.',
    orbs: 10,
    xp: 700
  },
  lava: {
    from: 't5',
    title: 'Hot property',
    kind: 'chest',
    chest: 'lava',
    ask: 'I left my best chest on a rock in the lava lake. Only a Fire creature could walk there… or something that flies.',
    hint: 'Reach the rock in the lava lake, west of Ember Ridge',
    done: 'Ha! You keep what’s inside. You earned it.',
    potions: 5,
    xp: 900
  },
  cavern: {
    from: 't6',
    title: 'The heart of winter',
    kind: 'chest',
    chest: 'cavern',
    ask: 'Deep in Icebell Cavern there’s a chest older than the mountain. Are you brave enough?',
    hint: 'Open the chest in Icebell Cavern',
    done: 'You actually did it! I’m telling everyone.',
    orbs: 15,
    xp: 1200
  }
};
if (typeof module !== 'undefined')
  module.exports = {
    AWAKEN,
    LAND_TYPE,
    GROWN,
    grownLook,
    leanings,
    TUMBLE_FORMS,
    LOOT,
    RARITY,
    CHARMS,
    RANKS,
    rankOf,
    makeBounty,
    VISITS,
    SCROLL_POWER,
    TRICKS,
    TRICK_OF,
    SHOP,
    GEAR,
    CAKE,
    CAVES,
    CHESTS,
    QUESTS,
    HEROES,
    HERO_TEAM,
    CREATURES,
    STRONG,
    ZONES,
    GUARDIANS,
    CUP
  };
