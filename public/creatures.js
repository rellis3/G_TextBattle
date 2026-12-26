// Original creatures and the new adventure. Safe to edit: names, levels, places and moves all live here.
// Each line has a body design (js/sculpt.js) picked by its type, and a stage: 1 young, 2 grown, 3 legendary.
const CREATURES = {
  Sproutle: { type:'Grass', stage:1, grows:['Thornelk', 18], text:'Naps in sunny spots. The flower between its ears opens when it is happy.' },
  Thornelk: { type:'Grass', stage:2, text:'Its leafy antlers grow a new branch for every friend it makes.' },
  Cindram: { type:'Fire', stage:1, grows:['Blazehorn', 20], text:'Its mane crackles like a campfire. Marshmallows are its favourite food.' },
  Blazehorn: { type:'Fire', stage:2, text:'Charges with a burning mane. Its horns glow white when it is determined.' },
  Finnip: { type:'Water', stage:1, grows:['Tidalotter', 18], text:'Surfs on its own tail and splashes anyone who looks too serious.' },
  Tidalotter: { type:'Water', stage:2, text:'Can call up a wave from the smallest puddle.' },
  Zapbeet: { type:'Electric', stage:1, grows:['Boltitan', 22], text:'Stores static in its wing cases. Do not hug on a dry day.' },
  Boltitan: { type:'Electric', stage:2, text:'The storm between its antennae can light a whole town.' },
  Wickwisp: { type:'Ghost', stage:1, grows:['Lanternox', 24], text:'Guides lost travellers home, usually by the scenic route.' },
  Lanternox: { type:'Ghost', stage:2, text:'Every light it carries is a secret somebody told it.' },
  Moonhoot: { type:'Dark', stage:1, grows:['Noctalon', 22], text:'Wide awake at midnight and very grumpy at breakfast.' },
  Noctalon: { type:'Dark', stage:2, text:'Flies so quietly that only its shadow gives it away.' },
  Jellumi: { type:'Psychic', stage:1, grows:['Auroress', 24], text:'Floats on daydreams. It changes colour to match nearby moods.' },
  Auroress: { type:'Psychic', stage:2, text:'Its ribbons paint lights across the northern sky.' },
  Clankrab: { type:'Steel', stage:1, grows:['Fortclaw', 25], text:'Polishes its shell every morning and expects you to notice.' },
  Fortclaw: { type:'Steel', stage:2, text:'A walking castle. Smaller creatures shelter under it in storms.' },
  Coilet: { type:'Dragon', stage:1, grows:['Skywyrm', 30], text:'Curls up like a rope and pretends to be treasure.' },
  Skywyrm: { type:'Dragon', stage:2, text:'Swims through clouds. Rainbows appear where it has been.' },
  Sunmane: { type:'Fire', stage:3, text:'A legend of the volcano. It is said the first sunrise was its roar.' },
  Verdanth: { type:'Grass', stage:3, text:'A legend of the forest. Flowers bloom in every footprint.' },
  Maristral: { type:'Water', stage:3, text:'A legend of the coast. The tide waits for its permission.' },
  Stormscale: { type:'Dragon', stage:3, text:'A legend of the frozen peak. Winter is the sound of it sleeping.' }
};

// The champion's own team. Each has its own body, attack style and one of the signature moves from the original adventure.
const HEROES = {
  Brinkit: { type:'Water', style:'surf', text:'A sea-ferret in a shell collar. It collects smooth glass and never forgets a wave.', moves:[['Shell Skip',35,1],['Foam Spiral',45],['Undertow',60],['Tidebreaker',70],['Ocean Storm Frenzy',150,2]] },
  Voltflit: { type:'Electric', style:'glide', text:'A lynx kitten with moth wings. It dances around street lamps and leaves sparks behind.', moves:[['Static Pounce',35,1],['Moth Bolt',50],['Flicker Claw',60],['Lamplight Dive',70],['Thunderstorm Frenzy',130,2]] },
  Quiltergeist: { type:'Ghost', style:'phase', text:'A haunted patchwork quilt. Every patch is a dream it has looked after.', moves:[['Button Toss',35,1],['Loose Thread',50],['Blanket Drop',60],['Bad Dream',75],['Phantom Apocalypse',140,2]] },
  Cragmaw: { type:'Fire', style:'slam', text:'A six-legged lava drake with a hammer tail. Its armour glows brighter when it is proud.', moves:[['Cinder Hop',35,1],['Magma Spit',50],['Hammer Tail',60],['Faultline',75],['Firefly',110,2],['Inferno Storm',140,2]] },
  Galewing: { type:'Dragon', style:'dive', text:'A sky-ray with antlers. Whole flocks of birds rest on its back during long flights.', moves:[['Slipstream',35,1],['Cloud Lash',50],['Jet Dive',60],['Hurricane Turn',75],['Dragon Storm Frenzy',140,2]] },
  Cogadillo: { type:'Steel', style:'spin', text:'A clockwork armadillo. Nobody knows who winds it up each morning.', moves:[['Gear Roll',35,1],['Spring Punch',50],['Clock Strike',60],['Boulder Bowl',70],['Thunder Floor',120,2]] }
};
const HERO_TEAM = Object.keys(HEROES);
for (const [name, h] of Object.entries(HEROES)) POKEMON[name] = { type:h.type, style:h.style, stage:2, hero:true, text:h.text, stats:[88,92,88,92,88,92], moves:h.moves.map(([n, dmg, k]) => ({ name:n, dmg, ...(k === 1 && { dodges:true }), ...(k === 2 && { special:true }) })) };

const KIT = {
  Grass:['Leaf Flick','Vine Lash','Petal Storm','Forest’s Fury'], Fire:['Ember Kick','Flare Rush','Lava Burst','Volcano Heart'], Water:['Splash Jab','Tide Spin','Riptide','Ocean’s Roar'],
  Electric:['Spark Tap','Volt Dash','Thunder Drum','Sky Splitter'], Ghost:['Boo Bop','Lantern Glare','Spirit Swirl','Midnight Parade'], Dark:['Shadow Swipe','Night Dive','Eclipse Beam','Endless Night'],
  Psychic:['Mind Tap','Dream Wave','Aurora Ray','Cosmic Bloom'], Steel:['Clang','Iron Spin','Meteor Slam','Fortress Crash'], Dragon:['Tail Snap','Wyrm Rush','Cloudbreaker','Heaven Spiral']
};
for (const [name, c] of Object.entries(CREATURES)) {
  const k = KIT[c.type], up = (c.stage - 1) * 8;
  POKEMON[name] = { type:c.type, stage:c.stage, text:c.text, grows:c.grows, original:true, stats:[60,60,60,60,60,60].map((v, i) => v + up * 3 + (i * 7 + name.length * 5) % 17),
    moves:[{ name:k[0], dmg:32 + up, dodges:true }, { name:k[1], dmg:44 + up }, { name:k[2], dmg:56 + up }, { name:k[3], dmg:110 + up, special:true }] };
}

// Each type is strong against these, and weak the other way round.
const STRONG = { Fire:['Grass','Steel'], Water:['Fire'], Grass:['Water'], Electric:['Water','Steel'], Ghost:['Psychic'], Dark:['Ghost'], Psychic:['Dragon'], Steel:['Dark'], Dragon:['Electric'] };

const ZONES = {
  meadow:{ name:'Champion Meadow', levels:[8,16], wild:['Sproutle','Zapbeet','Finnip','Moonhoot'] },
  forest:{ name:'Whispering Forest', levels:[16,26], wild:['Sproutle','Moonhoot','Wickwisp','Thornelk'], legend:'Verdanth' },
  beach:{ name:'Coral Coast', levels:[20,32], wild:['Finnip','Clankrab','Jellumi','Tidalotter'], legend:'Maristral' },
  volcano:{ name:'Ember Ridge', levels:[28,40], wild:['Cindram','Clankrab','Coilet','Blazehorn'], legend:'Sunmane' },
  frost:{ name:'Frostbell Peak', levels:[34,48], wild:['Jellumi','Wickwisp','Coilet','Auroress'], legend:'Stormscale' }
};
// Beat a zone's guardian to earn its emblem. All four open the Grand Cup.
const GUARDIANS = {
  forest:{ name:'Warden Fern', emblem:'Leaf Emblem', team:[['Moonhoot',38],['Lanternox',42],['Thornelk',46]], say:'The forest has been whispering about you. Show me why!' },
  beach:{ name:'Captain Coral', emblem:'Wave Emblem', team:[['Fortclaw',42],['Auroress',44],['Tidalotter',49]], say:'Tide’s coming in, Champion. Can you stay standing?' },
  volcano:{ name:'Smith Cinder', emblem:'Ember Emblem', team:[['Fortclaw',47],['Coilet',48],['Blazehorn',54]], say:'I forge champions here. Let’s see if you crack!' },
  frost:{ name:'Ranger Bel', emblem:'Frost Emblem', team:[['Lanternox',50],['Auroress',52],['Skywyrm',58]], say:'You climbed all this way? Then you are ready for my best.' }
};
const CUP = { name:'Grand Master Orla', team:[['Boltitan',58],['Noctalon',58],['Fortclaw',60],['Skywyrm',62],['Sunmane',65]] };
if (typeof module !== 'undefined') module.exports = { HEROES, HERO_TEAM, CREATURES, STRONG, ZONES, GUARDIANS, CUP };
