// Earlier versions used different names. Saved games and backups are carried over to the new ones here.
const RENAMED = {
  Vaporeon: 'Rippletail',
  Pikachu: 'Fizzwick',
  Gengar: 'Gigglegloom',
  Charizard: 'Kilnhorn',
  Dragonite: 'Cloudrake',
  Metagross: 'Anvilback',
  Blastoise: 'Shellspout',
  Arcanine: 'Flarewool',
  Electivire: 'Ampjack',
  Umbreon: 'Inkfeather',
  Leafeon: 'Fernfawn',
  Rillaboom: 'Drumroot',
  Gallade: 'Prismbell',
  Espeon: 'Dreamdrift',
  Bulbasaur: 'Budbuck',
  Celebi: 'Amberlume'
};
const RENAMED_PEOPLE = {
  Ash: 'Robin',
  Lance: 'Talon',
  Steven: 'Quentin',
  Diantha: 'Isolde',
  Leon: 'Barnaby',
  Cynthia: 'Odette',
  Alain: 'Corvin',
  Gary: 'Jasper'
};
function renameSave(save) {
  if (!save || save.renamed) return save;
  const words = new RegExp(`\\b(${Object.keys(RENAMED).join('|')})\\b`, 'g');
  const walk = v =>
    typeof v === 'string'
      ? v.replace(words, w => RENAMED[w])
      : Array.isArray(v)
        ? v.map(walk)
        : v && typeof v === 'object'
          ? Object.fromEntries(Object.entries(v).map(([k, x]) => [RENAMED[k] || k, walk(x)]))
          : v;
  // Names the player typed are left exactly as they are.
  const typed = Object.fromEntries(
    ['player', 'rival', 'friends', 'friend2', 'made'].filter(k => k in save).map(k => [k, save[k]])
  );
  const out = { ...walk(save), ...typed, renamed: 1 };
  if (Array.isArray(out.records)) out.records = out.records.map(r => ({ ...r, foe: RENAMED_PEOPLE[r.foe] || r.foe }));
  // A battle that was paused part-way: its attacks have new names too.
  for (const b of [out.battle, out.paused]) {
    if (!b || !Array.isArray(b.foes)) continue;
    b.foe = RENAMED_PEOPLE[b.foe] || b.foe;
    b.last = null;
    const f = b.foes[b.idx],
      kind = f && KINDS[f.name];
    if (!b.incoming || !kind || kind.moves.some(m => m.name === b.incoming[0])) continue;
    const list = foeMoves(f.name),
      match = list.find(m => m[1] === b.incoming[1]) || list[0];
    b.incoming = [match[0], b.incoming[1]];
    b.lastFoe = match[0];
  }
  return out;
}
if (typeof module !== 'undefined') module.exports = { RENAMED, RENAMED_PEOPLE, renameSave };
