import type { ReactNode } from 'react';
import { SuitIcon } from '../components/Icons';
import { PlayingCard } from '../components/PlayingCard';
import {
  cardOf,
  RANKS,
  SUIT_NAMES,
  SUITS,
  type Card,
  type Special,
  type Tab,
} from '../game/cards';
import { useHelper } from './useHelper';

const REAL_NAMES: Record<Special, string> = { W: 'Wizard', J: 'Jester' };

interface Props {
  stateOf: (card: Card) => 'picked' | 'blocked' | undefined;
  noteFor?: (card: Special) => ReactNode;
  onPick: (card: Card) => void;
}

const TABS: Tab[] = [...SUITS, 'special'];
const SPECIALS: Special[] = ['W', 'J'];

export function CardPicker({ stateOf, noteFor, onPick }: Props) {
  const { tab, dispatch } = useHelper();
  return (
    <>
      <div className="tabs">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            className={t === tab ? 'current' : undefined}
            aria-pressed={t === tab}
            data-tab={t}
            onClick={() => dispatch({ type: 'setTab', tab: t })}
          >
            <SuitIcon suit={t} />
            {t === 'special' ? 'Special' : SUIT_NAMES[t]}
          </button>
        ))}
      </div>
      {tab === 'special' ? (
        <div className="tray tray-special">
          {SPECIALS.map((card) => (
            <PlayingCard
              key={card}
              card={card}
              text="name"
              state={stateOf(card)}
              onClick={() => onPick(card)}
            >
              <small>({REAL_NAMES[card]})</small>
              <small>{noteFor?.(card)}</small>
            </PlayingCard>
          ))}
        </div>
      ) : (
        <div className="tray">
          {RANKS.map((rank) => {
            const card = cardOf(tab, rank);
            return (
              <PlayingCard
                key={card}
                card={card}
                state={stateOf(card)}
                onClick={() => onPick(card)}
              />
            );
          })}
        </div>
      )}
    </>
  );
}
