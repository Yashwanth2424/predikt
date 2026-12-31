import type { Tab } from '../game/cards';

export function SuitIcon({ suit }: { suit: Tab }) {
  return (
    <svg className={`suit-${suit}`} viewBox="0 0 24 24" aria-hidden="true">
      {suit === 'r' && (
        <path
          d="M8 1h8v3h-1v4l6 10c1.5 3-.5 5-3 5H6c-2.5 0-4.5-2-3-5l6-10V4H8zM8.5 14h7l-2.5-4.2V4h-2v5.8z"
          fillRule="evenodd"
        />
      )}
      {suit === 'y' && (
        <path d="M12 .8l3.3 7.3 7.9.8-5.9 5.3 1.7 7.8-7-4-7 4 1.7-7.8L.8 8.9l7.9-.8z" />
      )}
      {suit === 'g' && (
        <path d="M7 2h10l5.5 7L12 23 1.5 9zM7.5 10.5h9L12 19z" fillRule="evenodd" />
      )}
      {suit === 'b' && <path d="M14.5 1a11 11 0 1 0 8.3 15.2A9.5 9.5 0 0 1 14.5 1z" />}
      {suit === 'special' && (
        <path d="M12 0q1.800 10.200 12 12-10.200 1.800-12 12-1.800-10.200-12-12 10.200-1.800 12-12z" />
      )}
    </svg>
  );
}

export const OracleIcon = () => (
  <svg className="special-icon" viewBox="0 0 24 24" aria-hidden="true">
    <path className="filled" d="M2 6.500l5.500 4.500L12 3l4.500 8L22 6.500 20 20H4z" />
  </svg>
);

export const MistIcon = () => (
  <svg className="special-icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 17.500h13M8 21.800h12" />
    <path
      className="filled"
      d="M6.500 13.500a4 4 0 0 1 .3-8 5.500 5.500 0 0 1 10.400.6 3.700 3.700 0 0 1 .3 7.400z"
    />
  </svg>
);

export const PersonIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="7.5" r="4.7" />
    <path d="M2.5 22.5c0-6 4-9 9.5-9s9.5 3 9.5 9z" />
  </svg>
);

export const MenuIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="4.5" cy="12" r="2.3" />
    <circle cx="12" cy="12" r="2.3" />
    <circle cx="19.5" cy="12" r="2.3" />
  </svg>
);

export const CardsIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M9.6 3.4l9-1.2a2 2 0 0 1 2.2 1.7l1.6 11.6a2 2 0 0 1-1.7 2.2l-3.2.4V7.3a3 3 0 0 0-3-3H9.2a2 2 0 0 1 .4-.9z" />
    <rect x="2.5" y="6.2" width="12.8" height="16" rx="2.2" />
  </svg>
);

export const ShareIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 1.500l6 6-1.800 1.800-2.900-2.900V16h-2.600V6.400L7.800 9.300 6 7.500zM4 12h3.500v2.600H6.600v5.300h10.800v-5.300h-.9V12H20v10.500H4z" />
  </svg>
);

export const ChatIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 2.5c5.8 0 10.3 3.8 10.3 8.6S17.800 19.700 12 19.700c-1 0-2-.1-2.900-.3L4 22v-4.500c-1.500-1.600-2.300-3.900-2.300-6.400C1.700 6.300 6.200 2.500 12 2.500z" />
  </svg>
);

export const LookIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2.5a7.5 7.5 0 0 1 0 15z"
      fillRule="evenodd"
    />
  </svg>
);

export const CrownIcon = ({ label = 'Leader' }: { label?: string }) => (
  <svg
    className="crown"
    viewBox="0 0 24 24"
    {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
  >
    <path d="M2 6l5.5 5L12 3l4.5 8L22 6l-2 13H4z" />
  </svg>
);

export const EyeIcon = ({ isCrossed }: { isCrossed: boolean }) => (
  <svg className="eye-icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M1.8 12S5.5 5 12 5s10.2 7 10.2 7-3.7 7-10.2 7S1.8 12 1.8 12z" />
    <circle cx="12" cy="12" r="3" />
    {isCrossed && <path d="M4 20.5L20 3.5" />}
  </svg>
);
