// Starts everything.
import * as stage from './js/stage.js';
import * as world from './js/world.js';
import { touring } from './js/tour.js';
import * as coop from './js/coop.js';
import { arena, portrait, mastery } from './js/arena.js';
import { setMuted } from './js/audio.js';
import './game/input.js';
import { $, SLOT_KEYS, applyOwners, esc, save, slot, squadNow, store, toast, ui, starsOf } from './game/state.js';
import { checkStory } from './game/chapters.js';
import { drawHud, healAll, hooks } from './game/hud.js';
import { begin } from './game/fight.js';

mastery.stars = starsOf;
applyOwners();
setMuted(save.muted);
stage.setQuality(save.quality || 'auto');
$('hero').value = save.player;
$('slots').innerHTML =
  SLOT_KEYS.map((k, i) => {
    const s = i === slot ? save : store.get(k, null),
      used = i === slot ? !!save.team.length : !!s;
    return `<div class="slot ${i === slot ? 'on' : ''}"><button data-slot="${i}" ${i === slot ? 'disabled' : ''}>${used ? `Adventure ${i + 1}<small>${esc(s.player || 'Champion')} · ${s.emblems?.length || 0} emblems</small>` : `Adventure ${i + 1}<small>New game</small>`}</button>${used ? `<button class="bin" data-wipe="${i}" aria-label="Delete adventure ${i + 1}">Delete</button>` : ''}</div>`;
  }).join('') + '<button data-restore>Load a backup</button>';
if (save.team.length && Date.now() - (save.backed || 0) > 7 * 864e5 && save.records.length > 5)
  setTimeout(() => {
    if (ui.mode === 'world') toast('Tip: save a backup of your adventure on the Options page.');
  }, 90000);
fetch('api/pictures')
  .then(r => r.json())
  .then(p => {
    ui.pictures = p;
  })
  .catch(() => {});
setTimeout(() => {
  if (!stage.start()) {
    $('loading').textContent = 'This browser can’t show 3D. Please try a newer one.';
    return;
  }
  portrait.renderer = stage.renderer;
  world.build(hooks);
  world.goTo(0, 11);
  drawHud();
  world.enterWorld();
  $('loading').hidden = true;
  $('begin').hidden = false;
  if (new URLSearchParams(location.search).has('test'))
    window.game = {
      world,
      arena,
      begin,
      get save() {
        return save;
      },
      hooks,
      touring,
      healAll,
      coop,
      checkStory,
      match: () => ui.mode,
      setHour: stage.setHour,
      clock: stage.clock,
      info: () => ({ ...stage.renderer.info.render }),
      wildBattle,
      guardianBattle,
      squad: squadNow,
      get busy() {
        return ui.busy;
      }
    };
}, 30);
