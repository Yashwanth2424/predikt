import { isSpecial, SUIT_NAMES, type Suit } from '../game/cards';
import type { MatchView } from '../game/protocol';
import { isBidding, namesOf } from '../match/texts';
import { plural } from '../utils/text';

export const LESSON_ROUNDS = 3;

export interface Tip {
  id: string;
  text: string;
  // The computer players wait until this tip is closed.
  waits?: boolean;
}

const colour = (suit: Suit) => SUIT_NAMES[suit].toLowerCase();

function trumpTip({ trump, turnedUp, round, rounds }: MatchView) {
  if (trump) {
    return `${SUIT_NAMES[trump]} is trump in this round. A ${colour(trump)} card beats every other colour.`;
  }
  if (round === rounds) return 'This is the last round, and it has no trump.';
  return turnedUp === 'J' ? 'A Mist was turned up, so this round has no trump.' : null;
}

function predictTip({ round, forbidden }: MatchView) {
  const reason = `because all predictions together may not make ${round}`;
  if (round === 1) {
    return forbidden === null
      ? 'Your turn! Is your card strong? Then pick 1. If not, pick 0.'
      : `Your turn! This time you can only pick ${1 - forbidden}, ${reason}.`;
  }
  const question = `Your turn! How many of the ${round} tricks will you win?`;
  return forbidden === null ? question : `${question} Not ${forbidden}, ${reason}.`;
}

function playTip({ hand, playable, predictions, wins, round }: MatchView) {
  const led = playable.find((card) => !isSpecial(card));
  if (playable.length < hand.length && led) {
    const suit = colour(led[0] as Suit);
    return `The first colour was ${suit}. You have ${suit}, so you must play it. The dark cards are not allowed.`;
  }
  if (round === 1) return 'Your turn! Tap your card to play it.';
  const missing = (predictions[0] ?? 0) - wins[0];
  if (missing > 0)
    return `You still need ${plural(missing, 'trick')}. Play a strong card.`;
  return "You don't need more tricks. Play a weak card, so that you don't win.";
}

function winTip(match: MatchView) {
  const { table, winner, trump } = match;
  const card = table.find(({ player }) => player === winner)?.card;
  if (winner === null || !card) return null;
  const who = winner === 0 ? 'You win' : `${namesOf(match)[winner]} wins`;
  if (card === 'W') return `${who} this trick, because the first Oracle always wins.`;
  if (card === 'J')
    return `${who} this trick. Everyone played a Mist, so the first one wins.`;
  const suit = card[0] as Suit;
  return suit === trump
    ? `${who} this trick with the highest trump card.`
    : `${who} this trick with the highest ${colour(suit)} card. ${SUIT_NAMES[suit]} was the first colour.`;
}

function resultTip({ scores, round, rounds }: MatchView) {
  const { said, won } = scores[scores.length - 1];
  const off = Math.abs(said[0] - won[0]);
  const result = off
    ? `Your prediction was ${off} off. You lose 10 points for each trick off.`
    : 'Exactly right! You get 20 points, and 10 more for each trick you won.';
  return round < rounds ? `${result} Now everyone gets ${round + 1} cards.` : result;
}

export function tipFor(match: MatchView, seen: string[]): Tip | null {
  const { phase, round, turn, hand } = match;
  const tips: (Tip | null)[] = [];
  const add = (id: string, text: string | null, waits = false) =>
    tips.push(text ? { id, text, waits } : null);

  if (isBidding(match)) {
    if (round === 1) {
      add(
        'goal',
        'Say how many tricks you will win, then win exactly that many. In a trick, everyone plays one card.',
        true,
      );
    }
    if (phase === 'predict') add(`trump-${round}`, trumpTip(match), true);
    if (hand.includes('W')) add('oracle', 'You have an Oracle. It always wins.', true);
    if (hand.includes('J')) add('mist', 'You have a Mist. It always loses.', true);
    if (turn === 0 && phase === 'trump') {
      add(
        `choose-${round}`,
        'An Oracle was turned up. You are the dealer, so you pick the trump colour.',
      );
    }
    if (turn === 0 && phase === 'predict') add(`predict-${round}`, predictTip(match));
  }
  if (phase === 'play' && turn === 0) {
    add(`play-${round}-${hand.length}`, playTip(match));
  }
  if (phase === 'trick' && round < LESSON_ROUNDS) {
    add(`win-${round}-${hand.length}`, winTip(match), true);
  }
  if (phase === 'result') add(`result-${round}`, resultTip(match));
  if (phase === 'over')
    add('over', 'Now you know the game. Play a longer one or invite your friends!');
  return tips.find((tip) => tip && !seen.includes(tip.id)) ?? null;
}
