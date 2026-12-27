// The guided start. Each step lights up one thing, explains it, and moves on when the player has tried it.
const box = document.getElementById('tour'),
  light = box.querySelector('.light'),
  bubble = box.querySelector('.bubble');
let g = null,
  at = -1,
  note = null,
  timer = null,
  shown = '';

// when: only show while this is true. done: move on by itself. Without done, a Next button appears.
const STEPS = [
  {
    id: 'walk',
    when: () => g.mode() === 'world' && !g.menu(),
    enter: () => ({ from: g.pos() }),
    done: n => Math.hypot(g.pos().x - n.from.x, g.pos().z - n.from.z) > 4,
    title: 'Let’s go for a walk',
    text: () =>
      g.touch
        ? 'Slide the joystick to walk around.'
        : 'Use the <b>arrow keys</b> or <b>W A S D</b> to walk. Drag with the mouse to look around.',
    look: () => (g.touch ? '#stick' : null)
  },
  {
    id: 'grass',
    when: () => g.mode() === 'world' && !g.menu(),
    done: () => /^Battle/.test(g.act()),
    title: 'Find a wild creature',
    text: () => 'Creatures live in <b>tall grass</b>. Follow the yellow arrow, then walk right up to one.',
    look: () => '#goal'
  },
  {
    id: 'meet',
    when: () => g.mode() === 'world' && !g.menu(),
    done: () => g.mode() === 'battle',
    back: () => g.mode() === 'world' && !/^Battle/.test(g.act()) && 'grass',
    title: 'You found one!',
    text: () => `The button shows its name and level. Press it${g.touch ? '' : ', or press <b>E</b>,'} to start.`,
    look: () => '#act'
  },
  {
    id: 'health',
    when: () => g.ready(),
    title: 'This is your friend',
    text: () =>
      'The <b>green bar</b> is health. The <b>purple bar</b> is power: when it’s full, you can use your biggest attack.',
    look: () => '#mine'
  },
  {
    id: 'attack',
    when: () => g.ready(),
    done: () => g.panel() === 'moves',
    title: 'Attacks',
    text: () => 'Press <b>Attack</b> to see what your creature can do.',
    look: () => '[data-panel="moves"]'
  },
  {
    id: 'move',
    when: () => g.ready() && g.panel() === 'moves',
    enter: () => ({ turn: g.turns() }),
    done: n => g.turns() > n.turn,
    back: () => g.ready() && g.panel() !== 'moves' && 'attack',
    title: 'Pick a move',
    text: () =>
      'Each one shows its damage. <b>Strong!</b> means your type beats theirs. After you choose, a <b>ring</b> closes in: tap or press Space as it meets the circle for a harder hit.',
    look: () => '#controls .four'
  },
  {
    id: 'dodge',
    when: () => g.ready() && g.panel() === 'main',
    enter: () => ({ turn: g.turns() }),
    done: n => g.turns() > n.turn,
    title: 'Watch out!',
    text: () => 'The message warns you what’s coming next. <b>Dodge</b> avoids it and builds power. Try it now!',
    look: () => '[data-do="dodge"]'
  },
  {
    id: 'catch',
    when: () => g.ready() && g.panel() === 'main',
    done: () => g.over() === 'caught',
    title: 'Make a new friend',
    text: () =>
      'Now throw a <b>capture orb</b>! The number is your chance. The weaker or sleepier a creature is, the easier it is to catch.',
    look: () => '[data-do="capture"]'
  },
  {
    id: 'caught',
    when: () => g.mode() === 'battle' && !g.busy(),
    done: () => g.mode() === 'world',
    title: 'You caught it!',
    text: () =>
      'It has joined your team. Everyone who can still stand earns <b>XP</b> when you win battles, and that’s how they level up.',
    look: () => '[data-leave]'
  },
  {
    id: 'menu',
    when: () => g.mode() === 'world' && !g.menu(),
    done: () => !!g.menu(),
    title: 'Your menu',
    text: () => `Everything lives in here. Open it${g.touch ? '' : ', or press <b>Esc</b>'}.`,
    look: () => '.corner [data-menu="todo"]'
  },
  {
    id: 'todo',
    page: 'todo',
    title: 'Things to do',
    text: () => 'Not sure what to do next? This list shows every goal and how far you’ve got.'
  },
  {
    id: 'team',
    page: 'team',
    title: 'My team',
    text: () => 'Up to <b>six</b> creatures travel with you. The one in front walks beside you and starts each battle.'
  },
  {
    id: 'collection',
    page: 'collection',
    title: 'Collection',
    text: () => 'Everyone you’ve met is here. Grey shapes are still out there, waiting to be found.'
  },
  {
    id: 'bag',
    page: 'bag',
    title: 'Bag',
    text: () => 'Heal anyone who’s hurt with a potion. <b>Nurse Pippa</b> in town heals everyone for free.'
  },
  {
    id: 'maker',
    page: 'maker',
    title: 'My creatures',
    text: () =>
      'You can <b>invent your own</b> creature here, and even its attacks! Make it <b>Normal</b> and its adventures will shape what it becomes.'
  },
  {
    id: 'map',
    page: 'map',
    title: 'Map',
    text: () => 'Places you’ve found appear here, and you can tap them to travel. A <b>?</b> is a secret.'
  },
  {
    id: 'close',
    when: () => !!g.menu(),
    done: () => !g.menu(),
    title: 'Back to the world',
    text: () => 'Close the menu when you’re ready.',
    look: () => '#tabs [data-shut]'
  },
  {
    id: 'end',
    when: () => g.mode() === 'world' && !g.menu(),
    title: 'You’re ready!',
    text: () =>
      'People with a gold <b>!</b> need help, and the board by the fountain has jobs with prizes. When you’re ready for the story, follow the arrow to <b>Champion Hall</b>.',
    look: () => '#goal',
    last: true
  }
];
const index = id => STEPS.findIndex(s => s.id === id);

function go(i) {
  at = i;
  box.hidden = true;
  const s = STEPS[i];
  note = null;
  shown = '';
  if (!s) return finish(true);
  if (s.page) g.open(s.page);
}
function draw(s) {
  const target = s.page
      ? document.querySelector(`#tabs [data-menu="${s.page}"]`)
      : s.look?.()
        ? document.querySelector(s.look())
        : null,
    r = target?.getClientRects().length ? target.getBoundingClientRect() : null,
    gap = 8,
    w = innerWidth,
    h = innerHeight;
  light.hidden = !r;
  if (r)
    Object.assign(light.style, {
      left: r.left - gap + 'px',
      top: r.top - gap + 'px',
      width: r.width + gap * 2 + 'px',
      height: r.height + gap * 2 + 'px'
    });
  light.classList.toggle('soft', g.mode() === 'world' && !g.menu());
  if (shown !== s.id) {
    shown = s.id;
    bubble.innerHTML = `<small>Professor Quill · ${at + 1} of ${STEPS.length}</small><h3>${s.title}</h3><p>${s.text()}</p><div class="row">${s.done ? '' : `<button class="gold" data-tour="next" data-key="↵">${s.last ? 'Let’s go!' : 'Next'}</button>`}${s.last ? '' : '<button data-tour="end">Skip the tour</button>'}</div>`;
    g.sound('tap');
  }
  const b = bubble.getBoundingClientRect();
  let x = 24,
    y = h - b.height - 24;
  if (r) {
    x = Math.max(12, Math.min(w - b.width - 12, r.left + r.width / 2 - b.width / 2));
    y = r.bottom + 20;
    if (y + b.height > h - 10) y = r.top - b.height - 20;
    if (y < 10) {
      y = Math.max(10, Math.min(h - b.height - 10, r.top));
      x = r.left > b.width + 30 ? r.left - b.width - 22 : Math.min(w - b.width - 12, r.right + 22);
    }
  }
  bubble.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
}
function tick() {
  if (!g) return;
  let s = STEPS[at];
  if (!s) return;
  // If the creature fainted, or they ran away, go and find another one.
  const i = at,
    fight = i > index('meet') && i <= index('catch');
  if (fight && (g.mode() === 'world' || (g.over() && g.over() !== 'caught'))) {
    if (g.mode() === 'world') go(index('grass'));
    else {
      box.hidden = true;
      return;
    }
    s = STEPS[at];
  } else if (fight && g.over() === 'caught') {
    go(index('caught'));
    s = STEPS[at];
  }
  if (s.page && !g.menu()) {
    go(index('end'));
    s = STEPS[at];
  }
  if (note === null && (!s.when || s.when())) note = s.enter?.() || {};
  if (note && s.done?.(note)) return go(at + 1);
  const back = note && s.back?.();
  if (back) return go(index(back));
  const show = !g.talking() && (!s.when || s.when());
  box.hidden = !show;
  if (show) draw(s);
}
function finish(whole) {
  clearInterval(timer);
  const was = g;
  g = null;
  at = -1;
  box.hidden = true;
  was?.end(whole);
}
box.addEventListener('click', e => {
  const b = e.target.closest('[data-tour]');
  if (!b) return;
  e.stopPropagation();
  if (b.dataset.tour === 'end') return finish(false);
  go(at + 1);
  tick();
});
// Enter means Next, without also pressing something in the game behind.
addEventListener(
  'keydown',
  e => {
    if (e.key !== 'Enter' || !g || box.hidden) return;
    const b = bubble.querySelector('[data-tour="next"]');
    if (b) {
      e.preventDefault();
      e.stopImmediatePropagation();
      b.click();
    }
  },
  true
);

export function startTour(context, from = 'walk') {
  if (g) finish(false);
  g = context;
  go(Math.max(0, index(from)));
  timer = setInterval(tick, 110);
  tick();
}
export const touring = () => (g ? STEPS[at]?.id : null);
