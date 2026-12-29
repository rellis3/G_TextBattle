// Moving through the story, The Broken Skybell.
import * as world from '../js/world.js';
import { sound } from '../js/audio.js';
import { banner, levelOf, persist, save, toast, ui } from './state.js';
import { giveCharm } from './prizes.js';
import { reward } from './quests.js';
import { drawHud } from './hud.js';
import { join } from './fight.js';
import { drawTalk } from './people.js';

const chapter = () => CHAPTERS[save.story.step];
export const fill = t =>
  t
    .replaceAll('{me}', save.player || 'Champion')
    .replaceAll('{friend}', save.friends[0])
    .replaceAll('{pal}', save.team[0] || 'your friend');
// A gate opens as soon as its land's guardian is beaten, whether or not the story has got that far.
export const gateOpen = id =>
  save.emblems.includes(AREAS[id].land) || save.story.step >= CHAPTERS.findIndex(c => c.boss === id);
function storyReady() {
  const c = chapter();
  return (
    !!c &&
    (c.emblem
      ? save.emblems.includes(c.emblem)
      : c.boss
        ? save.story.wins.includes(c.boss)
        : c.giant
          ? save.story.wins.includes('hush')
          : false)
  );
}
export function playScene(lines, then) {
  ui.talk = { who: { role: 'scene' }, lines, i: 0, then };
  drawTalk();
}
export function finishChapter() {
  const c = chapter();
  playScene(c.lines, () => {
    const end = () => {
      save.story.step++;
      const n = chapter(),
        prize = reward({ orbs: 6, potions: 2, xp: save.fresh ? 250 : 500, gold: true });
      persist();
      drawHud();
      sound('emblem');
      banner(n ? `Chapter ${save.story.step + 1}: ${n.title}` : 'The end… for now!');
      toast(n ? `You got ${prize}` : 'You finished The Broken Skybell! There’s still plenty to do.');
      if (n) setTimeout(checkStory, 4200);
    };
    if (!c.choice || save.story.choice) return end();
    ui.talk = {
      who: { role: 'scene' },
      ask: c.choice.ask,
      options: c.choice.options,
      pick(k) {
        const [, , more] = c.choice.options.find(o => o[0] === k);
        save.story.choice = k;
        if (k === 'stay') join('Hushling', Math.max(...save.team.map(levelOf)));
        else toast(`You found ${giveCharm('Aurora Mantle')}`);
        playScene(more, end);
      }
    };
    drawTalk();
  });
}
export function checkStory() {
  if (ui.mode === 'world' && !ui.talk && !ui.tab && save.team.length && storyReady()) finishChapter();
}
export function storyTarget() {
  const c = chapter();
  if (!c) return null;
  const g = c.emblem && world.GUARDS.find(p => p.id === c.emblem),
    a = c.boss || (c.giant && 'sky'),
    inside = world.whereAmI().inside;
  return {
    id: 'story',
    text: c.goal,
    ...(g
      ? { at: g }
      : a
        ? inside === a
          ? { at: world.THRONE_AT, area: a }
          : { at: { x: AREAS[a].gate[0], z: AREAS[a].gate[1] } }
        : { at: { x: c.at[0], z: c.at[1] } })
  };
}
export const placeSong = () => {
  const h = world.whereAmI();
  return AREAS[h.inside] ? h.inside : world.zoneAt(h.x, h.z);
};

export { chapter };
