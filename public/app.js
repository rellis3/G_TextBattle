// The game itself: saving, battles, talking and menus. Drawing lives in js/.
import * as stage from './js/stage.js';
import * as world from './js/world.js';
import { openMaker, closeMaker } from './js/maker.js';
import { arena, portrait, forget } from './js/arena.js';
import { sound, voice, playSong, setMuted } from './js/audio.js';

const $ = id => document.getElementById(id), wait = ms => new Promise(r => setTimeout(r, ms));
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]));
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

// ---------- saved game (an older save from the first version is carried over) ----------
const NOT_MINE = ['Arcanine','Electivire'], starter = n => POKEMON[n] && !POKEMON[n].original && !POKEMON[n].made && !NOT_MINE.includes(n);
// Three separate adventures can be kept side by side.
const SLOT_KEYS = ['adventure','adventure2','adventure3'], slot = Math.min(2, Math.max(0, store.get('slot', 0) | 0));
const blank = { player:'', rival:'AI Rival', team:[], met:true, caught:[], friends:['Sam','Jo','Kit'], gifts:[], records:[], owners:{}, level:{}, xp:{}, hp:{}, seen:[], emblems:[], orbs:10, potions:3, battle:null, hard:false, muted:false, cup:false };
const older = () => localStorage.getItem('battle') || localStorage.getItem('team') || localStorage.getItem('player') ? { ...blank, player:store.get('player', ''), rival:store.get('rival', 'AI Rival'), team:store.get('team', DEFAULT_TEAM), met:false, caught:store.get('caught', []), friends:store.get('friends', blank.friends), gifts:store.get('gifts', []), records:store.get('records', []), owners:store.get('owners', {}), orbs:20, potions:6 } : null;
let save = store.get(SLOT_KEYS[slot], null) || (slot === 0 && older()) || { ...structuredClone(blank), fresh:true };
save = { ...structuredClone(blank), met:!!save.fresh, ...save }; // saves from before the new team are offered it once
for (const [k, v] of Object.entries({ coins:save.fresh ? 60 : 150, stars:0, megas:0, berries:0, gear:{}, found:['meadow'], scrolls:[], rares:[], loot:{}, charms:[], worn:{}, jobs:[], jobsDone:0, quests:{}, chests:[], petals:[], caves:[], made:[], story:{} })) save[k] ||= v;
save.made = save.made.map(checkMade).filter(m => m && !(POKEMON[m.name] && !POKEMON[m.name].made)); save.made.forEach(addMade);
save.team = save.team.filter(n => POKEMON[n]); if (!save.team.length && !save.fresh) save.team = [...HERO_TEAM];
if (save.fresh) for (const [z, by] of Object.entries(FRESH.guardians)) (z === 'cup' ? CUP : GUARDIANS[z]).team.forEach(f => { f[1] += by; });
let frozen = false; // set while swapping saves, so nothing writes over the new one
const persist = () => { if (!frozen) store.set(SLOT_KEYS[slot], save); };
const mine = () => [...new Set([...(save.fresh ? [] : Object.keys(POKEMON).filter(starter)), ...save.caught])].filter(n => POKEMON[n]);
const levelOf = n => save.level[n] || CHAMPION_LEVEL, hpOf = n => save.hp[n] ?? maxHp(levelOf(n));
const squadNow = () => save.team.map(n => ({ ...fighter(n, levelOf(n), hpOf(n), save.xp[n] || 0), charm:CHARMS[save.worn[n]] }));
const healAll = () => { save.hp = {}; persist(); drawHud(); };
const see = n => { if (!save.seen.includes(n)) save.seen.push(n); };
const COLOUR = n => TYPES[POKEMON[n].type][1], pic = n => `<img src="${portrait(n)}" alt="">`;
const bar = (hp, max) => `<div class="bar"><i class="${hp / max > .5 ? '' : hp / max > .22 ? 'mid' : 'low'}" style="width:${hp / max * 100}%"></i></div>`;
const EMBLEM = { forest:'#40c057', beach:'#22b8cf', volcano:'#fd7e14', frost:'#91a7ff' };
// Moves that can be handed to any one creature: the original four, plus any learned from rare visitors.
const LEARNABLE = [...UNASSIGNED, ...Object.values(VISITS).map(v => v.scroll)];
function applyOwners() { for (const n of LEARNABLE) { for (const p of Object.values(POKEMON)) p.moves = p.moves.filter(x => x.name !== n); if (POKEMON[save.owners[n]]) POKEMON[save.owners[n]].moves.push(UNASSIGNED.includes(n) ? { name:n, dmg:100, special:true } : { name:n, dmg:SCROLL_POWER }); } }

let chain = null, mode = 'title', talk = null, tab = null, busy = false, panel = 'main', line = '', note = '', undo = null, fight = 0, pictures = [], bannerTimer;
const B = () => save.battle;
function banner(text) { const b = $('banner'); b.textContent = text; b.classList.add('on'); clearTimeout(bannerTimer); bannerTimer = setTimeout(() => b.classList.remove('on'), 2300); }

const gear = k => save.gear[k] || 0;
const earn = n => { const got = Math.round(n * (1 + .2 * gear('luck'))); save.coins += got; return got; };
const coin = n => `<span class="coin">${n}</span>`;
let toastTimer;
function toast(text) { const t = $('toast'); t.textContent = text; t.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 2600 + text.length * 25); }

// ---------- bounties, loot and charms ----------
const fillBoard = () => { while (save.jobs.length < 3) save.jobs.push(makeBounty(save.jobsDone, save.jobs.map(j => j.target))); };
const jobCount = j => j.kind === 'bring' ? (save.caught.includes(j.target) ? 1 : 0) : j.kind === 'loot' ? Math.min(j.need, save.loot[j.target] || 0) : j.n;
const jobReady = j => jobCount(j) >= j.need;
const tier = c => RARITY[CHARMS[c].tier];
const perks = c => { const { hit, guard, heal, spark } = CHARMS[c]; return [hit && `+${hit}% damage`, guard && `${guard}% less damage taken`, heal && `heals ${heal}% each turn`, spark && `+${spark} starting power`].filter(Boolean).join(', '); };
// A duplicate charm turns into coins.
function giveCharm(c) { if (save.charms.includes(c)) { const n = earn(60 + CHARMS[c].tier * 90); return `another ${c}, swapped for ${n} coins`; } save.charms.push(c); return `${tier(c)[0]} charm: ${c}`; }
const charmFrom = t => { const l = Object.keys(CHARMS).filter(c => CHARMS[c].tier === t), fresh = l.filter(c => !save.charms.includes(c)); return (fresh.length ? fresh : l)[Math.floor(Math.random() * (fresh.length || l.length))]; };
// After beating or catching something wild: count it for bounties, and maybe find something it dropped.
function spoils(name) {
  const type = POKEMON[name].type, out = []; save.jobs.forEach(j => { if (j.kind === 'beat' && j.target === type && j.n < j.need) { j.n++; out.push(`Bounty: ${j.n} of ${j.need} ${type} battles`); } });
  if (Math.random() < .7) { const n = Math.random() < .25 ? 2 : 1; save.loot[LOOT[type]] = (save.loot[LOOT[type]] || 0) + n; out.push(`It dropped ${n > 1 ? n + ' × ' : 'a '}${LOOT[type]}`); }
  return out;
}

// ---------- quests and treasure ----------
const questFor = who => Object.keys(QUESTS).find(id => QUESTS[id].from === who && save.quests[id] !== 'done');
const parcelFor = who => Object.keys(QUESTS).find(id => QUESTS[id].kind === 'deliver' && QUESTS[id].to === who && save.quests[id] === 'on');
const ready_ = id => { if (save.quests[id] === 'on') { save.quests[id] = 'ready'; persist(); drawHud(); toast(`${QUESTS[id].title}: done! Go back and tell ${whoIs(QUESTS[id].from)}.`); } };
const whoIs = id => { const p = world.placeOf(id); return p.role === 'friend' ? save.friends[Number(id.slice(-1)) - 1] : p.name; };
function reward({ orbs = 0, potions = 0, xp = 0, gold }) {
  const coins = earn(gold ? 250 : xp ? 150 : 60);
  save.orbs += orbs; save.potions += potions; const ups = [];
  if (xp) for (const p of squadNow()) { const up = train(p, xp); save.level[p.name] = p.lv; save.xp[p.name] = p.xp; save.hp[p.name] = p.hp; if (up) ups.push(`${p.name} is now level ${p.lv}!`); }
  if (ups.length) sound('level'); persist(); drawHud();
  return [[`${coins} coins`, orbs && `${orbs} capture orbs`, potions && `${potions} potions`, xp && `${xp} XP for everyone`].filter(Boolean).join(', '), ...(ups.length > 2 ? [`${ups.length} of your team levelled up!`] : ups)].join('\n');
}
// A caught creature may be just what somebody asked for.
const checkCatch = n => { for (const [id, q] of Object.entries(QUESTS)) if (q.kind === 'catch' && POKEMON[n].type === q.type) ready_(id); };
function nextStep() { // the job the arrow points at: a rare visitor first, then finished jobs
  const v = world.visiting(); if (v) return { id:'visit', text:v.here ? v.made ? `${v.name} is waiting` : `${v.name}! ${v.left}s left` : 'Rare visitor coming!', at:v };
  const live = Object.keys(QUESTS).filter(id => ['on','ready'].includes(save.quests[id])), id = live.find(i => save.quests[i] === 'ready') || (live.includes(save.track) ? save.track : live[0]); if (!id) return null; const q = QUESTS[id];
  if (save.quests[id] === 'ready') return { id, text:`Tell ${whoIs(q.from)}`, at:world.placeOf(q.from) };
  if (q.kind === 'chest') { const c = CHESTS.find(x => x.id === q.chest); return { id, text:q.title, at:c.in ? CAVES[c.in] : c }; }
  if (q.kind === 'collect') { const l = q.spots.filter((_, i) => !save.petals.includes(i)), h = world.whereAmI(); l.sort((a, b) => Math.hypot(a[0] - h.x, a[1] - h.z) - Math.hypot(b[0] - h.x, b[1] - h.z)); return { id, text:`Moonpetals ${save.petals.length} of ${q.need}`, at:l[0] && { x:l[0][0], z:l[0][1] } }; }
  return { id, text:q.title, at:q.kind === 'find' ? { x:q.at[0], z:q.at[1] } : q.kind === 'deliver' ? world.placeOf(q.to) : null };
}
setInterval(() => { const el = $('goal')?.querySelector('.way'); if (!el || mode !== 'world') return; const n = nextStep(), inside = world.whereAmI().inside, h = n?.at && !inside && world.heading(n.at); const words = n ? n.text + (h ? ` · ${h.far} steps` : '') : ''; el.hidden = !n; if (el.lastElementChild.textContent !== words) el.lastElementChild.textContent = words; const s = el.firstElementChild; s.style.display = h ? '' : 'none'; if (h) s.style.transform = `rotate(${180 - h.turn * 180 / Math.PI}deg)`; }, 120);

// ---------- world screen ----------
function drawHud() {
  $('party').innerHTML = save.team.map(n => { const max = maxHp(levelOf(n)), hp = hpOf(n); return `<div class="${hp ? '' : 'out'}">${pic(n)}${bar(hp, max)}</div>`; }).join('');
  const left = Object.keys(GUARDIANS).filter(z => !save.emblems.includes(z)), next = { forest:'west', beach:'east', volcano:'south', frost:'north' };
  $('goal').innerHTML = `${save.cup ? 'Grand Cup champion! Fill your collection.' : left.length ? `Find ${esc(GUARDIANS[left[0]].name)}, ${next[left[0]]} of town` : 'Win the Grand Cup at the stadium'}<div class="gems">${Object.keys(GUARDIANS).map(z => `<i class="${save.emblems.includes(z) ? 'on' : ''}" style="--c:${EMBLEM[z]}"></i>`).join('')}</div><div class="way" hidden><svg viewBox="0 0 24 24"><path d="M12 2l8 19-8-4-8 4z"/></svg><span></span></div>`;
  $('purse').textContent = save.coins; $('resume').hidden = !B() || !!B().over;
  $('mute').innerHTML = `<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="${save.muted ? 'M17 9l5 6M22 9l-5 6' : 'M17 8.5a5 5 0 0 1 0 7M19.5 6a8.5 8.5 0 0 1 0 12'}"/></svg>`;
  if (save.team.length) world.lead(save.team.find(n => hpOf(n)) || save.team[0]);
}
const hooks = {
  friends:() => save.friends, rival:() => save.rival, sound, paused:() => mode !== 'world' || !!talk || !!tab, beaten:z => save.emblems.includes(z), has:n => save.caught.includes(n),
  catchable:save.fresh ? HERO_TEAM : Object.keys(POKEMON).filter(n => !POKEMON[n].original && !POKEMON[n].hero && !POKEMON[n].made), levels:id => save.fresh && FRESH[id],
  madeVisit(id) { const m = save.made.find(x => 'made:' + x.name === id); if (!m) return null; const v = Object.values(VISITS).find(x => x.zone === m.zone); return { ...v, made:true, name:m.name, warn:`Something brand new has appeared!`, colour:m.look.c1, scroll:null }; },
  voice, say:toast, place:n => banner(n), quest:id => save.quests[id], found:ready_, solved:id => save.caves.includes(id), solve(id) { save.caves.push(id); persist(); }, opened:id => save.chests.includes(id),
  open(c) { save.chests.push(c.id); toast('You found ' + reward(c)); for (const [id, q] of Object.entries(QUESTS)) if (q.kind === 'chest' && q.chest === c.id) ready_(id); },
  picked:i => save.petals.includes(i), pick(i) { save.petals.push(i); persist(); toast(`Moonpetal ${save.petals.length} of ${QUESTS.petals.need}`); if (save.petals.length >= QUESTS.petals.need) ready_('petals'); },
  gear, page(p) { sound('tap'); tab = p; drawMenu(); }, bountyReady:() => save.jobs.some(jobReady), busyWith:() => mode !== 'world', visitWarn(v) { sound('alarm'); banner(v.warn); toast(v.made ? `${v.name} has been spotted near ${v.where}. Follow the arrow!` : `A rare visitor is coming to ${v.where}! Follow the arrow, quick!`); }, visitHere(v) { sound('big'); voice(v.name); see(v.name); toast(v.made ? `${v.name} has arrived. Go and say hello!` : `${v.name} has arrived! Get there before it leaves.`); },
  meet(v, friendly) { if (!v.made && !save.rares.includes(v.name)) save.rares.push(v.name); if (friendly && !save.caught.includes(v.name)) { voice(v.name); hooks.talk({ role:'joiner', visitor:v.name, say:`${v.name} sniffs your hand, then bounces around you. It wants to come along!` }, v.name); } else begin(Object.assign(wildBattle(v.name, ready(), Math.max(save.fresh ? 5 : 30, Math.min(80, Math.max(...save.team.map(levelOf)) - 2)), v.zone), { visitor:v.name })); persist(); },
  discover(id) { if (save.found.includes(id)) return; save.found.push(id); persist(); toast(`You discovered ${CAVES[id]?.name || ZONES[id].name}! It’s on your map now.`); },
  mark(who) { const id = questFor(who); return parcelFor(who) ? '?' : !id ? '' : !save.quests[id] ? '!' : save.quests[id] === 'ready' ? '?' : ''; },
  talk(who, name) { talk = { who, name }; sound('tap'); drawTalk(); }, zone(z) { if (mode === 'title') return; if (!save.found.includes(z)) { save.found.push(z); persist(); } banner(ZONES[z].name); playSong(z); },
  encounter(name, lv, zone) { if (B() && !B().over && !B().wild) save.paused = B(); begin(wildBattle(name, ready(), lv, zone)); }
};
// Never send out a team that can't stand up.
function ready() { if (!save.team.some(n => hpOf(n))) healAll(); return squadNow(); }

// ---------- battle ----------
function plates() {
  const s = B(), me = s.team[s.active], foe = s.foes[s.idx];
  const effect = p => p.status ? `<span class="effect" style="--c:${{ burn:'#e8590c', shock:'#c99a00', sleep:'#7a5cff', freeze:'#1c9ad6', crack:'#8a5a9e' }[p.status.kind]}">${EFFECTS[p.status.kind].name}</span>` : '';
  const plate = (p, extra) => `<h2>${esc(p.name)}<small>Lv ${p.lv}</small></h2><p><span class="type" style="--c:${COLOUR(p.name)}">${POKEMON[p.name].type}</span>${effect(p)}${extra}</p>${bar(p.hp, p.max)}`;
  $('foe').innerHTML = plate(foe, s.wild ? '<span>Wild</span>' : `<span class="dots" title="${esc(s.foe)}">${s.foes.map(f => `<i class="${f.hp ? '' : 'out'}"></i>`).join('')}</span>`);
  $('mine').innerHTML = plate(me, `<span>${me.hp} / ${me.max}</span>`) + `<div class="bar power ${s.power >= 100 ? 'full' : ''}" title="Signature power"><i style="width:${s.power}%"></i></div>`; drawTrick();
}
// What the guardian's trick is doing right now, and how to beat it.
function drawTrick(k = B().trick) {
  const el = $('trick'); el.hidden = !k; if (!k) return; const now = { shield:k.n ? `${k.n} layer${k.n > 1 ? 's' : ''} left` : 'Down! Attack!', tide:k.n ? 'High tide' : 'Low tide', heat:`${k.n} of 4`, mirror:k.last ? `Watching: ${k.last}` : 'Watching…' }[k.kind];
  el.className = k.kind; el.innerHTML = `<b>${TRICKS[k.kind].name}: ${esc(now)}</b><span>${TRICKS[k.kind].tip}</span>`;
}
function setBar(side, hp, max) { const i = $(side ? 'foe' : 'mine').querySelector('.bar i'); i.style.width = hp / max * 100 + '%'; i.className = hp / max > .5 ? '' : hp / max > .22 ? 'mid' : 'low'; if (!side) $('mine').querySelector('p span:last-child').textContent = `${hp} / ${max}`; }
function controls() {
  const s = B(), me = s.team[s.active], foe = s.foes[s.idx], box = $('controls');
  if (busy) { box.innerHTML = ''; }
  else if (s.over) box.innerHTML = `<div class="row"><button class="gold" data-leave>Continue</button>${undo ? '<button data-overrule>Overrule last turn</button>' : ''}</div>`;
  else if (!me.hp || panel === 'team') box.innerHTML = `<div class="four scroller">${s.team.map((p, i) => `<button class="pick" style="--c:${COLOUR(p.name)}" data-switch="${esc(p.name)}" ${!p.hp || i === s.active ? 'disabled' : ''}>${pic(p.name)}<span>${esc(p.name)}<small>Lv ${p.lv} · ${p.hp}/${p.max}</small></span></button>`).join('')}</div>${me.hp ? '<button data-panel="main">Back</button>' : ''}`;
  else if (panel === 'moves') box.innerHTML = `<div class="four scroller">${[...POKEMON[me.name].moves].sort((a, b) => !!b.special - !!a.special).map(m => { const hit = damage(me, foe, m.dmg, m.special), leaves = effectOf(me.name, m); return `<button class="${m.special ? 'sig' : ''}" style="--c:${COLOUR(me.name)}" data-move="${esc(m.name)}" ${m.special && s.power < 100 ? 'disabled' : ''}>${esc(m.name)}<small>${m.special && s.power < 100 ? 'Needs full power' : `${hit.amount} damage${hit.effect > 1 ? ' · strong!' : hit.effect < 1 ? ' · weak' : ''}${m.dodges ? ' · may dodge' : leaves && !foe.status ? ` · may ${{ burn:'burn', shock:'shock', sleep:'put to sleep', freeze:'freeze', crack:'crack guard' }[leaves]}` : ''}`}</small></button>`; }).join('')}</div><div class="row"><button data-panel="main">Back</button>${chain ? `<button class="gold" data-go ${chain.length ? '' : 'disabled'}>Go! ${chain.length ? chain.map(esc).join(' + ') : 'Pick up to 3'}</button>` : `<button data-chain ${s.power >= 34 ? '' : 'disabled'}>Chain moves</button>`}${chain ? '' : s.team.some((p, i) => p.hp && i !== s.active) ? `<button class="duo" data-panel="duo" ${s.power >= 100 && !s.teamed ? '' : 'disabled'}>${s.teamed ? 'Team-up used' : s.power >= 100 ? 'Team up!' : 'Team up (full power)'}</button>` : ''}</div>${chain ? '<small class="tipline">Each extra hit uses a third of the power bar.</small>' : ''}`;
  else if (panel === 'bag') { const down = s.team.filter(p => !p.hp), hurt = me.hp < me.max || me.status, it = (n, label, on, attr) => `<button ${attr} ${save[n] && on ? '' : 'disabled'}>${label} (${save[n]})<small>${SHOP[n].text}</small></button>`;
    box.innerHTML = `<div class="four scroller">${it('potions', 'Potion', hurt, 'data-do="potion"')}${it('megas', 'Mega potion', hurt, 'data-mega')}${s.wild ? it('orbs', 'Capture orb', true, 'data-do="capture"') + it('stars', 'Star orb', true, 'data-star') : ''}${down.length ? down.map(p => it('berries', `Sunberry for ${esc(p.name)}`, true, `data-berry="${esc(p.name)}"`)).join('') : ''}</div><button data-panel="main">Back</button>`; }
  else if (panel === 'duo') box.innerHTML = `<div class="four scroller">${s.team.filter((p, i) => p.hp && i !== s.active).map(p => { const d = teamUp(me, p, foe); return `<button class="pick duo" style="--c:${COLOUR(p.name)}" data-duo="${esc(p.name)}">${pic(p.name)}<span>${d.move}<small>with ${esc(p.name)} · ${d.amount}${d.effect > 1 ? ' · strong!' : ''}</small></span></button>`; }).join('')}</div><button data-panel="moves">Back</button>`;
  else if (panel === 'say') box.innerHTML = `<form class="row" id="cmd"><input id="text" autocomplete="off" placeholder="try: dodge then ${esc(POKEMON[me.name].moves[1].name.toLowerCase())} then ${esc(POKEMON[me.name].moves[2].name.toLowerCase())}" aria-label="Say something"><button class="gold slim">Go</button></form><div class="row"><button data-overrule ${undo ? '' : 'disabled'}>Overrule last turn</button><button data-hard>Challenge: ${s.hard ? 'on' : 'off'}</button><button data-panel="main">Back</button></div>`;
  else box.innerHTML = `<div class="four"><button style="--c:#f0435f" data-panel="moves">Attack<small>${s.power >= 100 ? 'Signature move ready!' : 'Choose a move'}</small></button><button style="--c:#22b8cf" data-do="dodge">Dodge<small>Avoid it and build power</small></button><button style="--c:#4c6ef5" data-do="brace">Brace<small>Take half, build power</small></button><button style="--c:#7a5cff" data-panel="team">Swap<small>Send someone else</small></button></div>
    <div class="row">${s.wild ? `<button class="gold" data-do="capture" ${save.orbs ? '' : 'disabled'}>Throw orb (${save.orbs}) · ${Math.round(catchChance(s) * 100)}%</button>` : ''}<button data-panel="bag">Bag</button><button data-panel="say">Say</button><button data-run>${s.wild ? 'Run' : 'Pause'}</button></div>`;
}
function speak(text, cls = '') { line = text; $('line').innerHTML = `<div class="${cls}">${esc(text)}</div>${note ? `<div class="note">${esc(note)}</div>` : ''}`; $('line').scrollTop = 0; }
const prompt_ = () => { const s = B(), me = s.team[s.active]; if (s.over) return; if (!me.hp) return speak('Who will you send out?'); speak(s.incoming ? `${s.said ? s.said + '\n' : ''}${s.incoming[2] ? `⚠️ ${s.foes[s.idx].name} is about to unleash ${s.incoming[0]}! Dodge or brace!` : `${s.foes[s.idx].name} is getting ready to use ${s.incoming[0]}!`}` : `${s.said ? s.said + '\n' : ''}${stuck(s.foes[s.idx]) ? `${s.foes[s.idx].name} can’t fight back. Now’s your chance!` : `What will ${me.name} do?`}`, s.incoming ? 'warn' : ''); };

async function begin(s, resumed) {
  save.battle = s; fight++; const id = fight; busy = true; panel = 'main'; note = ''; undo = null; talk = null; tab = null; mode = 'battle'; s.hard = s.hard || save.hard; s.foes.forEach(f => see(f.name)); if (!s.gear) s.power = Math.min(100, s.power + 11 * gear('spark')); if (!s.gear) s.power = Math.min(100, s.power + (s.team[s.active].charm?.spark || 0)); s.gear = { ...save.gear }; persist(); drawTalk(); drawMenu();
  sound('battle'); playSong(s.prize || s.foe === 'Gary' ? 'boss' : 'battle'); $('wipe').classList.add('on'); await wait(480);
  document.body.classList.add('fighting'); $('battle').hidden = false; plates(); controls(); speak(s.log.at(-1)); $('banner').classList.remove('on'); $('wipe').classList.remove('on');
  await arena.open(s.place || 'meadow', [s.team[s.active].name, s.foes[s.idx].name], !s.wild && (world.styleOf(s.foe) || true), resumed, s.prize); arena.trick(s.trick); arena.status(0, s.team[s.active].status?.kind); arena.status(1, s.foes[s.idx].status?.kind); await wait(resumed ? 300 : 700); if (id !== fight) return;
  if (s.trick && !resumed) { speak(`${s.foe} is using the ${TRICKS[s.trick.kind].name}!\n${TRICKS[s.trick.kind].tip}`); await wait(2600); if (id !== fight) return; }
  busy = false; prompt_(); controls();
}
async function leaveBattle() {
  const s = B(), done = s.over; sync(); if (done) { save.battle = save.paused || null; save.paused = null; } fight++; busy = true;
  if (done) for (const n of [...save.team]) { const g = POKEMON[n].grows; if (g && levelOf(n) >= g[1] && !save.team.includes(g[0])) await evolve(n, g[0]); }
  const lost = done === 'loss'; if (lost) healAll(); persist();
  $('wipe').classList.add('on'); await wait(480); $('battle').hidden = true; document.body.classList.remove('fighting'); mode = 'world'; busy = false; if (lost) world.goTo(-4, -8); world.enterWorld(); const here = world.whereAmI(); playSong(world.zoneAt(here.x, here.z)); drawHud(); $('wipe').classList.remove('on');
  if (lost) hooks.talk({ role:'none', say:'Good try, Champion! I’ve healed everyone. Off you go again!' }, 'Nurse Pippa');
  else if (s.reward) { banner(s.reward.split('\n')[0]); if (s.reward.includes('\n')) toast(s.reward.split('\n').slice(1).join('\n')); }
  if (!lost) { const down = save.team.filter(n => !hpOf(n)), weak = save.team.filter(n => hpOf(n) && hpOf(n) < maxHp(levelOf(n)) * .4); if (down.length || weak.length) setTimeout(() => toast(`${(down[0] || weak[0])} ${down.length ? 'has fainted' : 'is hurt'}. Open your Bag to help, or visit Nurse Pippa for free.`), 1800); }
}
function sync() { const s = B(); if (!s) return; for (const p of s.team) { save.level[p.name] = p.lv; save.xp[p.name] = p.xp; save.hp[p.name] = p.hp; } }
async function evolve(from, to) {
  $('controls').innerHTML = ''; $('foe').hidden = $('mine').hidden = true; note = ''; speak(`What? ${from} is changing!`); await arena.evolve(from, to); speak(`${from} grew into ${to}!`); see(to);
  save.team[save.team.indexOf(from)] = to; const i = save.caught.indexOf(from); if (i >= 0) save.caught.splice(i, 1, to); else save.caught.push(to);
  save.level[to] = levelOf(from); save.xp[to] = save.xp[from] || 0; for (const k of ['level','xp','hp']) delete save[k][from]; persist(); await wait(1700); $('foe').hidden = $('mine').hidden = false;
}

// A ring closes in on the target. Tap (or press Space) as they meet for a stronger hit. Missing costs nothing.
function tapTime(word) {
  if (save.taps === false) return Promise.resolve('');
  return new Promise(done => {
    const box = $('timing'), ring = box.children[1], length = B().hard ? 720 : 1050; let start = 0, over = false; box.className = ''; box.hidden = false; box.children[2].textContent = word; const scale = now => 2.9 - (now - start) / length * 2.45;
    const end = how => { if (over) return; over = true; removeEventListener('keydown', key, true); box.onpointerdown = null; box.className = how; box.children[2].textContent = { perfect:'Perfect!', good:'Good!' }[how] || ''; if (how) sound(how); setTimeout(() => { box.hidden = true; done(how); }, how ? 260 : 60); };
    const press = () => { const off = Math.abs(scale(performance.now()) - 1); end(off < .2 ? 'perfect' : off < .5 ? 'good' : ''); }, key = e => { if ([' ','Enter','e'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); press(); } };
    box.onpointerdown = e => { e.preventDefault(); press(); }; addEventListener('keydown', key, true);
    requestAnimationFrame(function step() { const now = performance.now(); start ||= now; if (over) return; const k = scale(now); if (k < .45) return end(''); ring.style.transform = `scale(${k})`; requestAnimationFrame(step); });
  });
}

async function perform(events, id) {
  const s = B(); let dodged = false;
  for (const e of events) {
    if (id !== fight) return; speak(e.text);
    if (e.k === 'attack') { if (e.special) banner(e.move); if (e.missed) { dodged = true; arena.strike(e); await wait(330); continue; } await arena.strike(e); }
    else if (e.k === 'duo') { banner(e.move); await arena.duo(e); }
    else if (e.k === 'chain') { arena.chain(e.n); await wait(220); }
    else if (e.k === 'trick') { drawTrick(e.trick); await arena.trickTurn(e.trick); await wait(600); }
    else if (e.k === 'status') { arena.status(e.side, e.kind, true); await wait(650); }
    else if (e.k === 'tick') { setBar(e.side, e.hp, e.max); await arena.tick(e); await wait(350); }
    else if (e.k === 'dodge') { if (dodged) await wait(60); await arena.dodge(e.side); await wait(250); }
    else if (e.k === 'hit') { if (e.braced) arena.guard(e.side); if (e.trick) { arena.trick(e.trick); drawTrick(e.trick); } setBar(e.side, e.hp, e.max); await arena.hit(e); await wait(e.effect !== 1 || e.special ? 750 : 450); }
    else if (e.k === 'faint') { await arena.faint(e.side); await wait(350); }
    else if (e.k === 'send') { see(e.name); if (e.side === 0) await arena.recall(0); plates(); if (e.side) arena.trick(s.trick); await arena.send(e.side, e.name, (e.side ? s.foes : s.team).find(p => p.name === e.name && p.hp)?.status?.kind); await wait(500); }
    else if (e.k === 'mend') { setBar(0, e.hp, e.max); await wait(500); }
    else if (e.k === 'heal') { setBar(0, e.hp, e.max); arena.status(0, null); await arena.heal(0); }
    else if (e.k === 'orb') await arena.capture(e.ok);
    else if (e.k === 'level') { if (e.active) await arena.level(0); await wait(650); }
    else await wait(Math.min(1700, 500 + e.text.length * 14));
  }
}
// The AI rival chooses its next move and speaks while the turn is being acted out.
async function askRival(said, result) {
  const s = B(); if (s.wild) return null;
  const foe = s.foes[s.idx], me = s.team[s.active], moves = !s.incoming ? [] : s.incoming[2] ? [s.incoming] : foeMoves(foe.name), alive = l => l.filter(p => p.hp).map(p => p.name);
  try {
    const res = await fetch('api/gary', { method:'POST', signal:AbortSignal.timeout(13000), headers:{ 'Content-Type':'application/json' }, body:JSON.stringify({ player:save.player, opponent:s.foe, foe:foe.name, foeHp:foe.hp, me:me.name, meHp:me.hp, said, result, over:s.over, foeTeam:alive(s.foes), myTeam:alive(s.team), moves:moves.map(x => x[0]), log:s.log.slice(-8) }) });
    return await res.json();
  } catch { return { ai:false, reason:'no response' }; }
}
function hearRival(out) {
  const s = B(); s.said = ''; note = '';
  if (!out) return; if (!out.ai) { note = out.reason === 'no key set' ? '' : `AI rival is resting (${out.reason}).`; return; }
  s.said = `${s.foe}: ${out.line}`; s.log.push(s.said);
  if (s.incoming && !s.incoming[2] && out.move) { const m = foeMoves(s.foes[s.idx].name).find(x => x[0] === out.move); if (m) { s.incoming = m; s.lastFoe = m[0]; } }
}
async function play(action, said = '') {
  if (busy || mode !== 'battle') return; const s = B(), id = fight, before = JSON.stringify(save);
  // Anything that isn't a move is the player speaking: the rival answers and the battle carries on.
  if (!action && said && !s.over) { undo = before; const words = `${save.player || 'You'}: “${said}”`; s.log.push(words); busy = true; controls(); speak(words); const out = await askRival(said, 'The player spoke or made a ruling. Accept it and carry on.'); if (id !== fight) return; hearRival(out); busy = false; panel = 'main'; persist(); prompt_(); return controls(); }
  const drink = action?.type === 'potion' ? action : action?.type === 'combo' && action.setup?.type === 'potion' ? action.setup : null, item = action?.type === 'capture' ? (action.star ? 'stars' : 'orbs') : action?.type === 'revive' ? 'berries' : drink ? (drink.mega ? 'megas' : 'potions') : null;
  if (item && !save[item]) { note = ''; return speak(`You’ve run out of ${SHOP[item].name.toLowerCase()}s. Mrs Pennywhistle sells them in town.`); }
  const wantsTap = action && (action.type === 'team' || action.type === 'combo' || (action.type === 'attack' && !stuck(s.team[s.active]) && !(s.power < 100 && POKEMON[s.team[s.active].name].moves.find(m => m.name === action.move)?.special)) || (action.type === 'dodge' && s.incoming));
  if (wantsTap && !s.over) { busy = true; controls(); const timing = await tapTime(action.type === 'dodge' ? 'Dodge!' : 'Tap!'); busy = false; if (id !== fight) return; if (timing) action = { ...action, timing }; }
  const events = act(s, action); if (!events) { note = ''; return speak((action?.type === 'attack' || action?.type === 'combo') && s.power < 100 && [action.move, ...(action.moves || [])].some(n => POKEMON[s.team[s.active].name].moves.find(m => m.name === n)?.special) ? 'That signature move needs full power. Dodge, brace or attack to build it up!' : 'That can’t be done right now. Try something else.'); }
  undo = before; note = ''; s.said = ''; if (item) save[item]--; chain = null; if (s.over) finish(s); sync(); persist();
  busy = true; panel = 'main'; controls(); const answer = askRival(said || action.move || action.moves?.join(' then ') || action.type, events.map(e => e.text).join('\n')); await perform(events, id); if (id !== fight) return; plates();
  if (s.over) { sound(s.over === 'loss' ? 'faint' : 'win'); if (s.over !== 'loss') arena.cheer(); banner({ win:'You won!', loss:'So close!', caught:'Caught!' }[s.over]); }
  const out = await Promise.race([answer, wait(5000).then(() => null)]); if (id !== fight) return; hearRival(out); if (s.over) speak([s.said || line, s.reward].filter(Boolean).join('\n')); busy = false; persist(); if (!s.over) prompt_(); controls();
}
const arrive = () => { if (Object.keys(QUESTS).every(q => save.quests[q] === 'done')) setTimeout(() => banner('Every quest finished!'), 1500); };
// A visitor's move is learned whether you catch it or beat it.
function learn(name) { const v = Object.values(VISITS).find(x => x.name === name); if (!v?.scroll || save.scrolls.includes(v.scroll)) return ''; save.scrolls.push(v.scroll); return `New move: ${v.scroll}! Teach it on the Moves page.`; }
function join(name, lv) { save.caught.push(name); checkCatch(name); see(name); save.level[name] = Math.max(save.level[name] || 0, lv); save.hp[name] = maxHp(levelOf(name)); if (!save.team.includes(name) && save.team.length < 6) save.team.push(name); }
function finish(s) {
  if (s.over === 'caught') { const f = s.foes[0]; save.caught.push(f.name); checkCatch(f.name); if (!save.team.includes(f.name)) { save.level[f.name] = Math.max(save.level[f.name] || 0, f.lv); if (save.team.length < 6) save.team.push(f.name); } see(f.name); s.reward = `${f.name} joined your collection`; if (!s.team.some(p => p.name === f.name)) save.hp[f.name] = maxHp(levelOf(f.name)); }
  if (!s.wild) save.records.unshift({ foe:s.foe, result:s.over === 'win' ? 'Victory' : 'Defeat' });
  if (s.over === 'win') { const gain = s.wild ? 1 : 5; const coins = earn(s.wild ? 10 + s.foes[0].lv : s.prize ? 400 : 90); save.orbs += gain; if (!s.wild) save.potions += 2; s.reward = s.wild ? `You found an orb and ${coins} coins.` : `You won ${coins} coins, 5 orbs and 2 potions.`; }
  if (s.wild && (s.over === 'win' || s.over === 'caught')) s.reward = [s.reward, ...spoils(s.foes[0].name)].filter(Boolean).join('\n');
  { const prize = s.over !== 'win' && s.over !== 'caught' ? -1 : s.prize === 'cup' ? 3 : s.prize ? (save.emblems.includes(s.prize) ? 1 : 2) : s.visitor ? 1 : -1; s.loot = prize >= 0 && (s.prize || Math.random() < .6) ? giveCharm(charmFrom(prize)) : ''; }
  if (s.visitor && s.over !== 'loss') { const got = learn(s.visitor); if (got) s.reward = [s.reward, got].filter(Boolean).join('\n'); }
  if (s.over === 'win' && s.prize) { if (s.prize === 'cup') { save.cup = true; s.reward = 'You are the Grand Cup champion!'; } else if (!save.emblems.includes(s.prize)) { save.emblems.push(s.prize); s.reward = `You earned the ${GUARDIANS[s.prize].emblem}! A legend stirs nearby…`; } }
  if (s.loot) s.reward = [s.reward, `You found ${s.loot}!`].filter(Boolean).join('\n');
}
async function overrule() {
  if (!undo || busy) return; save = JSON.parse(undo); undo = null; fight++; const s = B(); s.log.push('Overruled! The last turn is taken back.'); persist(); busy = true; plates(); controls(); await arena.open(s.place || 'meadow', [s.team[s.active].name, s.foes[s.idx].name], !s.wild && (world.styleOf(s.foe) || true), true, s.prize); arena.trick(s.trick); arena.status(0, s.team[s.active].status?.kind); arena.status(1, s.foes[s.idx].status?.kind); busy = false; panel = 'main'; note = 'Overruled! The last turn is taken back.'; prompt_(); controls();
}
// Starting a trainer battle never silently throws away one that is paused.
function challenge(make) { if (B() && !B().over && !B().wild && !confirm(`You have a paused battle against ${B().foe}. Start a new one instead?`)) return; begin(make(ready())); }

// ---------- a fresh start, and creatures you invent ----------
function firstCreature() { talk = { who:{ role:'first', say:`Welcome${save.player ? ', ' + save.player : ''}! Every champion starts with one friend. Who will walk beside you? Or invent somebody completely new!` }, name:'Professor Quill' }; drawTalk(); }
function startWith(n, lv) { save.team = [n]; if (!save.caught.includes(n)) save.caught.push(n); save.level[n] = lv; see(n); persist(); voice(n); sound('caught'); talk = { who:{ role:'none' }, name:'Professor Quill', reply:`${n} is delighted to meet you! Try the tall grass to find more friends, visit Nurse Pippa when anyone is hurt, and look at the bounty board by the fountain. Good luck!` }; drawTalk(); drawHud(); }
async function askMoves(creature, slotName, idea) {
  const looks = Object.entries(PARTS).map(([k, p]) => `${p.label}: ${p.options[creature.look[k]]}`).join(', '), known = creature.moves.map(m => m?.name).filter(Boolean);
  try { const r = await (await fetch('api/moves', { method:'POST', signal:AbortSignal.timeout(17000), headers:{ 'Content-Type':'application/json' }, body:JSON.stringify({ name:creature.name, type:creature.type, looks, slot:slotName, idea, known }) })).json(); if (r.ai) return { moves:r.moves, ai:true }; return { moves:homemadeMoves(creature.type, slotName, known), reason:r.reason }; } catch { return { moves:homemadeMoves(creature.type, slotName, known), reason:'no answer' }; }
}
function makeCreature(first) {
  if (save.made.length >= 12) return toast('You’ve made 12 creatures! Say goodbye to one before making another.');
  mode = 'maker'; document.body.classList.add('making'); openMaker({ first, askMoves, sound, taken:n => !!Object.keys(POKEMON).find(k => k.toLowerCase() === n.toLowerCase()),
    done(m) { closeMaker(); document.body.classList.remove('making'); mode = 'world'; world.enterWorld(); if (!m) { if (first) firstCreature(); return; } const c = checkMade(m); save.made.push(c); addMade(c); forget(c.name); persist(); if (first) return startWith(c.name, 6); drawHud(); world.callVisit('made:' + c.name, 2); } });
}

// ---------- people ----------
function drawTalk() {
  const box = $('talk'); box.hidden = !talk; if (!talk) return; const { who, name, reply } = talk, g = GUARDIANS[who.id], link = (p, l) => `<button class="gold" data-menu="${p}">${l}</button>`, won = save.emblems.includes(who.id);
  const say = { friend:'Have you caught anything for me?', rival:'Champion! Fancy a battle?', trainer:'Our eyes met. That means we battle!', nurse:'Shall I restore your team to full health?', guardian:won ? 'You earned that emblem. Up for a rematch?' : g?.say }[who.role] || who.say;
  const acts = { first:`${Object.entries(FIRST).map(([n, t]) => `<button class="pick starter" data-choose="${n}">${pic(n)}<span>${n}<small>${t}</small></span></button>`).join('')}<button class="gold" data-invent>Invent my own!</button>`, friend:`<label class="muted">Friend’s name <input id="friend" data-i="${who.id?.slice(-1) - 1}" maxlength="16" value="${esc(name)}"></label>${save.caught.length ? [...new Set(save.caught)].map(c => `<button data-gift="${esc(c)}">Give ${esc(c)}</button>`).join('') : '<p class="muted">Catch a creature in the tall grass first.</p>'}`, rival:'<button class="gold" data-new="rival">Battle</button>', trainer:'<button class="gold" data-trainer>Battle</button>', joiner:`<button class="gold" data-join="${esc(who.visitor || '')}">Welcome to the team!</button>`, heroes:'<button class="gold" data-heroes>Meet my new team</button><button data-keep>Keep my old team</button>', guardian:`<button class="gold" data-guardian="${who.id}">Battle for the ${g?.emblem}</button>`, shop:link('shop', 'Look around the shop'), nurse:'<button class="gold" data-heal>Heal my team for free</button>', records:link('records', 'See battle records'), team:link('team', 'See my team'), collection:link('collection', 'See my collection'), story:link('story', 'Open the story'), league:link('battles', 'Choose a battle') }[who.role] || '';
  const id = questFor(who.id), q = QUESTS[id], st = save.quests[id], box_ = parcelFor(who.id), job = reply ? '' : box_ ? `<button class="gold" data-hand="${box_}">Hand over the parcel</button>` : !q ? '' : !st ? `<button class="gold" data-accept="${id}">I’ll help!</button>` : st === 'ready' ? `<button class="gold" data-reward="${id}">I did it!</button>` : '';
  const words = reply || (box_ ? 'Is that for me?' : q && !st ? q.ask : q && st === 'on' ? `${q.hint}.` : say);
  box.innerHTML = `<div class="speech"><h3>${esc(name)}</h3><p>${esc(words)}</p><div class="row">${job}${reply ? '' : job ? acts.replaceAll('class="gold"', '') : acts}${who.role === 'first' ? '' : '<button data-bye>Goodbye</button>'}</div></div>`;
}

// ---------- menu ----------
const card = (h, body) => `<div class="card"><h3>${h}</h3>${body}</div>`;
const critter = (n, extra = '') => { const lv = levelOf(n), p = POKEMON[n], xp = save.xp[n] || 0; return `<div class="creature" style="--c:${COLOUR(n)}"><div class="pic">${pic(n)}</div><h3>${esc(n)}<span class="type">${p.type}</span></h3><small>Lv ${lv} · ${hpOf(n)}/${maxHp(lv)} HP</small>${bar(hpOf(n), maxHp(lv))}<small>${xpNeeded(lv) - xp} XP to level ${lv + 1}${p.grows ? ` · grows at ${p.grows[1]}` : ''}</small>${save.worn[n] ? `<small style="color:${tier(save.worn[n])[1]}">Wearing ${esc(save.worn[n])}</small>` : ''}${extra}</div>`; };
// Everything there is to do, with progress.
function goals() {
  const all = Object.keys(CREATURES), own = n => save.caught.includes(n), wins = new Set(save.records.filter(r => r.result === 'Victory').map(r => r.foe)), lands = Object.keys(ZONES), legends = lands.map(z => ZONES[z].legend).filter(Boolean), rare = Object.values(VISITS);
  return [
    ['Explore all the lands', lands.filter(z => save.found.includes(z)).length, lands.length, 'Follow the paths out of town in each direction.', 'map'], ['Win the guardians’ emblems', save.emblems.length, 4, 'One guardian lives in each wild land. Work out their trick!', 'guide'],
    ['Win the Grand Cup', save.cup ? 1 : 0, 1, 'Earn all four emblems, then go to the stadium.', 'battles'], ['Finish the quests', Object.values(save.quests).filter(q => q === 'done').length, Object.keys(QUESTS).length, 'Talk to people with a gold !', 'quests'],
    ['Reach the top rank', Math.min(save.jobsDone, 40), 40, 'Finish bounties from the board by the fountain. You’ll become a Legend!', 'bounties'], ['Collect every charm', save.charms.length, Object.keys(CHARMS).length, 'Prizes from bounties, guardians and rare visitors.', 'charms'],
    ['Meet the rare visitors', rare.filter(v => save.rares.includes(v.name)).length, rare.length, 'When the alarm sounds, follow the arrow before they leave.', 'collection'], ['Learn their moves', save.scrolls.length, rare.length, 'Catch or beat a visitor, or make friends with it. Then teach its move to anyone.', 'moves'],
    ['Catch every creature', all.filter(own).length, all.length, 'Look in tall grass and caves, by day and by night. Some have to be grown.', 'collection'], ['Befriend the legends', legends.filter(own).length, legends.length, 'Beat a land’s guardian and look for golden sparkles.', 'collection'],
    ['Open the treasure chests', save.chests.length, CHESTS.length, 'Behind buildings, on islands, in caves and in the lava lake.', 'map'], ['Solve the caves', save.caves.length, Object.keys(CAVES).length, 'Touch the crystals in order. Count the little lights.', 'map'],
    ['Beat the champions again', BEATEN.filter(n => wins.has(n)).length, BEATEN.length, 'Rematches are on the Battles page.', 'battles'], ['Buy every upgrade', Object.keys(GEAR).reduce((n, k) => n + gear(k), 0), Object.values(GEAR).reduce((n, g) => n + g.max, 0), 'Save up coins for Pennywhistle’s Shop.', 'bag'],
    ['Reach level 100', Math.max(1, ...mine().map(levelOf)), TOP_LEVEL, 'Tougher battles give more XP. Level cakes help.', 'team']
  ];
}
const PAGES = {
  todo:['To do', () => { const list = goals(), done = list.filter(g => g[1] >= g[2]).length, all = Math.round(list.reduce((n, g) => n + Math.min(1, g[1] / g[2]), 0) / list.length * 100), v = world.visiting();
    return `<h2>Things to do</h2>${v ? `<div class="card alertcard"><h3>${esc(v.warn)}</h3><p>${v.name} is visiting ${esc(v.where)}. Close this and follow the arrow!</p></div>` : ''}<p>${done} of ${list.length} finished · ${all}% of the adventure</p><div class="bar big"><i style="width:${all}%"></i></div><div class="todo">${list.sort((a, b) => (a[1] >= a[2]) - (b[1] >= b[2])).map(([t, n, of, how, page]) => `<button data-menu="${page}" class="${n >= of ? 'done' : ''}"><span><b>${n >= of ? '✓ ' : ''}${t}</b><small>${how}</small></span><span class="count">${n} / ${of}</span><div class="bar"><i style="width:${Math.min(100, n / of * 100)}%"></i></div></button>`).join('')}</div>`; }],
  team:['Team', () => `<h2>My team</h2><p class="muted">The first one walks with you and starts each battle.</p><div class="grid">${save.team.map((n, i) => critter(n, `<div class="row">${i ? `<button data-first="${esc(n)}">Put first</button>` : ''}<button data-team="${esc(n)}" ${save.team.length < 2 ? 'disabled' : ''}>Rest</button></div>`)).join('')}</div>`],
  collection:['Collection', () => { const own = mine(), all = Object.keys(CREATURES), have = all.filter(n => save.caught.includes(n)).length; return `<h2>Collection</h2><p class="muted">Wild creatures found: ${have} of ${all.length}. ${save.gifts.length ? 'Given away: ' + save.gifts.map(esc).join(', ') + '.' : ''}</p><div class="grid">${own.map(n => critter(n, `${POKEMON[n].text ? `<small>${esc(POKEMON[n].text)}</small>` : ''}<button data-team="${esc(n)}" ${!save.team.includes(n) && save.team.length > 5 ? 'disabled' : ''}>${save.team.includes(n) ? 'Rest' : 'Add to team'}</button>`)).join('')}${all.filter(n => !own.includes(n)).map(n => `<div class="creature unknown" style="--c:#aab3cf"><div class="pic">${pic(n)}</div><h3>${save.seen.includes(n) ? n : '???'}</h3><small>${Object.values(ZONES).filter(z => z.wild.includes(n) || z.legend === n).map(z => z.name).join(', ') || (POKEMON[n].rare ? 'A rare visitor. Watch for the warning!' : 'Grow one to find it')}</small></div>`).join('')}</div>`; }],
  bounties:['Bounties', () => { fillBoard(); const r = rankOf(save.jobsDone), next = RANKS[r + 1], jobCard = (j, i) => { const ok = jobReady(j), where = j.kind === 'bring' ? zonesOf(j.target).map(z => z.name).join(' or ') : ''; return `<div class="card job ${ok ? 'ready' : ''}"><div class="jobtop">${j.kind === 'bring' ? `<img src="${portrait(j.target)}" alt="">` : ''}<h3>${j.kind === 'bring' ? `Bring a ${esc(j.target)}` : j.kind === 'loot' ? `${j.need} × ${esc(j.target)}` : `Beat ${j.need} ${esc(j.target)} creatures`}</h3></div><p>“${esc(j.ask)}”</p><small>${esc(j.from)}${where ? ` · Lives in ${where}` : ''}</small><div class="bar"><i style="width:${jobCount(j) / j.need * 100}%"></i></div><p>${jobCount(j)} of ${j.need}</p><p><b>Prize:</b> ${coin(j.coins)}${j.charm ? ` and <b style="color:${tier(j.charm)[1]}">${esc(j.charm)}</b><br><small>${tier(j.charm)[0]} charm: ${perks(j.charm)}</small>` : ' and 3 star orbs'}</p><div class="row"><button class="gold" data-claim="${i}" ${ok ? '' : 'disabled'}>${j.kind === 'bring' && ok ? `Hand it over (Lv ${levelOf(j.target)})` : 'Claim prize'}</button><button class="slim" data-swapjob="${i}" ${save.coins < 20 ? 'disabled' : ''}>Swap · 20</button></div></div>`; };
    return `<h2>Bounty board</h2><p>Your rank: <b>${RANKS[r][1]}</b> · ${save.jobsDone} finished${next ? ` · ${next[0] - save.jobsDone} more to become ${next[1]}` : ''}</p><p class="muted">Three jobs at a time, and there are always more. A higher rank brings better prizes.</p><div class="grid jobs">${save.jobs.map(jobCard).join('')}</div>`; }],
  maker:['My creatures', () => `<h2>Creatures I invented</h2><p class="muted">Build one from parts, give it a name and attacks, then go and meet it in the wild.</p><button class="gold" data-maker>Make a new creature</button><div class="grid">${save.made.map(m => `<div class="creature" style="--c:${COLOUR(m.name)}"><div class="pic">${pic(m.name)}</div><h3>${esc(m.name)}<span class="type">${m.type}</span></h3><small>${POKEMON[m.name].moves.map(v => esc(v.name)).join(', ')}</small><p class="muted">${save.caught.includes(m.name) ? 'It’s your friend!' : `Waiting for you in ${ZONES[m.zone].name}`}</p><div class="row">${save.caught.includes(m.name) ? '' : `<button data-callmade="${esc(m.name)}">Go and find it</button>`}<button data-unmake="${esc(m.name)}">Delete</button></div></div>`).join('')}</div>`],
  charms:['Charms', () => { const all = Object.keys(CHARMS), mine_ = all.filter(c => save.charms.includes(c)); return `<h2>Charms and loot</h2><p class="muted">Each creature can wear one charm. Win them from bounties, guardians and rare visitors.</p><div class="grid">${mine_.map(c => `<div class="card charm" style="--r:${tier(c)[1]}"><small>${tier(c)[0]}</small><h3>${c}</h3><p>${perks(c)}</p><select data-wear="${esc(c)}" aria-label="Who wears ${esc(c)}"><option value="">Nobody</option>${mine().map(n => `<option ${save.worn[n] === c ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div>`).join('') || '<p class="muted">None yet. Try the bounty board by the fountain!</p>'}</div><h3>Found ${mine_.length} of ${all.length} charms</h3><h3>Materials</h3><div class="grid">${Object.entries(LOOT).map(([t, n]) => card(`${n} × ${save.loot[n] || 0}`, `<p class="muted">Dropped by ${t} creatures</p>`)).join('')}</div>`; }],
  quests:['Quests', () => { const line_ = ([id, q]) => { const st = save.quests[id]; return `<div class="card ${st === 'done' ? 'done' : ''}"><h3>${st ? esc(q.title) : 'Someone needs help'}</h3><p class="muted">${st === 'done' ? 'Finished' : st === 'ready' ? `Go back and tell ${esc(whoIs(q.from))}` : st ? esc(q.hint) : `Talk to ${esc(whoIs(q.from))}`}</p>${st === 'on' ? `<button data-track="${id}">${nextStep()?.id === id ? 'Arrow is on this' : 'Point the arrow here'}</button>` : ''}</div>`; }, rank = ([id]) => ({ ready:0, on:1, done:3 })[save.quests[id]] ?? 2;
    return `<h2>Quests</h2><p class="muted">Finished ${Object.values(save.quests).filter(x => x === 'done').length} of ${Object.keys(QUESTS).length} · Treasure chests ${save.chests.length} of ${CHESTS.length} · Caves opened ${save.caves.length} of ${Object.keys(CAVES).length}</p><div class="grid">${Object.entries(QUESTS).sort((a, b) => rank(a) - rank(b)).map(line_).join('')}</div>`; }],
  bag:['Bag', () => { const row = n => card(`${SHOP[n].name} × ${save[n]}`, `<p class="muted">${SHOP[n].text}</p>`), sick = save.team.filter(n => hpOf(n) < maxHp(levelOf(n)));
    return `<h2>Bag</h2><p>${coin(save.coins)}</p><h3>Heal your team</h3>${sick.length ? `<div class="grid">${sick.map(n => critter(n, `<div class="row">${hpOf(n) ? `<button data-use="potions:${esc(n)}" ${save.potions ? '' : 'disabled'}>Potion</button><button data-use="megas:${esc(n)}" ${save.megas ? '' : 'disabled'}>Mega</button>` : `<button data-use="berries:${esc(n)}" ${save.berries ? '' : 'disabled'}>Sunberry</button>`}</div>`)).join('')}</div>` : '<p class="muted">Everyone is on full health.</p>'}<p class="muted">Nurse Pippa, by Champion Hall, heals everyone for free.</p><h3>Items</h3><div class="grid">${Object.keys(SHOP).map(row).join('')}</div>`; }],
  shop:['Shop', () => { const buy = (attr, item, extra, price, off) => card(item.name, `<p class="muted">${item.text}</p>${extra}<button class="gold" ${attr} ${off || save.coins < price ? 'disabled' : ''}>${off || `Buy · ${price} coins`}</button>`);
    return `<h2>Pennywhistle’s Shop</h2><p>${coin(save.coins)}</p><h3>Items</h3><div class="grid">${Object.entries(SHOP).map(([k, i]) => buy(`data-buy="${k}"`, i, `<p>You have ${save[k]}</p>`, i.price)).join('')}</div><h3>Upgrades that last forever</h3><div class="grid">${Object.entries(GEAR).map(([k, g]) => { const lv = gear(k); return buy(`data-gear="${k}"`, g, `<p class="pips">${'<i class="on"></i>'.repeat(lv)}${'<i></i>'.repeat(g.max - lv)}</p>`, g.price * (lv + 1), lv >= g.max ? 'Fully upgraded' : ''); }).join('')}</div><h3>${CAKE.name} · ${CAKE.price} coins</h3><p class="muted">${CAKE.text}</p><div class="four">${save.team.map(n => `<button class="pick" data-cake="${esc(n)}" ${save.coins < CAKE.price ? 'disabled' : ''}>${pic(n)}<span>${esc(n)}<small>Lv ${levelOf(n)}</small></span></button>`).join('')}</div>`; }],
  map:['Map', () => { const at = (x, z) => [((x + 78) / 184 * 100).toFixed(1), ((z + 80) / 160 * 100).toFixed(1)], pin = (x, z, name, cls, attr = '') => { const [l, t] = at(x, z); return `<button class="pin ${cls}" style="left:${l}%;top:${t}%" ${attr}><i></i><span>${esc(name)}</span></button>`; }, h = world.whereAmI(), here = h.inside ? null : h, spots = { meadow:[0,7], forest:[-54,2], beach:[46,-3], volcano:[0,55], frost:[0,-55] };
    return `<h2>Map</h2><p class="muted">Tap a place you’ve found to travel there. A <b>?</b> is somewhere you haven’t discovered yet.</p><div class="map"><div class="land"></div>${Object.entries(spots).map(([z, [x, y]]) => save.found.includes(z) ? pin(x, y, z === 'meadow' ? 'Town' : ZONES[z].name, 'zone', `data-travel="${x},${y}"`) : pin(x, y, '?', 'zone lost', 'disabled')).join('')}${Object.entries(CAVES).map(([id, c]) => save.found.includes(id) ? pin(c.x, c.z, c.name, 'cave', `data-travel="${c.x},${c.z + 5}"`) : pin(c.x, c.z, '?', 'cave lost', 'disabled')).join('')}${pin(-20, -15, 'Shop', 'spot', 'data-travel="-12,-9.5"')}${pin(4, -14, 'Nurse', 'spot', 'data-travel="-4,-8"')}${pin(17, 19, 'Stadium', 'spot', 'data-travel="16,20.5"')}${[[80,-14],[87,24]].map(([x, z]) => pin(x, z, 'Island', 'isle', 'disabled')).join('')}${here ? pin(here.x, here.z, 'You', 'you', 'disabled') : ''}</div>`; }],
  guide:['Guide', () => `<h2>How do I…?</h2><div class="grid">${card('Heal a creature', '<p class="muted">Nurse Pippa heals everyone for free: she’s next to Champion Hall. You can also open your <b>Bag</b> any time, or use it in the middle of a battle.</p>')}${card('Level up', '<p class="muted">Win battles. Whoever is fighting gets full XP and the rest of the team gets half. Tougher opponents give more. Quests, big chests and Level cakes help too.</p>')}${card('Evolve', '<p class="muted">Young creatures you catch grow into a new form at a certain level. The Team page tells you which.</p>')}${card('Get coins', '<p class="muted">Battles, quests and treasure chests. Guardians pay the most. Spend them at Pennywhistle’s Shop.</p>')}${card('Find new places', '<p class="muted">Follow the paths out of town: forest west, beach east, volcano south, snow north. Then look for three caves, two islands and a lava lake. Put a Water, Fire or Dragon creature first and tap <b>Ride</b>.</p>')}${card('Use the keyboard', '<p class="muted"><b>Walk</b> WASD or arrows, <b>Shift</b> to run. <b>E</b> talk or open, <b>R</b> ride, <b>J</b> things to do, <b>O</b> bounties, <b>M</b> map, <b>B</b> bag, <b>Q</b> quests, <b>T</b> team, <b>Esc</b> menu. In battle press the <b>number</b> on a button, <b>T</b> to type, <b>C</b> to chain, <b>Space</b> for the timing ring and <b>Esc</b> to go back.</p>')}${card('Chain moves', '<p class="muted">Tap <b>Attack</b>, then <b>Chain moves</b>. Or tap <b>Say</b> and type it: “dodge then hydro beam”, “potion then attack”, “go Cragmaw, hammer tail”. Extra hits use power.</p>')}${card('Beat a guardian', `<p class="muted">Each has a trick. ${Object.values(TRICKS).map(t => `<b>${t.name}:</b> ${t.tip}`).join(' ')}</p>`)}${card('Win prizes', '<p class="muted">Read the bounty board by the fountain. Bring people the creatures and materials they ask for, and win coins and charms. Give a charm to a creature on the Charms page to make it stronger.</p>')}${card('Meet rare visitors', '<p class="muted">Every few minutes an alarm sounds and something rare arrives: from the sky, the sea, the lava, a blizzard or under the ground. You have about two minutes to reach it. Some will join you without a fight, and each one brings a new move.</p>')}${card('Find legends', '<p class="muted">Beat a land’s guardian and its legend appears nearby. Look for golden sparkles.</p>')}</div>`],
  battles:['Battles', () => `<h2>Choose a battle</h2><div class="grid">${card('The Grand Cup', `<p class="muted">${save.emblems.length < 4 ? `Earn all four emblems to enter (${save.emblems.length} of 4).` : 'Five creatures, level 58 to 65. Good luck!'}</p><button class="gold" data-guardian="cup" ${save.emblems.length < 4 ? 'disabled' : ''}>Enter the Cup</button>`)}${card(esc(save.rival), '<p class="muted">Your AI rival, with a random team of four.</p><button class="gold" data-new="rival">Battle</button>')}${card('The story battle', '<p class="muted">Gary sends out Umbreon. Dark Pulse is on its way…</p><button class="gold" data-story>Play</button>')}${BEATEN.map(n => card(n, `<p class="muted">${REMATCH[n].join(', ')}</p><button data-new="${n}">Rematch</button>`)).join('')}</div>`],
  moves:['Moves', () => `<h2>Battle guide</h2><div class="grid">${card('Lasting effects', '<p class="muted">Strong moves can leave one. <b>Burned</b> loses health each turn and hits softer. <b>Shocked</b> may miss a turn. <b>Asleep</b> and <b>Frozen</b> can’t fight back. <b>Cracked</b> takes extra damage. A potion clears yours.</p>')}${card('Timing', '<p class="muted">Tap as the ring meets the circle. A perfect dodge strikes back!</p>')}${card('Team up', '<p class="muted">With full power, once a battle, two of your team attack as one. The types you mix decide the move.</p>')}</div><h2>Signature moves</h2><p class="muted">They need a full power bar. Attack, dodge and brace to fill it.</p><div class="grid">${COMBOS.map(c => card(c[0], `<p>${c[1]} · ${c[3]} damage</p><p class="muted">${c[2]}</p>`)).join('')}${[...UNASSIGNED, ...save.scrolls].map(n => card(n, `<p class="muted">${UNASSIGNED.includes(n) ? 'Choose who knows it (100 damage).' : `From a rare visitor. Teach it to anyone (${SCROLL_POWER} damage).`}</p><select data-owner="${n}" aria-label="Owner of ${n}"><option value="">Nobody yet</option>${mine().map(p => `<option ${save.owners[n] === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select>`)).join('')}</div>`],
  story:['Story', () => `<h2>The adventure so far</h2>${pictures.length ? `<div class="album">${pictures.map(p => `<img src="pictures/${encodeURIComponent(p)}" alt="Adventure picture" loading="lazy">`).join('')}</div>` : '<p class="muted">Put your own pictures in the public/pictures folder and they will show up here.</p>'}<div class="grid">${STORY.map((s, i) => card(`${i + 1}. ${s[0]}`, `<p>${s[1]}</p>`)).join('')}</div>`],
  records:['Records', () => `<h2>Battle records</h2><div class="grid">${save.records.slice(0, 40).map(r => card(esc(r.foe), `<p>${esc(r.result)}</p>`)).join('')}${BEATEN.map(n => card(n, '<p>Victory (earlier adventure)</p>')).join('')}</div>`],
  options:['Options', () => `<h2>Options</h2><div class="grid">${card('Names', `<label>You <input id="player" maxlength="20" value="${esc(save.player)}"></label><label>Your rival <input id="rival" maxlength="20" value="${esc(save.rival)}"></label>`)}${card('Challenge mode', `<p class="muted">Dodging can fail, so battles are harder.</p><button data-hard>${save.hard ? 'On' : 'Off'}</button>`)}${card('Keep your adventure safe', `<p class="muted">Your progress is stored only on this computer. Save a backup file now and then, just in case.</p><p class="muted">${save.backed ? 'Last backup: ' + new Date(save.backed).toLocaleDateString() : 'No backup yet.'}</p><div class="row"><button class="gold" data-backup>Save a backup</button><button data-restore>Load a backup</button></div>`)}${card('Picture quality', `<p class="muted">Auto adjusts to your computer. Choose Fast if the game feels jerky.</p><div class="row">${['auto','fast','best'].map(q => `<button data-quality="${q}" ${(save.quality || 'auto') === q ? 'disabled' : ''}>${q[0].toUpperCase() + q.slice(1)}</button>`).join('')}</div>`)}${card('Timed taps', `<p class="muted">Tap as the ring closes for stronger hits. Missing costs nothing.</p><button data-taps>${save.taps === false ? 'Off' : 'On'}</button>`)}${card('How to play', '<p class="muted">Walk with WASD, arrow keys or the joystick. Hold Shift to run. Drag to look around. Press E to talk, pet or open, and R to ride the first creature in your team. Water creatures cross the sea, Fire creatures cross lava, and dragons fly.</p>')}</div>`]
};
const redraw = () => { persist(); const y = $('page').scrollTop; drawMenu(); $('page').scrollTop = y; };
function drawMenu() { $('menu').hidden = !tab; if (!tab) return; $('tabs').innerHTML = Object.entries(PAGES).filter(([k]) => k !== 'shop' || tab === 'shop').map(([k, [l]]) => `<button data-menu="${k}" class="${k === tab ? 'on' : ''}">${l}</button>`).join('') + '<button class="x" data-shut>Close</button>'; $('page').innerHTML = PAGES[tab][1](); const on = $('tabs').querySelector('.on'); if (on) $('tabs').scrollLeft = on.offsetLeft - $('tabs').clientWidth / 2 + on.clientWidth / 2; }

// ---------- input ----------
const TAPS = {
  quality:q => { save.quality = q; stage.setQuality(q); redraw(); },
  claim:i => { const j = save.jobs[i]; if (!j || !jobReady(j)) return;
    if (j.kind === 'bring') { const last = save.caught.filter(c => c === j.target).length === 1, inTeam = save.team.includes(j.target); if (last && inTeam && save.team.length === 1) return toast('That’s your only team member!'); if (last && (inTeam || levelOf(j.target) > 45) && !confirm(`Give away your ${j.target}? You can always catch another one.`)) return; save.caught.splice(save.caught.indexOf(j.target), 1); if (last) { save.team = save.team.filter(n => n !== j.target); for (const k of ['level','xp','hp','worn']) delete save[k][j.target]; } }
    if (j.kind === 'loot') save.loot[j.target] -= j.need;
    const before = rankOf(save.jobsDone); save.jobsDone++; save.jobs.splice(i, 1); const got = [`${earn(j.coins)} coins`, j.charm ? giveCharm(j.charm) : '3 star orbs']; if (!j.charm) save.stars += 3; fillBoard(); sound('win'); const r = rankOf(save.jobsDone); toast(`${j.from} is delighted! You got ${got.join(' and ')}.`); if (r > before) { sound('emblem'); banner(`New rank: ${RANKS[r][1]}!`); } redraw(); },
  swapjob:i => { if (save.coins < 20) return; save.coins -= 20; const [old] = save.jobs.splice(i, 1, makeBounty(save.jobsDone, save.jobs.map(j => j.target))); redraw(); },
  join:n => { join(n, Math.max(...save.team.map(levelOf)) - 2); const got = learn(n); persist(); sound('emblem'); talk.reply = `${n} is your friend now! ${save.team.includes(n) ? 'It joined your team.' : 'You’ll find it in your collection.'} ${got}`; drawTalk(); drawHud(); },
  buy:k => { if (save.coins < SHOP[k].price) return; save.coins -= SHOP[k].price; save[k]++; sound('coin'); redraw(); }, gear:k => { const lv = gear(k), cost = GEAR[k].price * (lv + 1); if (lv >= GEAR[k].max || save.coins < cost) return; save.coins -= cost; save.gear[k] = lv + 1; sound('level'); redraw(); },
  cake:n => { if (save.coins < CAKE.price || levelOf(n) >= TOP_LEVEL) return; save.coins -= CAKE.price; const p = squadNow().find(q => q.name === n), left = p.xp; p.xp = 0; train(p, xpNeeded(p.lv)); save.level[n] = p.lv; save.xp[n] = Math.min(left, xpNeeded(p.lv) - 1); save.hp[n] = p.hp; sound('level'); toast(`${n} is now level ${p.lv}!`); redraw(); },
  use:v => { const [k, n] = v.split(':'), max = maxHp(levelOf(n)); if (!save[k]) return; save[k]--; save.hp[n] = k === 'megas' ? max : k === 'berries' ? Math.ceil(max / 2) : Math.min(max, hpOf(n) + 80); sound('heal'); redraw(); },
  travel:v => { const [x, z] = v.split(',').map(Number); tab = null; drawMenu(); sound('door'); $('wipe').classList.add('on'); setTimeout(() => { world.goTo(x, z); $('wipe').classList.remove('on'); }, 480); },
  chain:() => { chain = []; controls(); }, go:() => { const moves = chain; if (moves?.length) play(moves.length > 1 ? { type:'combo', setup:null, moves } : { type:'attack', move:moves[0] }); }, mega:() => play({ type:'potion', mega:true }), star:() => play({ type:'capture', star:true }), berry:n => play({ type:'revive', name:n }),
  ride:() => world.ride(), accept:id => { save.quests[id] = 'on'; save.track = id; persist(); sound('heal'); const n = QUESTS[id].kind === 'chest' && save.chests.includes(QUESTS[id].chest); talk.reply = n ? 'Wait… you’ve already done it? Amazing! Talk to me again.' : `Thank you! ${QUESTS[id].hint}.`; if (n) save.quests[id] = 'ready'; if (QUESTS[id].kind === 'catch' && save.caught.some(c => POKEMON[c].type === QUESTS[id].type)) { save.quests[id] = 'ready'; talk.reply = 'Oh! You already have one? Then talk to me again!'; } persist(); drawTalk(); drawHud(); },
  hand:id => { talk.reply = QUESTS[id].handover; sound('caught'); ready_(id); drawTalk(); }, reward:id => { if (save.quests[id] !== 'ready') return; save.quests[id] = 'done'; const got = reward(QUESTS[id]); sound('win'); arrive(id); talk.reply = QUESTS[id].done; toast('You got ' + got); drawTalk(); },
  track:id => { save.track = id; persist(); drawMenu(); },
  act:() => world.interact(), menu:v => { if (tab !== v) $('page').scrollTop = 0; talk = null; tab = v; drawTalk(); drawMenu(); }, shut:() => { tab = null; drawMenu(); drawHud(); }, mute:() => { save.muted = !save.muted; setMuted(save.muted); persist(); drawHud(); }, invent:() => { talk = null; drawTalk(); makeCreature(true); }, bye:() => { if (talk?.who.role === 'first') return; talk = null; drawTalk(); drawHud(); },
  slot:i => { persist(); frozen = true; store.set('slot', Number(i)); location.reload(); },
  wipe:i => { if (!confirm(`Delete adventure ${Number(i) + 1} for good? Save a backup first if you might want it again.`)) return; if (Number(i) === slot) frozen = true; localStorage.removeItem(SLOT_KEYS[i]); if (i === '0') for (const k of ['battle','team','player','caught','friends','gifts','records','owners','rival']) localStorage.removeItem(k); location.reload(); },
  backup:() => { persist(); const a = document.createElement('a'), d = new Date(); a.href = URL.createObjectURL(new Blob([JSON.stringify({ game:'champion-adventure', saved:d.toISOString(), save })], { type:'application/json' })); a.download = `adventure-${(save.player || 'champion').replace(/[^\w-]/g, '') || 'champion'}-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); save.backed = Date.now(); persist(); toast('Backup saved to your Downloads folder.'); if (tab) redraw(); },
  restore:() => { const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json'; f.onchange = async () => { try { const d = JSON.parse(await f.files[0].text()), s = d.save; if (d.game !== 'champion-adventure' || !s || !Array.isArray(s.team) || !Array.isArray(s.caught) || typeof s.level !== 'object') throw 0; if (!confirm(`Load this backup into adventure ${slot + 1}? It replaces what is there now.`)) return; frozen = true; store.set(SLOT_KEYS[slot], s); location.reload(); } catch { alert('That file isn’t a backup from this game.'); } }; f.click(); },
  choose:n => { startWith(n, 6); }, maker:() => { tab = null; talk = null; drawMenu(); drawTalk(); makeCreature(false); }, callmade:n => { tab = null; drawMenu(); world.callVisit('made:' + n, 3); },
  unmake:n => { if (!confirm(`Say goodbye to ${n} forever?`)) return; save.made = save.made.filter(m => m.name !== n); save.caught = save.caught.filter(c => c !== n); const t = save.team.filter(c => c !== n); save.team = t.length ? t : [mine()[0]].filter(Boolean); delete POKEMON[n]; forget(n); redraw(); },
  begin:() => { save.player = $('hero').value.trim(); persist(); $('start').hidden = true; document.body.classList.remove('title'); mode = 'world'; world.goTo(0, 7); banner(ZONES.meadow.name); playSong('meadow'); drawHud(); if (!save.team.length) return firstCreature(); if (!save.met) hooks.talk({ role:'heroes', say:'Six brand new creatures have arrived, all level 50, and they want to be your team! Your old team can rest in your collection.' }, 'Professor Quill'); },
  heroes:() => { save.met = true; save.team = [...HERO_TEAM]; persist(); sound('caught'); talk.reply = 'They’re all yours! Voltflit, Brinkit, Quiltergeist, Cragmaw, Galewing and Cogadillo.'; drawTalk(); drawHud(); }, keep:() => { save.met = true; persist(); TAPS.bye(); },
  resume:() => { if (B() && !B().over) { B().team = ready(); if (!B().team[B().active]?.hp) B().active = B().team.findIndex(p => p.hp); begin(B(), true); } }, heal:() => { healAll(); sound('heal'); talk.reply = 'All better! Your team is on full health.'; drawTalk(); },
  gift:n => { save.caught.splice(save.caught.indexOf(n), 1); save.gifts.push(`${n} to ${talk.name}`); if (!mine().includes(n)) { const t = save.team.filter(x => x !== n); save.team = t.length ? t : [mine()[0]]; } persist(); sound('caught'); talk.reply = `Wow, ${n}? For me? Thank you!`; drawTalk(); },
  new:n => challenge(t => newGame(n, t, save.rival)), trainer:() => { const name = talk.name; challenge(t => newGame('rival', t, name)); }, guardian:z => challenge(t => guardianBattle(z, t)), story:() => challenge(t => { const s = garyBattle(t), v = s.team.findIndex(p => p.name === 'Vaporeon' && p.hp); if (v >= 0) s.active = v; return s; }),
  first:n => { save.team = [n, ...save.team.filter(x => x !== n)]; persist(); drawMenu(); }, team:n => { if (save.team.includes(n)) { if (save.team.length > 1) save.team = save.team.filter(x => x !== n); } else if (save.team.length < 6) save.team.push(n); persist(); const y = $('page').scrollTop; drawMenu(); $('page').scrollTop = y; },
  hard:() => { save.hard = !save.hard; if (mode === 'battle') { B().hard = save.hard; controls(); } else drawMenu(); persist(); },
  panel:p => { panel = p; chain = null; controls(); $('text')?.focus(); }, move:m => { if (!chain) return play({ type:'attack', move:m }); if (chain.length < 3) chain.push(m); controls(); }, duo:n => play({ type:'team', name:n }), taps:() => { save.taps = save.taps === false; persist(); drawMenu(); }, switch:n => play({ type:'switch', name:n }), do:a => play({ type:a }), leave:() => { if (!busy) leaveBattle(); }, overrule, run:() => { if (busy) return; if (B().wild) B().over = 'ran'; leaveBattle(); }
};
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; for (const [k, v] of Object.entries(b.dataset)) if (TAPS[k]) { sound('tap'); return TAPS[k](v); } });
document.addEventListener('submit', e => { e.preventDefault(); const said = $('text').value.trim(); if (said && !busy) { $('text').blur(); play(parse(B(), said), said); } });
document.addEventListener('change', e => { const t = e.target, v = t.value?.trim(); if (t.id === 'friend') { const i = t.dataset.i; save.friends[i] = v || save.friends[i]; talk.name = save.friends[i]; drawTalk(); } if (t.id === 'player') save.player = v; if (t.id === 'rival') save.rival = v || 'AI Rival'; if (t.dataset.wear) { const c = t.dataset.wear; for (const n of Object.keys(save.worn)) if (save.worn[n] === c) delete save.worn[n]; if (t.value) save.worn[t.value] = c; sound('coin'); redraw(); } if (t.dataset.owner) { save.owners[t.dataset.owner] = t.value; applyOwners(); } persist(); });
// ---------- keyboard ----------
// In a battle or a conversation every button gets a number; the same keys work everywhere else too.
const numbered = () => [...(mode === 'battle' ? $('controls') : talk ? $('talk') : document.createElement('i')).querySelectorAll('button')];
function numberKeys() { numbered().forEach((b, i) => { if (i < 9 && b.dataset.key !== String(i + 1)) b.dataset.key = i + 1; }); }
new MutationObserver(numberKeys).observe($('controls'), { childList:true, subtree:true }); new MutationObserver(numberKeys).observe($('talk'), { childList:true, subtree:true });
const PAGE_KEYS = { j:'todo', o:'bounties', m:'map', b:'bag', q:'quests', t:'team', h:'guide' };
addEventListener('keydown', e => {
  const k = e.key.toLowerCase(), typing = /INPUT|SELECT|TEXTAREA/.test(e.target.tagName);
  if (k === 'enter' && mode === 'title' && !$('begin').hidden) { e.preventDefault(); return TAPS.begin(); }
  if (k === 'escape') { if (typing) e.target.blur(); if (tab) TAPS.shut(); else if (talk) TAPS.bye(); else if (mode === 'battle') { if (panel !== 'main' && !busy) TAPS.panel(panel === 'duo' ? 'moves' : 'main'); } else if (mode === 'world' && save.team.length) TAPS.menu('todo'); return; }
  if (typing || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (/^[1-9]$/.test(k)) { const b = numbered()[k - 1]; if (b && !b.disabled) { e.preventDefault(); b.click(); } return; }
  if (k === 'enter' || k === ' ') { const b = numbered().find(x => x.classList.contains('gold') && !x.disabled); if (b && (talk || panel !== 'main' || B()?.over)) { e.preventDefault(); b.click(); } return; }
  if (mode === 'battle' && !busy && !B().over) { const open_ = { a:'moves', b:'bag', t:'say', '/':'say' }[k]; if (open_ && B().team[B().active].hp) { e.preventDefault(); TAPS.panel(open_); } else if (k === 'c' && panel === 'moves' && B().power >= 34) TAPS.chain(); return; }
  if (mode === 'world' && !talk && PAGE_KEYS[k]) { e.preventDefault(); if (tab === PAGE_KEYS[k]) TAPS.shut(); else TAPS.menu(PAGE_KEYS[k]); }
});

// ---------- go ----------
applyOwners(); setMuted(save.muted); stage.setQuality(save.quality || 'auto'); $('hero').value = save.player;
$('slots').innerHTML = SLOT_KEYS.map((k, i) => { const s = i === slot ? save : store.get(k, null), used = i === slot ? !!save.team.length : !!s; return `<div class="slot ${i === slot ? 'on' : ''}"><button data-slot="${i}" ${i === slot ? 'disabled' : ''}>${used ? `Adventure ${i + 1}<small>${esc(s.player || 'Champion')} · ${s.emblems?.length || 0} emblems</small>` : `Adventure ${i + 1}<small>New game</small>`}</button>${used ? `<button class="bin" data-wipe="${i}" aria-label="Delete adventure ${i + 1}">Delete</button>` : ''}</div>`; }).join('') + '<button data-restore>Load a backup</button>';
if (save.team.length && Date.now() - (save.backed || 0) > 7 * 864e5 && save.records.length > 5) setTimeout(() => { if (mode === 'world') toast('Tip: save a backup of your adventure on the Options page.'); }, 90000);
fetch('api/pictures').then(r => r.json()).then(p => { pictures = p; }).catch(() => {});
setTimeout(() => {
  if (!stage.start()) { $('loading').textContent = 'This browser can’t show 3D. Please try a newer one.'; return; }
  portrait.renderer = stage.renderer; world.build(hooks); world.goTo(0, 11); drawHud(); world.enterWorld(); $('loading').hidden = true; $('begin').hidden = false;
  if (new URLSearchParams(location.search).has('test')) window.game = { world, arena, begin, get save() { return save; }, hooks, healAll, setHour:stage.setHour, clock:stage.clock, info:() => ({ ...stage.renderer.info.render }), wildBattle, guardianBattle, squad:squadNow, get busy() { return busy; } };
}, 30);
