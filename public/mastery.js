// Mastery stars: what level 100 creatures earn instead of levels. Each star is a choice, so no two need be alike.
const STAR_XP = [2200, 3600, 5200, 7200, 10000]; // XP for each star, on top of the one before
const MAX_STARS = STAR_XP.length;
const STAR_GIFTS = {
  might: { name: 'Might', text: 'Hits 6% harder', colour: '#f0435f' },
  heart: { name: 'Heart', text: '8% more health', colour: '#2fbf62' },
  spirit: { name: 'Spirit', text: 'Starts battles with 10% more power', colour: '#7a5cff' }
};
// How many stars that much XP has earned, and how far along the next one is.
function starProgress(xp = 0) {
  let stars = 0;
  while (stars < MAX_STARS && xp >= STAR_XP[stars]) xp -= STAR_XP[stars++];
  return { stars, xp: stars === MAX_STARS ? 0 : xp, need: STAR_XP[stars] || 0 };
}
const giftCount = (picks = [], gift) => picks.filter(p => p === gift).length;
const masteryOf = (picks = []) => ({
  hit: giftCount(picks, 'might') * 6,
  health: 1 + giftCount(picks, 'heart') * 0.08,
  power: giftCount(picks, 'spirit') * 10
});
// Each star counts as two levels when the game decides who to send against you.
const STAR_LEVELS = 2;
if (typeof module !== 'undefined')
  module.exports = { STAR_XP, MAX_STARS, STAR_GIFTS, STAR_LEVELS, starProgress, masteryOf };
