import { useState } from 'react';
import { Avatar } from '../components/Avatar';
import { Sheet } from '../components/Sheet';
import { plainScore } from '../game/scores';
import { BADGES } from './badges';
import type { Profile } from './profile';
import { loadStats, type Tally } from './stats';

const KINDS = [
  { kind: 'friends', label: 'With friends' },
  { kind: 'computer', label: 'With computer' },
] as const;

const percent = (part: number, all: number) =>
  all ? `${Math.round((part / all) * 100)}%` : '–';

const tilesOf = ({ games, won, points, best, rounds, exact }: Tally) => [
  { label: 'Games', value: games },
  { label: 'Won', value: won },
  { label: 'Win rate', value: percent(won, games) },
  { label: 'Points', value: plainScore(points) },
  { label: 'Best game', value: best === null ? '–' : plainScore(best) },
  { label: 'Exact', value: percent(exact, rounds) },
];

interface Props {
  profile: Profile;
  onEdit: () => void;
  onClose: () => void;
}

export function ProfileSheet({ profile, onEdit, onClose }: Props) {
  const [stats] = useState(loadStats);
  const [kind, setKind] = useState<'friends' | 'computer'>(
    stats.friends.games || !stats.computer.games ? 'friends' : 'computer',
  );
  const earned = BADGES.filter(({ id }) => stats.badges[id]).length;
  return (
    <Sheet title="Your profile" onClose={onClose}>
      <div className="profile-head">
        <Avatar player={0} name={profile.name || 'You'} />
        <strong>{profile.name || 'You'}</strong>
        <button type="button" className="small-button" onClick={onEdit}>
          Edit
        </button>
      </div>
      <div className="length" role="group" aria-label="Which games">
        {KINDS.map((choice) => (
          <button
            key={choice.kind}
            type="button"
            aria-pressed={choice.kind === kind}
            onClick={() => setKind(choice.kind)}
          >
            {choice.label}
          </button>
        ))}
      </div>
      <dl className="stats">
        {tilesOf(stats[kind]).map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <h3 className="badges-title">
        Badges
        <small>
          {earned} of {BADGES.length}
        </small>
      </h3>
      <ul className="badges">
        {BADGES.map(({ id, icon, name, how, goal }) => (
          <li key={id} className={stats.badges[id] ? undefined : 'locked'}>
            <i aria-hidden="true">{icon}</i>
            <b>{name}</b>
            <small>{how}</small>
            {goal && !stats.badges[id] && (
              <em>
                {stats.friends.games} / {goal}
              </em>
            )}
            <span className="visually-hidden">
              {stats.badges[id] ? 'You have this badge' : 'Not yet'}
            </span>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
