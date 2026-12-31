import { useState } from 'react';
import { GameLength } from '../components/GameLength';
import { Heading, Screen } from '../components/Layout';
import { TopBar } from '../components/TopBar';
import { goTo } from '../hooks/useRoute';
import { loadProfile } from '../profile/profile';
import { ProfileButton } from '../profile/ProfileButton';
import { newComputerGame, viewOf } from './game';
import { LevelChoice } from './LevelChoice';
import { loadComputerGame, saveComputerGame } from './storage';

const COMPUTERS = [2, 3, 4, 5];
const toGame = () => goTo({ page: 'computer', view: 'game' });

export function SetupScreen() {
  const saved = loadComputerGame();
  const [computers, setComputers] = useState(saved.computers);
  const [length, setLength] = useState(saved.length);
  const [level, setLevel] = useState(saved.level);
  const old = saved.room && viewOf(saved.room);
  const canContinue = old && old.phase !== 'over';

  const start = () => {
    const { name, look } = loadProfile();
    const room = newComputerGame(name, look, computers, length);
    saveComputerGame({ computers, length, level, room });
    toGame();
  };

  return (
    <div className="app">
      <TopBar />
      <Screen
        className={canContinue ? 'snug' : 'roomy'}
        back={{ label: 'Home', onClick: () => goTo({ page: 'home' }) }}
        next={{ label: canContinue ? 'Start new game' : 'Start game', onClick: start }}
      >
        <Heading title="Play with computer">
          No time limit. Works without internet.
        </Heading>
        {canContinue && (
          <button type="button" className="primary continue" onClick={toGame}>
            <strong>Continue your game</strong>
            <span>
              Round {old.round} of {old.rounds}
            </span>
          </button>
        )}
        <h2 className="setup-label">Computer players</h2>
        <div className="player-counts" role="group" aria-label="Computer players">
          {COMPUTERS.map((count) => (
            <button
              key={count}
              type="button"
              className={count === computers ? 'selected' : undefined}
              aria-pressed={count === computers}
              onClick={() => setComputers(count)}
            >
              {count}
            </button>
          ))}
        </div>
        <h2 className="setup-label">Level</h2>
        <LevelChoice level={level} onChange={setLevel} />
        <h2 className="setup-label">Game length</h2>
        <GameLength length={length} players={computers + 1} onChange={setLength} />
        <h2 className="setup-label">Your profile</h2>
        <ProfileButton className="profile-row">
          {({ name }) => (
            <>
              <span>{name || 'You'}</span>
              <u>Change</u>
              <span className="visually-hidden"> your profile</span>
            </>
          )}
        </ProfileButton>
      </Screen>
    </div>
  );
}
