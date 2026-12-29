import { useState } from 'react';
import { Avatar } from '../components/Avatar';
import { GameLength } from '../components/GameLength';
import { Heading, Screen } from '../components/Layout';
import { LookEditor } from '../components/LookEditor';
import { Looks } from '../components/Looks';
import { TopBar } from '../components/TopBar';
import type { Look } from '../game/protocol';
import { goTo } from '../hooks/useRoute';
import { loadOnline, saveLook } from '../online/seat';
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
  const [look, setLook] = useState<Look>(
    () => loadOnline().look ?? { picture: 0, colour: 0 },
  );
  const [isEditing, setIsEditing] = useState(false);
  const old = saved.room && viewOf(saved.room);
  const canContinue = old && old.phase !== 'over';

  const start = () => {
    const room = newComputerGame(loadOnline().name, look, computers, length);
    saveComputerGame({ computers, length, level, room });
    toGame();
  };

  return (
    <Looks looks={[look]}>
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
          <h2 className="setup-label">Your picture</h2>
          <ul className="seats">
            <li>
              <Avatar player={0} name="You" />
              <span>You</span>
              <button
                type="button"
                className="small-button"
                aria-label="Change picture"
                onClick={() => setIsEditing(true)}
              >
                Change
              </button>
            </li>
          </ul>
          {isEditing && (
            <LookEditor
              look={look}
              name="You"
              taken={[]}
              onChange={(next) => {
                setLook(next);
                saveLook(next);
              }}
              onClose={() => setIsEditing(false)}
            />
          )}
        </Screen>
      </div>
    </Looks>
  );
}
