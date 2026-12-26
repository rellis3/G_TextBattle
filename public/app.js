const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
let team = store.get('team', DEFAULT_TEAM);
let state = store.get('battle', null) || garyBattle();
let records = store.get('records', []);
let owners = store.get('owners', {});
let note = '';
let thinking = false;
let player = store.get('player', '');
let rival = store.get('rival', 'AI Rival');
let undo = null;
let caught = store.get('caught', []);
let friends = store.get('friends', ['Sam', 'Jo', 'Kit']);
let gifts = store.get('gifts', []);
let open_ = false;      // is the battle pop-up showing?
let dialog = null;      // person being spoken to
let tab = 'moves';
let showLog = false;
let battleId = 0;
const STARTERS = () => Object.keys(POKEMON).filter(n => n !== 'Arcanine' && n !== 'Electivire');
const MINE = () => [...new Set([...STARTERS(), ...caught])];

const $ = id => document.getElementById(id);
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]));
const badge = n => { const [icon, colour] = TYPES[POKEMON[n]?.type] || ['✨','#555']; return `<div class="badge" style="--c:${colour}" aria-hidden="true">${icon}</div>`; };
const card = (title, body) => `<div class="card"><h3>${title}</h3>${body}</div>`;
const STATS = ['HP','Atk','Def','SpA','SpD','Spe'];
const monCard = (n, extra = '') => `<div class="card">${badge(n)}<h3>${n}${n === 'Pikachu' ? ' ⭐' : ''}</h3>
  <p>${POKEMON[n].type} · 150 battle HP</p><p class="muted">${STATS.map((s,i) => s + ' ' + POKEMON[n].stats[i]).join(' · ')}</p>
  <p class="muted">${POKEMON[n].moves.map(x => x.name).join(', ')}</p>${extra}</div>`;
const hp = p => `<div class="card">${badge(p.name)}<h3>${p.name}</h3><div class="bar"><i style="width:${p.hp/1.5}%;background:${p.hp>75?'#3ddc68':p.hp>35?'#ffd83d':'#ff5d7a'}"></i></div><p>${p.hp}/150 HP</p></div>`;

const PAGES = {
  world: ['🌍 World', () => ''],
  team: ['Team', () => `<h1>My team (${team.length}/6)</h1><p class="muted">Change it on the Collection page. Changes apply to the next new battle.</p><div class="grid">${team.map(n => monCard(n)).join('')}</div>`],
  collection: ['Collection', () => `<h1>Collection</h1><p class="muted">Caught in the wild: ${caught.length ? caught.join(', ') : 'none yet'}. Given away: ${gifts.length ? gifts.map(g => esc(g)).join(', ') : 'none yet'}.</p><div class="grid">${MINE().map(n =>
    monCard(n, `<button data-team="${n}">${team.includes(n) ? 'Remove from team' : 'Add to team'}</button>`)).join('')}</div>`],
  moves: ['Moves', () => `<h1>Signature attacks</h1><div class="grid">${COMBOS.map(c => card('🌟 ' + c[0], `<p><b>${c[1]}</b> · ${c[3]} damage</p><p class="muted">${c[2]}</p>`)).join('')}
    ${UNASSIGNED.map(n => card(n, `<p class="muted">Pick an owner to use it in battle (100 damage).</p><select data-owner="${n}" aria-label="Owner of ${n}"><option value="">Unassigned</option>${MINE().map(p => `<option ${owners[n] === p ? 'selected' : ''}>${p}</option>`).join('')}</select>`)).join('')}</div>`],
  new: ['⚔️ Battles', () => `<h1>Start a new battle</h1>
    <div class="row"><label>Player 1 name <input id="player" maxlength="20" value="${esc(player)}" placeholder="Your name"></label>
    <label>AI rival name <input id="rival" maxlength="20" value="${esc(rival)}"></label></div><p>Everyone starts on full HP. Your current battle is replaced; your team and records stay.</p>
    <p class="muted">${state.over ? '' : '<button data-resume>▶ Resume current battle</button> '}Your team: ${team.join(', ')}. <a href="#collection">Change it</a></p>
    <div class="grid">${card('AI rival', '<p class="muted">A random team of four.</p><button class="special" data-new="rival">Start battle</button>')}
    ${BEATEN.map(n => card(n, `<button data-new="${n}">Rematch ${n}</button>`)).join('')}
    ${card('The story so far', '<button data-new="resume">Story battle against Gary, at Umbreon’s Dark Pulse</button>')}</div>`],
  history: ['History', () => `<h1>Battle history</h1><div class="grid">${records.map(r => card(esc(r.foe), esc(r.result))).join('')}
    ${card('Gary · Indigo Plateau', state.foe === 'Gary' && state.over ? (state.over === 'win' ? 'Victory' : 'Defeat') : 'Blastoise, Arcanine and Electivire defeated by Vaporeon')}
    ${card('Kiawe · Alola', 'Turtonator defeated by Charizard’s Firefly')}${card('Gary’s Arcanine', 'One hit: Ocean Storm Frenzy, 150 damage')}
    ${BEATEN.map(n => card(n, 'Victory (earlier adventure)')).join('')}</div>`],
  story: ['Story', () => `<h1>The adventure so far</h1>${STORY.map((s,i) => card(`${i+1}. ${s[0]}`, s[1])).join('<br>')}`]
};

const bar = (p, name) => `<div class="hp"><div><b>${name}</b><span>${p.hp}/150</span></div><div class="bar"><i style="width:${p.hp/1.5}%;background:${p.hp>75?'#35c96b':p.hp>35?'#ffb830':'#ff4d6d'}"></i></div></div>`;

function battleControls() {
  const s = state, me = s.team[s.active];
  if (thinking) return `<div class="banner">${esc(s.foe)} is thinking…</div>`;
  if (s.over) {
    const text = { win:'🏆 You won!', loss:'💫 You lost this one', caught:'🔮 Caught!' }[s.over];
    return `<div class="banner">${text}</div><div class="end"><button class="primary" data-close>Back to the world</button>
      ${s.wild ? '' : '<button data-page="new">Another battle</button>'}<button data-overrule ${undo ? '' : 'disabled'}>↩️ Overrule</button></div>`;
  }
  const moves = POKEMON[me.name].moves.map(x => `<button class="${x.special ? 'special' : ''}" data-move="${x.name}" ${!me.hp || (s.hard && x.special && s.used.includes(me.name + ':' + x.name)) ? 'disabled' : ''}>${x.name}<small>${x.dmg}</small></button>`).join('');
  const current = me.hp ? tab : 'team';
  const panel = current === 'team'
    ? `<div class="moves">${s.team.map(p => `<button data-switch="${p.name}" ${!p.hp || p === me ? 'disabled' : ''}>${p.name}<small>${p.hp}</small></button>`).join('')}</div>`
    : current === 'say'
    ? `<form class="say" id="cmd"><input id="text" autocomplete="off" placeholder="dodge with quick attack, or make a ruling" aria-label="Battle command"><button class="primary">Go</button></form>
       <div class="end"><button data-overrule ${undo ? '' : 'disabled'}>↩️ Overrule last turn</button><label><input type="checkbox" id="hard" ${s.hard ? 'checked' : ''}> Challenge mode</label></div>`
    : `<div class="moves">${moves}</div>`;
  return `<div class="tabs">${[['moves','⚔️ Moves'],['team','🔄 Swap'],['say','💬 Say']].map(([k, l]) => `<button data-tab="${k}" class="${current === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    ${panel}
    <div class="quick"><button data-do="dodge" ${me.hp ? '' : 'disabled'}>💨 Dodge</button><button data-do="brace" ${me.hp ? '' : 'disabled'}>🛡️ Brace</button><button data-do="again" ${s.last ? '' : 'disabled'}>🔁 Again</button>
    ${s.wild ? `<button class="primary" data-do="capture" ${me.hp ? '' : 'disabled'}>🔮 Catch ${Math.round(catchChance(s) * 100)}%</button>` : ''}</div>`;
}

function renderBattle() {
  const box = $('battle');
  box.hidden = !open_;
  $('resume').hidden = open_ || state.over !== null;
  if (!open_) return;
  const s = state, me = s.team[s.active], foe = s.foes[s.idx];
  $('btitle').innerHTML = `${esc(player || 'You')} vs ${s.wild ? 'Wild ' + foe.name : esc(s.foe)} <small>${s.wild ? '' : s.foes.map(f => f.hp ? '🔴' : '⚫').join('')}</small>`;
  $('hud').innerHTML = bar(me, me.name) + bar(foe, foe.name);
  $('incoming').innerHTML = s.incoming && !s.over && !thinking ? `⚠️ Incoming: ${s.incoming[0]} (${s.incoming[1]})` : '';
  const lines = showLog ? s.log : s.log.slice(-2);
  $('log').innerHTML = lines.map(l => `<p>${esc(l)}</p>`).join('') + (note ? `<p class="muted">${esc(note)}</p>` : '');
  $('log').classList.toggle('full', showLog);
  $('logbtn').textContent = showLog ? 'Hide history' : 'History';
  $('controls').innerHTML = battleControls();
  // Named characters are not drawn as trainers.
  arena.show($('stage'), POKEMON[me.name].type, POKEMON[foe.name].type, [true, !s.wild && s.foe === rival]);
  $('log').scrollTop = $('log').scrollHeight;
}

function openBattle() { open_ = true; dialog = null; tab = 'moves'; showLog = false; render(); }
function startBattle(next) { state = next; battleId++; thinking = false; undo = null; note = ''; store.set('battle', state); openBattle(); }

// ---------- people ----------
function talk(who, name) { dialog = { who, name }; renderDialog(); }
function renderDialog() {
  const box = $('dialog');
  box.hidden = !dialog;
  if (!dialog) return;
  const { who, name } = dialog;
  const say = { friend:'Have you caught anything for me?', rival:'Champion! Fancy a battle?', trainer:'Our eyes met. That means we battle!', nurse:'Shall I restore your team to full health?' }[who.role] || who.say;
  const link = (page, label) => `<button class="primary" data-page="${page}">${label}</button>`;
  const actions = {
    friend: `<label>Friend’s name <input id="friend" data-i="${who.id?.slice(-1) - 1}" maxlength="16" value="${esc(name)}"></label>
      <div class="end">${caught.length ? [...new Set(caught)].map(c => `<button data-gift="${c}">🎁 Give ${c}</button>`).join('') : '<em>Catch a creature in the tall grass first.</em>'}</div>`,
    rival: '<button class="primary" data-new="rival">⚔️ Battle</button>', trainer: '<button class="primary" data-trainer>⚔️ Battle</button>',
    nurse: '<button class="primary" data-heal>❤️ Heal my team</button>', records:link('history', 'See battle records'), team:link('team', 'See my team'),
    collection:link('collection', 'See my collection'), story:link('story', 'Read the story'), league:link('new', 'Choose a battle')
  }[who.role] || '';
  box.innerHTML = `<div class="sheet"><h3>${esc(name)}</h3><p>${esc(dialog.reply || say)}</p>${dialog.reply ? '' : actions}<div class="end"><button data-bye>Goodbye</button></div></div>`;
}

const hooks = {
  friends:() => friends, rival:() => rival,
  species:() => { const all = Object.keys(POKEMON); return all[Math.floor(Math.random() * all.length)]; },
  paused:() => open_ || !!dialog,
  talk, encounter:species => startBattle(wildBattle(species, team))
};

function applyOwners() {
  for (const n of UNASSIGNED) {
    for (const p of Object.values(POKEMON)) p.moves = p.moves.filter(x => x.name !== n);
    if (POKEMON[owners[n]]) POKEMON[owners[n]].moves.push({ name:n, dmg:100, special:true });
  }
}

async function askRival(said, result, talk = false) {
  if (state.wild) return renderBattle(); // wild creatures don't talk
  const id = ++battleId, s = state, foe = s.foes[s.idx], me = s.team[s.active];
  const moves = s.incoming ? foeMoves(foe.name) : [];
  const alive = list => list.filter(p => p.hp).map(p => p.name);
  thinking = true; renderBattle();
  let problem = '';
  try {
    const res = await fetch('/api/gary', { method:'POST', signal:AbortSignal.timeout(15000), headers:{ 'Content-Type':'application/json' },
      body:JSON.stringify({ player, opponent:s.foe, foe:foe.name, foeHp:foe.hp, me:me.name, meHp:me.hp, said, result, over:s.over,
        foeTeam:alive(s.foes), myTeam:alive(s.team), moves:moves.map(x => x[0]), log:s.incoming && !talk ? s.log.slice(0,-1) : s.log }) });
    const out = await res.json();
    if (id !== battleId) return;
    if (!out.ai) problem = out.reason;
    else if (!s.incoming) s.log.push(`${s.foe}: ${out.line}`);
    else {
      const move = moves.find(x => x[0] === out.move);
      if (move) {
        s.incoming = move; s.lastFoe = move[0];
        const text = `${s.foe}: ${out.line}\n${foe.name} uses ${move[0]}! Your move!`;
        if (talk) s.log.push(text); else s.log[s.log.length - 1] = text;
      }
    }
    store.set('battle', s);
  } catch { problem = 'no response'; } // Keep the built-in move already chosen.
  if (id === battleId) { thinking = false; note = problem ? `AI offline (${problem}): using built-in replies.` : ''; renderBattle(); }
}

function play(action, said = '') {
  if (thinking) return;
  const before_ = JSON.stringify(state), logged = state.log.length, wasOver = state.over, before = state.foes.map(f => f.hp), mine = state.team.map(p => p.hp), idx = state.idx, active = state.active;
  const ok = action && act(state, action);
  if (ok) undo = before_;
  // Anything that isn't a move is the player speaking: the rival answers and the battle carries on.
  if (!ok && !action && said && !state.over) {
    undo = before_;
    state.log.push(`${player || 'You'}: “${said}”`);
    note = ''; store.set('battle', state);
    return askRival(said, 'The player spoke or made a ruling. Accept it and carry on.', true);
  }
  note = ok ? '' : 'That can’t be done right now. Try another command.';
  if (!wasOver && state.over) {
    if (state.over === 'caught') { caught.push(state.foes[0].name); store.set('caught', caught); undo = null; }
    if (!state.wild) { records.unshift({ foe:state.foe, result: state.over === 'win' ? 'Victory' : 'Defeat' }); store.set('records', records); }
  }
  store.set('battle', state);
  renderBattle();
  if (!ok) return;
  arena.turn({ move:action.move, attacker:POKEMON[state.team[state.active].name].type,
    dealt:before[idx] - state.foes[idx].hp, taken:mine[state.active] - state.team[state.active].hp,
    foeType:POKEMON[state.foes[idx].name].type, special:POKEMON[state.team[active].name].moves.find(x => x.name === action.move)?.special });
  askRival(said || action.move || action.type, state.log.slice(logged).join('\n'));
}

function render() {
  const page = PAGES[location.hash.slice(1)] ? location.hash.slice(1) : 'world';
  $('nav').innerHTML = Object.entries(PAGES).map(([k,[label]]) => `<a href="#${k}" class="${k === page ? 'on' : ''}">${label}</a>`).join('');
  document.body.classList.toggle('playing', page === 'world');
  $('app').innerHTML = PAGES[page][1]();
  if (page === 'world') world.show($('app'), hooks);
  renderBattle();
  renderDialog();
}

document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if ('overrule' in d) {
    if (!undo) return;
    state = JSON.parse(undo); undo = null; battleId++; thinking = false;
    state.log.push('↩️ Overruled! The last turn is taken back. Your move.');
    store.set('battle', state); note = ''; return renderBattle();
  }
  if ('close' in d) { open_ = false; return render(); }
  if ('resume' in d) return openBattle();
  if ('log' in d) { showLog = !showLog; return renderBattle(); }
  if ('bye' in d) { dialog = null; return renderDialog(); }
  if ('page' in d) { dialog = null; open_ = false; location.hash = '#' + d.page; return render(); }
  if ('heal' in d) { state.team.forEach(p => p.hp = 150); store.set('battle', state); dialog.reply = 'All better! Your team is on full health.'; return renderDialog(); }
  if ('trainer' in d) { const next = newGame('rival', team, dialog.name); return startBattle(next); }
  if (d.gift) {
    const i = caught.indexOf(d.gift); if (i < 0) return;
    caught.splice(i, 1); gifts.push(`${d.gift} to ${dialog.name}`);
    if (!MINE().includes(d.gift)) team = team.filter(n => n !== d.gift);
    store.set('caught', caught); store.set('gifts', gifts); store.set('team', team);
    dialog.reply = `Wow, ${d.gift}? For me? Thank you!`; return renderDialog();
  }
  if (d.tab) { tab = d.tab; renderBattle(); return $('text')?.focus(); }
  if (d.move) play({ type:'attack', move:d.move });
  else if (d.switch) { tab = 'moves'; play({ type:'switch', name:d.switch }); }
  else if (d.do) play(d.do === 'again' ? state.last : { type:d.do });
  else if (d.new) {
    if (!state.over && !confirm('Start a new battle? The current one will be replaced.')) return;
    startBattle(d.new === 'resume' ? garyBattle() : newGame(d.new, team, d.new === 'rival' && dialog?.who.role === 'trainer' ? dialog.name : rival));
  } else if (d.team) {
    if (team.includes(d.team)) { if (team.length > 1) team = team.filter(n => n !== d.team); }
    else if (team.length < 6) team = [...team, d.team];
    else return alert('Your team is full. Remove someone first.');
    store.set('team', team); render();
  }
});
document.addEventListener('submit', e => { e.preventDefault(); const said = $('text').value; play(parse(state, said), said); tab = 'say'; $('text')?.focus(); });
document.addEventListener('change', e => {
  if (e.target.id === 'friend') { friends[e.target.dataset.i] = e.target.value.trim() || friends[e.target.dataset.i]; store.set('friends', friends); dialog.name = friends[e.target.dataset.i]; renderDialog(); }
  if (e.target.id === 'player') { player = e.target.value.trim(); store.set('player', player); }
  if (e.target.id === 'rival') { rival = e.target.value.trim() || 'AI Rival'; store.set('rival', rival); }
  if (e.target.id === 'hard') { state.hard = e.target.checked; store.set('battle', state); renderBattle(); }
  if (e.target.dataset.owner) { owners[e.target.dataset.owner] = e.target.value; store.set('owners', owners); applyOwners(); render(); }
});
window.addEventListener('hashchange', () => { dialog = null; render(); });
window.addEventListener('keydown', e => { if (e.key === 'Escape') { if (dialog) { dialog = null; renderDialog(); } else if (open_) { open_ = false; render(); } } });
applyOwners();
render();
