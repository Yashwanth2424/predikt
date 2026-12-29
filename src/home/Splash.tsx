import { useEffect, useState } from 'react';
import { Mark, Wordmark } from '../components/Logo';

const KEY = 'predikt-opened';
const TIME = 2800;

function isFirstOpening() {
  try {
    if (sessionStorage.getItem(KEY)) return false;
    sessionStorage.setItem(KEY, '1');
    return true;
  } catch {
    return false;
  }
}

const isWanted =
  /^(#\/?)?$/.test(window.location.hash) &&
  !matchMedia('(prefers-reduced-motion: reduce)').matches &&
  isFirstOpening();

// A tap closes it, so nobody has to wait for the logo.
export function Splash() {
  const [isShown, setIsShown] = useState(isWanted);
  useEffect(() => {
    const timer = window.setTimeout(() => setIsShown(false), TIME);
    return () => window.clearTimeout(timer);
  }, []);
  return isShown ? (
    <div className="splash" aria-hidden="true" onClick={() => setIsShown(false)}>
      <Mark />
      <Wordmark />
    </div>
  ) : null;
}
