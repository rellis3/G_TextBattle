// The Skybell League: entering, matches, the Masters Tournament and becoming World Champion. The rules are in league.js.
import { sound } from '../js/audio.js';
import { banner, earn, hpOf, levelOf, mine, persist, save, toast, ui } from './state.js';
import { charmFrom, giveCharm } from './prizes.js';
import { playScene } from './chapters.js';
import { leagueDuel } from './together.js';
import { drawHud } from './hud.js';
import { challenge, join } from './fight.js';
import { drawMenu } from './menu.js';

const L = () => save.league;
export const who = id => (id === 'fam' ? familyRival() : ROSTER[id]);
const familyRival = () => ({
  id: 'fam',
  name: L().family.name,
  type: 'Normal',
  style: { coat: '#1fb6a6', hair: '#3a2418' },
  line: 'You didn’t think I’d sit this one out, did you?',
  home: 'stadium'
});
export const nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
export const teamFor = rank => save.team.slice(0, matchSize(rank, save.team.length));
export const canEnterCup = () => rankIn(L()) <= 8 && !L().cup && !L().rest;

export function enterLeague() {
  save.league = newLeague();
  L().cards = pickRivals(L());
  persist();
  sound('emblem');
  banner('Welcome to the Skybell League!');
  drawMenu();
  drawHud();
}
// Somebody at home can take a place on the ladder. They play their own matches against you, on this computer.
export function addFamily(name, team) {
  const spot = L().order.indexOf('fam');
  L().family = { name, team };
  if (spot < 0) {
    const me = rankIn(L()),
      at = Math.max(8, me - 4) + (me - 4 <= 8 ? 6 : 0); // a few places above you, or just below the Master Eight
    L().order[at] = 'fam';
  }
  L().cards = pickRivals(L());
  if (!gateAbove(L()) && L().cards.length < 4) L().cards.push({ id: 'fam', kind: 'family' });
  persist();
  sound('caught');
  drawMenu();
}

// kind: safe, fair, bold, promotion, challenger or cup
export function playMatch(id, kind) {
  const rival = who(id),
    cup = kind === 'cup',
    big = cup || kind === 'promotion',
    rank = cup ? 1 : kind === 'promotion' ? rankIn(L(), id) : rankIn(L());
  if (id === 'fam' && !cup) {
    const names = [save.player || 'Player 1', rival.name];
    return leagueDuel(names, [save.team.slice(0, 3), L().family.team], won => {
      const text = settled(id, won);
      persist();
      toast(text);
    });
  }
  challenge(() => {
    const team = teamFor(rank).map(n => ({
        ...fighter(n, levelOf(n), undefined, save.xp[n] || 0),
        charm: CHARMS[save.worn[n]]
      })),
      stage = cup ? L().cup.rounds.length - 1 : 0,
      foes = leagueTeam(
        L(),
        ROSTER[id] ? id : 's5',
        team.map(p => p.lv),
        stage
      );
    return leagueBattle(rival, foes, team, {
      place: big ? 'stadium' : rival.home,
      leagueId: id,
      kind,
      big,
      ...leagueRules(L(), id, big)
    });
  });
}
function settled(id, won) {
  const r = settle(L(), id, won);
  L().rest = L().rest && !won;
  L().cards = pickRivals(L());
  if (r.promoted) return `Promoted to ${r.promoted}! You’re ${nth(r.rank)} now.`;
  const gate = gateAbove(L()) ? ' Your next match is for promotion!' : '';
  if (won)
    return r.rank < r.before
      ? `Up ${r.before - r.rank} to ${nth(r.rank)} place!${gate}`
      : `Still ${nth(r.rank)}.${gate}`;
  return r.rank > r.before ? `Down to ${nth(r.rank)} place. You’ll get it back!` : `Still ${nth(r.rank)} place.`;
}

// Called the moment a league battle ends. Returns the line that goes with the prizes.
export function leagueResult(s) {
  const won = s.over === 'win';
  if (s.kind !== 'cup') {
    const text = settled(s.leagueId, won);
    if (won && s.kind === 'promotion') return `${text}\nYou won ${giveCharm(charmFrom(1))}!`;
    return text;
  }
  if (!won) {
    L().cup = null;
    L().rest = true;
    return 'Out of the tournament this time. Win one more league match and you can enter again!';
  }
  const round = ROUNDS[L().cup.rounds.length - 1];
  if (!cupAdvance(L().cup)) return `You won the ${round.toLowerCase()}!`;
  L().titles++;
  L().hall.unshift({ season: L().season, team: s.team.map(p => ({ name: p.name, lv: p.lv })) });
  s.champion = true;
  return 'YOU ARE THE WORLD CHAMPION!';
}
// Once the player is back in the world: the mask comes off, and a new season begins.
export function crown() {
  const first = L().titles === 1,
    end = () => {
      if (!save.caught.includes('Candlewyrm')) join('Candlewyrm', Math.max(...mine().map(levelOf)));
      const coins = earn(1000),
        charm = giveCharm(charmFrom(3));
      newSeason(L());
      L().cards = pickRivals(L());
      persist();
      drawHud();
      sound('emblem');
      banner('World Champion!');
      toast(
        `You won ${coins} coins and ${charm}. ${first ? 'Candlewyrm is your friend now! ' : ''}Season ${L().season} has begun.`
      );
    };
  playScene(
    first
      ? REVEAL
      : [
          [LANTERN, 'Beaten again! You really are something, {me}.'],
          [LANTERN, 'Same time next season? I’ll bring the bandages.']
        ],
    end
  );
}

// ---------- challengers who walk up to you ----------
export function callChallenger() {
  if (!L() || L().cup || gateAbove(L()) || !save.team.some(n => hpOf(n))) return null;
  const pick = pickRivals(L()).find(c => c.kind === 'fair' && c.id !== 'fam');
  if (!pick) return null;
  const rival = who(pick.id);
  return { id: pick.id, style: rival.style, label: `${rival.name} · ${nth(rankIn(L(), pick.id))}` };
}
export const inLeagueMatch = () => ui.mode === 'battle' && save.battle?.league;
