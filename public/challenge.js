// Keeps battles interesting however strong the team gets. Everything about difficulty is decided here.

// How strong a team is: the average of its best three.
const teamPower = levels => {
  const best = [...levels].sort((a, b) => b - a).slice(0, 3);
  return best.length ? Math.round(best.reduce((a, b) => a + b, 0) / best.length) : 1;
};
// How far each land sits below or above the team. Further from town is always harder.
const LAND_STEP = {
  meadow: -9,
  forest: -6,
  beach: -4,
  volcano: -1,
  frost: 1,
  grotto: 0,
  hollow: 2,
  cavern: 4,
  gloam: 3,
  reef: 4,
  city: 6,
  sky: 8
};
// The player's choice, on the Options page.
const CHALLENGE = {
  relaxed: { name: 'Relaxed', step: -8, text: 'Wild creatures stay a little weaker than your team.' },
  matched: { name: 'Matched', step: 0, text: 'The lands grow with your team, and get harder further from town.' },
  fierce: { name: 'Fierce', step: 6, text: 'For champions. Everything is stronger than you!' }
};
const HIGHEST = 120; // creatures you meet can go past 100; ones you catch come down to 100
// The levels found in a land. They never drop below the land's own, and rise once the team outgrows them.
function landLevels(id, natural, power, mode = 'matched') {
  const middle = power + LAND_STEP[id] + CHALLENGE[mode].step;
  if (middle <= natural[1]) return natural;
  return [Math.max(natural[0], middle - 4), Math.min(HIGHEST, middle + 4)];
}
// A few stay young, so there is always somebody easy to catch.
const YOUNG = 0.15,
  MIGHTY = 0.12;
function wildLevel(id, natural, power, mode, rand = Math.random) {
  const [lo, hi] = rand() < YOUNG ? natural : landLevels(id, natural, power, mode);
  return Math.max(1, Math.round(lo + rand() * (hi - lo)));
}
// Trainers with a set team grow too. The strongest of them ends up a few levels above yours.
function raiseTeam(team, power, above = 3, mode = 'matched') {
  const top = Math.max(...team.map(([, lv]) => lv)),
    lift = Math.max(0, Math.min(HIGHEST, power + above + CHALLENGE[mode].step) - top);
  return team.map(([name, lv]) => [name, lv + lift]);
}
// Past level 50 your upgrades, charms and best moves really add up, so opponents get tougher to match.
// Wild ones fight alone, so they need a little more.
const extraHealth = (lv, alone) => 1 + Math.max(0, lv - 50) * (alone ? 0.028 : 0.018);
const extraForce = lv => 1 + Math.max(0, lv - 50) * 0.009;
if (typeof module !== 'undefined')
  module.exports = {
    teamPower,
    LAND_STEP,
    CHALLENGE,
    landLevels,
    wildLevel,
    raiseTeam,
    extraHealth,
    extraForce,
    HIGHEST,
    YOUNG,
    MIGHTY
  };
