# Predikt

[![Check and publish](https://github.com/Yashwanth2424/predikt/actions/workflows/publish.yml/badge.svg)](https://github.com/Yashwanth2424/predikt/actions/workflows/publish.yml)

An online card game for 3 to 6 players. In every round you say how many tricks you will win,
and then you try to win exactly that many.

**Play it here:** https://yashwanth2424.github.io/predikt/

![Predikt](public/preview.jpg)

<p>
  <img src="docs/game-computer.jpg" width="620" alt="Round 9 on a computer: the table with four players, seven cards in the hand and the scores at the side">
  <img src="docs/game-phone.jpg" width="190" alt="Round 6 on a phone: three cards are on the table, and only the blue cards in the hand can be played">
</p>

## Why I made it

My friends and I like to play trick-taking card games like Wizard. It started as a small app
that counts our points and gives tips. Then I wanted to play when we are not in the same
place, so it became an online game.

## What you can do

- **Play with friends:** create a room, share the link and play. There is a chat, emoji
  reactions, and computer players for empty seats.
- **Profile:** name and picture, statistics and 10 badges. Saved on the device, without sign-up.
- **Play with computer:** the same game alone, also without internet. The computer players have
  three levels.
- **Trick helper:** for a game with real cards on the table. You enter the cards, and the app
  suggests what to predict and what to play. It also keeps the score.
- **Learn by playing:** three short rounds with tips for people who don't know the rules.

## Rules

- In round 1 everyone gets 1 card, in round 2 everyone gets 2 cards, and so on.
- The next card of the deck shows the trump colour. The last round has no trump.
- You have to follow the first colour if you can.
- An Oracle always wins and a Mist always loses. You can play them at any time.
- After an Oracle, everyone can play any card (our house rule).
- All predictions together may not be equal to the number of tricks.
- Right prediction: 20 points, plus 10 for each trick. Wrong: minus 10 for each trick off.

## Tech

- React, TypeScript and Vite
- Cloudflare Workers with Durable Objects and WebSockets for the online rooms
- Vitest and Playwright for the tests
- GitHub Actions and GitHub Pages for publishing

## How it works

```mermaid
flowchart TB
  app["React app<br>in the browser"]
  worker["Cloudflare Worker"]
  room["One Durable Object<br>per room"]
  rules["Shared game rules<br>src/game"]
  app <-->|WebSocket| worker
  worker <-->|room code| room
  rules -.-> app
  rules -.-> room
```

The game rules in `src/game` are written once and used on both sides.

**Online rooms:** every room is one Durable Object. It shuffles, checks every move and sends
each player only their own cards, so nobody can cheat by looking into the browser. Each phone
keeps a secret key for its seat, so you get your seat back after losing internet.

**Game with computer:** the game rules don't depend on the server, so the same code also runs
in the browser.

**Levels:** an easy player makes mistakes on purpose. A hard player tries every choice in many
random games and takes the best one. It only uses what it can see, never the cards of the others.

**Tips in the helper:** the app deals the unknown cards at random many times and plays the
round to the end. The card with the best average result is the suggestion. This runs in a web
worker, so the page doesn't freeze. It is only an estimate and can be wrong.

## Tests

- **Rules and logic (Vitest):** dealing, following the colour, tricks, scores, computer players,
  the helper, statistics and damaged saved games. One test plays full games with 3 to 6 players.
- **Room server (Vitest):** runs the real Worker and connects several players. Nobody receives
  the cards of another player, a move out of turn is refused, a seat can be taken back, and only
  the host can start a game or remove a player.
- **Whole app (Playwright):** opens the built app in a browser, starts a game, makes a prediction
  and checks that pages don't scroll sideways on a small phone.

## Folders

```
src/
  game/        rules of the game, used by the app and the server
  home/        first screen
  online/      rooms, waiting room, chat and connection to the server
  profile/     name, picture and colour, statistics and badges
  computer/    game against computer players and the lesson
  match/       the table: predict, play, results
  helper/      helper for games with real cards
  components/  parts used in several places
  hooks/       React hooks used in several places
  sounds/      all sounds, made with the Web Audio API
  art/         logo and card pictures as SVG
  utils/       small helper functions
  styles/      one CSS file for each part
server/        Cloudflare Worker for the online rooms
e2e/           tests in a real browser
docs/          pictures for this page
offline.ts     makes the app work without internet (used in the build)
```

## Run it on your computer

```bash
npm install
npm run server   # room server on port 8787
npm run dev      # app on port 5173
```

Other commands:

```bash
npm test           # test the logic and the server
npm run lint       # check the code
npm run build      # build the app
npm run test:e2e   # test the built app in a browser
```

The browser tests need `npm run build` and, once, `npx playwright install chromium`.

Every push to `main` runs all checks and then publishes the server and the app. For this, the
repository needs the secret `CLOUDFLARE_API_TOKEN`.

## Known limits

- The tips in the helper don't learn how your friends play.
- The profile, the statistics and the last games are only saved on your own device.
- The three levels only work in the game with the computer. Computer players in online rooms
  always play the same way.
- The limit for new rooms (10 in a minute from one network) is approximate. Joining a room has
  no limit.

## Licence

The code has the [MIT licence](LICENSE). The card pictures, the logo and the name Predikt are not
included, see [ARTWORK.md](ARTWORK.md).

This is a personal project and has nothing to do with the makers of any card game. The card
pictures and the logo were made only for this game.
