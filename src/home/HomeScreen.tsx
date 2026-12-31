import { useState } from 'react';
import { FannedCards } from '../components/FannedCards';
import { HowToPlay } from '../components/HowToPlay';
import { Mark, Wordmark } from '../components/Logo';
import { TopBar } from '../components/TopBar';
import { loadComputerGame } from '../computer/storage';
import { goTo } from '../hooks/useRoute';
import { loadHistory } from '../match/history';
import { ProfileButton } from '../profile/ProfileButton';
import { FullScreenHelp } from './FullScreenHelp';
import { LastGames } from './LastGames';
import { useInstall } from './useInstall';

const toLesson = () => goTo({ page: 'computer', view: 'lesson' });

export function HomeScreen() {
  const [sheet, setSheet] = useState<'rules' | 'fullScreen' | 'history' | null>(null);
  const { canInstall, install } = useInstall();
  const [hasHistory] = useState(() => loadHistory().length > 0);
  const [isNew] = useState(() => !hasHistory && !loadComputerGame().hasLearned);
  const close = () => setSheet(null);
  return (
    <div className="app">
      <TopBar
        start={
          <nav>
            <ProfileButton className="profile-chip" hasDetails>
              {({ name }) => (
                <>
                  <span>{name || 'Profile'}</span>
                  {name && <span className="visually-hidden">, your profile</span>}
                </>
              )}
            </ProfileButton>
          </nav>
        }
      />
      <main className="home">
        <div className="brand">
          <Mark />
          <h1 tabIndex={-1}>
            <Wordmark />
          </h1>
          <p>Call your tricks. Win the table.</p>
        </div>
        <button
          type="button"
          className="choice featured"
          onClick={() => goTo({ page: 'friends' })}
        >
          <FannedCards cards={['r13', 'W', 'b12', 'J', 'g11']} />
          <strong>Play with friends</strong>
          <span>3–6 players · No sign-up</span>
        </button>
        <div className="choices">
          <button
            type="button"
            className="choice"
            onClick={() => goTo({ page: 'computer' })}
          >
            <strong>Play with computer</strong>
            <span>No waiting, no internet needed</span>
          </button>
          <button
            type="button"
            className="choice"
            onClick={() => goTo({ page: 'helper' })}
          >
            <strong>Trick helper</strong>
            <span>Tips and scores for real cards</span>
          </button>
        </div>
        <div className="home-links">
          {isNew && (
            <button type="button" className="learn" onClick={toLesson}>
              Learn by playing
            </button>
          )}
          <button type="button" onClick={() => setSheet('rules')}>
            How to play
          </button>
          {hasHistory && (
            <button type="button" onClick={() => setSheet('history')}>
              Last games
            </button>
          )}
          {canInstall && (
            <button type="button" onClick={install ?? (() => setSheet('fullScreen'))}>
              Full screen
            </button>
          )}
        </div>
      </main>
      {sheet === 'rules' && <HowToPlay onClose={close} onLearn={toLesson} />}
      {sheet === 'history' && <LastGames onClose={close} />}
      {sheet === 'fullScreen' && <FullScreenHelp onClose={close} />}
    </div>
  );
}
