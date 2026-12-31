import type { CSSProperties, ReactNode } from 'react';
import type { Card } from '../game/cards';
import { useWindowWidth } from '../hooks/useWindowWidth';
import { withIds } from '../utils/hand';

const SIZES = {
  huge: { width: 118, height: 165 },
  large: { width: 98, height: 137 },
  medium: { width: 84, height: 118 },
  small: { width: 64, height: 89 },
};
// The same values as the negative margins in cards.css.
const ROW_OVERLAP = { huge: 52, large: 52, medium: 52, small: 40 };
const CARDS_PER_ROW = 9;
const CARDS_PER_WIDE_ROW = 15;
const MAX_WIDTH = 520;
const SIDE_SPACE = 66;
// On a big screen the scores stand beside the cards. The same values as .beside.
const WIDE = 1240;
const SCORES_WIDTH = 324;
const HUGE_UP_TO = 11;

interface Props {
  cards: Card[];
  emptySlots?: number;
  small?: boolean;
  tall?: boolean;
  wide?: boolean;
  lifted?: string | null;
  cover?: ReactNode;
  renderCard: (card: Card, id: string) => ReactNode;
}

function layout(index: number, count: number, cardWidth: number, available: number) {
  const offset = index - (count - 1) / 2;
  const isFan = count > 2;
  const tilt = isFan ? Math.min(6, 26 / (count - 1)) : 0;
  const wanted = isFan ? cardWidth * 0.72 : cardWidth + 12;
  const gap = count > 1 ? Math.min(wanted, (available - cardWidth) / (count - 1)) : 0;
  return {
    left: offset * gap - cardWidth / 2,
    drop: offset * offset * tilt * 0.3,
    angle: offset * tilt,
  };
}

export function Fan({
  cards,
  emptySlots = 0,
  small = false,
  tall = false,
  wide = false,
  lifted = null,
  cover,
  renderCard,
}: Props) {
  const windowWidth = useWindowWidth();
  const available = wide
    ? Math.min(windowWidth, WIDE) - SCORES_WIDTH - SIDE_SPACE
    : Math.min(windowWidth, MAX_WIDTH) - SIDE_SPACE;
  const items: { id: string; card: Card | null }[] = [
    ...withIds(cards),
    ...Array.from({ length: emptySlots }, (_, i) => ({ id: `slot-${i}`, card: null })),
  ];
  const rowCount =
    Math.ceil(items.length / (wide ? CARDS_PER_WIDE_ROW : CARDS_PER_ROW)) || 1;
  const perRow = Math.ceil(items.length / rowCount);
  const isBig = items.length < 5 || (tall && rowCount === 1);
  const isSmall = small && !(tall && perRow < 9 && rowCount < 3);
  const isHuge = wide && tall && items.length <= HUGE_UP_TO;
  const size = isHuge
    ? 'huge'
    : isSmall && !wide
      ? 'small'
      : isBig || (wide && rowCount === 1)
        ? 'large'
        : 'medium';
  const { width, height } = SIZES[size];

  const rows = Array.from({ length: rowCount }, (_, r) => {
    const row = items.slice(r * perRow, (r + 1) * perRow);
    const edgeDrop = layout(0, row.length, width, available).drop;
    return { row, rowHeight: height + edgeDrop + 12 };
  });
  const overlap = ROW_OVERLAP[size] * (rowCount - 1);
  const total = items.length
    ? rows.reduce((sum, { rowHeight }) => sum + rowHeight, -overlap)
    : 0;

  return (
    <div
      className={
        items.length ? `fan fan-${size}${lifted ? ' has-lifted' : ''}` : 'fan no-cards'
      }
      style={{ '--fan-h': `${total}px` } as CSSProperties}
    >
      {rows.map(({ row, rowHeight }, r) => {
        return (
          <div className="fan-row" key={r} style={{ height: rowHeight }}>
            {row.map(({ id, card }, i) => {
              const { left, drop, angle } = layout(i, row.length, width, available);
              return (
                <span
                  key={id}
                  className={`fan-card${card ? '' : ' empty'}${id === lifted ? ' lifted' : ''}`}
                  data-motion={card ? id : undefined}
                  data-card={card ?? undefined}
                  style={{
                    width,
                    height,
                    transform: `translate(${left}px, ${drop}px) rotate(${angle}deg)`,
                  }}
                >
                  {card ? (
                    renderCard(card, id)
                  ) : (
                    <i className="slot" aria-hidden="true" />
                  )}
                </span>
              );
            })}
          </div>
        );
      })}
      {cover}
    </div>
  );
}
