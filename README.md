# World Champion Adventure

## Play on your computer
Install Node.js 18 or newer, then run `npm start` in this folder and open http://localhost:3000

## Deploy to Railway
1. In Railway choose New Project > Deploy from GitHub repo > G_TextBattle.
2. Open the service > Variables and add `DEEPSEEK_API_KEY`. Never put the key in this repository.
3. Settings > Networking > Generate Domain.

Optional variables: `DEEPSEEK_MODEL` (default `deepseek-flash`), `AI_DAILY_LIMIT` (default 300 AI replies a day).
Without a key, or if DeepSeek fails, Gary uses built-in moves. Progress is saved in your browser.

## Edit the adventure
Story, Pokémon, moves and damage are all in public/data.js. Run `npm test` after changing battle rules.
