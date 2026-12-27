// Bounties, dropped materials and charms.
import { earn, save } from './state.js';

export const fillBoard = () => {
  while (save.jobs.length < 3)
    save.jobs.push(
      makeBounty(
        save.jobsDone,
        save.jobs.map(j => j.target)
      )
    );
};
export const jobCount = j =>
  j.kind === 'bring'
    ? save.caught.includes(j.target)
      ? 1
      : 0
    : j.kind === 'loot'
      ? Math.min(j.need, save.loot[j.target] || 0)
      : j.n;
export const jobReady = j => jobCount(j) >= j.need;
export const tier = c => RARITY[CHARMS[c].tier];
export const perks = c => {
  const { hit, guard, heal, spark } = CHARMS[c];
  return [
    hit && `+${hit}% damage`,
    guard && `${guard}% less damage taken`,
    heal && `heals ${heal}% each turn`,
    spark && `+${spark} starting power`
  ]
    .filter(Boolean)
    .join(', ');
};
// A duplicate charm turns into coins.
export function giveCharm(c) {
  if (save.charms.includes(c)) {
    const n = earn(60 + CHARMS[c].tier * 90);
    return `another ${c}, swapped for ${n} coins`;
  }
  save.charms.push(c);
  return `${tier(c)[0]} charm: ${c}`;
}
export const charmFrom = t => {
  const l = Object.keys(CHARMS).filter(c => CHARMS[c].tier === t),
    fresh = l.filter(c => !save.charms.includes(c));
  return (fresh.length ? fresh : l)[Math.floor(Math.random() * (fresh.length || l.length))];
};
// After beating or catching something wild: count it for bounties, and maybe find something it dropped.
export function spoils(name) {
  const type = KINDS[name].type,
    out = [];
  save.jobs.forEach(j => {
    if (j.kind === 'beat' && j.target === type && j.n < j.need) {
      j.n++;
      out.push(`Bounty: ${j.n} of ${j.need} ${type} battles`);
    }
  });
  if (Math.random() < 0.7) {
    const n = Math.random() < 0.25 ? 2 : 1;
    save.loot[LOOT[type]] = (save.loot[LOOT[type]] || 0) + n;
    out.push(`It dropped ${n > 1 ? n + ' × ' : 'a '}${LOOT[type]}`);
  }
  return out;
}
