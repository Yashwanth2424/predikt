import { points, signed, sum, type RoundScore } from '../game/scores';
import { joinNames } from '../utils/text';

interface Props {
  names: string[];
  scores: RoundScore[];
}

export function Awards({ names, scores }: Props) {
  const everyone = names.map((_, p) => p);
  const exact = everyone.map((p) => scores.filter((s) => s.said[p] === s.won[p]).length);
  const tricks = everyone.map((p) => sum(scores.map((s) => s.won[p])));
  const best = everyone.map((p) =>
    Math.max(...scores.map((s) => points(s.said[p], s.won[p]))),
  );
  const top = Math.max(...best);
  const topRounds = scores.filter((s) =>
    everyone.some((p) => points(s.said[p], s.won[p]) === top),
  );
  const leaders = (values: number[]) =>
    joinNames(names.filter((_, p) => values[p] === Math.max(...values)));

  const awards = [
    {
      icon: '🎯',
      title: 'Most exact predictions',
      who: leaders(exact),
      value: `${Math.max(...exact)} of ${scores.length}`,
    },
    {
      icon: '🚀',
      title:
        topRounds.length === 1
          ? `Best round · Round ${topRounds[0].round}`
          : 'Best round',
      who: leaders(best),
      value: signed(top),
    },
    {
      icon: '🃏',
      title: 'Most tricks won',
      who: leaders(tricks),
      value: Math.max(...tricks),
    },
  ];
  return (
    <section className="awards">
      <h2>Game summary</h2>
      <ul>
        {awards.map(({ icon, title, who, value }) => (
          <li key={icon}>
            <i aria-hidden="true">{icon}</i>
            <span>
              <small>{title}</small>
              {who}
            </span>
            <b>{value}</b>
          </li>
        ))}
      </ul>
    </section>
  );
}
