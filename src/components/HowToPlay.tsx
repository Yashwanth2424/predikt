import type { Card } from '../game/cards';
import { PlayingCard } from './PlayingCard';
import { Sheet } from './Sheet';

const RuleCard = ({ card }: { card: Card }) => (
  <span className="rule-cards">
    <PlayingCard card={card} />
  </span>
);

interface Props {
  onClose: () => void;
  onLearn?: () => void;
}

export const HowToPlay = ({ onClose, onLearn }: Props) => (
  <Sheet title="How to play" onClose={onClose}>
    <div className="rules">
      {onLearn && (
        <button type="button" className="learn-button" onClick={onLearn}>
          <strong>Learn by playing</strong>
          <span>3 short rounds with tips</span>
        </button>
      )}
      <p>
        <b>Say how many tricks you will win, then win exactly that many.</b> Not more, not
        less. The most points at the end win the game.
      </p>
      <h3>1. Cards</h3>
      <p>
        You get 1 card in round 1, 2 cards in round 2, and so on. The next card shows the
        trump colour. In the last round there is no trump.
      </p>
      <h3>2. Predict</h3>
      <p>
        Everyone says how many tricks they will win. All predictions together may not be
        the same as the number of tricks, so the last player can&apos;t pick every number.
      </p>
      <h3>3. Play</h3>
      <p>
        Everyone plays one card. That is a trick. You must follow the first colour if you
        have it. The highest card of that colour wins, but any trump card beats it. The
        winner starts the next trick.
      </p>
      <h3>Special cards</h3>
      <p className="with-cards">
        <RuleCard card="W" />
        <span>
          <b>Oracle</b> always wins. The first one in a trick counts. After an Oracle,
          everyone may play any card.
        </span>
      </p>
      <p className="with-cards">
        <RuleCard card="J" />
        <span>
          <b>Mist</b> always loses, unless everyone plays one. You may play Oracles and
          Mists at any time.
        </span>
      </p>
      <p>
        If an Oracle shows up as the trump card, the dealer picks the colour. A Mist means
        no trump.
      </p>
      <p>Real Wizard cards on the table? Oracle is the Wizard, and Mist is the Jester.</p>
      <h3>Points</h3>
      <ul>
        <li>
          <span>You were right</span>
          <b>+20, and +10 per trick</b>
        </li>
        <li>
          <span>You were wrong</span>
          <b>−10 per trick off</b>
        </li>
      </ul>
      <p>Predicted 2 and won 2: +40. Predicted 5 and won 1: −40.</p>
      <div className="with-keyboard">
        <h3>With a keyboard</h3>
        <p>
          Choose a card with the arrow keys and play it with Enter. Type a number to
          predict.
        </p>
      </div>
    </div>
  </Sheet>
);
