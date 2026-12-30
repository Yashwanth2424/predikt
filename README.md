# Predikt

[![Check and publish](https://github.com/Yashwanth2424/predikt/actions/workflows/publish.yml/badge.svg)](https://github.com/Yashwanth2424/predikt/actions/workflows/publish.yml)

An online card game for 3 to 6 players. In every round you say how many tricks you will win,
and then you try to win exactly that many.

**Play it here:** https://yashwanth2424.github.io/predikt/

![Predikt](public/preview.jpg)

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
- Vitest for the tests
- GitHub Actions and GitHub Pages for publishing

## How it works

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
```

## Run it on your computer

```bash
npm install
npm run server   # room server on port 8787
npm run dev      # app on port 5173
```

Other commands:

```bash
npm test         # run the tests
npm run lint     # check the code
npm run build    # build the app
```

Every push to `main` runs all checks and then publishes the server and the app. For this, the
repository needs the secret `CLOUDFLARE_API_TOKEN`.

## Known limits

- The tips in the helper don't learn how your friends play.
- The list of last games is only saved on your own phone.

This is a personal project and has nothing to do with the makers of any card game. The card
pictures and the logo were made only for this game.
