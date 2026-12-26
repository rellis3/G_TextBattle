// The game itself: saving, battles, talking and menus. Drawing lives in js/.
import * as stage from './js/stage.js';
import * as world from './js/world.js';
import { arena, portrait } from './js/arena.js';
import { sound, playSong, setMuted } from './js/audio.js';

const $ = id => document.getElementById(id), wait = ms => new Promise(r => setTimeout(r, ms));
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]));
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

// ---------- saved game (an older save from the first version is carried over) ----------
const NOT_MINE = ['Arcanine','Electivire'], starter = n => POKEMON[n] && !POKEMON[n].original && !NOT_MINE.includes(n);
let save = store.get('adventure', null) || {
  player:store.get('player', ''), rival:store.get('rival', 'AI Rival'), team:store.get('team', HERO_TEAM), met:!localStorage.getItem('team'), caught:store.get('caught', []), friends:store.get('friends', ['Sam','Jo','Kit']), gifts:store.get('gifts', []),
  records:store.get('records', []), owners:store.get('owners', {}), level:{}, xp:{}, hp:{}, seen:[], emblems:[], orbs:20, potions:6, battle:null, hard:false, muted:false, cup:false
};
save.team = save.team.filter(n => POKEMON[n]); if (!save.team.length) save.team = [...HERO_TEAM];
const persist = () => store.set('adventure', save);
const mine = () => [...new Set([...Object.keys(POKEMON).filter(starter), ...save.caught])].filter(n => POKEMON[n]);
const levelOf = n => save.level[n] || CHAMPION_LEVEL, hpOf = n => save.hp[n] ?? maxHp(levelOf(n));
const squadNow = () => save.team.map(n => fighter(n, levelOf(n), hpOf(n), save.xp[n] || 0));
const healAll = () => { save.hp = {}; persist(); drawHud(); };
const see = n => { if (!save.seen.includes(n)) save.seen.push(n); };
const COLOUR = n => TYPES[POKEMON[n].type][1], pic = n => `<img src="${portrait(n)}" alt="">`;
const bar = (hp, max) => `<div class="bar"><i class="${hp / max > .5 ? '' : hp / max > .22 ? 'mid' : 'low'}" style="width:${hp / max * 100}%"></i></div>`;
const EMBLEM = { forest:'#40c057', beach:'#22b8cf', volcano:'#fd7e14', frost:'#91a7ff' };
function applyOwners() { for (const n of UNASSIGNED) { for (const p of Object.values(POKEMON)) p.moves = p.moves.filter(x => x.name !== n); if (POKEMON[save.owners[n]]) POKEMON[save.owners[n]].moves.push({ name:n, dmg:100, special:true }); } }

let mode = 'title', talk = null, tab = null, busy = false, panel = 'main', line = '', note = '', undo = null, fight = 0, pictures = [], bannerTimer;
const B = () => save.battle;
function banner(text) { const b = $('banner'); b.textContent = text; b.classList.add('on'); clearTimeout(bannerTimer); bannerTimer = setTimeout(() => b.classList.remove('on'), 2300); }

// ---------- world screen ----------
function drawHud() {
  $('party').innerHTML = save.team.map(n => { const max = maxHp(levelOf(n)), hp = hpOf(n); return `<div class="${hp ? '' : 'out'}">${pic(n)}${bar(hp, max)}</div>`; }).join('');
  const left = Object.keys(GUARDIANS).filter(z => !save.emblems.includes(z)), next = { forest:'west', beach:'east', volcano:'south', frost:'north' };
  $('goal').innerHTML = `${save.cup ? 'Grand Cup champion! Fill your collection.' : left.length ? `Find ${esc(GUARDIANS[left[0]].name)}, ${next[left[0]]} of town` : 'Win the Grand Cup at the stadium'}<div class="gems">${Object.keys(GUARDIANS).map(z => `<i class="${save.emblems.includes(z) ? 'on' : ''}" style="--c:${EMBLEM[z]}"></i>`).join('')}</div>`;
  $('resume').hidden = !B() || !!B().over;
  $('mute').innerHTML = `<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="${save.muted ? 'M17 9l5 6M22 9l-5 6' : 'M17 8.5a5 5 0 0 1 0 7M19.5 6a8.5 8.5 0 0 1 0 12'}"/></svg>`;
  world.lead(save.team.find(n => hpOf(n)) || save.team[0]);
}
const hooks = {
  friends:() => save.friends, rival:() => save.rival, sound, paused:() => mode !== 'world' || !!talk || !!tab, beaten:z => save.emblems.includes(z), has:n => save.caught.includes(n),
  catchable:Object.keys(POKEMON).filter(n => !POKEMON[n].original && !POKEMON[n].hero),
  talk(who, name) { talk = { who, name }; sound('tap'); drawTalk(); }, zone(z) { if (mode === 'title') return; banner(ZONES[z].name); playSong(z); },
  encounter(name, lv, zone) { if (B() && !B().over && !B().wild) save.paused = B(); begin(wildBattle(name, ready(), lv, zone)); }
};
// Never send out a team that can't stand up.
function ready() { if (!save.team.some(n => hpOf(n))) healAll(); return squadNow(); }

// ---------- battle ----------
function plates() {
  const s = B(), me = s.team[s.active], foe = s.foes[s.idx];
  const plate = (p, extra) => `<h2>${esc(p.name)}<small>Lv ${p.lv}</small></h2><p><span class="type" style="--c:${COLOUR(p.name)}">${POKEMON[p.name].type}</span>${extra}</p>${bar(p.hp, p.max)}`;
  $('foe').innerHTML = plate(foe, s.wild ? '<span>Wild</span>' : `<span class="dots" title="${esc(s.foe)}">${s.foes.map(f => `<i class="${f.hp ? '' : 'out'}"></i>`).join('')}</span>`);
  $('mine').innerHTML = plate(me, `<span>${me.hp} / ${me.max}</span>`) + `<div class="bar power ${s.power >= 100 ? 'full' : ''}" title="Signature power"><i style="width:${s.power}%"></i></div>`;
}
function setBar(side, hp, max) { const i = $(side ? 'foe' : 'mine').querySelector('.bar i'); i.style.width = hp / max * 100 + '%'; i.className = hp / max > .5 ? '' : hp / max > .22 ? 'mid' : 'low'; if (!side) $('mine').querySelector('p span:last-child').textContent = `${hp} / ${max}`; }
function controls() {
  const s = B(), me = s.team[s.active], foe = s.foes[s.idx], box = $('controls');
  if (busy) { box.innerHTML = ''; }
  else if (s.over) box.innerHTML = `<div class="row"><button class="gold" data-leave>Continue</button>${undo ? '<button data-overrule>Overrule last turn</button>' : ''}</div>`;
  else if (!me.hp || panel === 'team') box.innerHTML = `<div class="four scroller">${s.team.map((p, i) => `<button class="pick" style="--c:${COLOUR(p.name)}" data-switch="${esc(p.name)}" ${!p.hp || i === s.active ? 'disabled' : ''}>${pic(p.name)}<span>${esc(p.name)}<small>Lv ${p.lv} · ${p.hp}/${p.max}</small></span></button>`).join('')}</div>${me.hp ? '<button data-panel="main">Back</button>' : ''}`;
  else if (panel === 'moves') box.innerHTML = `<div class="four scroller">${[...POKEMON[me.name].moves].sort((a, b) => !!b.special - !!a.special).map(m => { const hit = damage(me, foe, m.dmg, m.special); return `<button class="${m.special ? 'sig' : ''}" style="--c:${COLOUR(me.name)}" data-move="${esc(m.name)}" ${m.special && s.power < 100 ? 'disabled' : ''}>${esc(m.name)}<small>${m.special && s.power < 100 ? 'Needs full power' : `${hit.amount} damage${hit.effect > 1 ? ' · strong!' : hit.effect < 1 ? ' · weak' : ''}${m.dodges ? ' · may dodge' : ''}`}</small></button>`; }).join('')}</div><button data-panel="main">Back</button>`;
  else if (panel === 'say') box.innerHTML = `<form class="row" id="cmd"><input id="text" autocomplete="off" placeholder="dodge with quick attack, or make a ruling" aria-label="Say something"><button class="gold slim">Go</button></form><div class="row"><button data-overrule ${undo ? '' : 'disabled'}>Overrule last turn</button><button data-hard>Challenge: ${s.hard ? 'on' : 'off'}</button><button data-panel="main">Back</button></div>`;
  else box.innerHTML = `<div class="four"><button style="--c:#f0435f" data-panel="moves">Attack<small>${s.power >= 100 ? 'Signature move ready!' : 'Choose a move'}</small></button><button style="--c:#22b8cf" data-do="dodge">Dodge<small>Avoid it and build power</small></button><button style="--c:#4c6ef5" data-do="brace">Brace<small>Take half, build power</small></button><button style="--c:#7a5cff" data-panel="team">Swap<small>Send someone else</small></button></div>
    <div class="row">${s.wild ? `<button class="gold" data-do="capture" ${save.orbs ? '' : 'disabled'}>Throw orb (${save.orbs}) · ${Math.round(catchChance(s) * 100)}%</button>` : ''}<button data-do="potion" ${save.potions && me.hp < me.max ? '' : 'disabled'}>Potion (${save.potions})</button><button data-panel="say">Say</button><button data-run>${s.wild ? 'Run' : 'Pause'}</button></div>`;
}
function speak(text, cls = '') { line = text; $('line').innerHTML = `<div class="${cls}">${esc(text)}</div>${note ? `<div class="note">${esc(note)}</div>` : ''}`; $('line').scrollTop = 0; }
const prompt_ = () => { const s = B(), me = s.team[s.active]; if (s.over) return; if (!me.hp) return speak('Who will you send out?'); speak(s.incoming ? `${s.said ? s.said + '\n' : ''}${s.foes[s.idx].name} is getting ready to use ${s.incoming[0]}!` : `${s.said ? s.said + '\n' : ''}What will ${me.name} do?`, s.incoming ? 'warn' : ''); };

async function begin(s, resumed) {
  save.battle = s; fight++; const id = fight; busy = true; panel = 'main'; note = ''; undo = null; talk = null; tab = null; mode = 'battle'; s.hard = s.hard || save.hard; s.foes.forEach(f => see(f.name)); persist(); drawTalk(); drawMenu();
  sound('battle'); playSong(s.prize || s.foe === 'Gary' ? 'boss' : 'battle'); $('wipe').classList.add('on'); await wait(480);
  document.body.classList.add('fighting'); $('battle').hidden = false; plates(); controls(); speak(s.log.at(-1)); $('banner').classList.remove('on'); $('wipe').classList.remove('on');
  await arena.open(s.place || 'meadow', [s.team[s.active].name, s.foes[s.idx].name], !s.wild, resumed); await wait(resumed ? 300 : 700); if (id !== fight) return;
  busy = false; prompt_(); controls();
}
async function leaveBattle() {
  const s = B(), done = s.over; sync(); if (done) { save.battle = save.paused || null; save.paused = null; } fight++; busy = true;
  if (done) for (const n of [...save.team]) { const g = POKEMON[n].grows; if (g && levelOf(n) >= g[1] && !save.team.includes(g[0])) await evolve(n, g[0]); }
  const lost = done === 'loss'; if (lost) healAll(); persist();
  $('wipe').classList.add('on'); await wait(480); $('battle').hidden = true; document.body.classList.remove('fighting'); mode = 'world'; busy = false; if (lost) world.goTo(-4, -8); world.enterWorld(); const here = world.whereAmI(); playSong(world.zoneAt(here.x, here.z)); drawHud(); $('wipe').classList.remove('on');
  if (lost) hooks.talk({ role:'none', say:'Good try, Champion! I’ve healed everyone. Off you go again!' }, 'Nurse Pippa');
  else if (s.reward) banner(s.reward);
}
function sync() { const s = B(); if (!s) return; for (const p of s.team) { save.level[p.name] = p.lv; save.xp[p.name] = p.xp; save.hp[p.name] = p.hp; } }
async function evolve(from, to) {
  $('controls').innerHTML = ''; $('foe').hidden = $('mine').hidden = true; note = ''; speak(`What? ${from} is changing!`); await arena.evolve(from, to); speak(`${from} grew into ${to}!`); see(to);
  save.team[save.team.indexOf(from)] = to; const i = save.caught.indexOf(from); if (i >= 0) save.caught.splice(i, 1, to); else save.caught.push(to);
  save.level[to] = levelOf(from); save.xp[to] = save.xp[from] || 0; for (const k of ['level','xp','hp']) delete save[k][from]; persist(); await wait(1700); $('foe').hidden = $('mine').hidden = false;
}

async function perform(events, id) {
  const s = B(); let dodged = false;
  for (const e of events) {
    if (id !== fight) return; speak(e.text);
    if (e.k === 'attack') { if (e.special) banner(e.move); if (e.missed) { dodged = true; arena.strike(e); await wait(330); continue; } await arena.strike(e); }
    else if (e.k === 'dodge') { if (dodged) await wait(60); await arena.dodge(e.side); await wait(250); }
    else if (e.k === 'hit') { if (e.braced) arena.guard(e.side); setBar(e.side, e.hp, e.max); await arena.hit(e); await wait(e.effect !== 1 || e.special ? 750 : 450); }
    else if (e.k === 'faint') { await arena.faint(e.side); await wait(350); }
    else if (e.k === 'send') { see(e.name); if (e.side === 0) await arena.recall(0); plates(); await arena.send(e.side, e.name); await wait(500); }
    else if (e.k === 'heal') { setBar(0, e.hp, e.max); await arena.heal(0); }
    else if (e.k === 'orb') await arena.capture(e.ok);
    else if (e.k === 'level') { if (e.active) await arena.level(0); await wait(650); }
    else await wait(Math.min(1700, 500 + e.text.length * 14));
  }
}
// The AI rival chooses its next move and speaks while the turn is being acted out.
async function askRival(said, result) {
  const s = B(); if (s.wild) return null;
  const foe = s.foes[s.idx], me = s.team[s.active], moves = s.incoming ? foeMoves(foe.name) : [], alive = l => l.filter(p => p.hp).map(p => p.name);
  try {
    const res = await fetch('api/gary', { method:'POST', signal:AbortSignal.timeout(13000), headers:{ 'Content-Type':'application/json' }, body:JSON.stringify({ player:save.player, opponent:s.foe, foe:foe.name, foeHp:foe.hp, me:me.name, meHp:me.hp, said, result, over:s.over, foeTeam:alive(s.foes), myTeam:alive(s.team), moves:moves.map(x => x[0]), log:s.log.slice(-8) }) });
    return await res.json();
  } catch { return { ai:false, reason:'no response' }; }
}
function hearRival(out) {
  const s = B(); s.said = ''; note = '';
  if (!out) return; if (!out.ai) { note = out.reason === 'no key set' ? '' : `AI rival is resting (${out.reason}).`; return; }
  s.said = `${s.foe}: ${out.line}`; s.log.push(s.said);
  if (s.incoming && out.move) { const m = foeMoves(s.foes[s.idx].name).find(x => x[0] === out.move); if (m) { s.incoming = m; s.lastFoe = m[0]; } }
}
async function play(action, said = '') {
  if (busy || mode !== 'battle') return; const s = B(), id = fight, before = JSON.stringify(save);
  // Anything that isn't a move is the player speaking: the rival answers and the battle carries on.
  if (!action && said && !s.over) { undo = before; const words = `${save.player || 'You'}: “${said}”`; s.log.push(words); busy = true; controls(); speak(words); const out = await askRival(said, 'The player spoke or made a ruling. Accept it and carry on.'); if (id !== fight) return; hearRival(out); busy = false; panel = 'main'; persist(); prompt_(); return controls(); }
  if (action?.type === 'capture' && !save.orbs) return; if (action?.type === 'potion' && !save.potions) return;
  const events = act(s, action); if (!events) { note = ''; return speak(action?.type === 'attack' && s.power < 100 ? 'That signature move needs full power. Dodge, brace or attack to build it up!' : 'That can’t be done right now. Try something else.'); }
  undo = before; note = ''; s.said = ''; if (action.type === 'capture') save.orbs--; if (action.type === 'potion') save.potions--; if (s.over) finish(s); sync(); persist();
  busy = true; panel = 'main'; controls(); const answer = askRival(said || action.move || action.type, events.map(e => e.text).join('\n')); await perform(events, id); if (id !== fight) return; plates();
  if (s.over) { sound(s.over === 'loss' ? 'faint' : 'win'); if (s.over !== 'loss') arena.cheer(); banner({ win:'You won!', loss:'So close!', caught:'Caught!' }[s.over]); }
  const out = await Promise.race([answer, wait(5000).then(() => null)]); if (id !== fight) return; hearRival(out); if (s.over) speak([s.said || line, s.reward].filter(Boolean).join('\n')); busy = false; persist(); if (!s.over) prompt_(); controls();
}
function finish(s) {
  if (s.over === 'caught') { const f = s.foes[0]; save.caught.push(f.name); if (!save.team.includes(f.name)) { save.level[f.name] = Math.max(save.level[f.name] || 0, f.lv); if (save.team.length < 6) save.team.push(f.name); } see(f.name); s.reward = `${f.name} joined your collection`; if (!s.team.some(p => p.name === f.name)) save.hp[f.name] = maxHp(levelOf(f.name)); }
  if (!s.wild) save.records.unshift({ foe:s.foe, result:s.over === 'win' ? 'Victory' : 'Defeat' });
  if (s.over === 'win') { const gain = s.wild ? 1 : 5; save.orbs += gain; if (!s.wild) save.potions += 2; s.reward = s.wild ? 'You found a capture orb.' : 'You won 5 capture orbs and 2 potions.'; }
  if (s.over === 'win' && s.prize) { if (s.prize === 'cup') { save.cup = true; s.reward = 'You are the Grand Cup champion!'; } else if (!save.emblems.includes(s.prize)) { save.emblems.push(s.prize); s.reward = `You earned the ${GUARDIANS[s.prize].emblem}! A legend stirs nearby…`; } }
}
async function overrule() {
  if (!undo || busy) return; save = JSON.parse(undo); undo = null; fight++; const s = B(); s.log.push('Overruled! The last turn is taken back.'); persist(); busy = true; plates(); controls(); await arena.open(s.place || 'meadow', [s.team[s.active].name, s.foes[s.idx].name], !s.wild, true); busy = false; panel = 'main'; note = 'Overruled! The last turn is taken back.'; prompt_(); controls();
}
// Starting a trainer battle never silently throws away one that is paused.
function challenge(make) { if (B() && !B().over && !B().wild && !confirm(`You have a paused battle against ${B().foe}. Start a new one instead?`)) return; begin(make(ready())); }

// ---------- people ----------
function drawTalk() {
  const box = $('talk'); box.hidden = !talk; if (!talk) return; const { who, name, reply } = talk, g = GUARDIANS[who.id], link = (p, l) => `<button class="gold" data-menu="${p}">${l}</button>`, won = save.emblems.includes(who.id);
  const say = { friend:'Have you caught anything for me?', rival:'Champion! Fancy a battle?', trainer:'Our eyes met. That means we battle!', nurse:'Shall I restore your team to full health?', guardian:won ? 'You earned that emblem. Up for a rematch?' : g?.say }[who.role] || who.say;
  const acts = { friend:`<label class="muted">Friend’s name <input id="friend" data-i="${who.id?.slice(-1) - 1}" maxlength="16" value="${esc(name)}"></label>${save.caught.length ? [...new Set(save.caught)].map(c => `<button data-gift="${esc(c)}">Give ${esc(c)}</button>`).join('') : '<p class="muted">Catch a creature in the tall grass first.</p>'}`, rival:'<button class="gold" data-new="rival">Battle</button>', trainer:'<button class="gold" data-trainer>Battle</button>', heroes:'<button class="gold" data-heroes>Meet my new team</button><button data-keep>Keep my old team</button>', guardian:`<button class="gold" data-guardian="${who.id}">Battle for the ${g?.emblem}</button>`, nurse:'<button class="gold" data-heal>Heal my team</button>', records:link('records', 'See battle records'), team:link('team', 'See my team'), collection:link('collection', 'See my collection'), story:link('story', 'Open the story'), league:link('battles', 'Choose a battle') }[who.role] || '';
  box.innerHTML = `<div class="speech"><h3>${esc(name)}</h3><p>${esc(reply || say)}</p><div class="row">${reply ? '' : acts}<button data-bye>Goodbye</button></div></div>`;
}

// ---------- menu ----------
const card = (h, body) => `<div class="card"><h3>${h}</h3>${body}</div>`;
const critter = (n, extra = '') => { const lv = levelOf(n), p = POKEMON[n], xp = save.xp[n] || 0; return `<div class="creature" style="--c:${COLOUR(n)}"><div class="pic">${pic(n)}</div><h3>${esc(n)}<span class="type">${p.type}</span></h3><small>Lv ${lv} · ${hpOf(n)}/${maxHp(lv)} HP</small>${bar(hpOf(n), maxHp(lv))}<small>${xpNeeded(lv) - xp} XP to level ${lv + 1}${p.grows ? ` · grows at ${p.grows[1]}` : ''}</small>${extra}</div>`; };
const PAGES = {
  team:['Team', () => `<h2>My team</h2><p class="muted">The first one walks with you and starts each battle.</p><div class="grid">${save.team.map((n, i) => critter(n, `<div class="row">${i ? `<button data-first="${esc(n)}">Put first</button>` : ''}<button data-team="${esc(n)}" ${save.team.length < 2 ? 'disabled' : ''}>Rest</button></div>`)).join('')}</div>`],
  collection:['Collection', () => { const own = mine(), all = Object.keys(CREATURES), have = all.filter(n => save.caught.includes(n)).length; return `<h2>Collection</h2><p class="muted">Wild creatures found: ${have} of ${all.length}. ${save.gifts.length ? 'Given away: ' + save.gifts.map(esc).join(', ') + '.' : ''}</p><div class="grid">${own.map(n => critter(n, `${POKEMON[n].text ? `<small>${esc(POKEMON[n].text)}</small>` : ''}<button data-team="${esc(n)}" ${!save.team.includes(n) && save.team.length > 5 ? 'disabled' : ''}>${save.team.includes(n) ? 'Rest' : 'Add to team'}</button>`)).join('')}${all.filter(n => !own.includes(n)).map(n => `<div class="creature unknown" style="--c:#aab3cf"><div class="pic">${pic(n)}</div><h3>${save.seen.includes(n) ? n : '???'}</h3><small>${Object.values(ZONES).filter(z => z.wild.includes(n) || z.legend === n).map(z => z.name).join(', ') || 'Grow one to find it'}</small></div>`).join('')}</div>`; }],
  battles:['Battles', () => `<h2>Choose a battle</h2><div class="grid">${card('The Grand Cup', `<p class="muted">${save.emblems.length < 4 ? `Earn all four emblems to enter (${save.emblems.length} of 4).` : 'Five creatures, level 58 to 65. Good luck!'}</p><button class="gold" data-guardian="cup" ${save.emblems.length < 4 ? 'disabled' : ''}>Enter the Cup</button>`)}${card(esc(save.rival), '<p class="muted">Your AI rival, with a random team of four.</p><button class="gold" data-new="rival">Battle</button>')}${card('The story battle', '<p class="muted">Gary sends out Umbreon. Dark Pulse is on its way…</p><button class="gold" data-story>Play</button>')}${BEATEN.map(n => card(n, `<p class="muted">${REMATCH[n].join(', ')}</p><button data-new="${n}">Rematch</button>`)).join('')}</div>`],
  moves:['Moves', () => `<h2>Signature moves</h2><p class="muted">They need a full power bar. Attack, dodge and brace to fill it.</p><div class="grid">${COMBOS.map(c => card(c[0], `<p>${c[1]} · ${c[3]} damage</p><p class="muted">${c[2]}</p>`)).join('')}${UNASSIGNED.map(n => card(n, `<p class="muted">Choose who knows it (100 damage).</p><select data-owner="${n}" aria-label="Owner of ${n}"><option value="">Nobody yet</option>${mine().map(p => `<option ${save.owners[n] === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select>`)).join('')}</div>`],
  story:['Story', () => `<h2>The adventure so far</h2>${pictures.length ? `<div class="album">${pictures.map(p => `<img src="pictures/${encodeURIComponent(p)}" alt="Adventure picture" loading="lazy">`).join('')}</div>` : '<p class="muted">Put your own pictures in the public/pictures folder and they will show up here.</p>'}<div class="grid">${STORY.map((s, i) => card(`${i + 1}. ${s[0]}`, `<p>${s[1]}</p>`)).join('')}</div>`],
  records:['Records', () => `<h2>Battle records</h2><div class="grid">${save.records.slice(0, 40).map(r => card(esc(r.foe), `<p>${esc(r.result)}</p>`)).join('')}${BEATEN.map(n => card(n, '<p>Victory (earlier adventure)</p>')).join('')}</div>`],
  options:['Options', () => `<h2>Options</h2><div class="grid">${card('Names', `<label>You <input id="player" maxlength="20" value="${esc(save.player)}"></label><label>Your rival <input id="rival" maxlength="20" value="${esc(save.rival)}"></label>`)}${card('Challenge mode', `<p class="muted">Dodging can fail, so battles are harder.</p><button data-hard>${save.hard ? 'On' : 'Off'}</button>`)}${card('Bag', `<p>${save.orbs} capture orbs</p><p>${save.potions} potions</p><p class="muted">Win battles to earn more.</p>`)}${card('How to play', '<p class="muted">Walk with WASD, arrow keys or the joystick. Hold Shift to run. Drag to look around. Press E to talk.</p>')}</div>`]
};
function drawMenu() { $('menu').hidden = !tab; if (!tab) return; $('tabs').innerHTML = Object.entries(PAGES).map(([k, [l]]) => `<button data-menu="${k}" class="${k === tab ? 'on' : ''}">${l}</button>`).join('') + '<button class="x" data-shut>Close</button>'; $('page').innerHTML = PAGES[tab][1](); }

// ---------- input ----------
const TAPS = {
  act:() => world.interact(), menu:v => { if (tab !== v) $('page').scrollTop = 0; talk = null; tab = v; drawTalk(); drawMenu(); }, shut:() => { tab = null; drawMenu(); drawHud(); }, mute:() => { save.muted = !save.muted; setMuted(save.muted); persist(); drawHud(); }, bye:() => { talk = null; drawTalk(); drawHud(); },
  begin:() => { save.player = $('hero').value.trim(); persist(); $('start').hidden = true; document.body.classList.remove('title'); mode = 'world'; world.goTo(0, 7); banner(ZONES.meadow.name); playSong('meadow'); drawHud(); if (!save.met) hooks.talk({ role:'heroes', say:'Six brand new creatures have arrived, all level 50, and they want to be your team! Your old team can rest in your collection.' }, 'Professor Quill'); },
  heroes:() => { save.met = true; save.team = [...HERO_TEAM]; persist(); sound('caught'); talk.reply = 'They’re all yours! Voltflit, Brinkit, Quiltergeist, Cragmaw, Galewing and Cogadillo.'; drawTalk(); drawHud(); }, keep:() => { save.met = true; persist(); TAPS.bye(); },
  resume:() => { if (B() && !B().over) { B().team = ready(); if (!B().team[B().active]?.hp) B().active = B().team.findIndex(p => p.hp); begin(B(), true); } }, heal:() => { healAll(); sound('heal'); talk.reply = 'All better! Your team is on full health.'; drawTalk(); },
  gift:n => { save.caught.splice(save.caught.indexOf(n), 1); save.gifts.push(`${n} to ${talk.name}`); if (!mine().includes(n)) { const t = save.team.filter(x => x !== n); save.team = t.length ? t : [mine()[0]]; } persist(); sound('caught'); talk.reply = `Wow, ${n}? For me? Thank you!`; drawTalk(); },
  new:n => challenge(t => newGame(n, t, save.rival)), trainer:() => { const name = talk.name; challenge(t => newGame('rival', t, name)); }, guardian:z => challenge(t => guardianBattle(z, t)), story:() => challenge(t => { const s = garyBattle(t), v = s.team.findIndex(p => p.name === 'Vaporeon' && p.hp); if (v >= 0) s.active = v; return s; }),
  first:n => { save.team = [n, ...save.team.filter(x => x !== n)]; persist(); drawMenu(); }, team:n => { if (save.team.includes(n)) { if (save.team.length > 1) save.team = save.team.filter(x => x !== n); } else if (save.team.length < 6) save.team.push(n); persist(); const y = $('page').scrollTop; drawMenu(); $('page').scrollTop = y; },
  hard:() => { save.hard = !save.hard; if (mode === 'battle') { B().hard = save.hard; controls(); } else drawMenu(); persist(); },
  panel:p => { panel = p; controls(); $('text')?.focus(); }, move:m => play({ type:'attack', move:m }), switch:n => play({ type:'switch', name:n }), do:a => play({ type:a }), leave:() => { if (!busy) leaveBattle(); }, overrule, run:() => { if (busy) return; if (B().wild) B().over = 'ran'; leaveBattle(); }
};
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; for (const [k, v] of Object.entries(b.dataset)) if (TAPS[k]) { sound('tap'); return TAPS[k](v); } });
document.addEventListener('submit', e => { e.preventDefault(); const said = $('text').value.trim(); if (said && !busy) { $('text').blur(); play(parse(B(), said), said); } });
document.addEventListener('change', e => { const t = e.target, v = t.value?.trim(); if (t.id === 'friend') { const i = t.dataset.i; save.friends[i] = v || save.friends[i]; talk.name = save.friends[i]; drawTalk(); } if (t.id === 'player') save.player = v; if (t.id === 'rival') save.rival = v || 'AI Rival'; if (t.dataset.owner) { save.owners[t.dataset.owner] = t.value; applyOwners(); } persist(); });
addEventListener('keydown', e => { if (e.key === 'Enter' && mode === 'title' && !$('begin').hidden) { e.preventDefault(); return TAPS.begin(); } if (e.key === 'Escape') { if (tab) TAPS.shut(); else if (talk) TAPS.bye(); else if (mode === 'battle' && panel !== 'main' && !busy) TAPS.panel('main'); else if (mode === 'world') TAPS.menu('team'); } });

// ---------- go ----------
applyOwners(); setMuted(save.muted); $('hero').value = save.player;
fetch('api/pictures').then(r => r.json()).then(p => { pictures = p; }).catch(() => {});
setTimeout(() => {
  if (!stage.start()) { $('loading').textContent = 'This browser can’t show 3D. Please try a newer one.'; return; }
  portrait.renderer = stage.renderer; world.build(hooks); world.goTo(0, 11); drawHud(); world.enterWorld(); $('loading').hidden = true; $('begin').hidden = false;
  if (new URLSearchParams(location.search).has('test')) window.game = { world, arena, begin, get save() { return save; }, hooks, healAll, setHour:stage.setHour, clock:stage.clock, wildBattle, guardianBattle, squad:squadNow, get busy() { return busy; } };
}, 30);
