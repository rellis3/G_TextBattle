// The display over the world, and what the world tells the rest of the game.
import * as world from '../js/world.js';
import { touring } from '../js/tour.js';
import { sound, voice, playSong } from '../js/audio.js';
import {
  $,
  B,
  EMBLEM,
  banner,
  bar,
  esc,
  gear,
  hpOf,
  persist,
  pic,
  save,
  see,
  squadNow,
  toast,
  ui,
  power,
  fullHp,
  starsOf
} from './state.js';
import { jobReady } from './prizes.js';
import { chapter, gateOpen } from './chapters.js';
import { parcelFor, questFor, ready_, reward } from './quests.js';
import { begin } from './fight.js';
import { drawTalk } from './people.js';
import { drawMenu } from './menu.js';
import { callChallenger, nth, who as leagueWho } from './league.js';

export const healAll = () => {
  save.hp = {};
  persist();
  drawHud();
};
export function drawHud() {
  $('party').innerHTML = save.team
    .map(n => {
      const max = fullHp(n),
        hp = hpOf(n);
      return `<div class="${hp ? '' : 'out'}">${pic(n)}${bar(hp, max)}</div>`;
    })
    .join('');
  $('goal').innerHTML =
    `${chapter() ? `Chapter ${save.story.step + 1}: ${esc(chapter().title)}` : save.cup ? 'Grand Cup champion! Fill your collection.' : 'Win the Grand Cup at the stadium'}${save.league ? `<div class="league-rank">League: ${nth(rankIn(save.league))}${save.league.titles ? ' · World Champion' : ''}</div>` : ''}<div class="gems">${Object.keys(
      GUARDIANS
    )
      .map(z => `<i class="${save.emblems.includes(z) ? 'on' : ''}" style="--c:${EMBLEM[z]}"></i>`)
      .join(
        ''
      )}</div><div class="way" hidden><svg viewBox="0 0 24 24"><path d="M12 2l8 19-8-4-8 4z"/></svg><span></span></div>`;
  $('purse').textContent = save.coins;
  $('resume').hidden = !B() || !!B().over;
  $('mute').innerHTML =
    `<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="${save.muted ? 'M17 9l5 6M22 9l-5 6' : 'M17 8.5a5 5 0 0 1 0 7M19.5 6a8.5 8.5 0 0 1 0 12'}"/></svg>`;
  if (save.team.length) world.lead(save.team.find(n => hpOf(n)) || save.team[0]);
}
export const hooks = {
  stars: n => starsOf(n),
  callChallenger: () => callChallenger(),
  challenged(id) {
    const c = leagueWho(id);
    hooks.talk(
      {
        role: 'challenger',
        rival: id,
        say: `You’re number ${rankIn(save.league)}, aren’t you? I’m number ${rankIn(save.league, id)}. ${c.line}`
      },
      c.name
    );
  },
  friends: () => save.friends,
  rival: () => save.rival,
  sound,
  paused: () => ui.mode !== 'world' || !!ui.talk || !!ui.tab,
  beaten: z => save.emblems.includes(z),
  has: n => save.caught.includes(n),
  catchable: save.fresh
    ? HERO_TEAM
    : Object.keys(KINDS).filter(n => !KINDS[n].original && !KINDS[n].hero && !KINDS[n].made),
  levels: id => save.fresh && (FRESH[id] || AREAS[id]?.fresh),
  wildLevel: (id, natural) => wildLevel(id, natural, power(), save.challenge),
  mighty: () => !touring() && save.team.length > 0 && power() >= 25 && Math.random() < MIGHTY,
  legendLevel: () => Math.max(60, Math.min(HIGHEST, power() + 6)),
  madeVisit(id) {
    const m = save.made.find(x => 'made:' + x.name === id);
    if (!m) return null;
    const v = Object.values(VISITS).find(x => x.zone === m.zone);
    return {
      ...v,
      made: true,
      name: m.name,
      warn: `Something brand new has appeared!`,
      colour: m.look.c1,
      scroll: null
    };
  },
  voice,
  say: toast,
  place: n => banner(n),
  quest: id => save.quests[id],
  found: id => ready_(id),
  solved: id => save.caves.includes(id),
  solve(id) {
    save.caves.push(id);
    persist();
  },
  opened: id => save.chests.includes(id),
  open(c) {
    save.chests.push(c.id);
    toast('You found ' + reward(c));
    for (const [id, q] of Object.entries(QUESTS)) if (q.kind === 'chest' && q.chest === c.id) ready_(id);
  },
  picked: i => save.petals.includes(i),
  pick(i) {
    save.petals.push(i);
    persist();
    toast(`Moonpetal ${save.petals.length} of ${QUESTS.petals.need}`);
    if (save.petals.length >= QUESTS.petals.need) ready_('petals');
  },
  gateOpen: id => gateOpen(id),
  bossHere: id => chapter()?.boss === id && !save.story.wins.includes(id),
  won: id => (id === 'hush' ? save.story.step > 9 : save.story.wins.includes(id)),
  arrive(id) {
    playSong(id);
    if (save.story.step === 0)
      setTimeout(() => toast('Something is wrong here… Curator Bram in Champion Hall may know why.'), 2600);
    if (!save.found.includes(id)) {
      save.found.push(id);
      persist();
    }
  },
  throne(id) {
    if (hooks.bossHere(id))
      return {
        label: 'Talk to ' + HUSH[id].name,
        run: () => hooks.talk({ role: 'hush', area: id, say: HUSH[id].say }, HUSH[id].name)
      };
    if (id === 'sky' && chapter()?.giant && !save.story.wins.includes('hush'))
      return {
        label: 'Face the Hush',
        run: () =>
          hooks.talk(
            {
              role: 'giant',
              say: 'The Hush blots out half the sky. Its eyes look lonely. Who will stand with you? Somebody else can control your second friend, or you can play both.'
            },
            'The Hush'
          )
      };
    return null;
  },
  gear,
  page(p) {
    sound('tap');
    ui.tab = p;
    drawMenu();
  },
  bountyReady: () => save.jobs.some(jobReady),
  busyWith: () => ui.mode !== 'world' || !!touring(),
  visitWarn(v) {
    sound('alarm');
    banner(v.warn);
    toast(
      v.made
        ? `${v.name} has been spotted near ${v.where}. Follow the arrow!`
        : `A rare visitor is coming to ${v.where}! Follow the arrow, quick!`
    );
  },
  visitHere(v) {
    sound('big');
    voice(v.name);
    see(v.name);
    toast(v.made ? `${v.name} has arrived. Go and say hello!` : `${v.name} has arrived! Get there before it leaves.`);
  },
  meet(v, friendly) {
    if (!v.made && !save.rares.includes(v.name)) save.rares.push(v.name);
    if (friendly && !save.caught.includes(v.name)) {
      voice(v.name);
      hooks.talk(
        {
          role: 'joiner',
          visitor: v.name,
          say: `${v.name} sniffs your hand, then bounces around you. It wants to come along!`
        },
        v.name
      );
    } else
      begin(
        Object.assign(
          wildBattle(v.name, ready(), Math.max(save.fresh ? 5 : 30, Math.min(HIGHEST, power() + 2)), v.zone),
          { visitor: v.name }
        )
      );
    persist();
  },
  discover(id) {
    if (save.found.includes(id)) return;
    save.found.push(id);
    persist();
    toast(`You discovered ${CAVES[id]?.name || ZONES[id].name}! It’s on your map now.`);
  },
  mark(who) {
    const id = questFor(who);
    return parcelFor(who) ? '?' : !id ? '' : !save.quests[id] ? '!' : save.quests[id] === 'ready' ? '?' : '';
  },
  talk(who, name) {
    ui.talk = { who, name };
    sound('tap');
    drawTalk();
  },
  zone(z) {
    if (ui.mode === 'title') return;
    if (!save.found.includes(z)) {
      save.found.push(z);
      persist();
    }
    banner(ZONES[z].name);
    playSong(z);
  },
  encounter(name, lv, zone, mighty) {
    if (B() && !B().over && !B().wild) save.paused = B();
    begin(wildBattle(name, ready(), lv, zone, mighty));
  }
};
// Never send out a team that can't stand up.
export function ready() {
  if (!save.team.some(n => hpOf(n))) healAll();
  return squadNow();
}
