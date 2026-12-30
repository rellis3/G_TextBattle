// Quests, rewards, and what the arrow points at.
import * as world from '../js/world.js';
import { touring } from '../js/tour.js';
import { sound } from '../js/audio.js';
import { $, earn, persist, save, squadNow, toast, ui, addStarXp } from './state.js';
import { storyTarget } from './chapters.js';
import { drawHud } from './hud.js';

export const questFor = who => Object.keys(QUESTS).find(id => QUESTS[id].from === who && save.quests[id] !== 'done');
export const parcelFor = who =>
  Object.keys(QUESTS).find(id => QUESTS[id].kind === 'deliver' && QUESTS[id].to === who && save.quests[id] === 'on');
export const ready_ = id => {
  if (save.quests[id] === 'on') {
    save.quests[id] = 'ready';
    persist();
    drawHud();
    toast(`${QUESTS[id].title}: done! Go back and tell ${whoIs(QUESTS[id].from)}.`);
  }
};
export const whoIs = id => {
  const p = world.placeOf(id);
  return p.role === 'friend' ? save.friends[Number(id.slice(-1)) - 1] : p.name;
};
export function reward({ orbs = 0, potions = 0, xp = 0, gold }) {
  const coins = earn(gold ? 250 : xp ? 150 : 60);
  save.orbs += orbs;
  save.potions += potions;
  const ups = [];
  if (xp)
    for (const p of squadNow()) {
      if (p.lv >= TOP_LEVEL) addStarXp(p.name, p.starXp + xp);
      const up = train(p, xp);
      save.level[p.name] = p.lv;
      save.xp[p.name] = p.xp;
      if (up) save.hp[p.name] = p.hp;
      if (up) ups.push(`${p.name} is now level ${p.lv}!`);
    }
  if (ups.length) sound('level');
  persist();
  drawHud();
  return [
    [`${coins} coins`, orbs && `${orbs} capture orbs`, potions && `${potions} potions`, xp && `${xp} XP for everyone`]
      .filter(Boolean)
      .join(', '),
    ...(ups.length > 2 ? [`${ups.length} of your team levelled up!`] : ups)
  ].join('\n');
}
// A caught creature may be just what somebody asked for.
export const checkCatch = n => {
  for (const [id, q] of Object.entries(QUESTS)) if (q.kind === 'catch' && KINDS[n].type === q.type) ready_(id);
};
export function nextStep() {
  // the job the arrow points at: a rare visitor first, then finished jobs
  const step = touring();
  if (step === 'walk' || step === 'grass' || step === 'meet') {
    const h = world.whereAmI(),
      [x, z] = [
        [-25, 5],
        [25, 5],
        [-6, 27],
        [13, -26]
      ].sort((a, b) => Math.hypot(a[0] - h.x, a[1] - h.z) - Math.hypot(b[0] - h.x, b[1] - h.z))[0];
    return { id: 'tour', text: 'Tall grass', at: { x, z } };
  }
  const v = world.visiting();
  if (v)
    return {
      id: 'visit',
      text: v.here ? (v.made ? `${v.name} is waiting` : `${v.name}! ${v.left}s left`) : 'Rare visitor coming!',
      at: v
    };
  const live = Object.keys(QUESTS).filter(id => ['on', 'ready'].includes(save.quests[id])),
    ready1 = live.find(i => save.quests[i] === 'ready');
  if (!ready1 && !(live.includes(save.track) && save.track !== 'story'))
    return storyTarget() || (live[0] ? stepFor(live[0]) : null);
  return stepFor(ready1 || save.track);
}
function stepFor(id) {
  const q = QUESTS[id];
  if (save.quests[id] === 'ready') return { id, text: `Tell ${whoIs(q.from)}`, at: world.placeOf(q.from) };
  if (q.kind === 'chest') {
    const c = CHESTS.find(x => x.id === q.chest);
    return { id, text: q.title, at: c.in ? CAVES[c.in] : c };
  }
  if (q.kind === 'collect') {
    const l = q.spots.filter((_, i) => !save.petals.includes(i)),
      h = world.whereAmI();
    l.sort((a, b) => Math.hypot(a[0] - h.x, a[1] - h.z) - Math.hypot(b[0] - h.x, b[1] - h.z));
    return { id, text: `Moonpetals ${save.petals.length} of ${q.need}`, at: l[0] && { x: l[0][0], z: l[0][1] } };
  }
  return {
    id,
    text: q.title,
    at: q.kind === 'find' ? { x: q.at[0], z: q.at[1] } : q.kind === 'deliver' ? world.placeOf(q.to) : null
  };
}
setInterval(() => {
  const el = $('goal')?.querySelector('.way');
  if (!el || ui.mode !== 'world') return;
  const n = nextStep(),
    inside = world.whereAmI().inside,
    h = n?.at && (inside || '') === (n.area || '') && world.heading(n.at);
  const words = n ? n.text + (h ? ` · ${h.far} steps` : '') : '';
  el.hidden = !n;
  if (el.lastElementChild.textContent !== words) el.lastElementChild.textContent = words;
  const s = el.firstElementChild;
  s.style.display = h ? '' : 'none';
  if (h) s.style.transform = `rotate(${180 - (h.turn * 180) / Math.PI}deg)`;
}, 120);
