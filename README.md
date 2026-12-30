# World Champion Adventure

A 3D creature-catching adventure for the browser: explore, catch, level up, evolve and battle.

## Play on your computer
Install Node.js 18 or newer, then run `npm start` in this folder and open http://localhost:3000

## How to play
- **Move:** WASD, arrow keys or the on-screen joystick. Hold Shift to run, drag to look around, press E or the yellow button to talk or enter.
- **Keys:** R ride, M map, B bag, Q quests, T team, Esc menu. In battle, press the number shown on a button, T to type, Space for the timing ring.
- **Battle:** you see the rival's next move before it lands. Attack, dodge, brace or swap. Dodging, bracing and attacking fill the power bar for signature moves.
- **Timing:** tap or press Space as the ring closes for a stronger hit, or a dodge that strikes back. It can be turned off in Options.
- **Lasting effects:** strong moves can burn, shock, freeze, put to sleep or crack a guard, depending on type.
- **Team up:** with full power, once a battle, two creatures attack together. Guardians charge up big attacks too, so watch for the warning.
- **Say:** type a command, or chain several ("dodge then hydro beam then attack"), or make a ruling. Chains can also be tapped together under Attack. "Overrule" takes back the last turn.
- **Catch:** walk up to a creature in tall grass and press the Battle button (E), weaken it, then throw an orb. Creatures gain levels, and young ones evolve.
- **Day and night:** a full day lasts ten minutes. Ghost and Dark creatures come out more after dark.
- **Ride:** press R (or tap Ride) to ride the first creature in your team. Water creatures cross the sea, Fire creatures cross lava, dragons and Galewing fly.
- **Coins and shop:** battles, quests and chests give coins. Pennywhistle's Shop sells items and lasting upgrades. Heal from the Bag at any time, or free with Nurse Pippa.
- **Things to do:** the menu opens on a list of every goal with progress (J).
- **Bounties:** the board by the fountain always has three jobs (O). Prizes include charms, from common to legendary, that creatures can wear.
- **Creature maker:** My creatures > Make a new creature. Attacks can be borrowed from the same type or invented by the AI (needs `DEEPSEEK_API_KEY`; without it the game makes up names itself).
- **Normal creatures:** they lean towards a type each time they win, depending on the land, the time of day and what they beat. From level 18, or level 10 after a tough battle, the player chooses what they become. The rules are `AWAKEN`, `LAND_TYPE` and `GROWN` in `public/creatures.js`, and the Guide page is written from them.
- **The Skybell League:** 100 trainers, four classes, promotion matches and a Masters Tournament (L). Challengers also walk up in the world. A family member can take a place on the ladder.
- **Difficulty:** lands, guardians, champions and story bosses rise to match the team, and creatures above level 50 have extra health. Mighty creatures are bigger and carry better prizes. Relaxed, Matched or Fierce is on the Options page; the rules are in `public/challenge.js`.
- **Mastery stars:** level 100 creatures earn up to five stars, each a choice of Might, Heart or Spirit (`public/mastery.js`).
- **Saves:** the title screen has three separate adventures. A new one starts with a single creature. Options > Save a backup downloads a file that can be loaded again.
- **Story:** The Broken Skybell has eleven chapters. Each guardian's emblem opens a gate to a new land.
- **Two players:** duel on one laptop, or team up against a giant.
- **Guided start:** a new game offers a tour that teaches walking, battling, catching and the menu. It can be skipped, and replayed from the Guide page.
- **Rare visitors:** every few minutes an alarm sounds and one of five rare creatures arrives for about two minutes. Catch it, beat it or befriend it to learn a new move.
- **Map:** tap anywhere you've discovered to travel there. The Guide page answers common questions.
- **Quests, caves and treasure:** people with a gold ! need help. The Quests page keeps track, and the arrow points the way.
- **Goal:** beat the four guardians (west, east, south and north of town), then win the Grand Cup. A legend appears in each land once its guardian is beaten.

## Your own pictures
Put images in `public/pictures` and they appear on the Story page.

## Deploy to Railway
1. In Railway choose New Project > Deploy from GitHub repo > G_TextBattle.
2. Open the service > Variables. Set `SITE_PASSWORD` to keep the site private (any username works), and `DEEPSEEK_API_KEY` for the AI rival. Never put either in this repository.
3. Settings > Networking > Generate Domain.

Optional: `DEEPSEEK_MODEL` (default `deepseek-flash`), `AI_DAILY_LIMIT` (default 300 AI replies a day).
Without a key, or if DeepSeek fails, rivals use built-in moves. Progress is saved in your browser.

## Edit the adventure
- `public/data.js`: the first team, their moves, signature moves and rematches
- `public/creatures.js`: the new starting team, wild creatures, types, lands, quests, caves, treasure, guardians and the Grand Cup
- `public/league.js`: league rules, trainers and the tournament
- `public/story.js`: story chapters, far lands, the Quiet Order and two-player rules
- `public/maker.js`: creature maker parts, first creatures and levels for a fresh start
- `public/js/sculpt.js`: how creatures and people look
- `public/js/world.js`: the map and its people

## How the code is organised
- `public/*.js`: the content and rules (creatures, battles, story, creature maker). These run without a browser, so `npm test` can check them.
- `public/game/`: the game's screens. `state.js` holds the saved game, and the rest are one job each: `fight.js` battles, `menu.js` menu pages, `input.js` buttons and keys, `quests.js`, `prizes.js`, `chapters.js`, `people.js`, `hud.js`, `together.js`.
- `public/js/`: everything drawn or heard (world, battle arena, creatures, sound).
- `public/app.js` starts it all. `server.js` serves the site and `ai.js` talks to DeepSeek.

To lay code out in the same style, run `npx prettier --write` on the files you changed.

## Checking changes
- `npm test` checks the battle rules, quests, saves and story data in a second or two. Run it after any change.
- `npm run test:play` plays the real game in a browser: the tour, story, creature maker, saves, battles and more. It takes a few minutes and needs a one-off setup, described at the top of `tests/play.js`.

Saves made before the creatures were renamed are converted when they load (`public/renames.js`).
 3D is drawn with Three.js (MIT licence, included in `public/vendor`).
