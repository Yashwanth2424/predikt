import { Mark } from '../../components/Logo';
import type { Tip } from './tips';

export const Guide = ({ tip, onClose }: { tip: Tip; onClose: () => void }) => (
  <aside key={tip.id} className="guide" role="status">
    <Mark />
    <p>{tip.text}</p>
    {tip.waits && (
      <button type="button" className="primary" onClick={onClose}>
        Got it
      </button>
    )}
  </aside>
);
