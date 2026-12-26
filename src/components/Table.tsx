import type { ReactNode } from 'react';
import { dealerOf, playerName, range } from '../game/game';
import { useApp } from '../hooks/useApp';

// Player 0 sits at the bottom, the others follow clockwise.
export function seatAngle(player: number, players: number) {
  return Math.PI / 2 + (player * 2 * Math.PI) / players;
}

interface Props {
  current: number | null;
  winner?: number;
  slot: (player: number) => ReactNode;
  tally?: (player: number) => string | null;
  children: ReactNode;
}

export function Table({ current, winner, slot, tally, children }: Props) {
  const { game } = useApp();
  const { players } = game;
  const spread = players > 4 ? 37 : 38;

  return (
    <div className="table table-play">
      {range(players).map((p) => {
        const angle = seatAngle(p, players);
        const count = tally?.(p);
        return (
          <div
            key={p}
            className={`seat player-${p}${p === current ? ' current' : ''}${p === winner ? ' won' : ''}`}
            style={{
              left: `${50 + spread * Math.cos(angle)}%`,
              top: `${50 + 33 * Math.sin(angle)}%`,
            }}
          >
            {p === dealerOf(game) && <em>Dealer</em>}
            {slot(p) ?? <i className="slot" />}
            <b>
              <span>{playerName(game, p)}</span>
              {count && <u>{count}</u>}
            </b>
          </div>
        );
      })}
      <div className="table-centre">{children}</div>
    </div>
  );
}
