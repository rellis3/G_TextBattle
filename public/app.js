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
let battleId = 0;
const MINE = () => Object.keys(POKEMON).filter(n => n !== 'Arcanine' && n !== 'Electivire');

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
  home: ['Home', () => `<h1>${esc(player || 'World Champion')} 🏆</h1><p>Undisputed champion, regional explorer and Pikachu’s best friend.</p>
    <p class="row"><a href="#battle"><button class="special">Resume the battle</button></a><a href="#new"><button>🆕 Start new game</button></a></p>
    <div class="grid">${card('Defeated', BEATEN.join(', '))}${card('Partner', 'Pikachu ⚡')}${card('Companions', COMPANIONS)}
    ${card('Gifted', 'Sprigatito, from Paldea, now with Ash')}</div>`],
  team: ['Team', () => `<h1>My team (${team.length}/6)</h1><p class="muted">Change it on the Collection page. Changes apply to the next new battle.</p><div class="grid">${team.map(n => monCard(n)).join('')}</div>`],
  collection: ['Collection', () => `<h1>Collection</h1><div class="grid">${MINE().map(n =>
    monCard(n, `<button data-team="${n}">${team.includes(n) ? 'Remove from team' : 'Add to team'}</button>`)).join('')}</div>`],
  moves: ['Moves', () => `<h1>Signature attacks</h1><div class="grid">${COMBOS.map(c => card('🌟 ' + c[0], `<p><b>${c[1]}</b> · ${c[3]} damage</p><p class="muted">${c[2]}</p>`)).join('')}
    ${UNASSIGNED.map(n => card(n, `<p class="muted">Pick an owner to use it in battle (100 damage).</p><select data-owner="${n}" aria-label="Owner of ${n}"><option value="">Unassigned</option>${MINE().map(p => `<option ${owners[n] === p ? 'selected' : ''}>${p}</option>`).join('')}</select>`)).join('')}</div>`],
  battle: ['Battle', battlePage],
  new: ['New game', () => `<h1>Start new game</h1>
    <div class="row"><label>Player 1 name <input id="player" maxlength="20" value="${esc(player)}" placeholder="Your name"></label>
    <label>AI rival name <input id="rival" maxlength="20" value="${esc(rival)}"></label></div><p>Everyone starts on full HP. Your current battle is replaced; your team and records stay.</p>
    <p class="muted">Your team: ${team.join(', ')}. <a href="#collection" style="color:var(--blue)">Change it</a></p>
    <div class="grid">${card('AI rival', '<p class="muted">A random team of four.</p><button class="special" data-new="rival">Start battle</button>')}
    ${BEATEN.map(n => card(n, `<button data-new="${n}">Rematch ${n}</button>`)).join('')}
    ${card('The story so far', '<button data-new="resume">Story battle against Gary, at Umbreon’s Dark Pulse</button>')}</div>`],
  history: ['History', () => `<h1>Battle history</h1><div class="grid">${records.map(r => card(esc(r.foe), esc(r.result))).join('')}
    ${card('Gary · Indigo Plateau', state.foe === 'Gary' && state.over ? (state.over === 'win' ? 'Victory' : 'Defeat') : 'Blastoise, Arcanine and Electivire defeated by Vaporeon')}
    ${card('Kiawe · Alola', 'Turtonator defeated by Charizard’s Firefly')}${card('Gary’s Arcanine', 'One hit: Ocean Storm Frenzy, 150 damage')}
    ${BEATEN.map(n => card(n, 'Victory (earlier adventure)')).join('')}</div>`],
  story: ['Story', () => `<h1>The adventure so far</h1>${STORY.map((s,i) => card(`${i+1}. ${s[0]}`, s[1])).join('<br>')}`]
};

function battlePage() {
  const s = state, me = s.team[s.active];
  const buttons = thinking ? `<p class="alert">${esc(s.foe)} is thinking…</p>` : s.over ? '' : `
    <div class="row">${POKEMON[me.name].moves.map(x => `<button class="${x.special ? 'special' : ''}" data-move="${x.name}" ${!me.hp || (s.hard && x.special && s.used.includes(me.name + ':' + x.name)) ? 'disabled' : ''}>${x.name} (${x.dmg})</button>`).join('')}</div>
    <div class="row"><button data-do="dodge" ${me.hp ? '' : 'disabled'}>💨 Dodge</button><button data-do="brace" ${me.hp ? '' : 'disabled'}>🛡️ Brace</button><button data-do="again" ${s.last ? '' : 'disabled'}>🔁 Again</button></div>
    <div class="row">${s.team.map(p => `<button data-switch="${p.name}" ${!p.hp || p === me ? 'disabled' : ''}>${p.name} ${p.hp}</button>`).join('')}</div>
    <form class="row" id="cmd"><input id="text" placeholder="Or type: dodge with quick attack" aria-label="Battle command"><button>Go!</button></form>`;
  return `<h1>${esc(player || 'You')} vs ${esc(s.foe)}</h1><div id="stage"></div>
    <p class="muted">${esc(s.foe)}: ${s.foes.map(f => f.hp ? '🔴' : '⚫').join(' ')}</p>
    <div class="field">${hp(me)}${hp(s.foes[s.idx])}</div>
    ${s.over ? `<div class="alert">${s.over === 'win' ? '🏆 VICTORY!' : '💫 DEFEAT'}</div>` : s.incoming ? `<div class="alert">⚠️ Incoming: ${s.incoming[0]} (${s.incoming[1]} damage)</div>` : ''}
    ${buttons}<div class="row"><button data-overrule ${undo ? '' : 'disabled'}>↩️ Overrule: take back the last turn</button></div>
    <p class="muted">Your word is final. Type anything, such as “no, that missed, I jumped over it”, and ${esc(s.foe)} will play along. ${esc(note)}</p><div class="card" id="log" aria-live="polite">${s.log.map(l => `<p>${esc(l)}</p>`).join('')}</div>
    <p class="row"><a href="#new"><button>🆕 Start new game</button></a></p>
    <label><input type="checkbox" id="hard" ${s.hard ? 'checked' : ''}> Challenge mode (dodges work 70% of the time, each special once)</label>`;
}

function applyOwners() {
  for (const n of UNASSIGNED) {
    for (const p of Object.values(POKEMON)) p.moves = p.moves.filter(x => x.name !== n);
    if (POKEMON[owners[n]]) POKEMON[owners[n]].moves.push({ name:n, dmg:100, special:true });
  }
}

async function askRival(said, result, talk = false) {
  const id = ++battleId, s = state, foe = s.foes[s.idx], me = s.team[s.active];
  const moves = s.incoming ? foeMoves(foe.name) : [];
  const alive = list => list.filter(p => p.hp).map(p => p.name);
  thinking = true; render();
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
  if (id === battleId) { thinking = false; note = problem ? `AI offline (${problem}): using built-in replies.` : ''; render(); }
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
  if (!wasOver && state.over) { records.unshift({ foe:state.foe, result: state.over === 'win' ? 'Victory' : 'Defeat' }); store.set('records', records); }
  store.set('battle', state);
  render();
  if (!ok) return;
  arena.turn({ move:action.move, attacker:POKEMON[state.team[state.active].name].type,
    dealt:before[idx] - state.foes[idx].hp, taken:mine[state.active] - state.team[state.active].hp,
    foeType:POKEMON[state.foes[idx].name].type, special:POKEMON[state.team[active].name].moves.find(x => x.name === action.move)?.special });
  askRival(said || action.move || action.type, state.log.slice(logged).join('\n'));
}

function render() {
  const page = PAGES[location.hash.slice(1)] ? location.hash.slice(1) : 'home';
  $('nav').innerHTML = Object.entries(PAGES).map(([k,[label]]) => `<a href="#${k}" class="${k === page ? 'on' : ''}">${label}</a>`).join('');
  $('app').innerHTML = PAGES[page][1]();
  if (page === 'battle') arena.show($('stage'), POKEMON[state.team[state.active].name].type, POKEMON[state.foes[state.idx].name].type);
  if ($('log')) $('log').scrollTop = $('log').scrollHeight;
}

document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if ('overrule' in d) {
    if (!undo) return;
    state = JSON.parse(undo); undo = null; battleId++; thinking = false;
    state.log.push('↩️ Overruled! The last turn is taken back. Your move.');
    store.set('battle', state); note = ''; return render();
  }
  if (d.move) play({ type:'attack', move:d.move });
  else if (d.switch) play({ type:'switch', name:d.switch });
  else if (d.do) play(d.do === 'again' ? state.last : { type:d.do });
  else if (d.new) {
    if (!state.over && !confirm('Start a new game? The current battle will be replaced.')) return;
    state = d.new === 'resume' ? garyBattle() : newGame(d.new, team, rival);
    undo = null;
    battleId++; thinking = false;
    store.set('battle', state); note = ''; location.hash = '#battle';
  } else if (d.team) {
    if (team.includes(d.team)) { if (team.length > 1) team = team.filter(n => n !== d.team); }
    else if (team.length < 6) team = [...team, d.team];
    else return alert('Your team is full. Remove someone first.');
    store.set('team', team); render();
  }
});
document.addEventListener('submit', e => { e.preventDefault(); const said = $('text').value; play(parse(state, said), said); $('text')?.focus(); });
document.addEventListener('change', e => {
  if (e.target.id === 'player') { player = e.target.value.trim(); store.set('player', player); }
  if (e.target.id === 'rival') { rival = e.target.value.trim() || 'AI Rival'; store.set('rival', rival); }
  if (e.target.id === 'hard') { state.hard = e.target.checked; store.set('battle', state); render(); }
  if (e.target.dataset.owner) { owners[e.target.dataset.owner] = e.target.value; store.set('owners', owners); applyOwners(); render(); }
});
window.addEventListener('hashchange', render);
if (!player && !location.hash) location.hash = '#new';
applyOwners();
render();
