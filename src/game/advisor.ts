import { JESTER, rankOf, suitIndex, WIZARD } from './cards';
import { points } from './scores';
import { legalCards, newTrick, playInto, power, type Trick } from './trick';

export interface Situation {
  players: number;
  trump: number;
  hand: number[];
  unseen: number[];
  handSizes: number[];
  voids: Set<number>[];
  turn: number;
  trick: Trick;
  wins: number[];
  said: (number | null)[];
  // My own prediction, or null while I still have to make it.
  target: number | null;
  forbidden: number | null;
}

export interface Advice {
  pick: number;
  exactChance: number;
  winChance: number;
}

interface Candidate {
  option: number;
  points: number;
  exact: number;
  wins: number;
  samples: number;
}

const value = (card: number, trump: number) => {
  if (card === WIZARD) return 100;
  if (card === JESTER) return -1;
  return suitIndex(card) === trump ? 20 + rankOf(card) : rankOf(card);
};

const PLAIN_STRENGTH = [0.02, 0.05, 0.12, 0.24, 0.42, 0.68];

// Rough chance that a card wins a trick.
function strength(card: number, trump: number, players: number) {
  if (card === WIZARD) return 0.97;
  if (card === JESTER) return 0;
  const rank = rankOf(card);
  const fewPlayers = (6 - players) * 0.04;
  if (suitIndex(card) === trump) return Math.min(0.95, 0.25 + rank * 0.052 + fewPlayers);
  return (PLAIN_STRENGTH[rank - 8] ?? 0.01) + (rank > 8 ? fewPlayers : 0);
}

export const estimateTricks = (hand: number[], trump: number, players: number) =>
  hand.reduce((total, card) => total + strength(card, trump, players), 0);

function pickByValue(cards: number[], trump: number, highest: boolean) {
  return cards.reduce((a, b) =>
    (highest ? value(b, trump) > value(a, trump) : value(b, trump) < value(a, trump))
      ? b
      : a,
  );
}

// Simple player used inside the simulation.
export function chooseCard(
  hand: number[],
  need: number,
  trick: Trick,
  players: number,
  trump: number,
) {
  const legal = legalCards(hand, trick);
  if (legal.length === 1) return legal[0];
  const isLast = trick.size === players - 1;

  if (need <= 0) {
    const losing = legal.filter((c) => power(c, trick, trump) <= trick.best);
    return losing.length
      ? pickByValue(losing, trump, true)
      : pickByValue(legal, trump, isLast);
  }

  const winning = legal.filter((c) => power(c, trick, trump) > trick.best);
  if (!winning.length) return pickByValue(legal, trump, false);
  const withoutWizard = winning.filter((c) => c !== WIZARD);
  if (isLast)
    return withoutWizard.length ? pickByValue(withoutWizard, trump, false) : WIZARD;

  const top = withoutWizard.length ? pickByValue(withoutWizard, trump, true) : null;
  if (top !== null && top !== JESTER) {
    const strongTrump = suitIndex(top) === trump && rankOf(top) >= 6;
    if (rankOf(top) >= 11 || strongTrump) return top;
  }
  const mustHurry = need >= hand.length - 1 || hand.length < 4;
  if (winning.includes(WIZARD) && mustHurry) return WIZARD;
  if (need >= hand.length && top !== null) return top;
  return pickByValue(legal, trump, false);
}

function shuffle(cards: number[]) {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

const MAX_DEAL_TRIES = 12;

// Deals the unseen cards to the others without giving anyone a suit they have run out of.
export function dealUnseen({ hand, unseen, handSizes, voids }: Situation) {
  const others = handSizes
    .map((_, p) => p)
    .slice(1)
    .sort((a, b) => voids[b].size - voids[a].size);

  for (let attempt = 1; ; attempt++) {
    const ignoreVoids = attempt === MAX_DEAL_TRIES;
    const pool = shuffle([...unseen]);
    const hands: number[][] = [[...hand]];
    for (const p of others) {
      hands[p] = [];
      for (let i = pool.length - 1; i >= 0 && hands[p].length < handSizes[p]; i--) {
        if (ignoreVoids || !voids[p].has(suitIndex(pool[i]))) {
          hands[p].push(pool.splice(i, 1)[0]);
        }
      }
    }
    if (ignoreVoids || others.every((p) => hands[p].length === handSizes[p]))
      return hands;
  }
}

function stillNeeded({ said, wins }: Situation, player: number) {
  const prediction = said[player];
  return prediction === null ? null : prediction - wins[player];
}

// Someone who predicted many tricks probably holds strong cards,
// so of a few random deals we keep the one that fits the predictions best.
function likelyDeal(situation: Situation) {
  const { players, trump, said } = situation;
  let best = dealUnseen(situation);
  if (!said.some((s, p) => p > 0 && s !== null)) return best;

  let smallestMiss = Infinity;
  for (let i = 0; i < 4; i++) {
    const hands = i === 0 ? best : dealUnseen(situation);
    let miss = 0;
    for (let p = 1; p < players; p++) {
      const need = stillNeeded(situation, p);
      if (need === null) continue;
      miss += Math.abs(estimateTricks(hands[p], trump, players) - Math.max(0, need));
    }
    if (miss < smallestMiss) {
      smallestMiss = miss;
      best = hands;
    }
  }
  return best;
}

function playOut(
  situation: Situation,
  hands: number[][],
  needs: number[],
  firstCard: number | null,
) {
  const { players, trump } = situation;
  const wins = Array<number>(players).fill(0);
  let trick = { ...situation.trick };
  let player = situation.turn;
  let forced = firstCard;
  let firstWinner = -1;
  let cardsLeft = hands.reduce((total, h) => total + h.length, 0);

  while (cardsLeft > 0) {
    const hand = hands[player];
    const card =
      forced ?? chooseCard(hand, needs[player] - wins[player], trick, players, trump);
    forced = null;
    hand.splice(hand.indexOf(card), 1);
    cardsLeft--;
    playInto(trick, player, card, trump);

    if (trick.size === players) {
      player = trick.winner;
      wins[player]++;
      if (firstWinner < 0) firstWinner = player;
      trick = newTrick();
    } else {
      player = (player + 1) % players;
    }
  }
  return { mine: wins[0], wonFirst: firstWinner === 0 };
}

function options({ hand, trick, target, trump, players, forbidden }: Situation) {
  if (target !== null) return [...new Set(legalCards(hand, trick))];
  const guess = Math.round(estimateTricks(hand, trump, players));
  const from = Math.max(0, guess - 4);
  const to = Math.min(hand.length, guess + 3);
  return Array.from({ length: to - from + 1 }, (_, i) => from + i).filter(
    (tricks) => tricks !== forbidden,
  );
}

function simulateOnce(situation: Situation, candidates: Candidate[]) {
  const { players, trump, target, wins } = situation;
  const hands = likelyDeal(situation);
  const needs = hands.map(
    (hand, p) =>
      stillNeeded(situation, p) ??
      Math.round(estimateTricks(hand, trump, players) + Math.random() - 0.5),
  );

  for (const candidate of candidates) {
    const goal = target ?? candidate.option;
    needs[0] = goal - wins[0];
    const result = playOut(
      situation,
      hands.map((h) => [...h]),
      needs,
      target === null ? null : candidate.option,
    );
    const total = wins[0] + result.mine;
    candidate.points += points(goal, total);
    candidate.exact += Number(total === goal);
    candidate.wins += Number(result.wonFirst);
    candidate.samples++;
  }
}

function bestOf(candidates: Candidate[]): Advice {
  const best = candidates.reduce((a, b) => (b.points > a.points ? b : a));
  return {
    pick: best.option,
    exactChance: best.exact / best.samples,
    winChance: best.wins / best.samples,
  };
}

const startCandidates = (situation: Situation): Candidate[] =>
  options(situation).map((option) => ({
    option,
    points: 0,
    exact: 0,
    wins: 0,
    samples: 0,
  }));

export function adviseNow(situation: Situation, deals: number) {
  const candidates = startCandidates(situation);
  for (let i = 0; i < deals; i++) simulateOnce(situation, candidates);
  return bestOf(candidates);
}

const TIME_BUDGET = 900;
const MAX_DEALS = 1200;
const SLICE = 24;

// Works in short slices so the page stays responsive. Returns a function that stops it.
export function adviseInBackground(
  situation: Situation,
  onDone: (advice: Advice) => void,
) {
  const candidates = startCandidates(situation);
  const deadline = performance.now() + TIME_BUDGET;
  let deals = 0;
  let timer: ReturnType<typeof setTimeout>;

  const run = () => {
    const sliceEnd = performance.now() + SLICE;
    do {
      simulateOnce(situation, candidates);
      deals++;
    } while (deals < MAX_DEALS && performance.now() < sliceEnd);
    if (deals < MAX_DEALS && performance.now() < deadline) timer = setTimeout(run);
    else onDone(bestOf(candidates));
  };
  timer = setTimeout(run);
  return () => clearTimeout(timer);
}

export function isSureWin({ trick, trump, players, unseen }: Situation, card: number) {
  const next = { ...trick };
  playInto(next, 0, card, trump);
  if (next.winner !== 0) return false;
  if (next.size === players || card === WIZARD) return true;
  return !unseen.some((other) => power(other, next, trump) > next.best);
}
