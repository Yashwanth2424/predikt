import { cardName, isSpecial, SUIT_NAMES, type Card, type Suit } from '../../game/cards';
import { sum } from '../../game/scores';
import type { MatchView } from '../protocol';

export const namesOf = (match: MatchView) =>
  match.players.map(({ name }, p) => (p === 0 ? 'You' : name));

export const isBidding = ({ phase }: MatchView) =>
  phase === 'trump' || phase === 'predict';

export const isMyMove = (match: MatchView) =>
  match.turn === 0 && (isBidding(match) || match.phase === 'play');

export function trumpText({ trump, turnedUp, phase, dealer, players }: MatchView) {
  if (trump) return `${SUIT_NAMES[trump]} is trump`;
  if (phase !== 'trump') return turnedUp ? 'Jester: no trump' : 'No trump this round';
  return dealer === 0
    ? 'You choose the trump'
    : `${players[dealer].name} chooses the trump`;
}

const withCard = (card: Card) =>
  isSpecial(card) ? `a ${cardName(card)}` : cardName(card);

function waitingText({ players, turn, phase }: MatchView) {
  const { name, status } = players[turn];
  if (status !== 'here') {
    const where = status === 'left' ? 'left' : 'offline';
    return `${name} ${where} · ${phase === 'play' ? 'Using their cards' : 'Auto-play'}`;
  }
  if (phase === 'trump') return `${name} is choosing trump`;
  return phase === 'predict' ? `${name} is predicting` : `${name}'s turn`;
}

function myText({ phase, hand, playable, forbidden }: MatchView) {
  if (phase === 'trump') return 'Choose the trump colour';
  if (phase === 'predict') {
    return forbidden === null
      ? 'Predict your tricks'
      : `Predict your tricks · Not ${forbidden}`;
  }
  const led = playable.find((card) => !isSpecial(card));
  return playable.length < hand.length && led
    ? `Your turn · Follow ${SUIT_NAMES[led[0] as Suit].toLowerCase()}`
    : 'Your turn';
}

export function statusText(match: MatchView) {
  const { phase, winner, table, turn } = match;
  if (phase === 'result') return '';
  if (phase === 'trick' && winner !== null) {
    const card = table.find((played) => played.player === winner)?.card;
    const name = winner === 0 ? 'You win' : `${match.players[winner].name} wins`;
    return card ? `${name} with ${withCard(card)}` : name;
  }
  return turn === 0 ? myText(match) : waitingText(match);
}

export function predictedText({ phase, predictions, round }: MatchView) {
  if (phase !== 'predict') return '';
  return `${sum(predictions.map((p) => p ?? 0))} of ${round} predicted`;
}
