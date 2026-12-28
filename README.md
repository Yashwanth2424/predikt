# Predikt

A browser card game with Oracles and Mists. Predict your tricks, then win exactly that many.
No download and no sign-up. It has three sections:

- **Play with friends** – an online game for 3 to 6 people, each on their own phone. Computer
  players can fill empty seats, the host can choose a shorter game, and everyone can pick a
  picture, chat and send emoji reactions
- **Play with computer** – the same game against 2 to 5 computer players. It runs completely in
  the browser, so it works without internet and has no time limit
- **Trick helper** – used next to a real game with real cards, also with Wizard cards. It tracks every card, suggests
  a prediction and a card to play, and keeps the score

New players can learn the rules in a short guided game, and results can be shared as a picture.
The app remembers the last 10 finished online and computer games on your own phone.

[![Check and publish](https://github.com/Yashwanth2424/predikt/actions/workflows/publish.yml/badge.svg)](https://github.com/Yashwanth2424/predikt/actions/workflows/publish.yml)

**Live:** https://yashwanth2424.github.io/predikt/

## What the helper does

- Works for 3 to 6 players
- Enter your hand, everyone's predictions and each card that is played
- Suggests how many tricks to predict and which card to play, with a short reason
- Blocks things the rules don't allow, such as a fifth Oracle
- Adds up the points after every round, shows who moved up and lets you fix mistakes
- Works without internet after the first visit, and keeps the screen on during a round
- Saves the game in the browser, without an account

## How the online game works

Each room is a Cloudflare Durable Object that keeps the list of players and talks to their
phones over WebSockets. A player's browser keeps a secret key for its seat, so they get the
same seat back after losing internet. Rooms that nobody uses are deleted after 12 hours.

The server is the referee. It shuffles with a secure random source, checks every move and
only sends each player their own cards. A turn takes at most 45 seconds. After that, or when
someone is away, the server plays an allowed card for them so the others can go on. A new
version of the app loads by itself, but never in the middle of a game.

## How the suggestions work

The app deals the unseen cards to the other players at random, many times. It respects what
is already known: who has run out of a colour and how many tricks each person predicted. For
every possible card it plays the round to the end and picks the card with the best average
points. This runs in a web worker, so the page stays responsive.

It is an estimate, not a guarantee. The simulated players follow simple rules, so real people
will surprise it.

## Rules it uses

- Follow the led colour if you can. Oracles and Mists are always allowed
- House rule: after an Oracle, any card may be played
- The last round has no trump
- Predictions may not add up to the number of tricks
- Exact prediction: 20 points plus 10 per trick. Otherwise minus 10 for each trick off

## Built with

React, TypeScript and Vite. Tests with Vitest.

```bash
npm install
npm run dev      # start locally
npm run server   # start the room server locally
npm test         # run the tests
npm run build    # build the site into dist
```

## Publishing

Every push to `main` runs the format check, lint, tests and build on GitHub Actions. Only if all
of them pass, the server goes to Cloudflare and then the site to GitHub Pages. This needs one
repository secret, `CLOUDFLARE_API_TOKEN`.

## Project structure

- `src/game` – rules, app state, scores and the suggestions, without any React
- `src/online` – the room screens and the connection to the server
- `server` – the room server and its rules
- `src/screens` – one file per screen of the helper
- `src/components` – shared parts such as the cards, the fan and the table
- `src/hooks` – suggestions in the background and card movement
- `src/art` – the card pictures, drawn as SVG

## Known limits

- The helper only saves the game on one device
- The suggestions don't learn how your friends play

This is a private student project. It is not connected to the makers of any card game, and
all card pictures are original.
