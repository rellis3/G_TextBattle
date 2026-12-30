// Battles: the screen, playing out each turn, the AI rival, and what winning brings.
import * as world from '../js/world.js';
import { touring } from '../js/tour.js';
import { arena, forget } from '../js/arena.js';
import { clock } from '../js/stage.js';
import { sound, playSong } from '../js/audio.js';
import {
  $,
  B,
  COLOUR,
  applyOwners,
  banner,
  bar,
  earn,
  esc,
  gear,
  hpOf,
  levelOf,
  persist,
  pic,
  replaceSave,
  save,
  see,
  toast,
  ui,
  wait,
  power,
  fullHp,
  addStarXp,
  starsDue,
  starsOf
} from './state.js';
import { charmFrom, giveCharm, spoils } from './prizes.js';
import { checkStory, placeSong } from './chapters.js';
import { checkCatch } from './quests.js';
import { drawHud, healAll, hooks, ready } from './hud.js';
import { drawTalk } from './people.js';
import { drawMenu } from './menu.js';
import { crown, leagueResult } from './league.js';

function plates() {
  const s = B(),
    me = s.team[s.active],
    foe = s.foes[s.idx];
  const effect = p =>
    p.status
      ? `<span class="effect" style="--c:${{ burn: '#e8590c', shock: '#c99a00', sleep: '#7a5cff', freeze: '#1c9ad6', crack: '#8a5a9e' }[p.status.kind]}">${EFFECTS[p.status.kind].name}</span>`
      : '';
  const plate = (p, extra) =>
    `<h2>${esc(p.name)}<small>${p === me && starsOf(p.name) ? `<span class="stars">${'★'.repeat(starsOf(p.name))}</span> ` : ''}Lv ${p.lv}</small></h2><p><span class="type" style="--c:${COLOUR(p.name)}">${KINDS[p.name].type}</span>${effect(p)}${extra}</p>${bar(p.hp, p.max)}`;
  $('foe').innerHTML = plate(
    foe,
    s.wild
      ? '<span>Wild</span>'
      : `<span class="dots" title="${esc(s.foe)}">${s.foes.map(f => `<i class="${f.hp ? '' : 'out'}"></i>`).join('')}</span>`
  );
  $('mine').innerHTML =
    plate(me, `<span>${me.hp} / ${me.max}</span>`) +
    `<div class="bar power ${s.power >= 100 ? 'full' : ''}" title="Signature power"><i style="width:${s.power}%"></i></div>`;
  drawTrick();
}
// What the guardian's trick is doing right now, and how to beat it.
function drawTrick(k = B().trick) {
  const el = $('trick');
  el.hidden = !k;
  if (!k) return;
  const now = {
    shield: k.n ? `${k.n} layer${k.n > 1 ? 's' : ''} left` : 'Down! Attack!',
    tide: k.n ? 'High tide' : 'Low tide',
    heat: `${k.n} of 4`,
    mirror: k.last ? `Watching: ${k.last}` : 'Watching…'
  }[k.kind];
  el.className = k.kind;
  el.innerHTML = `<b>${TRICKS[k.kind].name}: ${esc(now)}</b><span>${TRICKS[k.kind].tip}</span>`;
}
function setBar(side, hp, max) {
  const i = $(side ? 'foe' : 'mine').querySelector('.bar i');
  i.style.width = (hp / max) * 100 + '%';
  i.className = hp / max > 0.5 ? '' : hp / max > 0.22 ? 'mid' : 'low';
  if (!side) $('mine').querySelector('p span:last-child').textContent = `${hp} / ${max}`;
}
export function controls() {
  const s = B(),
    me = s.team[s.active],
    foe = s.foes[s.idx],
    box = $('controls');
  if (ui.busy) {
    box.innerHTML = '';
  } else if (s.over)
    box.innerHTML = `<div class="row"><button class="gold" data-leave>Continue</button>${ui.undo ? '<button data-overrule>Overrule last turn</button>' : ''}</div>`;
  else if (!me.hp || ui.panel === 'team')
    box.innerHTML = `<div class="four scroller">${s.team.map((p, i) => `<button class="pick" style="--c:${COLOUR(p.name)}" data-switch="${esc(p.name)}" ${!p.hp || i === s.active ? 'disabled' : ''}>${pic(p.name)}<span>${esc(p.name)}<small>Lv ${p.lv} · ${p.hp}/${p.max}</small></span></button>`).join('')}</div>${me.hp ? '<button data-panel="main">Back</button>' : ''}`;
  else if (ui.panel === 'moves')
    box.innerHTML = `<div class="four scroller">${[...KINDS[me.name].moves]
      .sort((a, b) => !!b.special - !!a.special)
      .map(m => {
        const hit = damage(me, foe, m.dmg, m.special),
          leaves = effectOf(me.name, m);
        return `<button class="${m.special ? 'sig' : ''}" style="--c:${COLOUR(me.name)}" data-move="${esc(m.name)}" ${m.special && s.power < 100 ? 'disabled' : ''}>${esc(m.name)}<small>${m.special && s.power < 100 ? 'Needs full power' : `${hit.amount} damage${hit.effect > 1 ? ' · strong!' : hit.effect < 1 ? ' · weak' : ''}${m.dodges ? ' · may dodge' : leaves && !foe.status ? ` · may ${{ burn: 'burn', shock: 'shock', sleep: 'put to sleep', freeze: 'freeze', crack: 'crack guard' }[leaves]}` : ''}`}</small></button>`;
      })
      .join(
        ''
      )}</div><div class="row"><button data-panel="main">Back</button>${ui.chain ? `<button class="gold" data-go ${ui.chain.length ? '' : 'disabled'}>Go! ${ui.chain.length ? ui.chain.map(esc).join(' + ') : 'Pick up to 3'}</button>` : `<button data-chain ${s.power >= 34 ? '' : 'disabled'}>Chain moves</button>`}${ui.chain ? '' : s.team.some((p, i) => p.hp && i !== s.active) ? `<button class="duo" data-panel="duo" ${s.power >= 100 && !s.teamed ? '' : 'disabled'}>${s.teamed ? 'Team-up used' : s.power >= 100 ? 'Team up!' : 'Team up (full power)'}</button>` : ''}</div>${ui.chain ? '<small class="tipline">Each extra hit uses a third of the power bar.</small>' : ''}`;
  else if (ui.panel === 'bag') {
    const down = s.team.filter(p => !p.hp),
      hurt = me.hp < me.max || me.status,
      it = (n, label, on, attr) =>
        `<button ${attr} ${save[n] && on ? '' : 'disabled'}>${label} (${save[n]})<small>${SHOP[n].text}</small></button>`;
    box.innerHTML = `<div class="four scroller">${it('potions', 'Potion', hurt, 'data-do="potion"')}${it('megas', 'Mega potion', hurt, 'data-mega')}${s.wild ? it('orbs', 'Capture orb', true, 'data-do="capture"') + it('stars', 'Star orb', true, 'data-star') : ''}${down.length ? down.map(p => it('berries', `Sunberry for ${esc(p.name)}`, true, `data-berry="${esc(p.name)}"`)).join('') : ''}</div><button data-panel="main">Back</button>`;
  } else if (ui.panel === 'duo')
    box.innerHTML = `<div class="four scroller">${s.team
      .filter((p, i) => p.hp && i !== s.active)
      .map(p => {
        const d = teamUp(me, p, foe);
        return `<button class="pick duo" style="--c:${COLOUR(p.name)}" data-duo="${esc(p.name)}">${pic(p.name)}<span>${d.move}<small>with ${esc(p.name)} · ${d.amount}${d.effect > 1 ? ' · strong!' : ''}</small></span></button>`;
      })
      .join('')}</div><button data-panel="moves">Back</button>`;
  else if (ui.panel === 'say')
    box.innerHTML = `<form class="row" id="cmd"><input id="text" autocomplete="off" placeholder="try: dodge then ${esc(KINDS[me.name].moves[1].name.toLowerCase())} then ${esc(KINDS[me.name].moves[2].name.toLowerCase())}" aria-label="Say something"><button class="gold slim">Go</button></form><div class="row"><button data-overrule ${ui.undo ? '' : 'disabled'}>Overrule last turn</button><button data-hard>Challenge: ${s.hard ? 'on' : 'off'}</button><button data-panel="main">Back</button></div>`;
  else
    box.innerHTML = `<div class="four"><button style="--c:#f0435f" data-panel="moves">Attack<small>${s.power >= 100 ? 'Signature move ready!' : 'Choose a move'}</small></button><button style="--c:#22b8cf" data-do="dodge">Dodge<small>Avoid it and build power</small></button><button style="--c:#4c6ef5" data-do="brace">Brace<small>Take half, build power</small></button><button style="--c:#7a5cff" data-panel="team">Swap<small>Send someone else</small></button></div>
    <div class="row">${s.wild ? `<button class="gold" data-do="capture" ${save.orbs ? '' : 'disabled'}>Throw orb (${save.orbs}) · ${Math.round(catchChance(s) * 100)}%</button>` : ''}<button data-panel="bag">Bag</button><button data-panel="say">Say</button><button data-run>${s.wild ? 'Run' : 'Pause'}</button></div>`;
}
function speak(text, cls = '') {
  ui.line = text;
  $('line').innerHTML =
    `<div class="${cls}">${esc(text)}</div>${ui.note ? `<div class="note">${esc(ui.note)}</div>` : ''}`;
  $('line').scrollTop = 0;
}
const prompt_ = () => {
  const s = B(),
    me = s.team[s.active];
  if (s.over) return;
  if (!me.hp) return speak('Who will you send out?');
  speak(
    s.incoming
      ? `${s.said ? s.said + '\n' : ''}${s.incoming[2] ? `⚠️ ${s.foes[s.idx].name} is about to unleash ${s.incoming[0]}! Dodge or brace!` : `${s.foes[s.idx].name} is getting ready to use ${s.incoming[0]}!`}`
      : `${s.said ? s.said + '\n' : ''}${stuck(s.foes[s.idx]) ? `${s.foes[s.idx].name} can’t fight back. Now’s your chance!` : `What will ${me.name} do?`}`,
    s.incoming ? 'warn' : ''
  );
};

export async function begin(s, resumed) {
  save.battle = s;
  ui.fight++;
  const id = ui.fight;
  ui.busy = true;
  ui.panel = 'main';
  ui.note = '';
  ui.undo = null;
  ui.talk = null;
  ui.tab = null;
  ui.mode = 'battle';
  s.hard = s.hard || save.hard;
  s.foes.forEach(f => see(f.name));
  if (!s.gear) s.power = Math.min(100, s.power + 11 * gear('spark'));
  if (!s.gear)
    s.power = Math.min(100, s.power + (s.team[s.active].charm?.spark || 0) + (s.team[s.active].mastery?.power || 0));
  s.gear = { ...save.gear };
  persist();
  drawTalk();
  drawMenu();
  sound('battle');
  playSong(s.prize || s.big || s.foe === 'Jasper' ? 'boss' : 'battle');
  $('wipe').classList.add('on');
  await wait(480);
  document.body.classList.add('fighting');
  $('battle').hidden = false;
  plates();
  controls();
  speak(s.log.at(-1));
  $('banner').classList.remove('on');
  $('wipe').classList.remove('on');
  await arena.open(
    s.place || 'meadow',
    [s.team[s.active].name, s.foes[s.idx].name],
    !s.wild && (s.style || world.styleOf(s.foe) || true),
    resumed,
    s.prize
  );
  arena.trick(s.trick);
  arena.status(0, s.team[s.active].status?.kind);
  arena.status(1, s.foes[s.idx].status?.kind);
  await wait(resumed ? 300 : 700);
  if (id !== ui.fight) return;
  if (s.trick && !resumed) {
    speak(`${s.foe} is using the ${TRICKS[s.trick.kind].name}!\n${TRICKS[s.trick.kind].tip}`);
    await wait(2600);
    if (id !== ui.fight) return;
  }
  ui.busy = false;
  prompt_();
  controls();
}
let wildFor = null; // the team strength the wild creatures were last matched to
export async function leaveBattle() {
  const s = B(),
    done = s.over;
  sync();
  if (done) {
    save.battle = save.paused || null;
    save.paused = null;
  }
  ui.fight++;
  ui.busy = true;
  if (done)
    for (const n of [...save.team]) {
      const g = KINDS[n].grows;
      if (g && levelOf(n) >= g[1] && !save.team.includes(g[0])) await evolve(n, g[0]);
      if (KINDS[n].type === 'Normal' && done !== 'loss' && hpOf(n)) await offerAwakening(n, s);
      while (save.team.includes(n) && starsDue(n) > 0) await offerStar(n);
    }
  const lost = done === 'loss' && !s.league;
  if (lost) healAll();
  persist();
  $('wipe').classList.add('on');
  await wait(480);
  $('battle').hidden = true;
  document.body.classList.remove('fighting');
  ui.mode = 'world';
  ui.busy = false;
  if (lost) world.goTo(-4, -8);
  if (wildFor === null) wildFor = power();
  if (Math.abs(power() - wildFor) >= 3) {
    wildFor = power();
    world.refreshWild();
  }
  world.enterWorld();
  playSong(placeSong());
  setTimeout(checkStory, 1600);
  drawHud();
  $('wipe').classList.remove('on');
  if (lost)
    hooks.talk({ role: 'none', say: 'Good try, Champion! I’ve healed everyone. Off you go again!' }, 'Nurse Pippa');
  else if (s.reward) {
    banner(s.reward.split('\n')[0]);
    if (s.reward.includes('\n')) toast(s.reward.split('\n').slice(1).join('\n'));
  }
  if (s.champion) setTimeout(crown, 1500);
  if (!lost && !s.league) {
    const down = save.team.filter(n => !hpOf(n)),
      weak = save.team.filter(n => hpOf(n) && hpOf(n) < fullHp(n) * 0.4);
    if (down.length || weak.length)
      setTimeout(
        () =>
          toast(
            `${down[0] || weak[0]} ${down.length ? 'has fainted' : 'is hurt'}. Open your Bag to help, or visit Nurse Pippa for free.`
          ),
        1800
      );
  }
}
function sync() {
  const s = B();
  if (!s) return;
  for (const p of s.team) {
    save.level[p.name] = p.lv;
    save.xp[p.name] = p.xp;
    addStarXp(p.name, p.starXp);
    if (!s.league) save.hp[p.name] = p.hp; // league matches don't tire your team out
  }
}
async function evolve(from, to) {
  $('controls').innerHTML = '';
  $('foe').hidden = $('mine').hidden = true;
  ui.note = '';
  speak(`What? ${from} is changing!`);
  await arena.evolve(from, to);
  speak(`${from} grew into ${to}!`);
  see(to);
  save.team[save.team.indexOf(from)] = to;
  const i = save.caught.indexOf(from);
  if (i >= 0) save.caught.splice(i, 1, to);
  else save.caught.push(to);
  save.level[to] = levelOf(from);
  save.xp[to] = save.xp[from] || 0;
  if (save.worn[from]) save.worn[to] = save.worn[from];
  if (save.mastery[from]) save.mastery[to] = save.mastery[from];
  for (const k of ['level', 'xp', 'hp', 'worn', 'mastery']) delete save[k][from];
  persist();
  await wait(1700);
  $('foe').hidden = $('mine').hidden = false;
}

// ---------- Normal creatures finding their type ----------
// Winning leans a Normal creature towards the land it fought in, the night, and whatever it beat.
function lean(s) {
  const types = [LAND_TYPE[s.place], clock.night > 0.5 && 'Dark', ...new Set(s.foes.map(f => KINDS[f.name].type))];
  for (const p of s.team) {
    if (!p.hp || KINDS[p.name].type !== 'Normal') continue;
    const points = (save.paths[p.name] ||= {});
    for (const t of types) if (GROWN[t]) points[t] = (points[t] || 0) + 1;
  }
}
let picked = null;
export const pickForm = type => picked?.(type);
// ---------- mastery stars ----------
async function offerStar(n) {
  const star = starsOf(n) + 1,
    own = save.mastery[n].picks;
  $('foe').hidden = $('mine').hidden = true;
  ui.note = '';
  sound('emblem');
  banner(`Mastery star ${star}!`);
  arena.ring(0, '#ffd43b');
  speak(
    `${n} has earned its ${['first', 'second', 'third', 'fourth', 'fifth and final'][star - 1]} mastery star! What will it bring?`
  );
  $('controls').innerHTML = `<div class="four">${Object.entries(STAR_GIFTS)
    .map(([k, g]) => {
      const have = own.filter(p => p === k).length;
      return `<button class="form" style="--c:${g.colour}" data-form="${k}">${g.name}<small>${g.text}${have ? ` · chosen ${have} time${have > 1 ? 's' : ''} already` : ''}</small></button>`;
    })
    .join('')}</div>`;
  const gift = await new Promise(done => {
    picked = done;
  });
  picked = null;
  $('controls').innerHTML = '';
  own.push(gift);
  if (gift === 'heart') save.hp[n] = fullHp(n);
  forget(n);
  world.rebuild(n);
  persist();
  sound('level');
  await arena.send(0, n);
  arena.cheer();
  speak(
    `${n} shines with ${star} star${star > 1 ? 's' : ''}! ${STAR_GIFTS[gift].name}: ${STAR_GIFTS[gift].text.toLowerCase()}.`
  );
  await wait(2200);
  $('foe').hidden = $('mine').hidden = false;
}
async function offerAwakening(n, s) {
  const lv = levelOf(n),
    waited = save.paths[n]?.asked,
    tough = !!s.prize || s.foes.some(f => f.lv >= lv + 4);
  if (lv < (tough ? AWAKEN.tough : AWAKEN.level) || (waited && lv <= waited)) return;
  const made = KINDS[n].made,
    types = leanings(save.paths[n]).filter(t => made || !save.team.includes(TUMBLE_FORMS[t][0]));
  if (!types.length) return;
  ui.note = '';
  speak(`${n} is glowing! Everything it has been through is stirring inside. What will it become?`);
  sound('level');
  $('controls').innerHTML = `<div class="four">${types
    .map(
      t =>
        `<button class="form" style="--c:${TYPES[t][1]}" data-form="${t}">${t}<small>${made ? `${esc(n)} the ${t} type` : TUMBLE_FORMS[t][0]}</small></button>`
    )
    .join('')}</div><button data-form="wait">Not yet</button>`;
  const type = await new Promise(done => {
    picked = done;
  });
  picked = null;
  if (type === 'wait') {
    (save.paths[n] ||= {}).asked = lv; // ask again after the next level
    return persist();
  }
  if (made) await awaken(n, type);
  else await evolve(n, TUMBLE_FORMS[type][0]);
  delete save.paths[n];
  persist();
}
// A creature you invented keeps its name, its shape and its first two attacks, and gains two of its new type.
async function awaken(n, type) {
  const m = save.made.find(x => x.name === n),
    [, , strong, signature] = KIT[type];
  $('controls').innerHTML = '';
  $('foe').hidden = $('mine').hidden = true;
  speak(`${n} is changing!`);
  KINDS['?before'] = KINDS[n];
  m.type = type;
  m.look = grownLook(m.look, type);
  m.moves[2] = { name: strong, fx: type, text: '' };
  m.moves[3] = { name: signature, fx: type, text: '' };
  addMade(m);
  applyOwners();
  forget(n);
  world.rebuild(n);
  persist();
  await arena.evolve('?before', n);
  delete KINDS['?before'];
  speak(`${n} is now a ${type} type! It learned ${strong} and ${signature}.`);
  await wait(2600);
  $('foe').hidden = $('mine').hidden = false;
}

// A ring closes in on the target. Tap (or press Space) as they meet for a stronger hit. Missing costs nothing.
export function tapTime(word) {
  if (save.taps === false) return Promise.resolve('');
  return new Promise(done => {
    const box = $('timing'),
      ring = box.children[1],
      length = B()?.hard ? 720 : 1050;
    let start = 0,
      over = false;
    box.className = '';
    box.hidden = false;
    box.children[2].textContent = word;
    const scale = now => 2.9 - ((now - start) / length) * 2.45;
    const end = how => {
      if (over) return;
      over = true;
      removeEventListener('keydown', key, true);
      box.onpointerdown = null;
      box.className = how;
      box.children[2].textContent = { perfect: 'Perfect!', good: 'Good!' }[how] || '';
      if (how) sound(how);
      setTimeout(
        () => {
          box.hidden = true;
          done(how);
        },
        how ? 260 : 60
      );
    };
    const press = () => {
        const off = Math.abs(scale(performance.now()) - 1);
        end(off < 0.2 ? 'perfect' : off < 0.5 ? 'good' : '');
      },
      key = e => {
        if ([' ', 'Enter', 'e'].includes(e.key)) {
          e.preventDefault();
          e.stopPropagation();
          press();
        }
      };
    box.onpointerdown = e => {
      e.preventDefault();
      press();
    };
    addEventListener('keydown', key, true);
    requestAnimationFrame(function step() {
      const now = performance.now();
      start ||= now;
      if (over) return;
      const k = scale(now);
      if (k < 0.45) return end('');
      ring.style.transform = `scale(${k})`;
      requestAnimationFrame(step);
    });
  });
}

async function perform(events, id) {
  const s = B();
  let dodged = false;
  for (const e of events) {
    if (id !== ui.fight) return;
    speak(e.text);
    if (e.k === 'attack') {
      if (e.special) banner(e.move);
      if (e.missed) {
        dodged = true;
        arena.strike(e);
        await wait(330);
        continue;
      }
      await arena.strike(e);
    } else if (e.k === 'duo') {
      banner(e.move);
      await arena.duo(e);
    } else if (e.k === 'chain') {
      arena.chain(e.n);
      await wait(220);
    } else if (e.k === 'trick') {
      drawTrick(e.trick);
      await arena.trickTurn(e.trick);
      await wait(600);
    } else if (e.k === 'status') {
      arena.status(e.side, e.kind, true);
      await wait(650);
    } else if (e.k === 'tick') {
      setBar(e.side, e.hp, e.max);
      await arena.tick(e);
      await wait(350);
    } else if (e.k === 'dodge') {
      if (dodged) await wait(60);
      await arena.dodge(e.side);
      await wait(250);
    } else if (e.k === 'hit') {
      if (e.braced) arena.guard(e.side);
      if (e.trick) {
        arena.trick(e.trick);
        drawTrick(e.trick);
      }
      setBar(e.side, e.hp, e.max);
      await arena.hit(e);
      await wait(e.effect !== 1 || e.special ? 750 : 450);
    } else if (e.k === 'faint') {
      await arena.faint(e.side);
      await wait(350);
    } else if (e.k === 'send') {
      see(e.name);
      if (e.side === 0) await arena.recall(0);
      plates();
      if (e.side) arena.trick(s.trick);
      await arena.send(e.side, e.name, (e.side ? s.foes : s.team).find(p => p.name === e.name && p.hp)?.status?.kind);
      await wait(500);
    } else if (e.k === 'mend') {
      setBar(0, e.hp, e.max);
      await wait(500);
    } else if (e.k === 'heal') {
      setBar(0, e.hp, e.max);
      arena.status(0, null);
      await arena.heal(0);
    } else if (e.k === 'orb') await arena.capture(e.ok);
    else if (e.k === 'level') {
      if (e.active) await arena.level(0);
      await wait(650);
    } else await wait(Math.min(1700, 500 + e.text.length * 14));
  }
}
// The AI rival chooses its next move and speaks while the turn is being acted out.
async function askRival(said, result) {
  const s = B();
  if (s.wild) return null;
  const foe = s.foes[s.idx],
    me = s.team[s.active],
    moves = !s.incoming ? [] : s.incoming[2] ? [s.incoming] : foeMoves(foe.name),
    alive = l => l.filter(p => p.hp).map(p => p.name);
  try {
    const res = await fetch('api/rival', {
      method: 'POST',
      signal: AbortSignal.timeout(13000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        player: save.player,
        opponent: s.foe,
        foe: foe.name,
        foeHp: foe.hp,
        me: me.name,
        meHp: me.hp,
        said,
        result,
        over: s.over,
        foeTeam: alive(s.foes),
        myTeam: alive(s.team),
        moves: moves.map(x => x[0]),
        log: s.log.slice(-8)
      })
    });
    return await res.json();
  } catch {
    return { ai: false, reason: 'no response' };
  }
}
function hearRival(out) {
  const s = B();
  s.said = '';
  ui.note = '';
  if (!out) return;
  if (!out.ai) {
    ui.note = out.reason === 'no key set' ? '' : `AI rival is resting (${out.reason}).`;
    return;
  }
  s.said = `${s.foe}: ${out.line}`;
  s.log.push(s.said);
  if (s.incoming && !s.incoming[2] && out.move) {
    const m = foeMoves(s.foes[s.idx].name).find(x => x[0] === out.move);
    if (m) {
      s.incoming = m;
      s.lastFoe = m[0];
    }
  }
}
export async function play(action, said = '') {
  if (ui.busy || ui.mode !== 'battle') return;
  const s = B(),
    id = ui.fight,
    before = JSON.stringify(save);
  // Anything that isn't a move is the player speaking: the rival answers and the battle carries on.
  if (!action && said && !s.over) {
    ui.undo = before;
    const words = `${save.player || 'You'}: “${said}”`;
    s.log.push(words);
    ui.busy = true;
    controls();
    speak(words);
    const out = await askRival(said, 'The player spoke or made a ruling. Accept it and carry on.');
    if (id !== ui.fight) return;
    hearRival(out);
    ui.busy = false;
    ui.panel = 'main';
    persist();
    prompt_();
    return controls();
  }
  const drink =
      action?.type === 'potion'
        ? action
        : action?.type === 'combo' && action.setup?.type === 'potion'
          ? action.setup
          : null,
    item =
      action?.type === 'capture'
        ? action.star
          ? 'stars'
          : 'orbs'
        : action?.type === 'revive'
          ? 'berries'
          : drink
            ? drink.mega
              ? 'megas'
              : 'potions'
            : null;
  if (item && !save[item]) {
    ui.note = '';
    return speak(`You’ve run out of ${SHOP[item].name.toLowerCase()}s. Mrs Pennywhistle sells them in town.`);
  }
  const wantsTap =
    action &&
    (action.type === 'team' ||
      action.type === 'combo' ||
      (action.type === 'attack' &&
        !stuck(s.team[s.active]) &&
        !(s.power < 100 && KINDS[s.team[s.active].name].moves.find(m => m.name === action.move)?.special)) ||
      (action.type === 'dodge' && s.incoming));
  if (wantsTap && !s.over) {
    ui.busy = true;
    controls();
    const timing = await tapTime(action.type === 'dodge' ? 'Dodge!' : 'Tap!');
    ui.busy = false;
    if (id !== ui.fight) return;
    if (timing) action = { ...action, timing };
  }
  const events = act(s, action, touring() && action?.type === 'capture' ? () => 0 : Math.random); // the first catch always works if (!events) { note = ''; return speak((action?.type === 'attack' || action?.type === 'combo') && s.power < 100 && [action.move, ...(action.moves || [])].some(n => KINDS[s.team[s.active].name].moves.find(m => m.name === n)?.special) ? 'That signature move needs full power. Dodge, brace or attack to build it up!' : 'That can’t be done right now. Try something else.'); }
  ui.undo = before;
  ui.note = '';
  s.said = '';
  if (item) save[item]--;
  ui.chain = null;
  if (s.over) finish(s);
  sync();
  persist();
  ui.busy = true;
  ui.panel = 'main';
  controls();
  const answer = askRival(
    said || action.move || action.moves?.join(' then ') || action.type,
    events.map(e => e.text).join('\n')
  );
  await perform(events, id);
  if (id !== ui.fight) return;
  plates();
  if (s.over) {
    sound(s.over === 'loss' ? 'faint' : 'win');
    if (s.over !== 'loss') arena.cheer();
    banner({ win: 'You won!', loss: 'So close!', caught: 'Caught!' }[s.over]);
  }
  const out = await Promise.race([answer, wait(5000).then(() => null)]);
  if (id !== ui.fight) return;
  hearRival(out);
  if (s.over) speak([s.said || ui.line, s.reward].filter(Boolean).join('\n'));
  ui.busy = false;
  persist();
  if (!s.over) prompt_();
  controls();
}
export const arrive = () => {
  if (Object.keys(QUESTS).every(q => save.quests[q] === 'done'))
    setTimeout(() => banner('Every quest finished!'), 1500);
};
// A visitor's move is learned whether you catch it or beat it.
export function learn(name) {
  const v = Object.values(VISITS).find(x => x.name === name);
  if (!v?.scroll || save.scrolls.includes(v.scroll)) return '';
  save.scrolls.push(v.scroll);
  return `New move: ${v.scroll}! Teach it on the Moves page.`;
}
export function join(name, lv) {
  save.caught.push(name);
  checkCatch(name);
  see(name);
  save.level[name] = Math.max(save.level[name] || 0, lv);
  save.hp[name] = fullHp(name);
  if (!save.team.includes(name) && save.team.length < 6) save.team.push(name);
}
function finish(s) {
  if (s.over !== 'loss') lean(s);
  if (s.over === 'caught') {
    const f = s.foes[0];
    save.caught.push(f.name);
    checkCatch(f.name);
    if (!save.team.includes(f.name)) {
      save.level[f.name] = Math.max(save.level[f.name] || 0, Math.min(TOP_LEVEL, f.lv));
      if (save.team.length < 6) save.team.push(f.name);
    }
    see(f.name);
    s.reward = `${f.name} joined your collection`;
    if (!s.team.some(p => p.name === f.name)) save.hp[f.name] = fullHp(f.name);
  }
  if (!s.wild) save.records.unshift({ foe: s.foe, result: s.over === 'win' ? 'Victory' : 'Defeat' });
  if (s.over === 'win') {
    const gain = s.wild ? 1 : 5;
    const coins = earn(s.wild ? (10 + s.foes[0].lv) * (s.mighty ? 4 : 1) : s.prize ? 400 : 90);
    save.orbs += gain;
    if (!s.wild) save.potions += 2;
    s.reward = s.wild ? `You found an orb and ${coins} coins.` : `You won ${coins} coins, 5 orbs and 2 potions.`;
  }
  if (s.wild && (s.over === 'win' || s.over === 'caught'))
    s.reward = [s.reward, ...spoils(s.foes[0].name)].filter(Boolean).join('\n');
  {
    const prize =
      s.over !== 'win' && s.over !== 'caught'
        ? -1
        : s.prize === 'cup'
          ? 3
          : s.prize
            ? s.prize.startsWith('hush:') || save.emblems.includes(s.prize)
              ? 1
              : 2
            : s.visitor || s.mighty
              ? 1
              : -1;
    s.loot = prize >= 0 && (s.prize || Math.random() < 0.6) ? giveCharm(charmFrom(prize)) : '';
  }
  if (s.visitor && s.over !== 'loss') {
    const got = learn(s.visitor);
    if (got) s.reward = [s.reward, got].filter(Boolean).join('\n');
  }
  if (s.over === 'win' && s.prize) {
    if (s.prize === 'cup') {
      save.cup = true;
      s.reward = 'You are the Grand Cup champion!';
    } else if (s.prize.startsWith('hush:')) {
      save.story.wins.push(s.prize.slice(5));
      s.reward = [s.reward, 'You found a chime!'].join('\n');
    } else if (!save.emblems.includes(s.prize)) {
      save.emblems.push(s.prize);
      s.reward = `You earned the ${GUARDIANS[s.prize].emblem}!\nThe old gate to ${Object.values(AREAS).find(a => a.land === s.prize).name} is open! Ask ${s.foe} to show you.\nA legend stirs nearby…`;
    }
  }
  if (s.league) s.reward = [leagueResult(s), s.reward].filter(Boolean).join('\n');
  if (s.loot) s.reward = [s.reward, `You found ${s.loot}!`].filter(Boolean).join('\n');
}
export async function overrule() {
  if (!ui.undo || ui.busy) return;
  replaceSave(JSON.parse(ui.undo));
  ui.undo = null;
  ui.fight++;
  const s = B();
  s.log.push('Overruled! The last turn is taken back.');
  persist();
  ui.busy = true;
  plates();
  controls();
  await arena.open(
    s.place || 'meadow',
    [s.team[s.active].name, s.foes[s.idx].name],
    !s.wild && (s.style || world.styleOf(s.foe) || true),
    true,
    s.prize
  );
  arena.trick(s.trick);
  arena.status(0, s.team[s.active].status?.kind);
  arena.status(1, s.foes[s.idx].status?.kind);
  ui.busy = false;
  ui.panel = 'main';
  ui.note = 'Overruled! The last turn is taken back.';
  prompt_();
  controls();
}
// Starting a trainer battle never silently throws away one that is paused.
export function challenge(make) {
  if (
    B() &&
    !B().over &&
    !B().wild &&
    !confirm(`You have a paused battle against ${B().foe}. Start a new one instead?`)
  )
    return;
  begin(make(ready()));
}
