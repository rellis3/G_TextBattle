// Starting two-player matches. The matches themselves are in js/coop.js.
import * as world from '../js/world.js';
import * as coop from '../js/coop.js';
import { arena } from '../js/arena.js';
import { sound, playSong } from '../js/audio.js';
import { $, banner, levelOf, persist, pic, save, toast, ui, wait } from './state.js';
import { checkStory, placeSong } from './chapters.js';
import { reward } from './quests.js';
import { drawHud } from './hud.js';
import { tapTime } from './fight.js';
import { drawTalk } from './people.js';
import { drawMenu } from './menu.js';

const coopContext = extra => ({ arena, sound, banner, tapTime, pic, ...extra });
async function match(start) {
  ui.tab = null;
  ui.talk = null;
  drawMenu();
  drawTalk();
  ui.mode = 'match';
  ui.busy = false;
  $('trick').hidden = true;
  sound('battle');
  playSong('boss');
  $('wipe').classList.add('on');
  await wait(480);
  document.body.classList.add('fighting');
  $('battle').hidden = false;
  $('wipe').classList.remove('on');
  start();
}
async function endMatch(after) {
  $('wipe').classList.add('on');
  await wait(480);
  $('battle').hidden = true;
  document.body.classList.remove('fighting');
  ui.mode = 'world';
  world.enterWorld();
  playSong(placeSong());
  drawHud();
  $('wipe').classList.remove('on');
  after?.();
  setTimeout(checkStory, 900);
}
export function duel() {
  const v = q => $(q).value,
    names = [v('p1').trim() || 'Player 1', v('p2').trim() || 'Player 2'],
    teams = [0, 1].map(i => [...new Set([0, 1, 2].map(k => v(`d${i}${k}`)))]);
  save.friend2 = names[1];
  persist();
  const go = () => coop.startDuel(coopContext({ again: go, done: () => endMatch() }), names, teams);
  match(go);
}
// A league match against somebody in the room. It counts, so it can't be replayed.
export function leagueDuel(names, teams, result) {
  match(() =>
    coop.startDuel(
      coopContext({
        once: true,
        done: how => endMatch(() => how !== null && how !== undefined && result(how === 0))
      }),
      names,
      teams
    )
  );
}
export function raid(boss, party, names, story) {
  const go = () =>
    coop.startRaid(
      coopContext({
        again: () => {
          go();
        },
        done(how) {
          endMatch(() => {
            if (how !== 'win') return;
            if (story) {
              save.story.wins.push('hush');
              persist();
              return;
            }
            toast(`You calmed the giant and got ${reward({ orbs: 5, potions: 2, xp: 400, gold: true })}`);
            save.giants = [...new Set([...(save.giants || []), boss])];
            persist();
          });
        }
      }),
      boss,
      party.map(n => fighter(n, levelOf(n))),
      names
    );
  match(go);
}
