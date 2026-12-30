// The saved game, what is on screen right now, and small helpers everyone uses.
import { portrait } from '../js/arena.js';

export const $ = id => document.getElementById(id),
  wait = ms => new Promise(r => setTimeout(r, ms));
export const esc = t =>
  String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const store = {
  get(k, d) {
    try {
      return JSON.parse(localStorage.getItem(k)) ?? d;
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {}
  }
};

const NOT_MINE = ['Arcanine', 'Electivire'],
  starter = n => KINDS[n] && !KINDS[n].original && !KINDS[n].made && !NOT_MINE.includes(n);
// Three separate adventures can be kept side by side.
export const SLOT_KEYS = ['adventure', 'adventure2', 'adventure3'],
  slot = Math.min(2, Math.max(0, store.get('slot', 0) | 0));
const blank = {
  player: '',
  rival: 'AI Rival',
  team: [],
  met: true,
  caught: [],
  friends: ['Sam', 'Jo', 'Kit'],
  gifts: [],
  records: [],
  owners: {},
  level: {},
  xp: {},
  hp: {},
  seen: [],
  emblems: [],
  orbs: 10,
  potions: 3,
  battle: null,
  hard: false,
  muted: false,
  cup: false
};
const older = () =>
  localStorage.getItem('battle') || localStorage.getItem('team') || localStorage.getItem('player')
    ? {
        ...blank,
        player: store.get('player', ''),
        rival: store.get('rival', 'AI Rival'),
        team: store.get('team', DEFAULT_TEAM),
        met: false,
        caught: store.get('caught', []),
        friends: store.get('friends', blank.friends),
        gifts: store.get('gifts', []),
        records: store.get('records', []),
        owners: store.get('owners', {}),
        orbs: 20,
        potions: 6
      }
    : null;
export let save = store.get(SLOT_KEYS[slot], null) ||
  (slot === 0 && older()) || { ...structuredClone(blank), fresh: true };
save = renameSave({ ...structuredClone(blank), met: !!save.fresh, ...save }); // saves from before the new team are offered it once
for (const [k, v] of Object.entries({
  coins: save.fresh ? 60 : 150,
  stars: 0,
  megas: 0,
  berries: 0,
  gear: {},
  found: ['meadow'],
  scrolls: [],
  rares: [],
  loot: {},
  charms: [],
  worn: {},
  jobs: [],
  jobsDone: 0,
  quests: {},
  chests: [],
  petals: [],
  paths: {},
  mastery: {},
  challenge: 'matched',
  caves: [],
  made: [],
  story: {}
}))
  save[k] ||= v;
save.story = { step: 0, wins: [], ...save.story };
save.made = save.made.map(checkMade).filter(m => m && !(KINDS[m.name] && !KINDS[m.name].made));
save.made.forEach(addMade);
save.team = save.team.filter(n => KINDS[n]);
if (!save.team.length && !save.fresh) save.team = [...HERO_TEAM];
if (save.fresh)
  for (const [z, by] of Object.entries(FRESH.guardians))
    (z === 'cup' ? CUP : GUARDIANS[z]).team.forEach(f => {
      f[1] += by;
    });
let frozen = false; // set while swapping saves, so nothing writes over the new one
export const persist = () => {
  if (!frozen) store.set(SLOT_KEYS[slot], save);
};
export const freezeSave = () => {
  frozen = true;
};
export const replaceSave = next => {
  save = next;
};
export const mine = () =>
  [...new Set([...(save.fresh ? [] : Object.keys(KINDS).filter(starter)), ...save.caught])].filter(n => KINDS[n]);
export const levelOf = n => save.level[n] || CHAMPION_LEVEL,
  starsOf = n => save.mastery[n]?.picks.length || 0,
  fullHp = n => Math.round(maxHp(levelOf(n)) * masteryOf(save.mastery[n]?.picks).health),
  hpOf = n => Math.min(fullHp(n), save.hp[n] ?? fullHp(n));
// How strong the team is right now, and set teams raised to match it.
export const power = () => teamPower(save.team.map(n => levelOf(n) + starsOf(n) * STAR_LEVELS));
export const raised = (team, above) => raiseTeam(team, power(), above, save.challenge);
// A creature ready for battle, with its charm and everything its stars have given it.
export const battler = (n, hp = hpOf(n)) => ({
  ...fighter(n, levelOf(n), hp, save.xp[n] || 0),
  hp,
  max: fullHp(n),
  charm: CHARMS[save.worn[n]],
  mastery: masteryOf(save.mastery[n]?.picks),
  starXp: save.mastery[n]?.xp || 0
});
export const squadNow = () => save.team.map(n => battler(n));
// XP earned at level 100 goes towards stars.
export const addStarXp = (n, total) => {
  if (total > 0) (save.mastery[n] ||= { xp: 0, picks: [] }).xp = total;
};
export const starsDue = n => starProgress(save.mastery[n]?.xp).stars - starsOf(n);
export const see = n => {
  if (!save.seen.includes(n)) save.seen.push(n);
};
export const COLOUR = n => TYPES[KINDS[n].type][1],
  pic = n => `<img src="${portrait(n)}" alt="">`;
export const bar = (hp, max) =>
  `<div class="bar"><i class="${hp / max > 0.5 ? '' : hp / max > 0.22 ? 'mid' : 'low'}" style="width:${(hp / max) * 100}%"></i></div>`;
export const EMBLEM = { forest: '#40c057', beach: '#22b8cf', volcano: '#fd7e14', frost: '#91a7ff' };
// Moves that can be handed to any one creature: the original four, plus any learned from rare visitors.
const LEARNABLE = [...UNASSIGNED, ...Object.values(VISITS).map(v => v.scroll)];
export function applyOwners() {
  for (const n of LEARNABLE) {
    for (const p of Object.values(KINDS)) p.moves = p.moves.filter(x => x.name !== n);
    if (KINDS[save.owners[n]])
      KINDS[save.owners[n]].moves.push(
        UNASSIGNED.includes(n) ? { name: n, dmg: 100, special: true } : { name: n, dmg: SCROLL_POWER }
      );
  }
}

// What the player is looking at and doing. Shared by every screen, so it lives in one place.
export const ui = {
  chain: null,
  mode: 'title',
  talk: null,
  tab: null,
  busy: false,
  panel: 'main',
  line: '',
  note: '',
  undo: null,
  fight: 0,
  pictures: []
};
let bannerTimer;
export const B = () => save.battle;
export function banner(text) {
  const b = $('banner');
  b.textContent = text;
  b.classList.add('on');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => b.classList.remove('on'), 2300);
}

export const gear = k => save.gear[k] || 0;
export const earn = n => {
  const got = Math.round(n * (1 + 0.2 * gear('luck')));
  save.coins += got;
  return got;
};
export const coin = n => `<span class="coin">${n}</span>`;
let toastTimer;
export function toast(text) {
  const t = $('toast');
  t.textContent = text;
  t.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('on'), 2600 + text.length * 25);
}
