import type { MatchView, Move } from '../game/protocol';

// How the table looks right after my own move. It is shown at once, and the answer
// of the server follows a moment later. Null when the move isn't possible (any more).
export function expected(match: MatchView, move: Move): MatchView | null {
  const { phase, turn, hand, table, predictions, players, round } = match;
  if (move.type === 'ready') {
    if (phase !== 'result' || match.ready[0]) return null;
    return { ...match, ready: match.ready.with(0, true) };
  }
  if (turn !== 0) return null;
  if (move.type === 'predict') {
    if (phase !== 'predict' || move.tricks === match.forbidden) return null;
    const said = predictions.with(0, move.tricks);
    return {
      ...match,
      predictions: said,
      forbidden: null,
      turn: said.includes(null) ? 1 : 0,
    };
  }
  if (move.type === 'play') {
    if (phase !== 'play' || !match.playable.includes(move.card)) return null;
    const index = (round - hand.length) * players.length + table.length;
    const played = [...table, { player: 0, card: move.card, index }];
    return {
      ...match,
      hand: hand.toSpliced(hand.indexOf(move.card), 1),
      playable: [],
      table: played,
      turn: played.length < players.length ? 1 : 0,
    };
  }
  return null;
}
