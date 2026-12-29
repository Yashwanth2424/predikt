import type { CSSProperties } from 'react';
import { Initial } from '../../components/Avatar';
import { Heading, Screen } from '../../components/Layout';
import { dealerText, starterText } from '../dealerText';
import { dealerOf, playerName, range } from '../game';
import { Hand } from '../Hand';
import { seatAngle } from '../Table';
import { useHelper } from '../useHelper';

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
  const { game, dispatch } = useHelper();
  const { players, starter } = game;
  return (
    <Screen
      back={{ label: 'Back', onClick: () => dispatch({ type: 'back' }) }}
      next={{
        label: starter === null ? 'Select a player' : starterText(game, starter),
        onClick: () => dispatch({ type: 'next' }),
        disabled: starter === null,
      }}
    >
      <Heading title="Who leads the first trick?">
        {dealerText(game) || "Tap the player on the dealer's left"}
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
