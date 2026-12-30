// What each button, form and key does.
import * as stage from '../js/stage.js';
import * as world from '../js/world.js';
import * as coop from '../js/coop.js';
import { forget } from '../js/arena.js';
import { sound, playSong, setMuted } from '../js/audio.js';
import {
  $,
  B,
  SLOT_KEYS,
  applyOwners,
  banner,
  earn,
  freezeSave,
  gear,
  hpOf,
  levelOf,
  mine,
  persist,
  save,
  slot,
  squadNow,
  store,
  toast,
  ui,
  raised,
  fullHp
} from './state.js';
import { fillBoard, giveCharm, jobReady } from './prizes.js';
import { checkStory, playScene } from './chapters.js';
import { duel, raid } from './together.js';
import { ready_, reward } from './quests.js';
import { drawHud, healAll, hooks, ready } from './hud.js';
import { arrive, begin, challenge, controls, join, learn, leaveBattle, overrule, play, pickForm } from './fight.js';
import { beginTour, drawTalk, firstCreature, makeCreature, startWith } from './people.js';
import { drawMenu, redraw } from './menu.js';
import { addFamily, canEnterCup, enterLeague, playMatch } from './league.js';

const TAPS = {
  level: v => {
    save.challenge = v;
    persist();
    world.refreshWild();
    redraw();
  },
  togate: id => {
    const [x, z] = AREAS[id].gate;
    ui.talk = null;
    drawTalk();
    sound('door');
    $('wipe').classList.add('on');
    setTimeout(() => {
      world.goTo(x, z + 2.4);
      $('wipe').classList.remove('on');
      toast(`This is the gate to ${AREAS[id].name}. Step up and go through!`);
    }, 480);
  },
  enterleague: () => enterLeague(),
  entercup: () => {
    if (!canEnterCup()) return;
    save.league.cup = newCup(save.league);
    persist();
    sound('emblem');
    redraw();
  },
  match: v => {
    const [id, kind] = v.split(':');
    playMatch(id, kind);
  },
  family: () => {
    const name = $('famname').value.trim();
    if (!name) return toast('Who is joining? Type their name first.');
    addFamily(name, [...new Set([0, 1, 2].map(k => $('fam' + k).value))]);
  },
  form: t => pickForm(t),
  next: () => {
    if (++ui.talk.i < ui.talk.lines.length) {
      if (ui.talk.lines[ui.talk.i][0] === '') sound('bell');
      return drawTalk();
    }
    const f = ui.talk.then;
    ui.talk = null;
    drawTalk();
    f?.();
  },
  skip: () => {
    const f = ui.talk.then;
    ui.talk = null;
    drawTalk();
    f?.();
  },
  answer: k => {
    const t = ui.talk;
    ui.talk = null;
    t.pick(k);
  },
  hush: id => {
    const h = HUSH[id],
      boss = { ...h, team: h.team.map(([n, lv]) => [n, lv + (save.fresh ? h.fresh : 0)]) };
    boss.team = raised(boss.team, 4);
    challenge(t => hushBattle(id, boss, t));
  },
  facehush: () => {
    const party = [...new Set([$('g1').value, $('g2')?.value].filter(Boolean))];
    raid('The Hush', party, [save.player || 'You', party[1]].slice(0, party.length), true);
  },
  replay: i => {
    ui.tab = null;
    drawMenu();
    playScene(CHAPTERS[i].lines);
  },
  far: id => {
    ui.tab = null;
    drawMenu();
    world.enterArea(id);
  },
  duel,
  raid: () => {
    const party = [...new Set([$('ga').value, $('gc')?.value].filter(Boolean))],
      n2 = $('gn')?.value.trim() || 'Player 2';
    save.friend2 = n2;
    raid($('gb').value, party, [save.player || 'Player 1', n2]);
  },
  tourstart: () => beginTour('walk'),
  quality: q => {
    save.quality = q;
    stage.setQuality(q);
    redraw();
  },
  claim: i => {
    const j = save.jobs[i];
    if (!j || !jobReady(j)) return;
    if (j.kind === 'bring') {
      const last = save.caught.filter(c => c === j.target).length === 1,
        inTeam = save.team.includes(j.target);
      if (last && inTeam && save.team.length === 1) return toast('That’s your only team member!');
      if (
        last &&
        (inTeam || levelOf(j.target) > 45) &&
        !confirm(`Give away your ${j.target}? You can always catch another one.`)
      )
        return;
      save.caught.splice(save.caught.indexOf(j.target), 1);
      if (last) {
        save.team = save.team.filter(n => n !== j.target);
        for (const k of ['level', 'xp', 'hp', 'worn', 'mastery']) delete save[k][j.target];
      }
    }
    if (j.kind === 'loot') save.loot[j.target] -= j.need;
    const before = rankOf(save.jobsDone);
    save.jobsDone++;
    save.jobs.splice(i, 1);
    const got = [`${earn(j.coins)} coins`, j.charm ? giveCharm(j.charm) : '3 star orbs'];
    if (!j.charm) save.stars += 3;
    fillBoard();
    sound('win');
    const r = rankOf(save.jobsDone);
    toast(`${j.from} is delighted! You got ${got.join(' and ')}.`);
    if (r > before) {
      sound('emblem');
      banner(`New rank: ${RANKS[r][1]}!`);
    }
    redraw();
  },
  swapjob: i => {
    if (save.coins < 20) return;
    save.coins -= 20;
    save.jobs.splice(
      i,
      1,
      makeBounty(
        save.jobsDone,
        save.jobs.map(j => j.target)
      )
    );
    redraw();
  },
  join: n => {
    join(n, Math.max(...save.team.map(levelOf)) - 2);
    const got = learn(n);
    persist();
    sound('emblem');
    ui.talk.reply = `${n} is your friend now! ${save.team.includes(n) ? 'It joined your team.' : 'You’ll find it in your collection.'} ${got}`;
    drawTalk();
    drawHud();
  },
  buy: k => {
    if (save.coins < SHOP[k].price) return;
    save.coins -= SHOP[k].price;
    save[k]++;
    sound('coin');
    redraw();
  },
  gear: k => {
    const lv = gear(k),
      cost = GEAR[k].price * (lv + 1);
    if (lv >= GEAR[k].max || save.coins < cost) return;
    save.coins -= cost;
    save.gear[k] = lv + 1;
    sound('level');
    redraw();
  },
  cake: n => {
    if (save.coins < CAKE.price || levelOf(n) >= TOP_LEVEL) return;
    save.coins -= CAKE.price;
    const p = squadNow().find(q => q.name === n),
      left = p.xp;
    p.xp = 0;
    train(p, xpNeeded(p.lv));
    save.level[n] = p.lv;
    save.xp[n] = Math.min(left, xpNeeded(p.lv) - 1);
    save.hp[n] = p.hp;
    sound('level');
    toast(`${n} is now level ${p.lv}!`);
    redraw();
  },
  use: v => {
    const [k, n] = v.split(':'),
      max = fullHp(n);
    if (!save[k]) return;
    save[k]--;
    save.hp[n] = k === 'megas' ? max : k === 'berries' ? Math.ceil(max / 2) : Math.min(max, hpOf(n) + 80);
    sound('heal');
    redraw();
  },
  travel: v => {
    const [x, z] = v.split(',').map(Number);
    ui.tab = null;
    drawMenu();
    sound('door');
    $('wipe').classList.add('on');
    setTimeout(() => {
      world.goTo(x, z);
      $('wipe').classList.remove('on');
    }, 480);
  },
  chain: () => {
    ui.chain = [];
    controls();
  },
  go: () => {
    const moves = ui.chain;
    if (moves?.length)
      play(moves.length > 1 ? { type: 'combo', setup: null, moves } : { type: 'attack', move: moves[0] });
  },
  mega: () => play({ type: 'potion', mega: true }),
  star: () => play({ type: 'capture', star: true }),
  berry: n => play({ type: 'revive', name: n }),
  ride: () => world.ride(),
  accept: id => {
    save.quests[id] = 'on';
    save.track = id;
    persist();
    sound('heal');
    const n = QUESTS[id].kind === 'chest' && save.chests.includes(QUESTS[id].chest);
    ui.talk.reply = n ? 'Wait… you’ve already done it? Amazing! Talk to me again.' : `Thank you! ${QUESTS[id].hint}.`;
    if (n) save.quests[id] = 'ready';
    if (QUESTS[id].kind === 'catch' && save.caught.some(c => KINDS[c].type === QUESTS[id].type)) {
      save.quests[id] = 'ready';
      ui.talk.reply = 'Oh! You already have one? Then talk to me again!';
    }
    persist();
    drawTalk();
    drawHud();
  },
  hand: id => {
    ui.talk.reply = QUESTS[id].handover;
    sound('caught');
    ready_(id);
    drawTalk();
  },
  reward: id => {
    if (save.quests[id] !== 'ready') return;
    save.quests[id] = 'done';
    const got = reward(QUESTS[id]);
    sound('win');
    arrive(id);
    ui.talk.reply = QUESTS[id].done;
    toast('You got ' + got);
    drawTalk();
  },
  track: id => {
    save.track = id;
    persist();
    drawMenu();
  },
  act: () => world.interact(),
  menu: v => {
    if (ui.tab !== v) $('page').scrollTop = 0;
    ui.talk = null;
    ui.tab = v;
    drawTalk();
    drawMenu();
  },
  shut: () => {
    ui.tab = null;
    drawMenu();
    drawHud();
  },
  mute: () => {
    save.muted = !save.muted;
    setMuted(save.muted);
    persist();
    drawHud();
  },
  invent: () => {
    ui.talk = null;
    drawTalk();
    makeCreature(true);
  },
  bye: () => {
    if (ui.talk?.who.role === 'first' || ui.talk?.options) return;
    if (ui.talk?.lines) return TAPS.skip();
    setTimeout(checkStory, 600);
    ui.talk = null;
    drawTalk();
    drawHud();
  },
  slot: i => {
    persist();
    freezeSave();
    store.set('slot', Number(i));
    location.reload();
  },
  wipe: i => {
    if (!confirm(`Delete adventure ${Number(i) + 1} for good? Save a backup first if you might want it again.`)) return;
    if (Number(i) === slot) freezeSave();
    localStorage.removeItem(SLOT_KEYS[i]);
    if (i === '0')
      for (const k of ['battle', 'team', 'player', 'caught', 'friends', 'gifts', 'records', 'owners', 'rival'])
        localStorage.removeItem(k);
    location.reload();
  },
  backup: () => {
    persist();
    const a = document.createElement('a'),
      d = new Date();
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify({ game: 'champion-adventure', saved: d.toISOString(), save })], {
        type: 'application/json'
      })
    );
    a.download = `adventure-${(save.player || 'champion').replace(/[^\w-]/g, '') || 'champion'}-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    save.backed = Date.now();
    persist();
    toast('Backup saved to your Downloads folder.');
    if (ui.tab) redraw();
  },
  restore: () => {
    const f = document.createElement('input');
    f.type = 'file';
    f.accept = '.json,application/json';
    f.onchange = async () => {
      try {
        const d = JSON.parse(await f.files[0].text()),
          s = d.save;
        if (
          d.game !== 'champion-adventure' ||
          !s ||
          !Array.isArray(s.team) ||
          !Array.isArray(s.caught) ||
          typeof s.level !== 'object'
        )
          throw 0;
        if (!confirm(`Load this backup into adventure ${slot + 1}? It replaces what is there now.`)) return;
        freezeSave();
        store.set(SLOT_KEYS[slot], s);
        location.reload();
      } catch {
        alert('That file isn’t a backup from this game.');
      }
    };
    f.click();
  },
  choose: n => {
    startWith(n, 6);
  },
  maker: () => {
    ui.tab = null;
    ui.talk = null;
    drawMenu();
    drawTalk();
    makeCreature(false);
  },
  callmade: n => {
    ui.tab = null;
    drawMenu();
    world.callVisit('made:' + n, 3);
  },
  unmake: n => {
    if (!confirm(`Say goodbye to ${n} forever?`)) return;
    save.made = save.made.filter(m => m.name !== n);
    save.caught = save.caught.filter(c => c !== n);
    const t = save.team.filter(c => c !== n);
    save.team = t.length ? t : [mine()[0]].filter(Boolean);
    delete KINDS[n];
    forget(n);
    redraw();
  },
  begin: () => {
    save.player = $('hero').value.trim();
    persist();
    $('start').hidden = true;
    document.body.classList.remove('title');
    ui.mode = 'world';
    world.goTo(0, 7);
    banner(ZONES.meadow.name);
    playSong('meadow');
    drawHud();
    if (!save.team.length) return firstCreature();
    setTimeout(checkStory, 3000);
    if (save.tour === 'on') beginTour(B() && !B().over ? 'menu' : 'grass');
    if (!save.met)
      hooks.talk(
        {
          role: 'heroes',
          say: 'Six brand new creatures have arrived, all level 50, and they want to be your team! Your old team can rest in your collection.'
        },
        'Professor Quill'
      );
  },
  heroes: () => {
    save.met = true;
    save.team = [...HERO_TEAM];
    persist();
    sound('caught');
    ui.talk.reply = 'They’re all yours! Voltflit, Brinkit, Quiltergeist, Cragmaw, Galewing and Cogadillo.';
    drawTalk();
    drawHud();
  },
  keep: () => {
    save.met = true;
    persist();
    TAPS.bye();
  },
  resume: () => {
    if (B() && !B().over) {
      B().team = ready();
      if (!B().team[B().active]?.hp) B().active = B().team.findIndex(p => p.hp);
      begin(B(), true);
    }
  },
  heal: () => {
    healAll();
    sound('heal');
    ui.talk.reply = 'All better! Your team is on full health.';
    drawTalk();
  },
  gift: n => {
    save.caught.splice(save.caught.indexOf(n), 1);
    save.gifts.push(`${n} to ${ui.talk.name}`);
    if (!mine().includes(n)) {
      const t = save.team.filter(x => x !== n);
      save.team = t.length ? t : [mine()[0]];
    }
    persist();
    sound('caught');
    ui.talk.reply = `Wow, ${n}? For me? Thank you!`;
    drawTalk();
  },
  new: n =>
    challenge(t =>
      n === 'rival'
        ? newGame(n, t, save.rival)
        : rematch(
            n,
            t,
            raised(
              REMATCH[n].map((x, i) => [x, CHAMPION_LEVEL + i]),
              2
            )
          )
    ),
  trainer: () => {
    const name = ui.talk.name;
    challenge(t => newGame('rival', t, name));
  },
  guardian: z => challenge(t => guardianBattle(z, t, foes => raised(foes, z === 'cup' ? 6 : 3))),
  story: () =>
    challenge(t => {
      const s = storyBattle(t),
        v = s.team.findIndex(p => p.name === 'Rippletail' && p.hp);
      if (v >= 0) s.active = v;
      return s;
    }),
  first: n => {
    save.team = [n, ...save.team.filter(x => x !== n)];
    persist();
    drawMenu();
  },
  team: n => {
    if (save.team.includes(n)) {
      if (save.team.length > 1) save.team = save.team.filter(x => x !== n);
    } else if (save.team.length < 6) save.team.push(n);
    persist();
    const y = $('page').scrollTop;
    drawMenu();
    $('page').scrollTop = y;
  },
  hard: () => {
    save.hard = !save.hard;
    if (ui.mode === 'battle') {
      B().hard = save.hard;
      controls();
    } else drawMenu();
    persist();
  },
  panel: p => {
    ui.panel = p;
    ui.chain = null;
    controls();
    $('text')?.focus();
  },
  move: m => {
    if (!ui.chain) return play({ type: 'attack', move: m });
    if (ui.chain.length < 3) ui.chain.push(m);
    controls();
  },
  duo: n => play({ type: 'team', name: n }),
  taps: () => {
    save.taps = save.taps === false;
    persist();
    drawMenu();
  },
  switch: n => play({ type: 'switch', name: n }),
  do: a => play({ type: a }),
  leave: () => {
    if (!ui.busy) leaveBattle();
  },
  overrule,
  run: () => {
    if (ui.busy) return;
    if (B().wild) B().over = 'ran';
    leaveBattle();
  }
};
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  for (const [k, v] of Object.entries(b.dataset))
    if (TAPS[k]) {
      sound('tap');
      return TAPS[k](v);
    }
});
document.addEventListener('submit', e => {
  e.preventDefault();
  const said = $('text').value.trim();
  if (said && !ui.busy) {
    $('text').blur();
    play(parse(B(), said), said);
  }
});
document.addEventListener('change', e => {
  const t = e.target,
    v = t.value?.trim();
  if (t.id === 'friend') {
    const i = t.dataset.i;
    save.friends[i] = v || save.friends[i];
    ui.talk.name = save.friends[i];
    drawTalk();
  }
  if (t.id === 'player') save.player = v;
  if (t.id === 'rival') save.rival = v || 'AI Rival';
  if (t.dataset.wear) {
    const c = t.dataset.wear;
    for (const n of Object.keys(save.worn)) if (save.worn[n] === c) delete save.worn[n];
    if (t.value) save.worn[t.value] = c;
    sound('coin');
    redraw();
  }
  if (t.dataset.owner) {
    save.owners[t.dataset.owner] = t.value;
    applyOwners();
  }
  persist();
});
// In a battle or a conversation every button gets a number; the same keys work everywhere else too.
const numbered = () => [
  ...(ui.mode === 'battle' || ui.mode === 'match'
    ? $('controls')
    : ui.talk
      ? $('talk')
      : document.createElement('i')
  ).querySelectorAll('button')
];
function numberKeys() {
  numbered().forEach((b, i) => {
    if (i < 9 && b.dataset.key !== String(i + 1)) b.dataset.key = i + 1;
  });
}
new MutationObserver(numberKeys).observe($('controls'), { childList: true, subtree: true });
new MutationObserver(numberKeys).observe($('talk'), { childList: true, subtree: true });
const PAGE_KEYS = { l: 'league', j: 'todo', o: 'bounties', m: 'map', b: 'bag', q: 'quests', t: 'team', h: 'guide' };
addEventListener('keydown', e => {
  const k = e.key.toLowerCase(),
    typing = /INPUT|SELECT|TEXTAREA/.test(e.target.tagName);
  if (k === 'enter' && ui.mode === 'title' && !$('begin').hidden) {
    e.preventDefault();
    return TAPS.begin();
  }
  if (k === 'escape') {
    if (typing) e.target.blur();
    if (ui.tab) TAPS.shut();
    else if (ui.talk) TAPS.bye();
    else if (ui.mode === 'battle') {
      if (ui.panel !== 'main' && !ui.busy) TAPS.panel(ui.panel === 'duo' ? 'moves' : 'main');
    } else if (ui.mode === 'match') {
      if (confirm('Stop this match?')) coop.stop();
    } else if (ui.mode === 'world' && save.team.length) TAPS.menu('todo');
    return;
  }
  if (typing || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (/^[1-9]$/.test(k)) {
    const b = numbered()[k - 1];
    if (b && !b.disabled) {
      e.preventDefault();
      b.click();
    }
    return;
  }
  if (k === 'enter' || k === ' ') {
    const b = numbered().find(x => x.classList.contains('gold') && !x.disabled);
    if (b && (ui.talk || ui.panel !== 'main' || B()?.over)) {
      e.preventDefault();
      b.click();
    }
    return;
  }
  if (ui.mode === 'battle' && !ui.busy && !B().over) {
    const open_ = { a: 'moves', b: 'bag', t: 'say', '/': 'say' }[k];
    if (open_ && B().team[B().active].hp) {
      e.preventDefault();
      TAPS.panel(open_);
    } else if (k === 'c' && ui.panel === 'moves' && B().power >= 34) TAPS.chain();
    return;
  }
  if (ui.mode === 'world' && !ui.talk && PAGE_KEYS[k]) {
    e.preventDefault();
    if (ui.tab === PAGE_KEYS[k]) TAPS.shut();
    else TAPS.menu(PAGE_KEYS[k]);
  }
});
