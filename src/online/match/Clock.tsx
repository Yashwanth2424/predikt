import { useEffect, useState, type CSSProperties } from 'react';

const WARN_AT = 10;

interface Props {
  endsAt: number;
  total: number;
}

// Give it a new key when the end time changes, so the bar starts again from the right place.
export function Clock({ endsAt, total }: Props) {
  const [left] = useState(() => Math.max(0, endsAt - performance.now()));
  const [seconds, setSeconds] = useState(Math.ceil(left / 1000));

  useEffect(() => {
    const timer = window.setInterval(
      () => setSeconds(Math.max(0, Math.ceil((endsAt - performance.now()) / 1000))),
      250,
    );
    return () => window.clearInterval(timer);
  }, [endsAt]);

  const style = {
    '--from': Math.min(1, left / total),
    animationDuration: `${left}ms`,
  } as CSSProperties;

  return (
    <div className={seconds <= WARN_AT ? 'clock hurry' : 'clock'}>
      <i>
        <i style={style} />
      </i>
      <span>{seconds <= WARN_AT ? seconds : ''}</span>
    </div>
  );
}
