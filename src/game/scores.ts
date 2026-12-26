export interface RoundScore {
  round: number;
  said: number[];
  won: number[];
}

export const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

export const points = (said: number, won: number) =>
  said === won ? 20 + 10 * said : -10 * Math.abs(said - won);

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
    return `Tricks won must add up to ${round}. Now it's ${sum(won)}.`;
  }
  if (sum(said) === round) return `Predictions can't add up to exactly ${round}.`;
  return '';
}

export const signed = (value: number) =>
  value === 0 ? '0' : `${value > 0 ? '+' : '−'}${Math.abs(value)}`;
