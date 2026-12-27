export interface RoundScore {
  round: number;
  said: number[];
  won: number[];
}

export const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

export const points = (said: number, won: number) =>
  said === won ? 20 + 10 * said : -10 * Math.abs(said - won);

export function explainPoints(said: number, won: number) {
  if (said === won) return won ? `20 bonus + ${won} × 10 for tricks` : '20 bonus';
  const off = Math.abs(said - won);
  return `${off} ${off === 1 ? 'trick' : 'tricks'} off × −10`;
}

export const totals = (scores: RoundScore[], players: number) =>
  Array.from({ length: players }, (_, p) =>
    sum(scores.map((s) => points(s.said[p], s.won[p]))),
  );

export const saveScore = (scores: RoundScore[], entry: RoundScore) =>
  [...scores.filter((s) => s.round !== entry.round), entry].sort(
    (a, b) => a.round - b.round,
  );

export function scoreProblem({ round, said, won }: RoundScore) {
  if (sum(won) !== round) {
    return `Tricks won: ${sum(won)} of ${round}`;
  }
  if (sum(said) === round) return `Predictions can't add up to ${round}`;
  return '';
}

export const signed = (value: number) =>
  value === 0 ? '0' : `${value > 0 ? '+' : '−'}${Math.abs(value)}`;

export const plainScore = (value: number) => (value < 0 ? signed(value) : String(value));

export const rankPlayers = (scores: number[]) =>
  scores.map((_, p) => p).sort((a, b) => scores[b] - scores[a] || a - b);

export const joinNames = (names: string[]) =>
  names.length > 1
    ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
    : (names[0] ?? '');

export function winnerTitle(names: string[], scores: number[]) {
  const best = Math.max(...scores);
  const leaders = names.filter((_, p) => scores[p] === best);
  if (leaders.length > 1) return `${joinNames(leaders)} share the win!`;
  return scores[0] === best ? 'You win the game!' : `${leaders[0]} wins the game!`;
}
