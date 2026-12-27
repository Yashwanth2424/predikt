import type { CSSProperties } from 'react';
import { Initial } from '../components/Avatar';
import { dealerText, starterText } from '../components/dealerText';
import { Hand } from '../components/Hand';
import { Heading, Screen } from '../components/Layout';
import { seatAngle } from '../components/Table';
import { dealerOf, playerName, range } from '../game/game';
import { useApp } from '../hooks/useApp';

const TurnDirection = () => (
  <svg className="turn-direction" viewBox="0 0 200 200" aria-hidden="true">
    <circle cx="100" cy="100" r="46" />
    {[60, 300].map((angle) => (
      <path
        key={angle}
        d="M-4-5L4 0-4 5"
        transform={`rotate(${angle} 100 100) translate(100 54)`}
      />
    ))}
  </svg>
);

export function StarterScreen() {
  const { game, dispatch } = useApp();
  const { players, starter } = game;
  return (
    <Screen
      back={{ label: 'Back', onClick: () => dispatch({ type: 'back' }) }}
      next={{
        label: starter === null ? 'Tap who starts' : starterText(game, starter),
        onClick: () => dispatch({ type: 'next' }),
        disabled: starter === null,
      }}
    >
      <Heading title="Who starts the first trick?">
        {dealerText(game) || "Tap the person on the dealer's left."}
      </Heading>
      <div className="table">
        <TurnDirection />
        <div className="pile">
          <i />
          <i />
          <i />
        </div>
        {range(players).map((p) => {
          const angle = seatAngle(p, players);
          const style = {
            left: `${50 + 37.5 * Math.cos(angle)}%`,
            top: `${49 + 37.5 * Math.sin(angle)}%`,
            '--seat': p,
          } as CSSProperties;
          return (
            <button
              key={p}
              type="button"
              className={`chair player-${p}${p === starter ? ' selected-chair' : ''}`}
              style={style}
              aria-label={starterText(game, p)}
              onClick={() => dispatch({ type: 'setStarter', player: p })}
            >
              {p === dealerOf(game) && <em>Dealer</em>}
              <b>
                <Initial player={p} name={playerName(game, p)} />
              </b>
              <span>{playerName(game, p)}</span>
            </button>
          );
        })}
      </div>
      <div className="peek">
        <Hand small />
      </div>
    </Screen>
  );
}
