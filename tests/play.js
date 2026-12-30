// Plays the real game in a browser to check that the main features still work.
// The game doesn't need this to run. One-off setup:
//   npm install --no-save playwright && npx playwright install chromium
// Then: npm run test:play            or a few by name: node tests/play.js tour story
const fs = require('fs'),
  os = require('os'),
  path = require('path');
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  console.error('Playwright is not installed. See the top of tests/play.js.');
  process.exit(1);
}
delete process.env.SITE_PASSWORD;
delete process.env.DEEPSEEK_API_KEY; // never lock the test out, or spend AI credit
const { server } = require('../server');

const HEROES = ['Brinkit', 'Voltflit', 'Quiltergeist', 'Cragmaw', 'Galewing', 'Cogadillo'];
// A save that is already under way, so most tests can skip the introduction. Timed taps are off to keep them quick.
const champion = (extra = {}) => ({
  player: 'Tess',
  met: true,
  renamed: 1,
  team: HEROES,
  caught: [],
  orbs: 20,
  potions: 6,
  taps: false,
  ...extra
});
const check = (ok, what) => {
  if (!ok) throw new Error('Expected ' + what);
};

async function open(browser, base, save, size = { width: 760, height: 440 }) {
  const context = await browser.newContext({ viewport: size, acceptDownloads: true }),
    page = await context.newPage(),
    errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('dialog', d => d.accept());
  if (save)
    await page.addInitScript(s => {
      if (!localStorage.adventure) localStorage.adventure = s;
    }, JSON.stringify(save));
  const E = (f, a) => page.evaluate(f, a),
    wait = ms => page.waitForTimeout(ms);
  const load = async () => {
    await page.goto(base + '/?test');
    await page.waitForSelector('#begin:not([hidden])', { timeout: 60000 });
  };
  const tap = sel =>
    E(s => {
      const b = document.querySelector(s);
      if (!b) throw new Error('No button ' + s);
      if (b.disabled) throw new Error('Button is off: ' + s);
      b.click();
    }, sel);
  // Start playing. Random rare visitors are held back so they can't interrupt a test.
  const play = async () => {
    await tap('[data-begin]');
    await E(() => {
      game.clock.speed = 0;
      game.hooks.busyWith = () => true;
    });
  };
  const idle = () => page.waitForFunction(() => !game.busy, null, { timeout: 45000 });
  const act = async label => {
    await page.waitForFunction(
      l => {
        const b = document.getElementById('act');
        return !b.hidden && new RegExp(l).test(b.textContent);
      },
      label,
      { timeout: 25000 }
    );
    await tap('#act');
    await wait(80);
  };
  const scenes = async () => {
    await page.waitForSelector('[data-next],[data-answer]', { state: 'attached', timeout: 25000 });
    for (let i = 0; i < 20 && (await page.$('[data-next]')); i++) await tap('[data-next]');
  };
  const say = async text => {
    await tap('[data-panel=say]');
    await E(t => {
      document.getElementById('text').value = t;
      document.getElementById('cmd').requestSubmit();
    }, text);
    await wait(150);
    await idle();
  };
  const goTo = async (x, z) => {
      await E(([x, z]) => game.world.goTo(x, z), [x, z]);
      await wait(150);
    },
    put = async (x, z) => {
      await E(([x, z]) => game.world.put(x, z), [x, z]);
      await wait(250);
    };
  // Cuts a battle down to its last hit, then wins it.
  const win = async start => {
    await E(start);
    await idle();
    await E(() => {
      const b = game.save.battle;
      b.foes.forEach((f, i) => {
        f.hp = i === b.idx ? 1 : 0;
      });
      b.trick = null;
      b.incoming = null;
    });
    await tap('[data-panel=moves]');
    await tap('[data-move]:not([disabled])');
    await idle();
    await tap('[data-leave]');
    await page.waitForFunction(() => game.match() === 'world', null, { timeout: 20000 });
  };
  await load();
  return { page, context, errors, E, wait, load, tap, play, idle, act, scenes, say, goTo, put, win };
}

const TESTS = {
  async tour(t) {
    // a brand new game: choose a creature and follow the guided start to the end
    const step = id =>
      t.page.waitForFunction(i => game.touring() === i && !document.getElementById('tour').hidden, id, {
        timeout: 40000
      });
    await t.tap('[data-begin]');
    await t.tap('[data-choose=Clankrab]');
    await t.tap('[data-tourstart]');
    await step('walk');
    await t.put(4, 4);
    await step('grass');
    await t.goTo(-25, 5);
    await step('meet');
    await t.page.keyboard.press('e');
    await step('health');
    await t.page.keyboard.press('Enter');
    await step('attack');
    await t.tap('[data-panel=moves]');
    await step('move');
    await t.tap('[data-move]:not([disabled])');
    await step('dodge');
    await t.tap('[data-do=dodge]');
    await step('catch');
    await t.tap('[data-do=capture]');
    await step('caught');
    await t.tap('[data-leave]');
    await step('menu');
    await t.tap('.corner [data-menu]');
    for (const page of ['todo', 'team', 'collection', 'bag', 'maker', 'map']) {
      await step(page);
      await t.tap('[data-tour=next]');
    }
    await step('close');
    await t.tap('[data-shut]');
    await step('end');
    await t.tap('[data-tour=next]');
    const s = await t.E(() => game.save);
    check(s.tour === 'done' && s.team.length === 2 && s.fresh, 'the tour to finish with two creatures');
  },
  async maker(t) {
    // invent a first creature, back it up, wipe everything, restore it, then open a second adventure
    await t.E(() => {
      document.getElementById('hero').value = 'Tess';
    });
    await t.tap('[data-begin]');
    await t.tap('[data-invent]');
    await t.wait(600);
    for (const part of ['tail:bolt', 'wings:dragon', 'ears:antlers']) await t.tap(`[data-part="${part}"]`);
    await t.tap('#maker [data-step="1"]');
    await t.E(() => {
      for (const i of [0, 1, 2]) {
        const s = document.querySelector(`[data-borrow="${i}"]`);
        s.value = s.options[1].value;
        s.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    await t.tap('[data-invent-move="3"]');
    await t.page.waitForSelector('[data-take]', { state: 'attached' });
    await t.tap('[data-take="3:0"]');
    await t.tap('#maker [data-step="2"]');
    await t.E(() => {
      const n = document.querySelector('[data-name]');
      n.value = 'Bramblezap';
      n.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await t.tap('[data-finish]');
    await t.wait(600);
    check((await t.E(() => game.save.team.join())) === 'Bramblezap', 'the invented creature to be the whole team');
    await t.tap('[data-bye]');
    const file = path.join(os.tmpdir(), `adventure-test-${process.pid}.json`),
      [download] = await Promise.all([
        t.page.waitForEvent('download'),
        t.E(() => {
          game.hooks.page('options');
          document.querySelector('[data-backup]').click();
        })
      ]);
    await download.saveAs(file);
    await t.E(() => localStorage.clear());
    await t.load();
    check((await t.E(() => game.save.team.length)) === 0, 'an empty game after wiping');
    const [chooser] = await Promise.all([t.page.waitForEvent('filechooser'), t.tap('#slots [data-restore]')]);
    await chooser.setFiles(file);
    await t.wait(1200);
    await t.page.waitForSelector('#begin:not([hidden])', { timeout: 60000 });
    fs.rmSync(file);
    check(
      (await t.E(() => [game.save.team, game.save.player, game.save.made.length].join())) === 'Bramblezap,Tess,1',
      'the backup to bring everything back'
    );
    await t.tap('[data-slot="1"]');
    await t.wait(800);
    await t.page.waitForSelector('#begin:not([hidden])', { timeout: 60000 });
    check(
      await t.E(() => game.save.team.length === 0 && !!localStorage.adventure),
      'adventure 2 to be new, with adventure 1 kept'
    );
  },
  async wild(t) {
    // walk up to a creature, press Battle, type a chain of commands, then catch it
    await t.play();
    await t.goTo(-25, 5);
    await t.act('^Battle');
    await t.idle();
    await t.E(() => {
      game.save.battle.power = 100;
    });
    await t.say('dodge then attack');
    const log = await t.E(() => game.save.battle.log.at(-1));
    check(/took \d+ damage/.test(log), 'the typed attack to land: ' + log);
    if (await t.E(() => !game.save.battle.over)) {
      await t.E(() => {
        game.save.battle.foes[0].hp = 1;
        game.save.team.length = 5;
        window.real = Math.random;
        Math.random = () => 0.2;
      });
      await t.tap('[data-do=capture]');
      await t.E(() => {
        Math.random = real;
      });
      await t.idle();
      check(
        await t.E(() => game.save.battle.over === 'caught' && game.save.caught.length === 1),
        'the creature to be caught'
      );
    }
  },
  async guardian(t) {
    // win an emblem, then pause another battle, reload the page and resume it
    await t.play();
    await t.win(() => game.begin(game.guardianBattle('volcano', game.squad())));
    check(
      await t.E(() => game.save.emblems.join() === 'volcano' && game.save.coins >= 550),
      'the Ember Emblem and prize coins'
    );
    await t.E(() => {
      const b = game.guardianBattle('forest', game.squad());
      b.foes[0].status = { kind: 'burn', turns: 3 };
      game.begin(b);
    });
    await t.idle();
    await t.tap('[data-run]');
    await t.page.waitForFunction(() => game.match() === 'world');
    await t.load();
    await t.play();
    await t.tap('#resume');
    await t.idle();
    check((await t.page.textContent('#foe .effect')) === 'Burned', 'the paused battle to come back as it was');
  },
  async story(t) {
    // chapters 1 to 3: the opening scene, a guardian, a gate to a far land and its boss
    await t.play();
    await t.E(() => game.hooks.talk({ role: 'records', say: '' }, 'Curator Bram'));
    await t.scenes();
    check((await t.E(() => game.save.story.step)) === 1, 'chapter 2 to begin');
    await t.win(() => game.begin(game.guardianBattle('forest', game.squad())));
    await t.scenes();
    check((await t.E(() => game.save.story.step)) === 2, 'chapter 3 to begin');
    await t.E(() => game.world.enterArea('gloam'));
    await t.win(() => game.begin(hushBattle('gloam', HUSH.gloam, game.squad())));
    await t.scenes();
    check(
      await t.E(() => game.save.story.step === 3 && game.save.found.includes('gloam')),
      'the Night Chime to be found'
    );
  },
  async finale(t) {
    // the giant at the end of the story, then the ending and its choice
    const ready = () => t.page.waitForSelector('#controls button', { state: 'attached', timeout: 40000 }),
      attack = async () => {
        await t.tap('[data-co="menu:moves"]');
        await t.tap('[data-co^="move:"]:not([disabled])');
      };
    await t.play();
    await t.E(() => {
      game.world.enterArea('sky');
      game.world.put(0, -25.5);
    });
    await t.act('Face the Hush');
    await t.tap('[data-facehush]');
    await ready();
    await attack();
    await ready();
    await t.E(() => {
      game.coop.state().boss.hp = 1;
    });
    await attack();
    await t.page.waitForSelector('[data-co=leave].gold', { state: 'attached', timeout: 40000 });
    await t.tap('[data-co=leave]');
    await t.scenes();
    check((await t.E(() => game.save.story.step)) === 10, 'the last chapter to begin');
    await t.wait(4500);
    await t.E(() => game.hooks.talk({ role: 'records', say: '' }, 'Curator Bram'));
    await t.scenes();
    await t.tap('[data-answer=stay]');
    await t.scenes();
    await t.wait(300);
    check(
      await t.E(() => game.save.story.step === 11 && game.save.caught.includes('Hushling')),
      'the story to end with the Hushling joining'
    );
  },
  async duel(t) {
    // two players on one computer
    const ready = () => t.page.waitForSelector('#controls button', { state: 'attached', timeout: 40000 }),
      hit = () => t.tap('[data-co^="move:"]:not([disabled])');
    await t.play();
    await t.E(() => game.hooks.page('together'));
    await t.tap('[data-duel]');
    await ready();
    await hit();
    await ready();
    await hit();
    await ready();
    check(
      await t.E(() => game.coop.state().teams.every(team => team[0].hp < team[0].max)),
      'both players to have landed a hit'
    );
    await t.E(() => {
      const d = game.coop.state(),
        other = 1 - d.turn;
      d.teams[other].forEach((p, i) => {
        p.hp = i === d.active[other] ? 1 : 0;
      });
    });
    await hit();
    await t.page.waitForSelector('[data-co=again]', { state: 'attached', timeout: 30000 });
    await t.tap('[data-co=leave]');
    await t.page.waitForFunction(() => game.match() === 'world');
  },
  async town(t) {
    // the shop, healing from the bag, travelling by map, and a quest from start to reward
    await t.play();
    await t.E(() => {
      game.save.coins = 2000;
      game.save.hp = { Brinkit: 30, Cragmaw: 0 };
      game.save.berries = 1;
    });
    await t.goTo(-12, -9.8);
    await t.act('Enter');
    await t.wait(300);
    await t.put(0, -0.6);
    await t.act('Talk');
    await t.tap('[data-menu=shop]');
    await t.tap('[data-buy=megas]');
    await t.tap('[data-gear=power]');
    await t.tap('[data-cake=Voltflit]');
    await t.tap('#tabs [data-menu=bag]');
    await t.tap('[data-use="potions:Brinkit"]');
    await t.tap('[data-use="berries:Cragmaw"]');
    check(
      (await t.E(() => {
        const s = game.save;
        return [s.coins, s.megas, s.gear.power, s.level.Voltflit, s.hp.Brinkit, s.hp.Cragmaw].join();
      })) === '1570,1,1,51,110,75',
      'shopping and healing to add up'
    );
    await t.E(() => game.save.found.push('beach'));
    await t.tap('#tabs [data-menu=map]');
    await t.tap('[data-travel="46,-3"]');
    await t.wait(1300);
    check((await t.E(() => game.world.whereAmI().x)) === 46, 'the map to travel to the coast');
    await t.goTo(-6, -1.2);
    await t.act('Talk.*Sam');
    await t.tap('[data-accept]');
    await t.tap('[data-bye]');
    await t.goTo(-44, -18);
    await t.act('hello');
    await t.goTo(-6, -1.2);
    await t.act('Talk.*Sam');
    await t.tap('[data-reward]');
    check((await t.E(() => game.save.quests.pup)) === 'done', 'the lost Finnip quest to be finished');
  },
  async prizes(t) {
    // the bounty board and charms, then a rare visitor that joins and teaches a move
    await t.play();
    await t.goTo(-5.4, 11);
    await t.act('bounty board');
    await t.E(() => {
      const s = game.save;
      s.jobs[0] = {
        kind: 'bring',
        from: 'Baker Suli',
        n: 0,
        coins: 120,
        charm: 'Tiger Ribbon',
        target: 'Finnip',
        need: 1,
        ask: 'Bring me one?'
      };
      s.jobs[1] = {
        kind: 'loot',
        from: 'Old Tobbin',
        n: 0,
        coins: 100,
        charm: 'Crown of Embers',
        target: 'Warm Ember',
        type: 'Fire',
        need: 3,
        ask: 'I need three.'
      };
      s.caught.push('Finnip');
      s.loot['Warm Ember'] = 4;
    });
    await t.tap('#tabs [data-menu=bounties]');
    await t.tap('[data-claim="0"]');
    await t.tap('[data-claim="0"]');
    await t.tap('#tabs [data-menu=charms]');
    await t.E(() => {
      const s = document.querySelector('[data-wear="Crown of Embers"]');
      s.value = 'Brinkit';
      s.dispatchEvent(new Event('change', { bubbles: true }));
    });
    check(
      await t.E(() => game.save.jobsDone === 2 && game.save.jobs.length === 3 && game.squad()[0].charm.hit === 22),
      'two bounties claimed and a charm worn'
    );
    await t.tap('[data-shut]');
    await t.goTo(51, 20);
    await t.E(() => game.world.callVisit('sea', 5));
    await t.page.waitForFunction(() => game.world.visiting()?.here, null, { timeout: 30000 });
    await t.E(() => game.hooks.meet(game.world.visiting(), true));
    await t.tap('[data-join]');
    check(
      await t.E(() => game.save.caught.includes('Lumawhale') && game.save.scrolls.includes('Deep Song')),
      'the visitor to join and teach its move'
    );
  },
  async explore(t) {
    // a cave puzzle, then riding across the sea to a treasure island
    await t.play();
    await t.goTo(-38, -23);
    await t.act('Enter');
    await t.wait(1500);
    const crystals = (await t.E(() => game.world.peek())).sort((a, b) => a.n - b.n);
    for (const c of crystals) {
      await t.put(c.x, c.z + 1.4);
      await t.act('crystal');
    }
    await t.wait(700);
    await t.put(0, -8.8);
    await t.act('chest');
    await t.put(0, 11.5);
    await t.act('Leave');
    await t.goTo(49, -12);
    await t.tap('#ride');
    await t.put(66, -16);
    await t.wait(300);
    await t.put(80, -14.3);
    await t.wait(300);
    await t.tap('#ride');
    await t.act('chest');
    check(
      (await t.E(() => [game.save.caves, game.save.chests].join())) === 'grotto,grotto,isle1',
      'the cave and island chests to be opened'
    );
  }
};
// An invented Normal creature: battles lean it towards types, it can wait, then it changes for good.
TESTS.normal = async t => {
  await t.play();
  await t.E(() => {
    const m = checkMade({
      name: 'Zibbit',
      type: 'Normal',
      look: { body: 'tall', ears: 'bunny' },
      moves: [{ name: 'Zib Zab' }]
    });
    game.save.made.push(m);
    addMade(m);
    game.save.caught.push('Zibbit');
    Object.assign(game.save.level, { Zibbit: 19 });
    game.save.team = ['Zibbit', 'Brinkit'];
  });
  const fight = async (name, place) => {
    await t.E(([n, p]) => game.begin(wildBattle(n, game.squad(), 12, p)), [name, place]);
    await t.idle();
    await t.E(() => (game.save.battle.foes[0].hp = 1));
    await t.tap('[data-panel=moves]');
    await t.tap('[data-move]:not([disabled])');
    await t.idle();
    await t.tap('[data-leave]');
    await t.page.waitForSelector('[data-form]', { state: 'attached', timeout: 20000 });
  };
  await fight('Cindram', 'volcano');
  check(
    await t.E(() => !!document.querySelector('[data-form=Fire]') && game.save.paths.Zibbit.Fire === 2),
    'Fire to be offered'
  );
  await t.tap('[data-form=wait]');
  await t.page.waitForFunction(() => game.match() === 'world', null, { timeout: 20000 });
  check((await t.E(() => game.save.made[0].type)) === 'Normal', 'it to stay Normal when asked to wait');
  await t.E(() => (game.save.level.Zibbit = 25));
  await fight('Cindram', 'volcano');
  await t.tap('[data-form=Fire]');
  await t.page.waitForFunction(() => game.match() === 'world', null, { timeout: 40000 });
  const got = await t.E(() => {
    const m = game.save.made[0];
    return [
      m.type,
      m.look.body,
      m.look.tail,
      m.moves[0].name,
      m.moves[2].name,
      game.save.team[0],
      game.save.paths.Zibbit
    ].join();
  });
  check(got === 'Fire,tall,flame,Zib Zab,Lava Burst,Zibbit,', 'a Fire Zibbit that is still itself: ' + got);
  await t.load();
  check((await t.E(() => KINDS.Zibbit.type)) === 'Fire', 'the change to be saved');
};
// A wild Tumblekin: a tough battle at night makes it ready early, and it keeps its level and its charm.
TESTS.tumblekin = async t => {
  await t.play();
  await t.E(() => {
    const s = game.save;
    s.caught.push('Tumblekin');
    s.level.Tumblekin = 12;
    s.charms.push('Tiger Ribbon');
    s.worn.Tumblekin = 'Tiger Ribbon';
    s.team = ['Brinkit', 'Tumblekin'];
    game.setHour(23);
  });
  const fight = async lv => {
    await t.E(l => game.begin(wildBattle('Clankrab', game.squad(), l, 'beach')), lv);
    await t.idle();
    await t.E(() => (game.save.battle.foes[0].hp = 1));
    await t.tap('[data-panel=moves]');
    await t.tap('[data-move]:not([disabled])');
    await t.idle();
    await t.tap('[data-leave]');
  };
  await fight(5); // an easy win: it leans, but isn't ready
  await t.page.waitForFunction(() => game.match() === 'world', null, { timeout: 25000 });
  const points = await t.E(() => game.save.paths.Tumblekin);
  check(points.Water === 1 && points.Dark === 1 && points.Steel === 1, 'the sea, the night and the foe to count');
  await t.E(() => {
    game.save.level.Tumblekin = 12;
    game.save.xp.Tumblekin = 0;
  });
  await fight(40); // much stronger than it is
  await t.page.waitForSelector('[data-form=Dark]', { state: 'attached', timeout: 25000 });
  const level = await t.E(() => game.save.level.Tumblekin);
  await t.tap('[data-form=Dark]');
  await t.page.waitForFunction(() => game.match() === 'world', null, { timeout: 40000 });
  const s = await t.E(() => game.save);
  check(s.team.join() === 'Brinkit,Duskin' && s.caught.join() === 'Duskin', 'Duskin to take its place');
  check(s.level.Duskin === level && s.worn.Duskin === 'Tiger Ribbon', 'its level and charm to be kept');
  check(!s.paths.Tumblekin && !s.level.Tumblekin && !s.worn.Tumblekin, 'nothing of the old one left behind');
  await t.E(() => game.hooks.page('guide'));
  const help = await t.page.textContent('#page');
  for (const words of [
    'Normal creatures',
    'at level 18',
    'Win anywhere at night',
    'Which type beats which',
    'Not strong or weak'
  ])
    check(help.includes(words), `the guide to say “${words}”`);
};
// The other eight things a Tumblekin can become: each one changes, then wins a battle in its new form.
const becomes = types => async t => {
  await t.play();
  const win = async (lead, move) => {
    await t.E(n => {
      game.save.team = [n];
      game.save.hp = {};
      game.begin(wildBattle('Sproutle', game.squad(), 5, 'meadow'));
    }, lead);
    await t.idle();
    await t.E(() => {
      game.save.battle.foes[0].hp = 1;
      game.save.battle.power = 100;
    });
    await t.tap('[data-panel=moves]');
    await t.tap(`[data-move="${move}"]`);
    await t.idle();
    check((await t.E(() => game.save.battle.over)) === 'win', `${lead} to win with ${move}`);
    await t.tap('[data-leave]');
  };
  const inWorld = () => t.page.waitForFunction(() => game.match() === 'world', null, { timeout: 40000 });
  for (const type of types) {
    const form = await t.E(x => {
      const s = game.save;
      s.caught = ['Tumblekin'];
      s.level = { Tumblekin: 18 };
      s.paths = { Tumblekin: { [x]: 5 } };
      return TUMBLE_FORMS[x][0];
    }, type);
    await win('Tumblekin', 'Tumble Spin');
    await t.page.waitForSelector(`[data-form=${type}]`, { state: 'attached', timeout: 25000 });
    await t.tap(`[data-form=${type}]`);
    await inWorld();
    const now = await t.E(
      n => [game.save.team.join(), game.save.caught.join(), KINDS[n].type, KINDS[n].moves[3].name],
      form
    );
    check(now[0] === form && now[1] === form && now[2] === type, `Tumblekin to become ${form}, not ${now}`);
    await win(form, now[3]); // its new signature move
    await inWorld();
    check((await t.E(() => game.save.team.join())) === form, `${form} to stay as it is`);
  }
};
TESTS.forms1 = becomes(['Fire', 'Water']);
TESTS.forms2 = becomes(['Grass', 'Electric']);
TESTS.forms3 = becomes(['Psychic', 'Ghost']);
TESTS.forms4 = becomes(['Steel', 'Dragon']);

// Wins the league match on screen with one hit, then goes back to the world.
const winMatch = async t => {
  await t.idle();
  await t.E(() => {
    const b = game.save.battle;
    b.foes.forEach((f, i) => (f.hp = i === b.idx ? 1 : 0));
    b.trick = b.incoming = null;
  });
  await t.tap('[data-panel=moves]');
  await t.tap('[data-move]:not([disabled])');
  await t.idle();
  await t.tap('[data-leave]');
  await t.page.waitForFunction(() => game.match() === 'world', null, { timeout: 25000 });
};
// The league: joining, climbing, a promotion, a challenger in the world, and a match against somebody at home.
TESTS.league = async t => {
  const rank = () => t.E(() => rankIn(game.save.league));
  await t.play();
  await t.page.keyboard.press('l');
  await t.tap('[data-enterleague]');
  check((await rank()) === 100, 'to start at number 100');
  await t.E(() => (game.save.hp = { Brinkit: 40 }));
  await t.tap('[data-match$=":fair"]');
  await t.idle();
  check(
    await t.E(() => game.save.battle.team.length === 1 && game.save.battle.team[0].hp === 150),
    'one creature each, at full health'
  );
  await winMatch(t);
  const now = await rank();
  check(now < 100 && (await t.E(() => game.save.hp.Brinkit)) === 40, 'to climb, without wearing the team out');
  await t.E(() => {
    const L = game.save.league;
    L.order.splice(L.order.indexOf('me'), 1);
    L.order.splice(60, 0, 'me');
    L.cards = pickRivals(L);
    game.hooks.page('league');
  });
  await t.tap('[data-match$=":promotion"]');
  await winMatch(t);
  check((await rank()) === 60 && (await t.E(() => game.save.league.passed.join())) === '1', 'to be promoted to Silver');
  await t.goTo(0, 14);
  await t.E(() => game.world.sendRival());
  await t.act('^Talk to .* · 5\\d');
  await t.tap('[data-match$=":challenger"]');
  await winMatch(t);
  check((await rank()) < 60, 'to beat the challenger');
  await t.E(() => {
    game.hooks.page('league');
    document.getElementById('famname').value = 'Dad';
  });
  await t.tap('[data-family]');
  const before = await rank(),
    ready = () => t.page.waitForSelector('#controls button', { state: 'attached', timeout: 40000 });
  await t.tap('[data-match="fam:family"]');
  await t.page.waitForFunction(() => game.coop.state(), null, { timeout: 25000 });
  await ready();
  await t.E(() => game.coop.state().teams[1].forEach((p, i) => (p.hp = i ? 0 : 1)));
  await t.tap('[data-co^="move:"]:not([disabled])');
  await t.page.waitForSelector('[data-co=leave].gold', { state: 'attached', timeout: 30000 });
  await t.tap('[data-co=leave]');
  await t.page.waitForFunction(() => game.match() === 'world', null, { timeout: 25000 });
  check(
    (await rank()) < before && (await t.E(() => game.save.league.order.length)) === 100,
    'the family match to count'
  );
};
// The Masters Tournament, all three rounds, and what is behind the mask.
TESTS.masters = async t => {
  await t.play();
  await t.E(() => {
    const L = (game.save.league = newLeague());
    L.order.splice(L.order.indexOf('me'), 1);
    L.order.splice(6, 0, 'me');
    L.passed = [1, 2, 3];
    L.cards = pickRivals(L);
    game.hooks.page('league');
  });
  await t.tap('[data-entercup]');
  for (const round of [1, 2, 3]) {
    await t.E(() => game.hooks.page('league'));
    await t.tap('[data-match$=":cup"]');
    await t.idle();
    const b = await t.E(() => [game.save.battle.foe, game.save.battle.foes.length, !!game.save.battle.trick]);
    check(b[1] === 6 && b[2], 'a full team with a trick');
    check((b[0] === 'The Grey Lantern') === (round === 3), 'the Grey Lantern to wait for the final');
    await winMatch(t);
  }
  await t.scenes();
  await t.wait(400);
  const s = await t.E(() => game.save);
  check(
    s.league.titles === 1 && s.league.season === 2 && s.league.hall[0].team.length === 6,
    'a World Champion in the hall of fame'
  );
  check(s.caught.includes('Candlewyrm') && s.coins > 1000, 'the prizes');
  check((await t.E(() => rankIn(game.save.league))) === 50, 'the next season to start in Silver');
};

// Someone who beats a guardian without starting the story can still use the gate, and is told how.
TESTS.gates = async t => {
  await t.play();
  const [x, z] = await t.E(() => AREAS.gloam.gate);
  await t.goTo(x, z + 2.4);
  await t.act('Look at the old gate');
  check((await t.page.textContent('#toast')).includes('Beat Warden Fern'), 'the closed gate to say what to do');
  await t.win(() => game.begin(game.guardianBattle('forest', game.squad())));
  check((await t.E(() => game.save.story.step)) === 0, 'the story not to have started');
  await t.goTo(-58.2, 0.6);
  await t.act('Talk.*Fern');
  await t.tap('[data-togate=gloam]');
  await t.act('^Go to Gloamwood');
  await t.wait(500);
  check((await t.E(() => game.world.whereAmI().inside)) === 'gloam', 'to arrive in Gloamwood');
  await t.put(0, 32);
  await t.act('Go back home');
  // starting the story afterwards still works, and catches up by itself
  await t.E(() => game.hooks.talk({ role: 'records', say: '' }, 'Curator Bram'));
  await t.scenes();
  await t.wait(4600);
  await t.scenes();
  check((await t.E(() => game.save.story.step)) === 2, 'the story to catch up');
};
// A level 92 team: the lands, a guardian and the difficulty setting all rise to meet it.
TESTS.tough = async t => {
  await t.play();
  const near = async () => {
    await t.goTo(-25, 5);
    await t.act('^Battle');
    await t.idle();
    const lv = await t.E(() => game.save.battle.foes[0].lv);
    await t.tap('[data-run]');
    await t.page.waitForFunction(() => game.match() === 'world', null, { timeout: 20000 });
    return lv;
  };
  await t.E(() => {
    for (const n of game.save.team) game.save.level[n] = 92;
    window.real = Math.random;
    Math.random = () => 0.5; // no lucky young or mighty ones
    game.hooks.page('options');
  });
  await t.tap('[data-level=fierce]');
  await t.tap('[data-shut]');
  const fierce = await near();
  await t.E(() => game.hooks.page('options'));
  await t.tap('[data-level=relaxed]');
  await t.tap('[data-shut]');
  const relaxed = await near();
  check(fierce >= 85 && relaxed < fierce && relaxed >= 70, `the meadow to match the setting: ${fierce}, ${relaxed}`);
  await t.E(() => {
    Math.random = real;
    game.save.challenge = 'matched';
    game.hooks.talk({ role: 'guardian', id: 'frost' }, 'Ranger Bel');
  });
  await t.tap('[data-guardian=frost]');
  await t.idle();
  check(
    (await t.E(() => Math.max(...game.save.battle.foes.map(f => f.lv)))) === 95,
    'the guardian to be a few levels above'
  );
};
// A level 100 creature earns a mastery star, is given a choice, and keeps it.
TESTS.stars = async t => {
  await t.play();
  await t.E(() => {
    game.save.level.Brinkit = 100;
    game.save.mastery.Brinkit = { xp: STAR_XP[0] - 10, picks: [] };
    game.begin(wildBattle('Clankrab', game.squad(), 60, 'beach'));
  });
  await t.idle();
  await t.E(() => (game.save.battle.foes[0].hp = 1));
  await t.tap('[data-panel=moves]');
  await t.tap('[data-move]:not([disabled])');
  await t.idle();
  await t.tap('[data-leave]');
  await t.page.waitForSelector('[data-form=heart]', { state: 'attached', timeout: 25000 });
  await t.tap('[data-form=heart]');
  await t.page.waitForFunction(() => game.match() === 'world', null, { timeout: 40000 });
  await t.load();
  await t.play();
  const b = await t.E(() => game.squad()[0]);
  check(b.max === 270 && b.hp === 270 && b.starXp > 2200, 'one star of Heart, kept after a reload: ' + b.max);
  await t.E(() => game.hooks.page('team'));
  check(/Heart 1/.test(await t.page.textContent('#page')), 'the star to be shown on the Team page');
};
// Every menu page opens, and the keyboard shortcuts reach them.
TESTS.pages = async t => {
  await t.play();
  await t.page.keyboard.press('m');
  check(!(await t.E(() => document.getElementById('menu').hidden)), 'M to open the map');
  const pages = await t.E(() => [...document.querySelectorAll('#tabs [data-menu]')].map(b => b.dataset.menu));
  check(pages.length > 12, 'all the menu pages');
  for (const page of [...pages, 'shop']) {
    await t.E(p => game.hooks.page(p), page);
    check(
      (await t.E(() => document.getElementById('page').textContent.length)) > 40,
      `the ${page} page to have something on it`
    );
    check(!/undefined|NaN/.test(await t.page.textContent('#page')), `no gaps on the ${page} page`);
  }
};
// A save from before the creatures were renamed must load under the new names, and be offered the new team once.
const OLD_SAVE = {
  player: 'Ash',
  team: ['Vaporeon', 'Pikachu'],
  caught: ['Sproutle'],
  level: { Vaporeon: 61 },
  emblems: ['forest'],
  orbs: 3,
  potions: 1
};
TESTS.oldsave = async t => {
  check(
    (await t.E(() => [game.save.team, game.save.level.Rippletail, game.save.player].join())) ===
      'Rippletail,Fizzwick,61,Ash',
    'old names to be carried over'
  );
  await t.tap('[data-begin]');
  await t.tap('[data-heroes]');
  await t.tap('[data-bye]');
  check(
    await t.E(() => game.save.team.length === 6 && game.save.emblems.length === 1),
    'the new team, with progress kept'
  );
  await t.load();
  await t.tap('[data-begin]');
  await t.wait(400);
  check(await t.E(() => document.getElementById('talk').hidden), 'the new team not to be offered twice');
};

(async () => {
  const only = process.argv.slice(2),
    names = Object.keys(TESTS).filter(n => !only.length || only.includes(n)),
    failed = [];
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  // Software drawing works on any computer, with or without a graphics card.
  const browser = await chromium.launch({
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
    }),
    queue = [...names];
  await Promise.all(
    Array.from({ length: Number(process.env.PLAY_JOBS) || 4 }, async () => {
      for (let name; (name = queue.shift());) {
        const began = Date.now();
        let t, timer;
        try {
          t = await open(
            browser,
            base,
            name === 'oldsave'
              ? OLD_SAVE
              : ['tour', 'maker'].includes(name)
                ? null
                : champion(name === 'finale' ? { story: { step: 9, wins: [] } } : {})
          );
          await Promise.race([
            TESTS[name](t),
            new Promise((_, no) => {
              timer = setTimeout(() => no(new Error('Took longer than 5 minutes')), 300000);
            })
          ]);
          if (t.errors.length) throw new Error('The page reported: ' + t.errors[0]);
          console.log(`✓ ${name} (${Math.round((Date.now() - began) / 1000)}s)`);
        } catch (e) {
          failed.push(name);
          console.log(`✗ ${name}: ${e.message.split('\n')[0]}`);
        }
        clearTimeout(timer);
        await t?.context.close().catch(() => {});
      }
    })
  );
  await browser.close();
  server.close();
  console.log(
    failed.length
      ? `\n${failed.length} of ${names.length} failed: ${failed.join(', ')}`
      : `\nAll ${names.length} play-throughs passed`
  );
  process.exit(failed.length ? 1 : 0);
})();
