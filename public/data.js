// All content lives here, so you can edit the adventure without touching the engine.
// stats: base HP, Attack, Defence, Sp. Atk, Sp. Def, Speed (display only; battle HP is 150)
const TYPES = { Electric:['⚡','#d9a800'], Water:['🌊','#1676d2'], Fire:['🔥','#d9481c'], Ghost:['👻','#6a3fa0'], Dark:['🌙','#39405f'],
  Grass:['🍃','#2f9e44'], Psychic:['🔮','#d6336c'], Steel:['⚙️','#6c7a89'], Dragon:['🐉','#5a4fcf'] };

const m = (name, dmg, extra = {}) => ({ name, dmg, ...extra });
const mon = (type, stats, moves) => ({ type, stats, moves });

const POKEMON = {
  Arcanine: mon('Fire',[90,110,80,100,80,95],[m('Flamethrower',45),m('Extreme Speed',35),m('Fire Fang',40)]),
  Electivire: mon('Electric',[75,123,67,95,85,95],[m('Thunder Punch',45),m('Thunderbolt',45),m('Iron Tail',40)]),
  Pikachu: mon('Electric',[35,55,40,50,50,90],[m('Quick Attack',35,{dodges:true}),m('Iron Tail',45),m('Electro Ball',50),m('Thunderbolt',60),m('Volt Tackle',70),m('Thunderstorm Frenzy',130,{special:true})]),
  Gengar: mon('Ghost',[60,65,60,130,75,110],[m('Shadow Ball',55),m('Sludge Bomb',55),m('Dark Pulse',45),m('Thunderbolt',55),m('G-Max Terror',80),m('Phantom Apocalypse',140,{special:true})]),
  Charizard: mon('Fire',[78,84,78,109,85,100],[m('Flamethrower',55),m('Dragon Claw',45),m('Air Slash',45),m('Fly',50,{dodges:true}),m('Blast Burn',75),m('G-Max Wildfire',85),m('Firefly',110,{special:true}),m('Inferno Storm',140,{special:true})]),
  Vaporeon: mon('Water',[130,65,60,110,95,65],[m('Quick Attack',35,{dodges:true}),m('Water Pulse',35),m('Aqua Tail',45),m('Ice Beam',45),m('Hydro Pump',60),m('Hydro Beam',70),m('Ocean Storm Frenzy',150,{special:true})]),
  Dragonite: mon('Dragon',[91,134,95,100,100,80],[m('Dragon Claw',45),m('Dragon Rush',55),m('Thunder Punch',45),m('Hurricane',60),m('Hyper Beam',75),m('Outrage',65),m('Dragon Storm Frenzy',140,{special:true})]),
  Metagross: mon('Steel',[80,135,130,95,90,70],[m('Meteor Mash',60),m('Earthquake',60),m('Thunderbolt',50),m('Thunder Floor',120,{special:true})]),
  Blastoise: mon('Water',[79,83,100,85,105,78],[m('Water Pulse',35),m('Skull Bash',55),m('Hydro Pump',60)]),
  Umbreon: mon('Dark',[95,65,110,60,130,65],[m('Quick Attack',35,{dodges:true}),m('Bite',40),m('Dark Pulse',55)]),
  Leafeon: mon('Grass',[65,110,130,60,65,95],[m('Quick Attack',35,{dodges:true}),m('Leaf Blade',60),m('Solar Beam',75)]),
  Rillaboom: mon('Grass',[100,125,90,60,70,85],[m('Drum Beating',55),m('Wood Hammer',70),m('Knock Off',45)]),
  Gallade: mon('Psychic',[68,125,65,65,115,80],[m('Psycho Cut',50),m('Leaf Blade',60),m('Close Combat',70)]),
  Espeon: mon('Psychic',[65,65,60,130,95,110],[m('Quick Attack',35,{dodges:true}),m('Psybeam',45),m('Psychic',65)]),
  Bulbasaur: mon('Grass',[45,49,49,65,65,45],[m('Vine Whip',35),m('Razor Leaf',45),m('Solar Beam',75)]),
  Celebi: mon('Psychic',[100,100,100,100,100,100],[m('Magical Leaf',50),m('Psychic',65),m('Leaf Storm',80)])
};

// Gary's moves are kept modest so his attacks don't end a battle too fast.
const FOE_MOVES = { Umbreon:[['Dark Pulse',40],['Bite',30],['Quick Attack',25],['Shadow Ball',40]] };

const COMBOS = [
  ['Firefly','Charizard','Flamethrower + a ground-based fire attack',110],
  ['Thunderstorm Frenzy','Pikachu','Quick Attack, Iron Tail, Electro Ball, Thunderbolt, Volt Tackle',130],
  ['Inferno Storm','Charizard','Flamethrower, Dragon Claw, Air Slash, Blast Burn, G-Max Wildfire, Fly',140],
  ['Phantom Apocalypse','Gengar','G-Max Terror, Shadow Ball, Sludge Bomb, Dark Pulse, Thunderbolt',140],
  ['Thunder Floor','Metagross','Earthquake with Thunderbolt sent into the ground',120],
  ['Dragon Storm Frenzy','Dragonite','Dragon Claw, Dragon Rush, Hurricane, Thunder Punch, Hyper Beam, Outrage',140],
  ['Ocean Storm Frenzy','Vaporeon','Hydro Pump, Aqua Tail, Quick Attack, Ice Beam, Water Pulse, Hydro Beam',150]
];
const UNASSIGNED = ['Thunder Boom','Thundercrash','Dive Tail','Flame Flower'];
const BEATEN = ['Ash','Lance','Steven','Diantha','Leon','Cynthia','Alain'];
// Exhibition rematch line-ups (made up for this site: edit freely).
const REMATCH = { Ash:['Pikachu','Charizard','Bulbasaur'], Lance:['Dragonite','Charizard'], Steven:['Metagross'], Diantha:['Gallade'],
  Leon:['Rillaboom','Charizard'], Cynthia:['Umbreon','Leafeon'], Alain:['Charizard','Metagross'] };
const STORY = [
  ['Paldea','I caught Sprigatito and gave it to Ash.'],
  ['Alola Museum','Celebi hatched from a glowing fossil exhibit, and I caught it.'],
  ['Pokémon School, Alola','I visited Professor Kukui.'],
  ['Alola battle','Charizard’s Firefly defeated Kiawe’s Turtonator.'],
  ['Pallet Town, Kanto','We visited Professor Oak.'],
  ['Indigo Plateau','Gary challenged me. The battle is on!']
];
const COMPANIONS = 'Ash, Pikachu, Goh (who caught Alolan Vulpix), Chloe (who has Eevee and caught Mimikyu), Kiawe and Professor Kukui';
if (typeof module !== 'undefined') module.exports = { POKEMON, FOE_MOVES, REMATCH };
