// All content lives here, so you can edit the adventure without touching the engine.
// stats: base HP, Attack, Defence, Sp. Atk, Sp. Def, Speed (display only; health in battle comes from level)
const TYPES = {
  Electric: ['⚡', '#d9a800'],
  Water: ['🌊', '#1676d2'],
  Fire: ['🔥', '#d9481c'],
  Ghost: ['👻', '#6a3fa0'],
  Dark: ['🌙', '#39405f'],
  Grass: ['🍃', '#2f9e44'],
  Psychic: ['🔮', '#d6336c'],
  Steel: ['⚙️', '#6c7a89'],
  Dragon: ['🐉', '#5a4fcf'],
  Normal: ['⭐', '#8d8798']
};

const m = (name, dmg, extra = {}) => ({ name, dmg, ...extra });
const mon = (type, stats, moves) => ({ type, stats, moves });

// The champion's first team and the rivals' creatures. Each uses the body design for its type (js/sculpt.js).
const KINDS = {
  Flarewool: mon('Fire', [90, 110, 80, 100, 80, 95], [m('Wool Blaze', 45), m('Spark Sprint', 35), m('Hot Hoof', 40)]),
  Ampjack: mon('Electric', [75, 123, 67, 95, 85, 95], [m('Jolt Jab', 45), m('Crackle Bolt', 45), m('Wire Whip', 40)]),
  Fizzwick: mon(
    'Electric',
    [35, 55, 40, 50, 50, 90],
    [
      m('Zip Dash', 35, { dodges: true }),
      m('Wire Whip', 45),
      m('Fizz Orb', 50),
      m('Crackle Bolt', 60),
      m('Lightning Leap', 70),
      m('Thunderstorm Frenzy', 130, { special: true })
    ]
  ),
  Gigglegloom: mon(
    'Ghost',
    [60, 65, 60, 130, 75, 110],
    [
      m('Giggle Orb', 55),
      m('Gloom Splat', 55),
      m('Spooky Stare', 45),
      m('Crackle Bolt', 55),
      m('Grand Fright', 80),
      m('Phantom Apocalypse', 140, { special: true })
    ]
  ),
  Kilnhorn: mon(
    'Fire',
    [78, 84, 78, 109, 85, 100],
    [
      m('Kiln Blast', 55),
      m('Horn Rake', 45),
      m('Ember Gust', 45),
      m('Smoke Leap', 50, { dodges: true }),
      m('Furnace Roar', 75),
      m('Wildfire Charge', 85),
      m('Firefly', 110, { special: true }),
      m('Inferno Storm', 140, { special: true })
    ]
  ),
  Rippletail: mon(
    'Water',
    [130, 65, 60, 110, 95, 65],
    [
      m('Zip Dash', 35, { dodges: true }),
      m('Ripple Ring', 35),
      m('Tail Splash', 45),
      m('Frost Spray', 45),
      m('Geyser', 60),
      m('Hydro Beam', 70),
      m('Ocean Storm Frenzy', 150, { special: true })
    ]
  ),
  Cloudrake: mon(
    'Dragon',
    [91, 134, 95, 100, 100, 80],
    [
      m('Talon Rake', 45),
      m('Sky Charge', 55),
      m('Jolt Jab', 45),
      m('Gale Spin', 60),
      m('Sunburst Beam', 75),
      m('Rampage', 65),
      m('Dragon Storm Frenzy', 140, { special: true })
    ]
  ),
  Anvilback: mon(
    'Steel',
    [80, 135, 130, 95, 90, 70],
    [m('Anvil Drop', 60), m('Ground Pound', 60), m('Crackle Bolt', 50), m('Thunder Floor', 120, { special: true })]
  ),
  Shellspout: mon('Water', [79, 83, 100, 85, 105, 78], [m('Ripple Ring', 35), m('Shell Ram', 55), m('Geyser', 60)]),
  Inkfeather: mon(
    'Dark',
    [95, 65, 110, 60, 130, 65],
    [m('Zip Dash', 35, { dodges: true }), m('Sharp Peck', 40), m('Ink Wave', 55)]
  ),
  Fernfawn: mon(
    'Grass',
    [65, 110, 130, 60, 65, 95],
    [m('Zip Dash', 35, { dodges: true }), m('Fern Slash', 60), m('Sunbeam', 75)]
  ),
  Drumroot: mon('Grass', [100, 125, 90, 60, 70, 85], [m('Root Drum', 55), m('Log Slam', 70), m('Bark Swipe', 45)]),
  Prismbell: mon('Psychic', [68, 125, 65, 65, 115, 80], [m('Prism Slice', 50), m('Bell Ring', 60), m('Mind Rush', 70)]),
  Dreamdrift: mon(
    'Psychic',
    [65, 65, 60, 130, 95, 110],
    [m('Zip Dash', 35, { dodges: true }), m('Dream Ray', 45), m('Mind Wave', 65)]
  ),
  Budbuck: mon('Grass', [45, 49, 49, 65, 65, 45], [m('Vine Flick', 35), m('Leaf Toss', 45), m('Sunbeam', 75)]),
  Amberlume: mon(
    'Psychic',
    [100, 100, 100, 100, 100, 100],
    [m('Glow Leaf', 50), m('Mind Wave', 65), m('Petal Gale', 80)]
  )
};

// Jasper's moves are kept modest so his attacks don't end the story battle too fast.
const FOE_MOVES = {
  Inkfeather: [
    ['Ink Wave', 40],
    ['Sharp Peck', 30],
    ['Zip Dash', 25],
    ['Giggle Orb', 40]
  ]
};

// Signature moves, and the attacks each one is made of.
const COMBOS = [
  ['Firefly', 'Kilnhorn', 'Kiln Blast + a ground-based fire attack', 110],
  ['Thunderstorm Frenzy', 'Fizzwick', 'Zip Dash, Wire Whip, Fizz Orb, Crackle Bolt, Lightning Leap', 130],
  ['Inferno Storm', 'Kilnhorn', 'Kiln Blast, Horn Rake, Ember Gust, Furnace Roar, Wildfire Charge, Smoke Leap', 140],
  ['Phantom Apocalypse', 'Gigglegloom', 'Grand Fright, Giggle Orb, Gloom Splat, Spooky Stare, Crackle Bolt', 140],
  ['Thunder Floor', 'Anvilback', 'Ground Pound with Crackle Bolt sent into the ground', 120],
  ['Dragon Storm Frenzy', 'Cloudrake', 'Talon Rake, Sky Charge, Gale Spin, Jolt Jab, Sunburst Beam, Rampage', 140],
  ['Ocean Storm Frenzy', 'Rippletail', 'Geyser, Tail Splash, Zip Dash, Frost Spray, Ripple Ring, Hydro Beam', 150]
];
const UNASSIGNED = ['Thunder Boom', 'Thundercrash', 'Dive Tail', 'Flame Flower'];
// Champions already beaten in the earlier adventure, and their rematch line-ups (edit freely).
const BEATEN = ['Robin', 'Talon', 'Quentin', 'Isolde', 'Barnaby', 'Odette', 'Corvin'];
const REMATCH = {
  Robin: ['Fizzwick', 'Kilnhorn', 'Budbuck'],
  Talon: ['Cloudrake', 'Kilnhorn'],
  Quentin: ['Anvilback'],
  Isolde: ['Prismbell'],
  Barnaby: ['Drumroot', 'Kilnhorn'],
  Odette: ['Inkfeather', 'Fernfawn'],
  Corvin: ['Kilnhorn', 'Anvilback']
};
const STORY = [
  ['The Sunny Isles', 'I caught a little Sproutle and gave it to Robin.'],
  ['Noor’s Museum', 'Amberlume hatched from a glowing fossil, and I caught it.'],
  ['Quill’s School', 'I visited Professor Quill.'],
  ['Island battle', 'Kilnhorn’s Firefly defeated Trainer Marlo’s Fortclaw.'],
  ['Ivy’s Lab', 'We visited Researcher Ivy.'],
  ['Grand Stadium', 'Jasper challenged me. The battle is on!']
];
if (typeof module !== 'undefined') module.exports = { KINDS, FOE_MOVES, REMATCH };
