import { cardName, isSpecial, SUIT_NAMES, type Card, type Suit } from '../../game/cards';
import type { MatchView } from '../protocol';

export const namesOf = (match: MatchView) =>
  match.players.map(({ name }, p) => (p === 0 ? 'You' : name));

const withCard = (card: Card) =>
  isSpecial(card) ? `a ${cardName(card)}` : cardName(card);

function waitingText({ players, turn, phase }: MatchView) {
  const { name, status } = players[turn];
  if (status === 'left') return `${name} left. The app plays for them.`;
  if (status === 'away') return `${name} is away. The app plays soon.`;
  if (phase === 'trump') return `${name} chooses the trump colour.`;
  return phase === 'predict' ? `${name} is predicting…` : `${name} is playing…`;
}

function myText({ phase, hand, playable, forbidden }: MatchView) {
  if (phase === 'trump') return 'A Wizard! Choose the trump colour.';
  if (phase === 'predict') {
    return forbidden === null
      ? 'How many tricks will you win?'
      : `How many tricks? You can't say ${forbidden}.`;
  }
  const led = playable.find((card) => !isSpecial(card));
  return playable.length < hand.length && led
    ? `Your turn. Follow ${SUIT_NAMES[led[0] as Suit].toLowerCase()}.`
    : 'Your turn!';
}

export function statusText(match: MatchView) {
  const { phase, winner, table, turn } = match;
  if (phase === 'trick' && winner !== null) {
    const card = table.find((played) => played.player === winner)?.card;
    return `${namesOf(match)[winner]} won with ${card ? withCard(card) : 'this trick'}.`;
  }
  return turn === 0 ? myText(match) : waitingText(match);
}
