// Two players on one computer: a duel, or two friends against a giant. The rules live in story.js.
const $ = id => document.getElementById(id),
  wait = ms => new Promise(r => setTimeout(r, ms));
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
let ctx,
  d,
  r,
  menu = '',
  run = 0,
  onDone;
const COL = ['#1c7ed6', '#e8590c'],
  barOf = (hp, max) =>
    `<div class="bar"><i class="${hp / max > 0.5 ? '' : hp / max > 0.22 ? 'mid' : 'low'}" style="width:${(hp / max) * 100}%"></i></div>`,
  chip = n => `<span class="type" style="--c:${TYPES[KINDS[n].type][1]}">${KINDS[n].type}</span>`;
const power = p => `<div class="bar power ${p >= 100 ? 'full' : ''}"><i style="width:${p}%"></i></div>`,
  say = (t, c) => {
    $('line').innerHTML = `<div style="${c ? `color:${c}` : ''}">${esc(t)}</div>`;
  };
const buttons = html => {
  $('controls').innerHTML = html;
};
const moveList = (p, foe, pw) =>
  [...KINDS[p.name].moves]
    .sort((a, b) => !!b.special - !!a.special)
    .map(m => {
      const h = damage(p, foe, m.dmg, m.special);
      return `<button class="${m.special ? 'sig' : ''}" style="--c:${TYPES[KINDS[p.name].type][1]}" data-co="move:${esc(m.name)}" ${m.special && pw < 100 ? 'disabled' : ''}>${esc(m.name)}<small>${m.special && pw < 100 ? 'Needs full power' : `${h.amount} damage${h.effect > 1 ? ' · strong!' : h.effect < 1 ? ' · weak' : ''}`}</small></button>`;
    })
    .join('');

function plates() {
  if (d)
    d.names.forEach((n, i) => {
      const p = d.teams[i][d.active[i]];
      $(i ? 'foe' : 'mine').innerHTML =
        `<h2 style="color:${COL[i]}">${esc(n)}<small>${esc(p.name)}</small></h2><p>${chip(p.name)}<span class="dots">${d.teams[i].map(q => `<i class="${q.hp ? '' : 'out'}" style="${q.hp ? `background:${COL[i]}` : ''}"></i>`).join('')}</span><span>${p.hp} / ${p.max}</span></p>${barOf(p.hp, p.max)}${power(d.power[i])}`;
    });
  else {
    $('foe').innerHTML =
      `<h2>${esc(r.boss.name)}<small>Giant</small></h2><p>${chip(r.boss.name)}<span>${r.boss.hp} / ${r.boss.max}</span></p>${barOf(r.boss.hp, r.boss.max)}`;
    $('mine').innerHTML = r.party
      .map(
        (p, i) =>
          `<div class="mate ${!r.over && raidTurn(r) === i ? 'now' : ''}"><h2 style="color:${COL[i]}">${esc(p.name)}<small>${esc(r.names[i])}</small></h2>${barOf(p.hp, p.max)}${power(r.power[i])}</div>`
      )
      .join('');
  }
}
async function act(events) {
  const id = run;
  for (const e of events) {
    if (id !== run) return;
    say(e.text);
    if (e.k === 'attack') {
      if (e.missed) {
        ctx.arena.strike(e);
        await wait(330);
        continue;
      }
      await ctx.arena.strike(e);
    } else if (e.k === 'both') {
      ctx.banner(e.move);
      await ctx.arena.both();
    } else if (e.k === 'dodge') {
      await ctx.arena.dodge(e.side);
      await wait(500);
    } else if (e.k === 'hit') {
      plates();
      await ctx.arena.hit(e);
      await wait(420);
    } else if (e.k === 'faint') {
      await ctx.arena.faint(e.side);
      await wait(300);
    } else if (e.k === 'send') {
      await ctx.arena.recall(e.side);
      plates();
      await ctx.arena.send(e.side, e.name);
      await wait(400);
    } else if (e.k === 'up') {
      await ctx.arena.send(e.side, e.name);
      plates();
      await wait(300);
    } else if (e.k === 'heal') {
      plates();
      await ctx.arena.heal(e.side);
    } else if (e.k === 'guard') {
      ctx.arena.guard(e.side);
      await wait(800);
    } else await wait(1300);
  }
  if (id === run) plates();
}
function duelTurn() {
  if (d.over !== null) {
    ctx.sound('win');
    ctx.arena.cheer();
    ctx.banner(`${d.names[d.over]} wins!`);
    say(`What a duel! Well played, ${d.names[1 - d.over]}.`);
    return buttons(
      ctx.once
        ? '<button class="gold" data-co="leave">Finish</button>'
        : '<div class="row"><button class="gold" data-co="again">Play again</button><button data-co="leave">Finish</button></div>'
    );
  }
  const t = d.turn,
    me = d.teams[t][d.active[t]],
    foe = d.teams[1 - t][d.active[1 - t]];
  say(`${d.names[t]}, it’s your turn! What will ${me.name} do?`, t ? '#ffb07a' : '#8fd0ff');
  buttons(
    menu === 'swap'
      ? `<div class="four">${d.teams[t].map((p, i) => `<button class="pick" data-co="swap:${esc(p.name)}" ${!p.hp || i === d.active[t] ? 'disabled' : ''}>${ctx.pic(p.name)}<span>${esc(p.name)}<small>${p.hp} / ${p.max}</small></span></button>`).join('')}</div><button data-co="menu:">Back</button>`
      : `<div class="four scroller">${moveList(me, foe, d.power[t])}</div><div class="row"><button data-co="menu:swap" ${d.teams[t].filter(p => p.hp).length > 1 ? '' : 'disabled'}>Swap</button><button data-co="leave">Stop</button></div>`
  );
}
function raidTurnUi() {
  if (r.over) {
    const won = r.over === 'win';
    ctx.sound(won ? 'emblem' : 'faint');
    if (won) ctx.arena.cheer();
    ctx.banner(won ? 'You did it together!' : 'So close!');
    say(won ? `${r.boss.name} is calm again.` : 'Everyone needs a rest. Try guarding when the big attacks come!');
    return buttons(
      `<div class="row">${won ? '' : '<button class="gold" data-co="again">Try again</button>'}<button class="${won ? 'gold' : ''}" data-co="leave">${won ? 'Hooray!' : 'Finish'}</button></div>`
    );
  }
  const i = raidTurn(r);
  if (i < 0) return giantTurn();
  const p = r.party[i],
    mate = r.party[1 - i],
    a = r.incoming,
    both = !r.acted.length && mate?.hp && r.power.every(x => x >= 100),
    hurt = p.hp < p.max || (mate?.hp && mate.hp < mate.max);
  say(
    `${r.names[i]}, your turn! ${r.boss.name} is about to use ${a.name} on ${a.all ? 'everyone' : r.party[a.target].name}${r.guard ? ', but you’re guarded' : ''}.`,
    i ? '#ffb07a' : '#8fd0ff'
  );
  plates();
  buttons(
    menu === 'moves'
      ? `<div class="four scroller">${moveList(p, r.boss, r.power[i])}</div><button data-co="menu:">Back</button>`
      : `<div class="four"><button style="--c:#f0435f" data-co="menu:moves">Attack<small>Choose a move</small></button><button style="--c:#4c6ef5" data-co="guard" ${r.guard ? 'disabled' : ''}>Guard<small>Halve the next attack for everyone</small></button><button style="--c:#2fbf62" data-co="heal" ${hurt ? '' : 'disabled'}>Heal<small>Help whoever needs it most</small></button>${mate && !mate.hp ? '<button style="--c:#f59f00" data-co="revive">Help up<small>Get your friend back on their feet</small></button>' : `<button class="duo" data-co="together" ${both ? '' : 'disabled'}>Together!<small>${mate ? 'When you both have full power' : 'Needs two friends'}</small></button>`}</div><button data-co="leave">Stop</button>`
  );
}
async function giantTurn() {
  const id = run;
  buttons('');
  say(`${r.boss.name} uses ${r.incoming.name}! Everyone dodge!`);
  await wait(500);
  const tap = await ctx.tapTime('Dodge!');
  if (id !== run) return;
  const ev = raidGiant(r, tap);
  await act(ev);
  if (id === run) {
    menu = '';
    raidTurnUi();
  }
}
const next = () => {
  menu = '';
  if (d) duelTurn();
  else raidTurnUi();
};

$('controls').addEventListener('click', async e => {
  const b = e.target.closest('[data-co]');
  if (!b || b.disabled || (!d && !r)) return;
  const [k, v] = b.dataset.co.split(/:(.*)/s),
    id = run;
  ctx.sound('tap');
  if (k === 'menu') {
    menu = v;
    return d ? duelTurn() : raidTurnUi();
  }
  if (k === 'leave') return stop();
  if (k === 'again') return ctx.again();
  buttons('');
  let ev;
  if (d) {
    if (k === 'swap') ev = duelAct(d, { type: 'switch', name: v });
    else {
      const who = d.turn,
        a = await ctx.tapTime(`${d.names[who]}: hit!`);
      if (id !== run) return;
      await wait(250);
      const b2 = await ctx.tapTime(`${d.names[1 - who]}: block!`);
      if (id !== run) return;
      ev = duelAct(d, { type: 'attack', move: v }, a, b2);
    }
  } else {
    const hit = k === 'move' || k === 'together',
      tap = hit ? await ctx.tapTime('Tap!') : '';
    if (id !== run) return;
    ev = raidAct(r, k === 'move' ? { type: 'attack', move: v } : { type: k }, tap);
  }
  if (!ev) return next();
  await act(ev);
  if (id === run) next();
});
export function stop() {
  const how = r ? r.over : d?.over;
  run++;
  const was = r || d;
  d = r = null;
  onDone?.(how, was);
}
export async function startDuel(context, names, teams) {
  ctx = context;
  onDone = ctx.done;
  d = newDuel(names, teams);
  r = null;
  const id = ++run;
  buttons('');
  plates();
  say(`${names[0]} against ${names[1]}!`);
  await ctx.arena.open('stadium', [teams[0][0], teams[1][0]], true);
  if (id === run) next();
}
export async function startRaid(context, boss, party, names) {
  ctx = context;
  onDone = ctx.done;
  r = newRaid(boss, party);
  r.names = names;
  d = null;
  const id = ++run;
  buttons('');
  plates();
  say(`${boss} towers over you!`);
  await ctx.arena.open(GIANTS[boss].place, [party[0].name, boss], false, false, null, {
    ally: party[1]?.name,
    giant: true
  });
  if (id === run) next();
}
export const state = () => r || d;
