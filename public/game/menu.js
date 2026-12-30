// Every page of the menu.
import * as world from '../js/world.js';
import { portrait } from '../js/arena.js';
import {
  $,
  COLOUR,
  bar,
  coin,
  esc,
  gear,
  hpOf,
  levelOf,
  mine,
  persist,
  pic,
  save,
  ui,
  fullHp,
  starsOf
} from './state.js';
import { fillBoard, jobCount, jobReady, perks, tier } from './prizes.js';
import { chapter, gateOpen } from './chapters.js';
import { nextStep, whoIs } from './quests.js';
import { canEnterCup, nth, teamFor, who as leagueWho } from './league.js';

const card = (h, body) => `<div class="card"><h3>${h}</h3>${body}</div>`;
// Help tables are built from the rules themselves, so they are always right.
const typeChip = t => `<span class="type" style="--c:${TYPES[t][1]}">${t}</span>`;
const typeChart = () =>
  `<div class="rules">${Object.keys(TYPES)
    .map(t => {
      const beats = STRONG[t] || [],
        losesTo = Object.keys(STRONG).filter(x => STRONG[x].includes(t));
      return `<div>${typeChip(t)}<span>${beats.length ? `Strong against ${beats.map(typeChip).join(' ')}` : 'Not strong or weak against anything'}${losesTo.length ? `<br>Watch out for ${losesTo.map(typeChip).join(' ')}` : ''}${EFFECT_OF[t] ? `<br><small>Can leave a foe ${EFFECTS[EFFECT_OF[t]].name.toLowerCase()}</small>` : ''}</span></div>`;
    })
    .join('')}</div>`;
const leanChart = () =>
  `<div class="rules">${Object.keys(GROWN)
    .map(t => {
      const lands = Object.keys(LAND_TYPE)
        .filter(z => LAND_TYPE[z] === t)
        .map(z =>
          z === 'stadium'
            ? 'the Grand Stadium'
            : ZONES[z]?.name || (save.found.includes(z) ? AREAS[z].name : 'a far land')
        );
      return `<div>${typeChip(t)}<span>${t === 'Dark' ? 'Win anywhere at night' : `Win in ${lands.join(' or ')}`}, or beat ${t} creatures</span></div>`;
    })
    .join('')}</div>`;

const normalHelp = () =>
  `<h2>Normal creatures</h2><p>A Normal creature, like a wild Tumblekin or one you invent, can become <b>any other type</b>. Its adventures decide which ones you can choose from.</p><ol class="steps"><li><b>Every win counts.</b> It leans towards the land it won in, and towards the type it beat. It has to be in your team and still standing.</li><li><b>Watch it lean.</b> The Team page shows the types it leans towards most.</li><li><b>It gets ready</b> at level ${AWAKEN.level}, or from level ${AWAKEN.tough} straight after a tough battle: a guardian, a story boss, or anyone at least 4 levels above it.</li><li><b>You choose</b> from the types it leans towards most, or say “Not yet” and be asked again after it next levels up. The change is for good!</li></ol><p class="muted">An invented creature keeps its name, its shape and its first two attacks, and learns two new ones. A Tumblekin turns into one of nine new creatures.</p>${leanChart()}`;

// What a Normal creature is on its way to becoming.
const leaning = n => {
  const points = save.paths[n] || {},
    top = Object.keys(GROWN)
      .filter(t => points[t])
      .sort((a, b) => points[b] - points[a])
      .slice(0, 2);
  return `${top.length ? `Leaning towards ${top.join(' and ')}` : 'Could become anything'} · changes from level ${AWAKEN.level}, or sooner after a tough battle`;
};
const starLine = n => {
  const have = starsOf(n),
    p = starProgress(save.mastery[n]?.xp),
    gifts = Object.keys(STAR_GIFTS)
      .map(k => [STAR_GIFTS[k].name, save.mastery[n]?.picks.filter(x => x === k).length])
      .filter(g => g[1])
      .map(([name, c]) => `${name} ${c}`)
      .join(', ');
  return `<div class="stars">${'★'.repeat(have)}<i>${'★'.repeat(MAX_STARS - have)}</i></div>${p.need ? `<div class="bar"><i style="width:${(p.xp / p.need) * 100}%;background:var(--gold)"></i></div><small>${p.need - p.xp} XP to the next star</small>` : '<small>Fully mastered!</small>'}${gifts ? `<small>${gifts}</small>` : ''}`;
};
const critter = (n, extra = '') => {
  const lv = levelOf(n),
    p = KINDS[n],
    xp = save.xp[n] || 0;
  return `<div class="creature" style="--c:${COLOUR(n)}"><div class="pic">${pic(n)}</div><h3>${esc(n)}<span class="type">${p.type}</span></h3><small>Lv ${lv} · ${hpOf(n)}/${fullHp(n)} HP</small>${bar(hpOf(n), fullHp(n))}${lv >= TOP_LEVEL ? starLine(n) : `<small>${xpNeeded(lv) - xp} XP to level ${lv + 1}${p.grows ? ` · grows at ${p.grows[1]}` : ''}</small>`}${p.type === 'Normal' ? `<small>${leaning(n)}</small>` : ''}${save.worn[n] ? `<small style="color:${tier(save.worn[n])[1]}">Wearing ${esc(save.worn[n])}</small>` : ''}${extra}</div>`;
};
// Everything there is to do, with progress.
function goals() {
  const all = Object.keys(CREATURES).filter(n => CREATURES[n].rare !== 'story'),
    own = n => save.caught.includes(n),
    wins = new Set(save.records.filter(r => r.result === 'Victory').map(r => r.foe)),
    lands = Object.keys(ZONES),
    legends = lands.map(z => ZONES[z].legend).filter(Boolean),
    rare = Object.values(VISITS);
  return [
    ['Finish The Broken Skybell', save.story.step, CHAPTERS.length, chapter()?.goal || 'You did it!', 'story'],
    [
      'Visit the far lands',
      Object.keys(AREAS).filter(a => save.found.includes(a)).length,
      4,
      'Beat a land’s guardian to open its old gate.',
      'map'
    ],
    [
      'Calm the giants',
      (save.giants || []).length,
      Object.keys(GIANTS).length,
      'Alone or with a friend, on the Two players page.',
      'together'
    ],
    [
      'Explore all the lands',
      lands.filter(z => save.found.includes(z)).length,
      lands.length,
      'Follow the paths out of town in each direction.',
      'map'
    ],
    [
      'Win the guardians’ emblems',
      save.emblems.length,
      4,
      'One guardian lives in each wild land. Work out their trick!',
      'guide'
    ],
    [
      'Reach the Master Eight',
      save.league ? Math.min(92, 100 - save.league.best) : 0,
      92,
      'Climb the Skybell League from number 100.',
      'league'
    ],
    [
      'Beat the Grey Lantern',
      save.league?.titles ? 1 : 0,
      1,
      'Win the Masters Tournament and see who is behind the mask.',
      'league'
    ],
    ['Win the Grand Cup', save.cup ? 1 : 0, 1, 'Earn all four emblems, then go to the stadium.', 'battles'],
    [
      'Finish the quests',
      Object.values(save.quests).filter(q => q === 'done').length,
      Object.keys(QUESTS).length,
      'Talk to people with a gold !',
      'quests'
    ],
    [
      'Reach the top rank',
      Math.min(save.jobsDone, 40),
      40,
      'Finish bounties from the board by the fountain. You’ll become a Legend!',
      'bounties'
    ],
    [
      'Collect every charm',
      save.charms.length,
      Object.keys(CHARMS).length,
      'Prizes from bounties, guardians and rare visitors.',
      'charms'
    ],
    [
      'Meet the rare visitors',
      rare.filter(v => save.rares.includes(v.name)).length,
      rare.length,
      'When the alarm sounds, follow the arrow before they leave.',
      'collection'
    ],
    [
      'Learn their moves',
      save.scrolls.length,
      rare.length,
      'Catch or beat a visitor, or make friends with it. Then teach its move to anyone.',
      'moves'
    ],
    [
      'Catch every creature',
      all.filter(own).length,
      all.length,
      'Look in tall grass and caves, by day and by night. Some have to be grown.',
      'collection'
    ],
    [
      'Befriend the legends',
      legends.filter(own).length,
      legends.length,
      'Beat a land’s guardian and look for golden sparkles.',
      'collection'
    ],
    [
      'Open the treasure chests',
      save.chests.length,
      CHESTS.length,
      'Behind buildings, on islands, in caves and in the lava lake.',
      'map'
    ],
    [
      'Solve the caves',
      save.caves.length,
      Object.keys(CAVES).length,
      'Touch the crystals in order. Count the little lights.',
      'map'
    ],
    [
      'Beat the champions again',
      BEATEN.filter(n => wins.has(n)).length,
      BEATEN.length,
      'Rematches are on the Battles page.',
      'battles'
    ],
    [
      'Buy every upgrade',
      Object.keys(GEAR).reduce((n, k) => n + gear(k), 0),
      Object.values(GEAR).reduce((n, g) => n + g.max, 0),
      'Save up coins for Pennywhistle’s Shop.',
      'bag'
    ],
    [
      'Reach level 100',
      Math.max(1, ...mine().map(levelOf)),
      TOP_LEVEL,
      'Tougher battles give more XP. Level cakes help.',
      'team'
    ],
    [
      'Fully master a creature',
      Math.max(0, ...mine().map(starsOf)),
      MAX_STARS,
      'Creatures at level 100 earn stars. Each one is a choice!',
      'team'
    ]
  ];
}
const KIND_TEXT = {
  safe: ['Safe match', 'Win to go up one place'],
  fair: ['Fair match', 'Win to take their place'],
  bold: ['Bold match', 'A big jump if you win!'],
  promotion: ['Promotion match', 'Win to move up a class. The whole stadium will be watching!'],
  family: ['Family match', 'Take turns on this computer']
};
const badge = c => `<b class="class" style="--c:${c.colour}">${c.name}</b>`;
function bracket(L) {
  const cup = L.cup;
  return `<div class="bracket">${[8, 4, 2, 1]
    .map(
      (n, i) =>
        `<div><small>${ROUNDS[i] || 'Champion'}</small>${Array.from({ length: n }, (_, k) => {
          const id = cup.rounds[i]?.[k];
          return `<span class="${id === 'me' ? 'me' : ''}">${id ? (id === 'me' ? esc(save.player || 'You') : esc(leagueWho(id).name)) : '?'}</span>`;
        }).join('')}</div>`
    )
    .join('')}</div>`;
}
function leaguePage() {
  const L = save.league;
  if (!L)
    return `<h2>The Skybell League</h2><p>One hundred trainers. One ladder. Nobody has beaten number one, <b>${LANTERN}</b>, and nobody knows who is behind the mask.</p><div class="grid">${LEAGUE_CLASSES.map(c => card(badge(c), `<p>Places ${c.from} to ${c.to}</p><p class="muted">Up to ${c.size} creature${c.size > 1 ? 's' : ''} each</p>`)).join('')}</div><p class="muted">Everyone starts at number 100. Opponents are matched to your level. Losing only costs a couple of places, and your team is never worn out by a league match.</p><button class="gold" data-enterleague>Enter the league</button>`;
  const rank = rankIn(L),
    c = classOf(rank),
    size = kind => matchSize(kind === 'promotion' ? rank - 1 : rank, save.team.length),
    row = id => {
      const at = rankIn(L, id),
        w = id === 'me' ? { name: save.player || 'You', type: '' } : leagueWho(id);
      return `<li class="${id === 'me' ? 'me' : ''}"><b>${at}</b><span>${esc(w.name)}</span><small>${id === 'me' ? 'That’s you!' : w.type}</small></li>`;
    },
    around = L.order.slice(Math.max(0, rank - 5), rank + 3),
    next = LEAGUE_CLASSES[LEAGUE_CLASSES.indexOf(c) + 1];
  const matches = L.cup
    ? `<h3>Masters Tournament</h3>${bracket(L)}<div class="card job ready"><h3>${ROUNDS[L.cup.rounds.length - 1]}: ${esc(leagueWho(cupRival(L.cup)).name)}</h3><p>“${esc(leagueWho(cupRival(L.cup)).line)}”</p><button class="gold" data-match="${cupRival(L.cup)}:cup">Battle!</button></div>`
    : `${rank <= 8 ? `<div class="card job ready"><h3>The Masters Tournament</h3><p>You’re one of the Master Eight! Win three matches in a row, and the last one is against ${LANTERN}.</p>${L.rest ? '<p class="muted">Win one more league match to enter again.</p>' : ''}<button class="gold" data-entercup ${canEnterCup() ? '' : 'disabled'}>Enter the tournament</button></div>` : ''}<h3>Choose your next match</h3><div class="grid jobs">${L.cards
        .map(m => {
          const w = leagueWho(m.id),
            [title, text] = KIND_TEXT[m.kind];
          return `<div class="card job ${m.kind === 'promotion' ? 'ready' : ''}"><small>${title}</small><h3>${nth(rankIn(L, m.id))} · ${esc(w.name)}</h3><p>“${esc(w.line)}”</p><p class="muted">Likes ${w.type} creatures · ${w.home === 'stadium' || m.kind === 'promotion' ? 'Grand Stadium' : ZONES[w.home].name}<br>${m.kind === 'family' || m.id === 'fam' ? '3 creatures each, all level 50' : `${size(m.kind)} creature${size(m.kind) > 1 ? 's' : ''} each`} · ${text}</p><button class="gold" data-match="${m.id}:${m.kind}">Battle!</button></div>`;
        })
        .join('')}</div>`;
  return `<h2>The Skybell League</h2><div class="league-top" style="--c:${c.colour}"><strong>${nth(rank)}</strong><div>${badge(c)}<p>Season ${L.season} · ${L.wins} won, ${L.losses} lost · best ${nth(L.best)}${L.titles ? ` · World Champion × ${L.titles}` : ''}</p><p class="muted">${next ? `${rank - next.from} more place${rank - next.from === 1 ? '' : 's'} to ${next.name}` : 'The top class of all'}</p></div></div>
    <p class="muted">The first creatures in your team are the ones who fight: ${teamFor(rank).map(esc).join(', ')}. Change the order on the Team page.</p>${matches}
    <h3>The ladder</h3><div class="ladders"><ol class="ladder">${L.order.slice(0, 8).map(row).join('')}</ol><ol class="ladder">${around.map(row).join('')}</ol></div>
    <h3>Hall of fame</h3>${L.hall.length ? `<div class="grid">${L.hall.map(h => card(`Season ${h.season}`, `<div class="famous">${h.team.map(p => `${KINDS[p.name] ? pic(p.name) : ''}`).join('')}</div><p class="muted">${h.team.map(p => `${esc(p.name)} (${p.lv})`).join(', ')}</p>`)).join('')}</div>` : '<p class="muted">Your winning team will be remembered here.</p>'}
    <h3>Family rival</h3><p class="muted">Give somebody at home a place on the ladder. You’ll battle them on this computer, three creatures each.</p><div class="card"><label>Their name <input id="famname" maxlength="14" value="${esc(L.family?.name || '')}" placeholder="Dad"></label><div class="row">${[
      0, 1, 2
    ]
      .map(
        k =>
          `<select id="fam${k}" aria-label="Creature ${k + 1}">${familyPool()
            .map(
              (n, i) =>
                `<option ${L.family ? (L.family.team[k] === n ? 'selected' : '') : i === k + 2 ? 'selected' : ''}>${esc(n)}</option>`
            )
            .join('')}</select>`
      )
      .join('')}</div><button data-family>${L.family ? 'Update' : 'Join the ladder'}</button></div>`;
}
const familyPool = () =>
  Object.keys(CREATURES)
    .filter(n => CREATURES[n].stage === 2 && !CREATURES[n].rare)
    .concat(HERO_TEAM);
const PAGES = {
  league: ['League', leaguePage],
  todo: [
    'To do',
    () => {
      const list = goals(),
        done = list.filter(g => g[1] >= g[2]).length,
        all = Math.round((list.reduce((n, g) => n + Math.min(1, g[1] / g[2]), 0) / list.length) * 100),
        v = world.visiting();
      return `<h2>Things to do</h2>${v ? `<div class="card alertcard"><h3>${esc(v.warn)}</h3><p>${v.name} is visiting ${esc(v.where)}. Close this and follow the arrow!</p></div>` : ''}<p>${done} of ${list.length} finished · ${all}% of the adventure</p><div class="bar big"><i style="width:${all}%"></i></div><div class="todo">${list
        .sort((a, b) => (a[1] >= a[2]) - (b[1] >= b[2]))
        .map(
          ([t, n, of, how, page]) =>
            `<button data-menu="${page}" class="${n >= of ? 'done' : ''}"><span><b>${n >= of ? '✓ ' : ''}${t}</b><small>${how}</small></span><span class="count">${n} / ${of}</span><div class="bar"><i style="width:${Math.min(100, (n / of) * 100)}%"></i></div></button>`
        )
        .join('')}</div>`;
    }
  ],
  team: [
    'Team',
    () =>
      `<h2>My team</h2><p class="muted">The first one walks with you and starts each battle.</p><div class="grid">${save.team.map((n, i) => critter(n, `<div class="row">${i ? `<button data-first="${esc(n)}">Put first</button>` : ''}<button data-team="${esc(n)}" ${save.team.length < 2 ? 'disabled' : ''}>Rest</button></div>`)).join('')}</div>`
  ],
  collection: [
    'Collection',
    () => {
      const own = mine(),
        all = Object.keys(CREATURES).filter(n => CREATURES[n].rare !== 'story'),
        have = all.filter(n => save.caught.includes(n)).length;
      return `<h2>Collection</h2><p class="muted">Wild creatures found: ${have} of ${all.length}. ${save.gifts.length ? 'Given away: ' + save.gifts.map(esc).join(', ') + '.' : ''}</p><div class="grid">${own.map(n => critter(n, `${KINDS[n].text ? `<small>${esc(KINDS[n].text)}</small>` : ''}<button data-team="${esc(n)}" ${!save.team.includes(n) && save.team.length > 5 ? 'disabled' : ''}>${save.team.includes(n) ? 'Rest' : 'Add to team'}</button>`)).join('')}${all
        .filter(n => !own.includes(n))
        .map(
          n =>
            `<div class="creature unknown" style="--c:#aab3cf"><div class="pic">${pic(n)}</div><h3>${save.seen.includes(n) ? n : '???'}</h3><small>${
              Object.values(ZONES)
                .filter(z => z.wild.includes(n) || z.legend === n)
                .map(z => z.name)
                .join(', ') ||
              (KINDS[n].rare
                ? 'A rare visitor. Watch for the warning!'
                : CREATURES[n].form
                  ? `Help a ${CREATURES[n].form} become ${KINDS[n].type}`
                  : 'Grow one to find it')
            }</small></div>`
        )
        .join('')}</div>`;
    }
  ],
  bounties: [
    'Bounties',
    () => {
      fillBoard();
      const r = rankOf(save.jobsDone),
        next = RANKS[r + 1],
        jobCard = (j, i) => {
          const ok = jobReady(j),
            where =
              j.kind === 'bring'
                ? zonesOf(j.target)
                    .map(z => z.name)
                    .join(' or ')
                : '';
          return `<div class="card job ${ok ? 'ready' : ''}"><div class="jobtop">${j.kind === 'bring' ? `<img src="${portrait(j.target)}" alt="">` : ''}<h3>${j.kind === 'bring' ? `Bring a ${esc(j.target)}` : j.kind === 'loot' ? `${j.need} × ${esc(j.target)}` : `Beat ${j.need} ${esc(j.target)} creatures`}</h3></div><p>“${esc(j.ask)}”</p><small>${esc(j.from)}${where ? ` · Lives in ${where}` : ''}</small><div class="bar"><i style="width:${(jobCount(j) / j.need) * 100}%"></i></div><p>${jobCount(j)} of ${j.need}</p><p><b>Prize:</b> ${coin(j.coins)}${j.charm ? ` and <b style="color:${tier(j.charm)[1]}">${esc(j.charm)}</b><br><small>${tier(j.charm)[0]} charm: ${perks(j.charm)}</small>` : ' and 3 star orbs'}</p><div class="row"><button class="gold" data-claim="${i}" ${ok ? '' : 'disabled'}>${j.kind === 'bring' && ok ? `Hand it over (Lv ${levelOf(j.target)})` : 'Claim prize'}</button><button class="slim" data-swapjob="${i}" ${save.coins < 20 ? 'disabled' : ''}>Swap · 20</button></div></div>`;
        };
      return `<h2>Bounty board</h2><p>Your rank: <b>${RANKS[r][1]}</b> · ${save.jobsDone} finished${next ? ` · ${next[0] - save.jobsDone} more to become ${next[1]}` : ''}</p><p class="muted">Three jobs at a time, and there are always more. A higher rank brings better prizes.</p><div class="grid jobs">${save.jobs.map(jobCard).join('')}</div>`;
    }
  ],
  maker: [
    'My creatures',
    () =>
      `<h2>Creatures I invented</h2><p class="muted">Build one from parts, give it a name and attacks, then go and meet it in the wild.</p><button class="gold" data-maker>Make a new creature</button><div class="grid">${save.made.map(m => `<div class="creature" style="--c:${COLOUR(m.name)}"><div class="pic">${pic(m.name)}</div><h3>${esc(m.name)}<span class="type">${m.type}</span></h3><small>${KINDS[m.name].moves.map(v => esc(v.name)).join(', ')}</small><p class="muted">${save.caught.includes(m.name) ? 'It’s your friend!' : `Waiting for you in ${ZONES[m.zone].name}`}</p><div class="row">${save.caught.includes(m.name) ? '' : `<button data-callmade="${esc(m.name)}">Go and find it</button>`}<button data-unmake="${esc(m.name)}">Delete</button></div></div>`).join('')}</div>`
  ],
  charms: [
    'Charms',
    () => {
      const all = Object.keys(CHARMS),
        mine_ = all.filter(c => save.charms.includes(c));
      return `<h2>Charms and loot</h2><p class="muted">Each creature can wear one charm. Win them from bounties, guardians and rare visitors.</p><div class="grid">${
        mine_
          .map(
            c =>
              `<div class="card charm" style="--r:${tier(c)[1]}"><small>${tier(c)[0]}</small><h3>${c}</h3><p>${perks(c)}</p><select data-wear="${esc(c)}" aria-label="Who wears ${esc(c)}"><option value="">Nobody</option>${mine()
                .map(n => `<option ${save.worn[n] === c ? 'selected' : ''}>${esc(n)}</option>`)
                .join('')}</select></div>`
          )
          .join('') || '<p class="muted">None yet. Try the bounty board by the fountain!</p>'
      }</div><h3>Found ${mine_.length} of ${all.length} charms</h3><h3>Materials</h3><div class="grid">${Object.entries(
        LOOT
      )
        .map(([t, n]) => card(`${n} × ${save.loot[n] || 0}`, `<p class="muted">Dropped by ${t} creatures</p>`))
        .join('')}</div>`;
    }
  ],
  quests: [
    'Quests',
    () => {
      const line_ = ([id, q]) => {
          const st = save.quests[id];
          return `<div class="card ${st === 'done' ? 'done' : ''}"><h3>${st ? esc(q.title) : 'Someone needs help'}</h3><p class="muted">${st === 'done' ? 'Finished' : st === 'ready' ? `Go back and tell ${esc(whoIs(q.from))}` : st ? esc(q.hint) : `Talk to ${esc(whoIs(q.from))}`}</p>${st === 'on' ? `<button data-track="${id}">${nextStep()?.id === id ? 'Arrow is on this' : 'Point the arrow here'}</button>` : ''}</div>`;
        },
        rank = ([id]) => ({ ready: 0, on: 1, done: 3 })[save.quests[id]] ?? 2;
      return `<h2>Quests</h2><p class="muted">Finished ${Object.values(save.quests).filter(x => x === 'done').length} of ${Object.keys(QUESTS).length} · Treasure chests ${save.chests.length} of ${CHESTS.length} · Caves opened ${save.caves.length} of ${Object.keys(CAVES).length}</p><div class="grid">${Object.entries(
        QUESTS
      )
        .sort((a, b) => rank(a) - rank(b))
        .map(line_)
        .join('')}</div>`;
    }
  ],
  bag: [
    'Bag',
    () => {
      const row = n => card(`${SHOP[n].name} × ${save[n]}`, `<p class="muted">${SHOP[n].text}</p>`),
        sick = save.team.filter(n => hpOf(n) < fullHp(n));
      return `<h2>Bag</h2><p>${coin(save.coins)}</p><h3>Heal your team</h3>${sick.length ? `<div class="grid">${sick.map(n => critter(n, `<div class="row">${hpOf(n) ? `<button data-use="potions:${esc(n)}" ${save.potions ? '' : 'disabled'}>Potion</button><button data-use="megas:${esc(n)}" ${save.megas ? '' : 'disabled'}>Mega</button>` : `<button data-use="berries:${esc(n)}" ${save.berries ? '' : 'disabled'}>Sunberry</button>`}</div>`)).join('')}</div>` : '<p class="muted">Everyone is on full health.</p>'}<p class="muted">Nurse Pippa, by Champion Hall, heals everyone for free.</p><h3>Items</h3><div class="grid">${Object.keys(SHOP).map(row).join('')}</div>`;
    }
  ],
  shop: [
    'Shop',
    () => {
      const buy = (attr, item, extra, price, off) =>
        card(
          item.name,
          `<p class="muted">${item.text}</p>${extra}<button class="gold" ${attr} ${off || save.coins < price ? 'disabled' : ''}>${off || `Buy · ${price} coins`}</button>`
        );
      return `<h2>Pennywhistle’s Shop</h2><p>${coin(save.coins)}</p><h3>Items</h3><div class="grid">${Object.entries(
        SHOP
      )
        .map(([k, i]) => buy(`data-buy="${k}"`, i, `<p>You have ${save[k]}</p>`, i.price))
        .join('')}</div><h3>Upgrades that last forever</h3><div class="grid">${Object.entries(GEAR)
        .map(([k, g]) => {
          const lv = gear(k);
          return buy(
            `data-gear="${k}"`,
            g,
            `<p class="pips">${'<i class="on"></i>'.repeat(lv)}${'<i></i>'.repeat(g.max - lv)}</p>`,
            g.price * (lv + 1),
            lv >= g.max ? 'Fully upgraded' : ''
          );
        })
        .join(
          ''
        )}</div><h3>${CAKE.name} · ${CAKE.price} coins</h3><p class="muted">${CAKE.text}</p><div class="four">${save.team.map(n => `<button class="pick" data-cake="${esc(n)}" ${save.coins < CAKE.price ? 'disabled' : ''}>${pic(n)}<span>${esc(n)}<small>Lv ${levelOf(n)}</small></span></button>`).join('')}</div>`;
    }
  ],
  map: [
    'Map',
    () => {
      const at = (x, z) => [(((x + 78) / 184) * 100).toFixed(1), (((z + 80) / 160) * 100).toFixed(1)],
        pin = (x, z, name, cls, attr = '') => {
          const [l, t] = at(x, z);
          return `<button class="pin ${cls}" style="left:${l}%;top:${t}%" ${attr}><i></i><span>${esc(name)}</span></button>`;
        },
        h = world.whereAmI(),
        here = h.inside ? null : h,
        spots = { meadow: [0, 7], forest: [-54, 2], beach: [46, -3], volcano: [0, 55], frost: [0, -55] };
      return `<h2>Map</h2><p class="muted">Tap a place you’ve found to travel there. A <b>?</b> is somewhere you haven’t discovered yet.</p><div class="map"><div class="land"></div>${Object.entries(
        spots
      )
        .map(([z, [x, y]]) =>
          save.found.includes(z)
            ? pin(x, y, z === 'meadow' ? 'Town' : ZONES[z].name, 'zone', `data-travel="${x},${y}"`)
            : pin(x, y, '?', 'zone lost', 'disabled')
        )
        .join('')}${Object.entries(CAVES)
        .map(([id, c]) =>
          save.found.includes(id)
            ? pin(c.x, c.z, c.name, 'cave', `data-travel="${c.x},${c.z + 5}"`)
            : pin(c.x, c.z, '?', 'cave lost', 'disabled')
        )
        .join(
          ''
        )}${pin(-20, -15, 'Shop', 'spot', 'data-travel="-12,-9.5"')}${pin(4, -14, 'Nurse', 'spot', 'data-travel="-4,-8"')}${pin(17, 19, 'Stadium', 'spot', 'data-travel="16,20.5"')}${[
        [80, -14],
        [87, 24]
      ]
        .map(([x, z]) => pin(x, z, 'Island', 'isle', 'disabled'))
        .join(
          ''
        )}${here ? pin(here.x, here.z, 'You', 'you', 'disabled') : ''}</div><h3>Far lands</h3><div class="row">${Object.entries(
        AREAS
      )
        .map(
          ([id, a]) =>
            `<button data-far="${id}" ${save.found.includes(id) && gateOpen(id) ? '' : 'disabled'}>${save.found.includes(id) ? a.name : '???'}</button>`
        )
        .join('')}</div>`;
    }
  ],
  guide: [
    'Guide',
    () =>
      `<h2>How do I…?</h2><button class="gold" data-tourstart>Take the tour</button><div class="grid">${card('Heal a creature', '<p class="muted">Nurse Pippa heals everyone for free: she’s next to Champion Hall. You can also open your <b>Bag</b> any time, or use it in the middle of a battle.</p>')}${card('Level up', '<p class="muted">Win battles. Whoever is fighting gets full XP and the rest of the team gets half. Tougher opponents give more. Quests, big chests and Level cakes help too.</p>')}${card('Evolve', '<p class="muted">Young creatures grow into a new form at a certain level. The Team page tells you when. <b>Normal</b> creatures are different: you choose what they become. See below.</p>')}${card(
        'Go beyond level 100',
        `<p class="muted">At level 100 your creatures start earning <b>mastery stars</b>. There are five, and each takes longer than the last. You choose what every star brings: ${Object.values(
          STAR_GIFTS
        )
          .map(g => `<b>${g.name}</b> (${g.text.toLowerCase()})`)
          .join(', ')}. Stars circle your creature, three turn its outline gold, and five give it a halo.</p>`
      )}${card('Find tougher battles', `<p class="muted">The lands grow with your team, and get harder further from town: the meadow is gentlest, the snow is toughest, and the far lands are tougher still. Look out for <b>mighty</b> creatures. They’re huge, glow gold and carry better prizes. Pick Relaxed, Matched or Fierce on the Options page.</p>`)}${card('Get coins', '<p class="muted">Battles, quests and treasure chests. Guardians pay the most. Spend them at Pennywhistle’s Shop.</p>')}${card('Find new places', '<p class="muted">Follow the paths out of town: forest west, beach east, volcano south, snow north. Then look for three caves, two islands and a lava lake. Put a Water, Fire or Dragon creature first and tap <b>Ride</b>.</p>')}${card('Use the keyboard', '<p class="muted"><b>Walk</b> WASD or arrows, <b>Shift</b> to run. <b>E</b> talk or open, <b>R</b> ride, <b>J</b> things to do, <b>L</b> league, <b>O</b> bounties, <b>M</b> map, <b>B</b> bag, <b>Q</b> quests, <b>T</b> team, <b>Esc</b> menu. In battle press the <b>number</b> on a button, <b>T</b> to type, <b>C</b> to chain, <b>Space</b> for the timing ring and <b>Esc</b> to go back.</p>')}${card('Chain moves', '<p class="muted">Tap <b>Attack</b>, then <b>Chain moves</b>. Or tap <b>Say</b> and type it: “dodge then hydro beam”, “potion then attack”, “go Cragmaw, hammer tail”. Extra hits use power.</p>')}${card(
        'Beat a guardian',
        `<p class="muted">Each has a trick. ${Object.values(TRICKS)
          .map(t => `<b>${t.name}:</b> ${t.tip}`)
          .join(' ')}</p>`
      )}${card('Go through the old gates', '<p class="muted">Each wild land has a stone gate to a far land. <b>Beat that land’s guardian</b> and the gate opens. Then talk to the guardian again and choose <b>Take me to the gate</b>. Once you’ve been through, you can travel there from the Map page.</p>')}${card('Become World Champion', `<p class="muted">Enter the <b>Skybell League</b> from the menu, or ask Referee Mo at the Grand Stadium. Win matches to climb from 100th. At the top of each class, win a promotion match to move up. Challengers will come looking for you too! The top eight can enter the Masters Tournament.</p>`)}${card('Win prizes', '<p class="muted">Read the bounty board by the fountain. Bring people the creatures and materials they ask for, and win coins and charms. Give a charm to a creature on the Charms page to make it stronger.</p>')}${card('Follow the story', '<p class="muted">The arrow points to the next part unless you’re tracking a quest. Each guardian opens a gate to a new land. The Story page keeps every chapter.</p>')}${card('Play with someone', '<p class="muted">Open <b>Two players</b> in the menu to duel, or to face a giant side by side.</p>')}${card('Meet rare visitors', '<p class="muted">Every few minutes an alarm sounds and something rare arrives: from the sky, the sea, the lava, a blizzard or under the ground. You have about two minutes to reach it. Some will join you without a fight, and each one brings a new move.</p>')}${card('Find legends', '<p class="muted">Beat a land’s guardian and its legend appears nearby. Look for golden sparkles.</p>')}</div>${normalHelp()}<h2>Which type beats which?</h2><p class="muted">A strong attack does half as much damage again. Attacking a type that beats yours, or your own type, does less. Signature moves are never weakened.</p>${typeChart()}`
  ],
  battles: [
    'Battles',
    () =>
      `<h2>Choose a battle</h2><div class="grid">${card('The Grand Cup', `<p class="muted">${save.emblems.length < 4 ? `Earn all four emblems to enter (${save.emblems.length} of 4).` : 'Five creatures, level 58 to 65. Good luck!'}</p><button class="gold" data-guardian="cup" ${save.emblems.length < 4 ? 'disabled' : ''}>Enter the Cup</button>`)}${card(esc(save.rival), '<p class="muted">Your AI rival, with a random team of four.</p><button class="gold" data-new="rival">Battle</button>')}${card('The story battle', '<p class="muted">Jasper sends out Inkfeather. Ink Wave is on its way…</p><button class="gold" data-story>Play</button>')}${BEATEN.map(n => card(n, `<p class="muted">${REMATCH[n].join(', ')}</p><button data-new="${n}">Rematch</button>`)).join('')}</div>`
  ],
  moves: [
    'Moves',
    () =>
      `<h2>Battle guide</h2><p class="muted">The full list of which type beats which is on the <b>Guide</b> page.</p><div class="grid">${card('Lasting effects', '<p class="muted">Strong moves can leave one. <b>Burned</b> loses health each turn and hits softer. <b>Shocked</b> may miss a turn. <b>Asleep</b> and <b>Frozen</b> can’t fight back. <b>Cracked</b> takes extra damage. A potion clears yours.</p>')}${card('Timing', '<p class="muted">Tap as the ring meets the circle. A perfect dodge strikes back!</p>')}${card('Team up', '<p class="muted">With full power, once a battle, two of your team attack as one. The types you mix decide the move.</p>')}</div><h2>Signature moves</h2><p class="muted">They need a full power bar. Attack, dodge and brace to fill it.</p><div class="grid">${COMBOS.map(c => card(c[0], `<p>${c[1]} · ${c[3]} damage</p><p class="muted">${c[2]}</p>`)).join('')}${[
        ...UNASSIGNED,
        ...save.scrolls
      ]
        .map(n =>
          card(
            n,
            `<p class="muted">${UNASSIGNED.includes(n) ? 'Choose who knows it (100 damage).' : `From a rare visitor. Teach it to anyone (${SCROLL_POWER} damage).`}</p><select data-owner="${n}" aria-label="Owner of ${n}"><option value="">Nobody yet</option>${mine()
              .map(p => `<option ${save.owners[n] === p ? 'selected' : ''}>${esc(p)}</option>`)
              .join('')}</select>`
          )
        )
        .join('')}</div>`
  ],
  together: [
    'Two players',
    () => {
      const pool = [
          ...new Set([
            ...save.made.map(m => m.name),
            ...save.team,
            ...HERO_TEAM,
            ...mine(),
            ...Object.keys(KINDS).filter(
              n => KINDS[n].hero || (KINDS[n].original && KINDS[n].stage === 2 && !KINDS[n].boss && !KINDS[n].rare)
            )
          ])
        ],
        own = save.team,
        sel = (id, list, i) =>
          `<select id="${id}">${list.map((n, k) => `<option ${k === i % list.length ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`,
        giants = Object.entries(GIANTS).filter(([, g]) => !g.story || save.story.step > 9);
      return `<h2>Play together</h2><p class="muted">Two people, one laptop. Take turns with the keyboard or mouse, and tap the ring when it’s yours!</p><div class="grid jobs">${card('Duel each other', `<p class="muted">Everyone is level 50 with full health, so it’s fair. Pick three creatures each. Your team at home isn’t affected.</p><label>Player 1 <input id="p1" maxlength="14" value="${esc(save.player || 'Player 1')}"></label>${[0, 1, 2].map(k => sel(`d0${k}`, pool, k)).join('')}<label>Player 2 <input id="p2" maxlength="14" value="${esc(save.friend2 || 'Player 2')}"></label>${[0, 1, 2].map(k => sel(`d1${k}`, pool, k + 3)).join('')}<button class="gold" data-duel>Start the duel</button>`)}
      ${card(
        'Team up against a giant',
        `<p class="muted">One creature each from this adventure’s team, at their real levels. Guard, heal and attack together. You can play it alone too.</p><label>Giant ${sel(
          'gb',
          giants.map(g => g[0]),
          0
        )}</label><label>Player 1 ${sel('ga', own, 0)}</label>${own.length > 1 ? `<label>Player 2 <input id="gn" maxlength="14" value="${esc(save.friend2 || 'Player 2')}"></label>${sel('gc', own, 1)}` : '<p class="muted">Catch a second creature so a friend can join in.</p>'}<button class="gold" data-raid>Face the giant</button>`
      )}</div>`;
    }
  ],
  story: [
    'Story',
    () =>
      `<h2>The Broken Skybell</h2><div class="grid">${CHAPTERS.map((c, i) => (i < save.story.step ? card(`${i + 1}. ${c.title}`, `<p class="muted">Finished</p><button data-replay="${i}">Read it again</button>`) : i === save.story.step ? card(`${i + 1}. ${c.title}`, `<p>${esc(c.goal)}</p><button data-track="story">${save.track && save.track !== 'story' ? 'Point the arrow here' : 'The arrow is on this'}</button>`) : `<div class="card done"><h3>${i + 1}. ???</h3></div>`)).join('')}</div><h2>${save.fresh ? 'My pictures' : 'The adventure so far'}</h2>${ui.pictures.length ? `<div class="album">${ui.pictures.map(p => `<img src="pictures/${encodeURIComponent(p)}" alt="Adventure picture" loading="lazy">`).join('')}</div>` : '<p class="muted">Put your own pictures in the public/pictures folder and they will show up here.</p>'}${save.fresh ? '' : `<div class="grid">${STORY.map((s, i) => card(`${i + 1}. ${s[0]}`, `<p>${s[1]}</p>`)).join('')}</div>`}`
  ],
  records: [
    'Records',
    () =>
      `<h2>Battle records</h2><div class="grid">${save.records
        .slice(0, 40)
        .map(r => card(esc(r.foe), `<p>${esc(r.result)}</p>`))
        .join('')}${BEATEN.map(n => card(n, '<p>Victory (earlier adventure)</p>')).join('')}</div>`
  ],
  options: [
    'Options',
    () =>
      `<h2>Options</h2><div class="grid">${card('Names', `<label>You <input id="player" maxlength="20" value="${esc(save.player)}"></label><label>Your rival <input id="rival" maxlength="20" value="${esc(save.rival)}"></label>`)}${card('Challenge mode', `<p class="muted">Dodging can fail, so battles are harder.</p><button data-hard>${save.hard ? 'On' : 'Off'}</button>`)}${card('Keep your adventure safe', `<p class="muted">Your progress is stored only on this computer. Save a backup file now and then, just in case.</p><p class="muted">${save.backed ? 'Last backup: ' + new Date(save.backed).toLocaleDateString() : 'No backup yet.'}</p><div class="row"><button class="gold" data-backup>Save a backup</button><button data-restore>Load a backup</button></div>`)}${card('Picture quality', `<p class="muted">Auto adjusts to your computer. Choose Fast if the game feels jerky.</p><div class="row">${['auto', 'fast', 'best'].map(q => `<button data-quality="${q}" ${(save.quality || 'auto') === q ? 'disabled' : ''}>${q[0].toUpperCase() + q.slice(1)}</button>`).join('')}</div>`)}${card(
        'Difficulty',
        `<p class="muted">${CHALLENGE[save.challenge].text}</p><div class="row">${Object.entries(CHALLENGE)
          .map(([k, c]) => `<button data-level="${k}" ${save.challenge === k ? 'disabled' : ''}>${c.name}</button>`)
          .join('')}</div>`
      )}${card('Timed taps', `<p class="muted">Tap as the ring closes for stronger hits. Missing costs nothing.</p><button data-taps>${save.taps === false ? 'Off' : 'On'}</button>`)}${card('How to play', '<p class="muted">Walk with WASD, arrow keys or the joystick. Hold Shift to run. Drag to look around. Press E to talk, pet or open, and R to ride the first creature in your team. Water creatures cross the sea, Fire creatures cross lava, and dragons fly.</p>')}</div>`
  ]
};
export const redraw = () => {
  persist();
  const y = $('page').scrollTop;
  drawMenu();
  $('page').scrollTop = y;
};
export function drawMenu() {
  $('menu').hidden = !ui.tab;
  if (!ui.tab) return;
  $('tabs').innerHTML =
    Object.entries(PAGES)
      .filter(([k]) => k !== 'shop' || ui.tab === 'shop')
      .map(([k, [l]]) => `<button data-menu="${k}" class="${k === ui.tab ? 'on' : ''}">${l}</button>`)
      .join('') + '<button class="x" data-shut>Close</button>';
  $('page').innerHTML = PAGES[ui.tab][1]();
  const on = $('tabs').querySelector('.on');
  if (on) $('tabs').scrollLeft = on.offsetLeft - $('tabs').clientWidth / 2 + on.clientWidth / 2;
}
