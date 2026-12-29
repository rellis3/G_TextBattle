// New games, the guided start, invented creatures, and conversations.
import * as world from '../js/world.js';
import { startTour } from '../js/tour.js';
import { openMaker, closeMaker } from '../js/maker.js';
import { forget } from '../js/arena.js';
import { sound, voice } from '../js/audio.js';
import { $, B, esc, hpOf, persist, pic, save, see, toast, ui } from './state.js';
import { chapter, fill, finishChapter } from './chapters.js';
import { parcelFor, questFor, reward } from './quests.js';
import { drawHud } from './hud.js';
import { drawMenu } from './menu.js';

export function firstCreature() {
  ui.talk = {
    who: {
      role: 'first',
      say: `Welcome${save.player ? ', ' + save.player : ''}! Every champion starts with one friend. Who will walk beside you? Or invent somebody completely new!`
    },
    name: 'Professor Quill'
  };
  drawTalk();
}
export function beginTour(from) {
  save.tour = 'on';
  persist();
  ui.talk = null;
  ui.tab = null;
  drawTalk();
  drawMenu();
  startTour(
    {
      mode: () => ui.mode,
      busy: () => ui.busy,
      menu: () => ui.tab,
      panel: () => ui.panel,
      talking: () => !!ui.talk,
      touch: !matchMedia('(hover:hover) and (pointer:fine)').matches,
      pos: () => world.whereAmI(),
      act: () => ($('act').hidden ? '' : $('act').textContent),
      ready: () => ui.mode === 'battle' && !ui.busy && !!B() && !B().over && !!B().wild,
      over: () => B()?.over,
      turns: () => B()?.log.length || 0,
      sound,
      open: p => {
        ui.tab = p;
        drawMenu();
      },
      end(whole) {
        const first = whole && save.tour !== 'done' && !save.toured;
        save.tour = 'done';
        if (whole) save.toured = true;
        ui.tab = null;
        drawMenu();
        if (first) toast(`Well done! Here’s a present: ${reward({ orbs: 5, potions: 2 })}`);
        persist();
        drawHud();
      }
    },
    from
  );
}
export function startWith(n, lv) {
  save.team = [n];
  if (!save.caught.includes(n)) save.caught.push(n);
  save.level[n] = lv;
  see(n);
  persist();
  voice(n);
  sound('caught');
  ui.talk = {
    who: {
      role: 'tour',
      say: `${n} is delighted to meet you! Shall I show you around? I’ll help you catch your first wild creature. You can stop whenever you like.`
    },
    name: 'Professor Quill'
  };
  drawTalk();
  drawHud();
}
async function askMoves(creature, slotName, idea) {
  const looks = Object.entries(PARTS)
      .map(([k, p]) => `${p.label}: ${p.options[creature.look[k]]}`)
      .join(', '),
    known = creature.moves.map(m => m?.name).filter(Boolean);
  try {
    const r = await (
      await fetch('api/moves', {
        method: 'POST',
        signal: AbortSignal.timeout(17000),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: creature.name, type: creature.type, looks, slot: slotName, idea, known })
      })
    ).json();
    if (r.ai) return { moves: r.moves, ai: true };
    return { moves: homemadeMoves(creature.type, slotName, known), reason: r.reason };
  } catch {
    return { moves: homemadeMoves(creature.type, slotName, known), reason: 'no answer' };
  }
}
export function makeCreature(first) {
  if (save.made.length >= 12) return toast('You’ve made 12 creatures! Say goodbye to one before making another.');
  ui.mode = 'maker';
  document.body.classList.add('making');
  openMaker({
    first,
    askMoves,
    sound,
    taken: n => !!Object.keys(KINDS).find(k => k.toLowerCase() === n.toLowerCase()),
    done(m) {
      closeMaker();
      document.body.classList.remove('making');
      ui.mode = 'world';
      world.enterWorld();
      if (!m) {
        if (first) firstCreature();
        return;
      }
      const c = checkMade(m);
      save.made.push(c);
      addMade(c);
      forget(c.name);
      persist();
      if (first) return startWith(c.name, 6);
      drawHud();
      world.callVisit('made:' + c.name, 2);
    }
  });
}

export function drawTalk() {
  const box = $('talk');
  box.hidden = !ui.talk;
  if (!ui.talk) {
    box.innerHTML = '';
    return;
  }
  if (ui.talk.lines) {
    const [who_, text] = ui.talk.lines[ui.talk.i],
      me_ = who_ === '{me}',
      face_ = KINDS[who_] ? pic(who_) : '';
    box.innerHTML = `<div class="speech scene ${me_ ? 'me' : ''}">${who_ ? `<h3>${face_}${esc(fill(who_))}</h3>` : ''}<p>${esc(fill(text))}</p><div class="row"><button class="gold" data-next>${ui.talk.i < ui.talk.lines.length - 1 ? 'Next' : 'Go on'}</button>${ui.talk.lines.length > 2 && ui.talk.i < ui.talk.lines.length - 1 ? '<button data-skip>Skip</button>' : ''}</div></div>`;
    return;
  }
  if (ui.talk.options) {
    box.innerHTML = `<div class="speech scene"><h3>${pic('Hushling')}${esc(ui.talk.ask)}</h3><div class="row">${ui.talk.options.map(([k, l]) => `<button class="gold" data-answer="${k}">${esc(l)}</button>`).join('')}</div></div>`;
    return;
  }
  const { who, name, reply } = ui.talk,
    g = GUARDIANS[who.id],
    link = (p, l) => `<button class="gold" data-menu="${p}">${l}</button>`,
    won = save.emblems.includes(who.id);
  const [farId, farLand] = Object.entries(AREAS).find(([, a]) => a.land === who.id) || [];
  const say =
    {
      friend: 'Have you caught anything for me?',
      rival: 'Champion! Fancy a battle?',
      trainer: 'You look like someone who enjoys a good battle!',
      nurse: save.league?.titles
        ? 'Shh, our secret! Now, shall I look after your team?'
        : 'Shall I restore your team to full health?',
      guardian: won
        ? `You earned that emblem, so the old gate to ${farLand?.name} is open to you. Shall I show you the way? Or are you up for a rematch?`
        : `${g?.say} Win, and I’ll open the old gate to ${farLand?.name}.`
    }[who.role] || who.say;
  const other = save.team.filter(n => hpOf(n)).slice(0, 6),
    opts = sel => other.map((n, i) => `<option ${i === sel ? 'selected' : ''}>${esc(n)}</option>`).join('');
  const acts =
    {
      challenger: `<button class="gold" data-match="${who.rival}:challenger">Accept the challenge!</button>`,
      tour: '<button class="gold" data-tourstart>Show me around</button>',
      hush: `<button class="gold" data-hush="${who.area}">Battle for the chime</button>`,
      giant: `<label class="muted">First <select id="g1">${opts(0)}</select></label>${other.length > 1 ? `<label class="muted">Second <select id="g2">${opts(1)}</select></label>` : ''}<button class="gold" data-facehush>Stand together!</button>`,
      first: `${Object.entries(FIRST)
        .map(
          ([n, t]) =>
            `<button class="pick starter" data-choose="${n}">${pic(n)}<span>${n}<small>${t}</small></span></button>`
        )
        .join('')}<button class="gold" data-invent>Invent my own!</button>`,
      friend: `<label class="muted">Friend’s name <input id="friend" data-i="${who.id?.slice(-1) - 1}" maxlength="16" value="${esc(name)}"></label>${save.caught.length ? [...new Set(save.caught)].map(c => `<button data-gift="${esc(c)}">Give ${esc(c)}</button>`).join('') : '<p class="muted">Catch a creature in the tall grass first.</p>'}`,
      rival: '<button class="gold" data-new="rival">Battle</button>',
      trainer: '<button class="gold" data-trainer>Battle</button>',
      joiner: `<button class="gold" data-join="${esc(who.visitor || '')}">Welcome to the team!</button>`,
      heroes: '<button class="gold" data-heroes>Meet my new team</button><button data-keep>Keep my old team</button>',
      guardian: won
        ? `<button class="gold" data-togate="${farId}">Take me to the gate</button><button data-guardian="${who.id}">Rematch</button>`
        : `<button class="gold" data-guardian="${who.id}">Battle for the ${g?.emblem}</button>`,
      shop: link('shop', 'Look around the shop'),
      nurse: '<button class="gold" data-heal>Heal my team for free</button>',
      records: link('records', 'See battle records'),
      team: link('team', 'See my team'),
      collection: link('collection', 'See my collection'),
      story: link('story', 'Open the story'),
      league: link('league', 'The Skybell League') + link('battles', 'Other battles')
    }[who.role] || '';
  const id = questFor(who.id),
    q = QUESTS[id],
    st = save.quests[id],
    box_ = parcelFor(who.id),
    job = reply
      ? ''
      : box_
        ? `<button class="gold" data-hand="${box_}">Hand over the parcel</button>`
        : !q
          ? ''
          : !st
            ? `<button class="gold" data-accept="${id}">I’ll help!</button>`
            : st === 'ready'
              ? `<button class="gold" data-reward="${id}">I did it!</button>`
              : '';
  if (who.role === chapter()?.talk && !reply) {
    return finishChapter();
  }
  const words = reply || (box_ ? 'Is that for me?' : q && !st ? q.ask : q && st === 'on' ? `${q.hint}.` : say);
  box.innerHTML = `<div class="speech"><h3>${esc(name)}</h3><p>${esc(words)}</p><div class="row">${job}${reply ? '' : job ? acts.replaceAll('class="gold"', '') : acts}${who.role === 'first' ? '' : `<button data-bye>${{ tour: 'I’ll explore by myself', challenger: 'Not now' }[who.role] || 'Goodbye'}</button>`}</div></div>`;
}
