import { useState } from 'react';
import { ShareIcon } from '../components/Icons';
import type { MatchView } from '../game/protocol';
import { shareResult } from './share';

export function ShareButton({ match }: { match: MatchView }) {
  const [hasFailed, setHasFailed] = useState(false);
  return (
    <button
      type="button"
      className="share-button"
      onClick={async () => setHasFailed(!(await shareResult(match)))}
    >
      <ShareIcon />
      <span role="status">
        {hasFailed ? "Couldn't share. Try again" : 'Share result'}
      </span>
    </button>
  );
}
