import { useEffect, useRef, useState } from 'react';
import type { RefusedReason, Seat } from '../game/protocol';
import { claimSeat } from './claim';

const ANSWERS: Partial<Record<RefusedReason, string>> = {
  denied: 'The host said no.',
  nobody: 'Nobody answered. Try again when a friend is in the game.',
  lost: 'No connection. Try again.',
};

interface Props {
  code: string;
  seats: Seat[];
  onAccepted: () => void;
}

export function SeatBack({ code, seats, onAccepted }: Props) {
  const [asking, setAsking] = useState<Seat | null>(null);
  const [answer, setAnswer] = useState('');
  const stop = useRef<(() => void) | null>(null);

  useEffect(() => () => stop.current?.(), []);

  const ask = (seat: Seat) => {
    setAsking(seat);
    setAnswer('');
    stop.current = claimSeat(code, seat.id, {
      onAccepted,
      onRefused: (reason) => {
        setAsking(null);
        setAnswer(ANSWERS[reason] ?? 'This seat is taken again.');
      },
    });
  };

  return (
    <section className="seat-back">
      <h2>Were you in this game?</h2>
      {asking ? (
        <>
          <p role="status">Waiting for the host to let {asking.name} back in…</p>
          <button
            type="button"
            onClick={() => {
              stop.current?.();
              setAsking(null);
            }}
          >
            Cancel
          </button>
        </>
      ) : (
        <>
          <p role="status">{answer || 'Take your seat back. The host has to agree.'}</p>
          {seats.map((seat) => (
            <button key={seat.id} type="button" onClick={() => ask(seat)}>
              I am {seat.name}
            </button>
          ))}
        </>
      )}
    </section>
  );
}
